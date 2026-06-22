"""
Neo4j integration for CivicDNA root cause graphs.

Design note: every RootCauseChain already stores its full dependency graph
(nodes + edges) as JSON on the Postgres row (see models.RootCauseChain.
dependency_graph). That JSON is the source of truth the API reads from,
so the product works correctly with zero Neo4j configuration.

This module additionally mirrors each chain into Neo4j *when configured*,
so that teams who want native graph queries (multi-hop causal traversal,
"show me everything connected to ward X within 3 hops", etc.) can run
them directly in Neo4j/Cypher instead of walking the JSON in Python.

If Neo4j is unreachable or NEO4J_URL is not set, every method here is a
silent no-op — this must never block or fail complaint/root-cause requests.
"""

import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

_driver = None
_unavailable = False  # set True after first failed connection attempt, to avoid retrying every request


def _get_driver():
    """Lazily create the Neo4j driver. Returns None if unavailable."""
    global _driver, _unavailable

    if _unavailable:
        return None
    if _driver is not None:
        return _driver

    try:
        from neo4j import GraphDatabase
    except ImportError:
        logger.info("neo4j driver package not installed — CivicDNA graph mirroring disabled.")
        _unavailable = True
        return None

    if not settings.NEO4J_URL:
        _unavailable = True
        return None

    try:
        driver = GraphDatabase.driver(
            settings.NEO4J_URL,
            auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD),
        )
        driver.verify_connectivity()
        _driver = driver
        logger.info("Connected to Neo4j at %s", settings.NEO4J_URL)
        return _driver
    except Exception as exc:
        logger.warning("Neo4j unavailable (%s) — CivicDNA will run on Postgres JSON only.", exc)
        _unavailable = True
        return None


def sync_root_cause_chain(chain_id: str, title: str, nodes: list, edges: list) -> None:
    """
    Mirror a root cause chain's dependency graph into Neo4j.
    No-op if Neo4j is not configured/reachable.
    """
    driver = _get_driver()
    if driver is None:
        return

    try:
        with driver.session() as session:
            session.run(
                """
                MERGE (chain:RootCauseChain {id: $chain_id})
                SET chain.title = $title
                """,
                chain_id=chain_id, title=title,
            )
            for node in nodes:
                session.run(
                    """
                    MERGE (n:EvidenceNode {id: $node_id, chain_id: $chain_id})
                    SET n.label = $label, n.confidence = $confidence
                    MERGE (chain:RootCauseChain {id: $chain_id})
                    MERGE (chain)-[:HAS_EVIDENCE]->(n)
                    """,
                    node_id=node["id"], chain_id=chain_id,
                    label=node.get("label", ""), confidence=node.get("confidence", 0),
                )
            for edge in edges:
                session.run(
                    """
                    MATCH (a:EvidenceNode {id: $from_id, chain_id: $chain_id})
                    MATCH (b:EvidenceNode {id: $to_id, chain_id: $chain_id})
                    MERGE (a)-[:LEADS_TO]->(b)
                    """,
                    from_id=edge["from"], to_id=edge["to"], chain_id=chain_id,
                )
    except Exception as exc:
        logger.warning("Failed to sync root cause chain %s to Neo4j: %s", chain_id, exc)


def get_connected_chains(ward_name: str) -> Optional[list]:
    """
    Query Neo4j for root cause chains connected to a given ward, traversing
    the evidence graph. Returns None if Neo4j is unavailable (caller should
    fall back to the Postgres-backed /root-cause endpoint in that case).
    """
    driver = _get_driver()
    if driver is None:
        return None

    try:
        with driver.session() as session:
            result = session.run(
                """
                MATCH (n:EvidenceNode)
                WHERE n.label CONTAINS $ward_name
                MATCH (chain:RootCauseChain)-[:HAS_EVIDENCE]->(n)
                RETURN DISTINCT chain.id AS id, chain.title AS title
                """,
                ward_name=ward_name,
            )
            return [{"id": r["id"], "title": r["title"]} for r in result]
    except Exception as exc:
        logger.warning("Neo4j query failed: %s", exc)
        return None


def close() -> None:
    global _driver
    if _driver is not None:
        _driver.close()
        _driver = None
