"""
DELHIOS Data Seeder
Generates realistic mock data: 50 wards, 500 complaints, 100 officers, 10 departments
Run: python -m app.seed
"""

import asyncio
import random
from datetime import datetime, timedelta
from faker import Faker
import uuid
from sqlalchemy.ext.asyncio import AsyncSession

from sqlalchemy import select, delete

from app.core.database import AsyncSessionLocal, engine, Base
from app.models.models import (
    User, Ward, Department, Complaint, ComplaintTimeline,
    Prediction, RootCauseChain, DailyMetrics, Escalation, Notification,
    ResourceAllocation,
    UserRole, ComplaintCategory, ComplaintStatus, ComplaintSeverity,
    IntakeChannel, EscalationLevel
)
from app.core.security import hash_password

fake = Faker("en_IN")

# ─── Delhi Geographic Data ────────────────────────────────────────────────────

DELHI_DISTRICTS = [
    "Central Delhi", "East Delhi", "New Delhi", "North Delhi",
    "North East Delhi", "North West Delhi", "Shahdara", "South Delhi",
    "South East Delhi", "South West Delhi", "West Delhi", "Dwarka"
]

DELHI_ZONES = ["Central", "City", "Civil Lines", "Karol Bagh", "Rohini",
               "Shahdara North", "Shahdara South", "South", "West"]

WARD_DATA = [
    ("Chandni Chowk", "Central Delhi", "City", 28.6514, 77.2308),
    ("Karol Bagh", "Central Delhi", "Karol Bagh", 28.6506, 77.1905),
    ("Paharganj", "Central Delhi", "City", 28.6447, 77.2165),
    ("Connaught Place", "New Delhi", "Civil Lines", 28.6315, 77.2167),
    ("Lodhi Colony", "South Delhi", "South", 28.5921, 77.2220),
    ("Lajpat Nagar", "South East Delhi", "South", 28.5674, 77.2431),
    ("Greater Kailash", "South Delhi", "South", 28.5447, 77.2358),
    ("Saket", "South Delhi", "South", 28.5244, 77.2066),
    ("Vasant Kunj", "South West Delhi", "South", 28.5206, 77.1566),
    ("Dwarka Sector 1", "Dwarka", "West", 28.5921, 77.0460),
    ("Dwarka Sector 7", "Dwarka", "West", 28.5822, 77.0608),
    ("Janakpuri", "West Delhi", "West", 28.6214, 77.0836),
    ("Tilak Nagar", "West Delhi", "West", 28.6347, 77.0979),
    ("Rajouri Garden", "West Delhi", "West", 28.6466, 77.1106),
    ("Punjabi Bagh", "West Delhi", "West", 28.6661, 77.1308),
    ("Rohini Sector 1", "North West Delhi", "Rohini", 28.7425, 77.0614),
    ("Rohini Sector 8", "North West Delhi", "Rohini", 28.7207, 77.0942),
    ("Pitampura", "North West Delhi", "Rohini", 28.6970, 77.1296),
    ("Shalimar Bagh", "North West Delhi", "Rohini", 28.7142, 77.1592),
    ("Wazirpur", "North West Delhi", "Civil Lines", 28.6955, 77.1660),
    ("Model Town", "North Delhi", "Civil Lines", 28.7170, 77.1926),
    ("Civil Lines", "North Delhi", "Civil Lines", 28.6813, 77.2275),
    ("Sadar Bazaar", "Central Delhi", "City", 28.6559, 77.1966),
    ("Shakur Basti", "North West Delhi", "Rohini", 28.6895, 77.1419),
    ("Tri Nagar", "North West Delhi", "Civil Lines", 28.6808, 77.1603),
    ("Adarsh Nagar", "North Delhi", "Civil Lines", 28.7045, 77.1793),
    ("Burari", "North Delhi", "Civil Lines", 28.7558, 77.2186),
    ("Mustafabad", "North East Delhi", "Shahdara North", 28.7327, 77.2728),
    ("Yamuna Vihar", "North East Delhi", "Shahdara North", 28.7117, 77.2785),
    ("Shahdara", "Shahdara", "Shahdara North", 28.6738, 77.2879),
    ("Seemapuri", "North East Delhi", "Shahdara North", 28.6968, 77.3195),
    ("Vivek Vihar", "East Delhi", "Shahdara South", 28.6705, 77.3128),
    ("Patparganj", "East Delhi", "Shahdara South", 28.6273, 77.2946),
    ("Laxmi Nagar", "East Delhi", "Shahdara South", 28.6317, 77.2777),
    ("Krishna Nagar", "East Delhi", "Shahdara South", 28.6559, 77.2828),
    ("Mayur Vihar Phase 1", "East Delhi", "Shahdara South", 28.6070, 77.2944),
    ("Trilokpuri", "East Delhi", "Shahdara South", 28.6109, 77.3101),
    ("Kondli", "East Delhi", "Shahdara South", 28.5929, 77.3194),
    ("Okhla", "South East Delhi", "South", 28.5355, 77.2718),
    ("Tughlakabad", "South Delhi", "South", 28.5026, 77.2711),
    ("Badarpur", "South East Delhi", "South", 28.5034, 77.3076),
    ("Sangam Vihar", "South Delhi", "South", 28.5156, 77.2386),
    ("Deoli", "South West Delhi", "South", 28.5013, 77.2059),
    ("Ambedkar Nagar", "South Delhi", "South", 28.5275, 77.2218),
    ("Kalkaji", "South East Delhi", "South", 28.5497, 77.2558),
    ("Mehrauli", "South West Delhi", "South", 28.5244, 77.1849),
    ("Narela", "North Delhi", "Civil Lines", 28.8536, 77.0934),
    ("Bawana", "North West Delhi", "Rohini", 28.7929, 77.0356),
    ("Mangolpuri", "North West Delhi", "Rohini", 28.7133, 77.0762),
    ("Sultanpuri", "North West Delhi", "Rohini", 28.7010, 77.0614),
]

DEPARTMENTS = [
    ("Delhi Jal Board", "DJB", ["water", "drainage"], 48),
    ("Public Works Department", "PWD", ["roads", "drainage"], 72),
    ("Delhi Electricity Supply", "DESU", ["electricity"], 24),
    ("Municipal Corporation Delhi", "MCD", ["sanitation", "roads", "environment"], 72),
    ("Delhi Police", "DCP", ["public_safety", "traffic"], 12),
    ("Delhi Traffic Police", "DTP", ["traffic"], 24),
    ("Delhi Health Services", "DHS", ["healthcare"], 24),
    ("Delhi Environment Department", "ENVT", ["environment"], 96),
    ("Delhi Urban Shelter", "DUSIB", ["others"], 120),
    ("Chief Minister Office", "CMO", ["others"], 168),
]

COMPLAINT_TEMPLATES = {
    "water": [
        ("No water supply for 3 days", "Water supply has been completely cut off in our area for the past 3 days. Multiple households are affected."),
        ("Low water pressure", "Water pressure is extremely low in our building. Water barely reaches the upper floors."),
        ("Contaminated water supply", "Water coming from taps has a foul smell and yellowish color. Residents are afraid to use it."),
        ("Water leakage on main road", "Large water pipe has burst near the intersection, water is being wasted and causing waterlogging."),
        ("Illegal water connection", "Unauthorized water connection tapping into the main supply line, reducing pressure for legal users."),
    ],
    "roads": [
        ("Large pothole causing accidents", "A massive pothole has developed on the main road. Two accidents have already occurred this week."),
        ("Road completely broken", "The road surface has completely deteriorated. Vehicles cannot pass safely."),
        ("Footpath encroachment", "Footpath has been encroached by vendors, pedestrians forced to walk on road."),
        ("Street light not working", "Multiple street lights on this stretch have been non-functional for weeks. Night accidents feared."),
        ("Road cave-in near school", "A section of road has caved in near the school, dangerous for children and vehicles."),
    ],
    "electricity": [
        ("Power cut for 12 hours", "No electricity for over 12 hours. No prior notice given. Medicines in fridge getting spoiled."),
        ("Frequent power fluctuations", "Constant voltage fluctuations are damaging electrical appliances. Multiple households affected."),
        ("Dangling live wire", "A live electrical wire is dangling from the pole. Serious electrocution risk, especially for children."),
        ("Transformer not working", "Neighborhood transformer has blown. Entire street without power."),
        ("Electric pole about to fall", "Electric pole is tilted at dangerous angle after recent rain. Risk of collapse."),
    ],
    "sanitation": [
        ("Garbage not collected for 5 days", "Garbage has not been collected for 5 consecutive days. Stench is unbearable, risk of disease."),
        ("Open defecation near park", "People are defecating in the open near the park due to lack of toilets. Unhygienic situation."),
        ("Overflowing dustbin", "The municipal dustbin overflows daily. Garbage spills onto road and into open drain."),
        ("Dead animal not removed", "A dead animal has been lying on the road for 2 days. Health hazard."),
        ("Community toilet broken", "Community toilet facility is completely broken and unusable. Causing sanitation crisis."),
    ],
    "drainage": [
        ("Drain overflowing into road", "The main drain is overflowing onto the road. Sewage water entering homes."),
        ("Blocked drain causing flooding", "Storm drain is blocked with garbage. Even light rain causes flooding in our area."),
        ("Open sewer near residential area", "Open uncovered sewer in residential lane. Mosquito breeding ground, disease risk."),
        ("Sewage water in park", "Sewage water has entered the children's park. Park is unusable."),
    ],
    "public_safety": [
        ("Street harassment incidents", "Multiple harassment incidents reported near the bus stop. No police patrolling."),
        ("Illegal shop blocking emergency access", "Illegally constructed shop blocking emergency vehicle access to residential colony."),
        ("Unsafe building threatening collapse", "Abandoned building showing cracks and signs of structural damage. Collapse risk."),
        ("No lighting in dark lane", "Completely dark lane used by school children. Safety risk, especially in evenings."),
    ],
    "traffic": [
        ("Traffic signal not working", "Traffic signal at major intersection has been non-functional for 3 days. Causing jams."),
        ("Illegal parking blocking road", "Vehicles parked illegally are blocking half the road width. Major congestion daily."),
        ("No speed breaker near school", "High speed vehicles passing near school during peak hours. Children at risk."),
        ("Encroachment on road", "Market encroachment reducing 4-lane road to 2 lanes. Daily traffic chaos."),
    ],
    "healthcare": [
        ("Medicine shortage at dispensary", "Essential medicines unavailable at government dispensary for past 2 weeks."),
        ("Doctor not available at clinic", "Government health clinic has no doctor for past week. Patients turned away."),
        ("Mosquito breeding in standing water", "Standing water in multiple locations causing mosquito breeding. Dengue outbreak feared."),
    ],
    "environment": [
        ("Illegal waste dumping", "Industrial waste being illegally dumped in open area. Burning at night."),
        ("Air pollution from factory", "Factory running without permission, emitting black smoke day and night."),
        ("Tree cutting without permission", "Large trees being cut without municipal permission."),
        ("Water body encroachment", "Drainage pond being illegally filled. Destroying natural water body."),
    ],
    "others": [
        ("Stray dog menace", "Large group of stray dogs attacking pedestrians. Children cannot walk to school safely."),
        ("Noise pollution from construction", "Illegal night construction violating noise pollution norms."),
        ("Encroachment on public land", "Public land grabbed for commercial construction without permit."),
    ],
}


async def seed_database():
    print("Starting DELHIOS database seeding...")

    # Ensure tables exist (safe if running seed.py standalone, before the API has started)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Tables verified/created.")

    async with AsyncSessionLocal() as db:
        # Clear existing data so this script is safe to re-run (idempotent)
        print("Clearing existing data...")
        for model in [Notification, Escalation, ComplaintTimeline, Complaint,
                      RootCauseChain, Prediction, DailyMetrics, ResourceAllocation,
                      User, Department, Ward]:
            await db.execute(delete(model))
        await db.commit()
        # ─── 1. Departments ───────────────────────────────────────────────
        print("Seeding departments...")
        dept_objects = {}
        for name, code, categories, sla in DEPARTMENTS:
            dept = Department(
                id=str(uuid.uuid4()),
                name=name,
                code=code,
                head_name=fake.name(),
                contact_email=f"head@{code.lower()}.delhi.gov.in",
                contact_phone=f"+91{random.randint(7000000000, 9999999999)}",
                categories=categories,
                sla_hours=sla,
                samadhan_score=round(random.uniform(55, 92), 1),
                resolution_rate=round(random.uniform(0.60, 0.95), 2),
                avg_resolution_hours=round(random.uniform(sla * 0.5, sla * 1.5), 1),
                citizen_satisfaction=round(random.uniform(2.8, 4.7), 1),
                total_resolved=random.randint(500, 5000),
            )
            db.add(dept)
            dept_objects[code] = dept

        await db.flush()
        print(f"  Created {len(DEPARTMENTS)} departments")

        # ─── 2. Wards ─────────────────────────────────────────────────────
        print("Seeding 50 wards...")
        ward_objects = []
        for i, (name, district, zone, lat, lon) in enumerate(WARD_DATA):
            health = round(random.uniform(45, 92), 1)
            risk = "red" if health < 55 else ("yellow" if health < 72 else "green")
            ward = Ward(
                id=str(uuid.uuid4()),
                ward_number=i + 1,
                name=name,
                district=district,
                zone=zone,
                constituency=name,
                latitude=lat + random.uniform(-0.005, 0.005),
                longitude=lon + random.uniform(-0.005, 0.005),
                population=random.randint(25000, 180000),
                area_sqkm=round(random.uniform(1.2, 12.5), 2),
                health_score=health,
                water_score=round(random.uniform(40, 95), 1),
                electricity_score=round(random.uniform(50, 98), 1),
                roads_score=round(random.uniform(35, 90), 1),
                sanitation_score=round(random.uniform(40, 92), 1),
                traffic_score=round(random.uniform(30, 88), 1),
                risk_level=risk,
            )
            db.add(ward)
            ward_objects.append(ward)

        await db.flush()
        print(f"  Created {len(ward_objects)} wards")

        # ─── 3. Users ─────────────────────────────────────────────────────
        print("Seeding users...")
        hashed_pw = hash_password("demo123")

        # Special accounts
        special_users = [
            ("cm@delhi.gov.in", "Arvind Kumar", UserRole.CM_OFFICE, None, None),
            ("head@pwd.delhi.gov.in", "Rajesh Sharma", UserRole.DEPARTMENT_HEAD, dept_objects["PWD"].id, None),
            ("head@djb.delhi.gov.in", "Priya Singh", UserRole.DEPARTMENT_HEAD, dept_objects["DJB"].id, None),
            ("head@mcd.delhi.gov.in", "Suresh Gupta", UserRole.DEPARTMENT_HEAD, dept_objects["MCD"].id, None),
            ("officer1@delhi.gov.in", "Amit Verma", UserRole.FIELD_OFFICER, dept_objects["PWD"].id, ward_objects[0].id),
            ("citizen@gmail.com", "Rahul Mehta", UserRole.CITIZEN, None, ward_objects[3].id),
        ]

        user_objects = []
        for email, name, role, dept_id, ward_id in special_users:
            u = User(
                id=str(uuid.uuid4()),
                email=email,
                hashed_password=hashed_pw,
                full_name=name,
                role=role,
                department_id=dept_id,
                ward_id=ward_id,
                phone=f"+91{random.randint(7000000000, 9999999999)}",
            )
            db.add(u)
            user_objects.append(u)

        # 100 field officers
        all_depts = list(dept_objects.values())
        for i in range(94):
            dept = random.choice(all_depts[:8])
            ward = random.choice(ward_objects)
            u = User(
                id=str(uuid.uuid4()),
                email=f"officer{i+2}@{dept.code.lower()}.delhi.gov.in",
                hashed_password=hashed_pw,
                full_name=fake.name(),
                role=UserRole.FIELD_OFFICER,
                department_id=dept.id,
                ward_id=ward.id,
                phone=f"+91{random.randint(7000000000, 9999999999)}",
            )
            db.add(u)
            user_objects.append(u)

        # 200 citizens
        citizen_users = []
        for i in range(200):
            ward = random.choice(ward_objects)
            u = User(
                id=str(uuid.uuid4()),
                email=f"citizen{i+1}@{random.choice(['gmail.com', 'yahoo.com', 'hotmail.com'])}",
                hashed_password=hashed_pw,
                full_name=fake.name(),
                role=UserRole.CITIZEN,
                ward_id=ward.id,
                phone=f"+91{random.randint(7000000000, 9999999999)}",
            )
            db.add(u)
            citizen_users.append(u)
            user_objects.append(u)

        await db.flush()
        print(f"  Created {len(user_objects)} users (6 special + 94 officers + 200 citizens)")

        # ─── 4. Complaints ────────────────────────────────────────────────
        print("Seeding 500 complaints...")
        category_dept_map = {
            "water": dept_objects["DJB"],
            "drainage": dept_objects["DJB"],
            "roads": dept_objects["PWD"],
            "electricity": dept_objects["DESU"],
            "sanitation": dept_objects["MCD"],
            "environment": dept_objects["ENVT"],
            "public_safety": dept_objects["DCP"],
            "traffic": dept_objects["DTP"],
            "healthcare": dept_objects["DHS"],
            "others": dept_objects["MCD"],
        }

        channels = list(IntakeChannel)
        severities = [ComplaintSeverity.LOW, ComplaintSeverity.MEDIUM, ComplaintSeverity.HIGH, ComplaintSeverity.CRITICAL]
        severity_weights = [0.2, 0.45, 0.25, 0.10]
        statuses = [ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS,
                    ComplaintStatus.RESOLVED, ComplaintStatus.ESCALATED, ComplaintStatus.CLOSED]
        status_weights = [0.10, 0.15, 0.20, 0.35, 0.08, 0.12]

        complaint_counter = 1
        field_officers = [u for u in user_objects if u.role == UserRole.FIELD_OFFICER]
        citizen_list = citizen_users + [user_objects[5]]  # include demo citizen
        created_complaints = []  # track for escalation/notification seeding below

        # ─── Deliberate hotspots ────────────────────────────────────────────
        # Real cities don't generate complaints uniformly at random — a single
        # pipe burst genuinely produces 6-10 water/road complaints in the same
        # ward within days. We seed a handful of these realistic clusters so
        # the live CivicDNA correlation engine and PRAHARI trend forecaster
        # (app/ml/root_cause_engine.py, app/ml/prediction_engine.py) have
        # genuine recent, concentrated signal to detect — this is data
        # realism, not an attempt to fake the algorithms' output, since both
        # engines still compute their results live from whatever rows exist.
        hotspot_wards = random.sample(ward_objects, 8)
        hotspot_complaint_count = 0
        for hw in hotspot_wards:
            cluster_categories = random.sample(
                ["water", "roads", "electricity", "drainage", "sanitation"], k=random.choice([2, 3])
            )
            cluster_size = random.randint(4, 8)
            cluster_start = random.randint(1, 12)  # days ago — recent, so it's within forecasting windows
            for _ in range(cluster_size):
                cat_name = random.choice(cluster_categories)
                template = random.choice(COMPLAINT_TEMPLATES[cat_name])
                dept = category_dept_map.get(cat_name, dept_objects["MCD"])
                citizen = random.choice(citizen_list)
                severity = random.choices(severities, weights=severity_weights)[0]
                status = random.choices(statuses, weights=status_weights)[0]
                days_ago = max(0, cluster_start - random.randint(0, 3))
                created = datetime.now() - timedelta(days=days_ago, hours=random.randint(0, 23))
                sla_hours = dept.sla_hours
                sla_deadline = created + timedelta(hours=sla_hours)
                sla_breached = status not in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] and datetime.now() > sla_deadline
                officer = random.choice(field_officers) if status != ComplaintStatus.SUBMITTED else None

                complaint = Complaint(
                    id=str(uuid.uuid4()),
                    complaint_number=f"DEL-2024-{complaint_counter:05d}",
                    title=template[0],
                    description=template[1],
                    category=ComplaintCategory(cat_name),
                    status=status,
                    severity=severity,
                    intake_channel=random.choice(channels),
                    latitude=hw.latitude + random.uniform(-0.005, 0.005),
                    longitude=hw.longitude + random.uniform(-0.005, 0.005),
                    address=f"{fake.street_address()}, {hw.name}, Delhi",
                    ward_id=hw.id,
                    citizen_id=citizen.id,
                    department_id=dept.id,
                    assigned_officer_id=officer.id if officer else None,
                    ai_category_confidence=round(random.uniform(0.75, 0.99), 2),
                    ai_severity_assessment=severity.value,
                    language_detected=random.choices(["en", "hi"], weights=[0.4, 0.6])[0],
                    sentiment_score=round(random.uniform(-0.9, -0.1), 2),
                    sla_deadline=sla_deadline,
                    sla_breached=sla_breached,
                    created_at=created,
                    citizen_rating=random.randint(1, 5) if status in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] else None,
                    resolved_at=created + timedelta(hours=random.randint(sla_hours // 2, sla_hours * 2)) if status in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] else None,
                )
                db.add(complaint)
                created_complaints.append((complaint, dept, citizen, status, sla_breached, severity))
                complaint_counter += 1
                hotspot_complaint_count += 1

        print(f"  Seeded {hotspot_complaint_count} hotspot complaints across {len(hotspot_wards)} wards (realistic clustering for live AI detection)")

        for i in range(500 - hotspot_complaint_count):
            cat_name = random.choices(
                list(COMPLAINT_TEMPLATES.keys()),
                weights=[0.18, 0.16, 0.14, 0.12, 0.10, 0.08, 0.08, 0.06, 0.05, 0.03]
            )[0]
            template = random.choice(COMPLAINT_TEMPLATES[cat_name])
            ward = random.choices(ward_objects, weights=[
                (100 - w.health_score) for w in ward_objects
            ])[0]
            dept = category_dept_map.get(cat_name, dept_objects["MCD"])
            # Guarantee the demo citizen account (cm demo flow / citizen@gmail.com) owns
            # a handful of complaints across different statuses, so the demo never shows
            # an empty "my complaints" view purely by random chance.
            citizen = user_objects[5] if i < 6 else random.choice(citizen_list)
            severity = random.choices(severities, weights=severity_weights)[0]
            demo_status_spread = [
                ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS,
                ComplaintStatus.RESOLVED, ComplaintStatus.ESCALATED, ComplaintStatus.CLOSED,
            ]
            status = demo_status_spread[i] if i < 6 else random.choices(statuses, weights=status_weights)[0]
            days_ago = random.randint(0, 180)
            created = datetime.now() - timedelta(days=days_ago, hours=random.randint(0, 23))

            sla_hours = dept.sla_hours
            sla_deadline = created + timedelta(hours=sla_hours)
            sla_breached = status not in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] and \
                           datetime.now() > sla_deadline

            officer = random.choice(field_officers) if status != ComplaintStatus.SUBMITTED else None

            complaint = Complaint(
                id=str(uuid.uuid4()),
                complaint_number=f"DEL-2024-{complaint_counter:05d}",
                title=template[0],
                description=template[1],
                category=ComplaintCategory(cat_name),
                status=status,
                severity=severity,
                intake_channel=random.choice(channels),
                latitude=ward.latitude + random.uniform(-0.01, 0.01),
                longitude=ward.longitude + random.uniform(-0.01, 0.01),
                address=f"{fake.street_address()}, {ward.name}, Delhi",
                ward_id=ward.id,
                citizen_id=citizen.id,
                department_id=dept.id,
                assigned_officer_id=officer.id if officer else None,
                ai_category_confidence=round(random.uniform(0.75, 0.99), 2),
                ai_severity_assessment=severity.value,
                language_detected=random.choices(["en", "hi"], weights=[0.4, 0.6])[0],
                sentiment_score=round(random.uniform(-0.9, -0.1), 2),
                sla_deadline=sla_deadline,
                sla_breached=sla_breached,
                escalation_level=EscalationLevel.SUPERVISOR if status == ComplaintStatus.ESCALATED else None,
                created_at=created,
                citizen_rating=random.randint(1, 5) if status in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] else None,
                resolved_at=created + timedelta(hours=random.randint(sla_hours // 2, sla_hours * 2)) if status in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] else None,
            )
            db.add(complaint)
            created_complaints.append((complaint, dept, citizen, status, sla_breached, severity))
            complaint_counter += 1

        await db.flush()
        print(f"  Created 500 complaints")

        # ─── 5b. Escalations ──────────────────────────────────────────────
        print("Seeding escalations...")
        escalation_count = 0
        for complaint, dept, citizen, status, sla_breached, severity in created_complaints:
            if status == ComplaintStatus.ESCALATED:
                trigger = random.choice(["auto_sla", "auto_cluster", "manual", "citizen"])
                reason_map = {
                    "auto_sla": f"SLA breached — exceeded {dept.sla_hours}h resolution window without action.",
                    "auto_cluster": "Multiple similar complaints detected in the same ward within 48 hours.",
                    "manual": "Escalated by field officer due to lack of resources to resolve on-site.",
                    "citizen": "Citizen reported dissatisfaction with initial response and requested escalation.",
                }
                esc = Escalation(
                    id=str(uuid.uuid4()),
                    complaint_id=complaint.id,
                    from_level="department",
                    to_level=EscalationLevel.SUPERVISOR if severity != ComplaintSeverity.CRITICAL else EscalationLevel.COMMISSIONER,
                    reason=reason_map[trigger],
                    triggered_by=trigger,
                    resolved=random.choice([True, False, False]),
                    notes="Awaiting supervisor review." if random.random() > 0.5 else None,
                    created_at=complaint.created_at + timedelta(hours=random.randint(dept.sla_hours, dept.sla_hours * 2)),
                )
                db.add(esc)
                escalation_count += 1
            elif sla_breached and random.random() > 0.6:
                # Some SLA-breached (but not yet formally escalated) complaints also get an auto-escalation event
                esc = Escalation(
                    id=str(uuid.uuid4()),
                    complaint_id=complaint.id,
                    from_level="department",
                    to_level=EscalationLevel.SUPERVISOR,
                    reason=f"SLA breached — exceeded {dept.sla_hours}h resolution window without action.",
                    triggered_by="auto_sla",
                    resolved=False,
                    created_at=complaint.created_at + timedelta(hours=dept.sla_hours + 6),
                )
                db.add(esc)
                escalation_count += 1

        await db.flush()
        print(f"  Created {escalation_count} escalations")

        # ─── 5c. Notifications ─────────────────────────────────────────────
        print("Seeding notifications...")
        notification_count = 0
        notif_templates = [
            ("Complaint received", "Your complaint {num} has been received and assigned to {dept}."),
            ("Status update", "Your complaint {num} is now {status}."),
            ("Field officer assigned", "An officer has been assigned to your complaint {num}."),
            ("Resolution pending verification", "Your complaint {num} has been marked resolved. Please verify."),
        ]
        # Guarantee the demo citizen account has visible data (not left to random sampling)
        demo_citizen_complaints = [c for c in created_complaints if c[2].email == "citizen@gmail.com"]
        sample_pool = demo_citizen_complaints + random.sample(
            created_complaints, min(150, len(created_complaints))
        )
        for complaint, dept, citizen, status, sla_breached, severity in sample_pool:
            template = random.choice(notif_templates)
            channel = random.choice(["whatsapp", "sms", "email", "push"])
            notif = Notification(
                id=str(uuid.uuid4()),
                user_id=citizen.id,
                title=template[0],
                message=template[1].format(num=complaint.complaint_number, dept=dept.name, status=status.value.replace("_", " ")),
                channel=channel,
                complaint_id=complaint.id,
                is_read=random.choice([True, True, False]),
                sent_at=complaint.created_at + timedelta(hours=random.randint(1, 12)),
                status=random.choices(["sent", "delivered", "failed"], weights=[0.2, 0.75, 0.05])[0],
            )
            db.add(notif)
            notification_count += 1

        await db.flush()
        print(f"  Created {notification_count} notifications")

        # ─── 5. Predictions ───────────────────────────────────────────────
        print("Seeding predictions (PRAHARI)...")
        high_risk_categories = {
            "water": 0.82,
            "drainage": 0.68,
            "roads": 0.55,
        }
        for ward in ward_objects[:20]:  # Top 20 wards get predictions
            for cat, base_prob in high_risk_categories.items():
                for days_ahead in [1, 3, 5, 7]:
                    prob = min(0.95, base_prob + random.uniform(-0.15, 0.15))
                    if ward.risk_level == "red":
                        prob = min(0.95, prob + 0.1)
                    pred = Prediction(
                        id=str(uuid.uuid4()),
                        ward_id=ward.id,
                        category=ComplaintCategory(cat),
                        prediction_date=datetime.now() + timedelta(days=days_ahead),
                        probability=round(prob, 2),
                        predicted_severity="high" if prob > 0.7 else "medium",
                        confidence_score=round(random.uniform(0.72, 0.94), 2),
                        predicted_complaint_count=random.randint(5, 35),
                        trend_direction=random.choice(["increasing", "increasing", "stable"]),
                        key_factors=[
                            "Historical complaint pattern", 
                            "Seasonal trend (monsoon proximity)",
                            "Infrastructure age (15+ years)",
                            "Population density"
                        ],
                        recommended_actions=[
                            f"Deploy maintenance team to {ward.name} within 48 hours",
                            "Pre-position repair equipment at nearest depot",
                            "Issue preventive advisory to ward residents",
                            f"Coordinate with {cat.upper()} department for emergency response",
                        ],
                    )
                    db.add(pred)

        await db.flush()
        print("  Created predictions for top 20 wards")

        # ─── 6. Root Cause Chains (CivicDNA) ─────────────────────────────
        print("Seeding root cause chains (CivicDNA)...")
        root_causes = [
            {
                "title": "Underground Pipe Burst — East Delhi Cascade",
                "root_cause": "Aging cast iron water main (installed 1987) has ruptured beneath Laxmi Nagar main road, causing pressure drop, road subsidence, and secondary electrical failures in the vicinity.",
                "affected_categories": ["water", "roads", "electricity"],
                "evidence_chain": [
                    {"step": 1, "event": "Water pressure drop complaints start", "ward": "Laxmi Nagar", "confidence": 0.91},
                    {"step": 2, "event": "Road surface depression detected near Vikas Marg", "ward": "Laxmi Nagar", "confidence": 0.87},
                    {"step": 3, "event": "Electricity feeder cable submerged in water", "ward": "Krishna Nagar", "confidence": 0.83},
                    {"step": 4, "event": "Power outage affects transformer", "ward": "Krishna Nagar", "confidence": 0.79},
                ],
                "recommended_intervention": "Emergency excavation at coordinates (28.6317, 77.2777) to locate and repair ruptured water main. Estimated crew: 12 workers, timeline: 72 hours.",
            },
            {
                "title": "Storm Drain Blockage — Shahdara Flooding Risk",
                "root_cause": "Primary storm drain running through Shahdara has 78% blockage due to solid waste accumulation and illegal construction encroachment, creating severe flood risk before monsoon.",
                "affected_categories": ["drainage", "sanitation", "roads"],
                "evidence_chain": [
                    {"step": 1, "event": "Sanitation complaints cluster near drain entry points", "ward": "Shahdara", "confidence": 0.94},
                    {"step": 2, "event": "Drainage overflow during light rainfall", "ward": "Shahdara", "confidence": 0.89},
                    {"step": 3, "event": "Road surface damage from waterlogging", "ward": "Seemapuri", "confidence": 0.76},
                ],
                "recommended_intervention": "Immediate mechanical drain cleaning + illegal encroachment removal. Estimated 3-day operation involving DJB and MCD coordination.",
            },
            {
                "title": "Unauthorized Construction — Rohini Traffic Crisis",
                "root_cause": "Illegal multi-story construction in Rohini Sector 8 has resulted in road encroachment, parking displacement, and blockage of pedestrian infrastructure, creating compounding daily traffic gridlock.",
                "affected_categories": ["traffic", "roads", "public_safety"],
                "evidence_chain": [
                    {"step": 1, "event": "Traffic signal timing complaints increase", "ward": "Rohini Sector 8", "confidence": 0.88},
                    {"step": 2, "event": "Road width effectively reduced by 40%", "ward": "Rohini Sector 8", "confidence": 0.92},
                    {"step": 3, "event": "Pedestrian accident reports increase", "ward": "Pitampura", "confidence": 0.71},
                ],
                "recommended_intervention": "Immediate sealing of unauthorized construction. PWD road audit + traffic re-engineering for the affected corridor.",
            },
        ]

        for rc_data in root_causes:
            rc = RootCauseChain(
                id=str(uuid.uuid4()),
                title=rc_data["title"],
                root_cause=rc_data["root_cause"],
                affected_categories=rc_data["affected_categories"],
                complaint_ids=[],
                ward_ids=[],
                evidence_chain=rc_data["evidence_chain"],
                dependency_graph={
                    "nodes": [{"id": str(i+1), "label": step["event"], "confidence": step["confidence"]} 
                              for i, step in enumerate(rc_data["evidence_chain"])],
                    "edges": [{"from": str(i+1), "to": str(i+2)} for i in range(len(rc_data["evidence_chain"])-1)]
                },
                recommended_intervention=rc_data["recommended_intervention"],
                estimated_impact_score=round(random.uniform(65, 92), 1),
                confidence=round(random.uniform(0.78, 0.94), 2),
                status="active",
            )
            db.add(rc)

        await db.flush()
        print(f"  Created {len(root_causes)} root cause chains")

        # ─── 7. Daily Metrics (90-day history) ────────────────────────────
        print("Seeding 90 days of historical metrics...")
        for days_back in range(90, 0, -1):
            date = datetime.now() - timedelta(days=days_back)
            base = 80 + (days_back % 7) * 2  # weekly pattern
            dm = DailyMetrics(
                id=str(uuid.uuid4()),
                date=date,
                total_complaints=random.randint(40, 120),
                new_complaints=random.randint(15, 45),
                resolved_complaints=random.randint(20, 55),
                escalated_complaints=random.randint(1, 8),
                avg_resolution_hours=round(random.uniform(28, 68), 1),
                city_health_score=round(random.uniform(62, 81), 1),
                citizen_satisfaction_avg=round(random.uniform(3.1, 4.2), 2),
                category_breakdown={
                    "water": random.randint(8, 25),
                    "roads": random.randint(7, 22),
                    "electricity": random.randint(5, 18),
                    "sanitation": random.randint(6, 20),
                    "drainage": random.randint(4, 15),
                    "traffic": random.randint(3, 12),
                    "public_safety": random.randint(2, 10),
                    "others": random.randint(2, 8),
                },
            )
            db.add(dm)

        await db.commit()
        print("  Created 90 days of historical metrics")

    print("\nDELHIOS database seeding complete!")
    print("Demo accounts:")
    print("  CM Office  : cm@delhi.gov.in / demo123")
    print("  Dept Head  : head@pwd.delhi.gov.in / demo123")
    print("  Field Off  : officer1@delhi.gov.in / demo123")
    print("  Citizen    : citizen@gmail.com / demo123")


if __name__ == "__main__":
    asyncio.run(seed_database())
