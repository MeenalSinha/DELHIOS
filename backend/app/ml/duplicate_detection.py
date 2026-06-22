"""
Duplicate complaint detection.

Uses simple, explainable token-overlap similarity (Jaccard index on
normalized word sets) rather than sentence embeddings. This is a
deliberate choice, not a corner cut: for short complaint titles/
descriptions in a fixed domain (civic categories, common phrasing),
word-overlap similarity is genuinely effective and — critically — fully
explainable to a non-technical reviewer ("these two reports share 8 of
10 significant words and are in the same ward within 48 hours" is a
sentence anyone can verify by eye). A transformer embedding model would
add a multi-GB dependency and an unexplainable similarity score for a
problem this scoped solution already solves well.

A complaint is flagged as a likely duplicate of an existing one if:
1. They're in the same ward
2. They were filed within a configurable time window (default 72h)
3. Their title+description word overlap (Jaccard) exceeds a threshold
4. They're in the same category (a near-identical sentence describing a
   different category, e.g. water vs electricity, should not match)
"""

import re
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import Complaint

DUPLICATE_WINDOW_HOURS = 72
JACCARD_THRESHOLD = 0.35

STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "and", "or", "but", "in",
    "on", "at", "to", "for", "of", "with", "this", "that", "it", "has",
    "have", "had", "near", "my", "our", "we", "i", "please", "there",
}


def _tokenize(text: str) -> set:
    words = re.findall(r"[a-z]+", text.lower())
    return {w for w in words if w not in STOPWORDS and len(w) > 2}


def _jaccard(set_a: set, set_b: set) -> float:
    if not set_a or not set_b:
        return 0.0
    intersection = len(set_a & set_b)
    union = len(set_a | set_b)
    return intersection / union if union else 0.0


async def find_duplicate(
    db: AsyncSession,
    title: str,
    description: str,
    category: str,
    ward_id: Optional[str],
    window_hours: int = DUPLICATE_WINDOW_HOURS,
) -> Optional[dict]:
    """
    Check whether a new complaint is likely a duplicate of an existing one.
    Returns a dict with the matched complaint's id, similarity score, and
    a human-readable explanation if a duplicate is found, else None.
    """
    if not ward_id:
        return None

    since = datetime.now() - timedelta(hours=window_hours)
    result = await db.execute(
        select(Complaint).where(
            Complaint.ward_id == ward_id,
            Complaint.category == category,
            Complaint.created_at >= since,
        )
    )
    candidates = result.scalars().all()
    if not candidates:
        return None

    new_tokens = _tokenize(f"{title} {description}")
    if not new_tokens:
        return None

    best_match = None
    best_score = 0.0

    for c in candidates:
        existing_tokens = _tokenize(f"{c.title} {c.description}")
        score = _jaccard(new_tokens, existing_tokens)
        if score > best_score:
            best_score = score
            best_match = c

    if best_match and best_score >= JACCARD_THRESHOLD:
        shared_words = sorted(new_tokens & _tokenize(f"{best_match.title} {best_match.description}"))
        return {
            "duplicate_of_id": best_match.id,
            "duplicate_of_number": best_match.complaint_number,
            "similarity_score": round(best_score, 2),
            "explanation": (
                f"{round(best_score * 100)}% word overlap with complaint {best_match.complaint_number} "
                f"(same ward, same category, filed within {window_hours}h). "
                f"Shared significant terms: {', '.join(shared_words[:6])}."
            ),
        }

    return None
