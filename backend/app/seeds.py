from __future__ import annotations

from sqlalchemy import select

from app.extensions import db
from app.models import (
    CoordinatorContact,
    Event,
    EventCategory,
    FAQItem,
    Permission,
    Role,
    RolePermission,
    SiteSetting,
)

ROLE_PERMISSIONS: dict[str, list[str]] = {
    "participant": [],
    "coordinator": [
        "events:read_assigned",
        "events:edit_assigned",
        "registrations:read_assigned",
        "teams:read_assigned",
        "schedules:read",
        "announcements:read",
        "results:edit_assigned",
    ],
    "check_in_staff": [
        "tickets:verify",
        "check_in:perform",
        "registrations:lookup_checkin",
        "check_in:read_report",
    ],
    "admin": [
        "admin:dashboard",
        "events:manage",
        "events:read_assigned",
        "events:edit_assigned",
        "registrations:manage",
        "registrations:read_assigned",
        "registrations:export",
        "teams:manage",
        "teams:read_assigned",
        "payments:manage",
        "tickets:manage",
        "tickets:verify",
        "check_in:perform",
        "check_in:read_report",
        "registrations:lookup_checkin",
        "schedules:manage",
        "schedules:read",
        "announcements:manage",
        "announcements:read",
        "results:manage",
        "results:edit_assigned",
        "content:manage",
        "audit:read",
        "users:manage",
        "settings:manage",
    ],
}

ROLE_DESCRIPTIONS = {
    "participant": "Registered or prospective participant with access to their own submissions.",
    "coordinator": "Event coordinator scoped strictly to assigned competitions.",
    "check_in_staff": "Authorized venue staff limited to ticket verification and check-in.",
    "admin": "Full organizer administrator for MEGALEIO 2027.",
}

# Only the 10 competition names listed on the supplied poster.
# All unconfirmed event details remain None / TBA until confirmed by organizers.
POSTER_EVENTS = [
    {
        "name": "Line Follower",
        "slug": "line-follower",
        "visual_key": "line-follower",
        "accent_color": "blue",
        "poster_group": None,
        "display_order": 1,
    },
    {
        "name": "Robomaze",
        "slug": "robomaze",
        "visual_key": "robomaze",
        "accent_color": "red",
        "poster_group": None,
        "display_order": 2,
    },
    {
        "name": "Bridge It",
        "slug": "bridge-it",
        "visual_key": "bridge-it",
        "accent_color": "yellow",
        "poster_group": None,
        "display_order": 3,
    },
    {
        "name": "BGMI",
        "slug": "bgmi",
        "visual_key": "bgmi",
        "accent_color": "red",
        "poster_group": None,
        "display_order": 4,
    },
    {
        "name": "Robosoccer",
        "slug": "robosoccer",
        "visual_key": "robosoccer",
        "accent_color": "blue",
        "poster_group": None,
        "display_order": 5,
    },
    {
        "name": "Civil Junkyard",
        "slug": "civil-junkyard",
        "visual_key": "civil-junkyard",
        "accent_color": "yellow",
        "poster_group": None,
        "display_order": 6,
    },
    {
        "name": "Tech Quiz",
        "slug": "tech-quiz",
        "visual_key": "tech-quiz",
        "accent_color": "blue",
        "poster_group": None,
        "display_order": 7,
    },
    {
        "name": "Business Plan Presentation",
        "slug": "business-plan-presentation",
        "visual_key": "business-plan",
        "accent_color": "yellow",
        "poster_group": None,
        "display_order": 8,
    },
    {
        "name": "Powerlifting",
        "slug": "powerlifting",
        "visual_key": "powerlifting",
        "accent_color": "red",
        "poster_group": "Powerlifting & Arm Wrestling",
        "display_order": 9,
    },
    {
        "name": "Arm Wrestling",
        "slug": "arm-wrestling",
        "visual_key": "arm-wrestling",
        "accent_color": "red",
        "poster_group": "Powerlifting & Arm Wrestling",
        "display_order": 10,
    },
]

# Source-provided contacts from the supplied poster; flagged pending institutional confirmation.
POSTER_COORDINATORS = [
    ("Sharvil Patil", "7058721858", "student", 1),
    ("Aleena Joji", "9137723218", "student", 2),
    ("Meet Rao", "9325473165", "student", 3),
    ("Mr. Swapnil Malipatil", "8147334657", "faculty", 1),
    ("Mrs. Vishakha Rane", "970371605", "faculty", 2),
]

INITIAL_FAQS = [
    (
        "When and where is MEGALEIO 2027 taking place?",
        "MEGALEIO 2027 is scheduled for 26–27 February 2027 and is associated with St. John College of Engineering and Management, Palghar. Exact event start times and individual competition venues will be announced once confirmed.",
        1,
    ),
    (
        "What is MEGAHACK 7.0?",
        "MEGAHACK 7.0 is the associated event title displayed on the official event poster with Software and Hardware tracks. Further format details, rules, and schedules are to be announced.",
        2,
    ),
    (
        "How do I register for a competition?",
        "Once organizers confirm rules and open registration for an event, signed-in participants can submit individual or team entries directly through the Registration page and receive a unique registration reference code.",
        3,
    ),
    (
        "What are the registration fees, prize amounts, and team-size limits?",
        "Registration fees, prize pool amounts, eligibility criteria, and team-size limits are to be announced. They will be published on each individual event page once officially confirmed.",
        4,
    ),
    (
        "Are accommodation, food, or certificates provided?",
        "Accommodation, food arrangements, certificate policies, and refund policies have not yet been announced. Official details will be posted here after institutional confirmation.",
        5,
    ),
    (
        "Why do some pages say 'Details to be announced'?",
        "To keep information accurate, MEGALEIO 2027 publishes only verified organizer details. Unconfirmed fields remain clearly labeled as 'Details to be announced' until approved.",
        6,
    ),
]


def seed_all() -> dict[str, int]:
    """Idempotent seed for roles, permissions, 10 poster competitions, poster contacts,
    factual FAQs, and default site settings. Contains zero fabricated fees, sponsors,
    registrations, statistics, or default admin credentials.
    """
    counts = {"roles": 0, "permissions": 0, "events": 0, "contacts": 0, "faqs": 0}

    # 1. Permissions
    perm_map: dict[str, Permission] = {}
    all_codes = sorted({code for codes in ROLE_PERMISSIONS.values() for code in codes})
    for code in all_codes:
        perm = db.session.execute(select(Permission).where(Permission.code == code)).scalar_one_or_none()
        if perm is None:
            perm = Permission(code=code, description=code.replace(":", " ").capitalize())
            db.session.add(perm)
            db.session.flush()
            counts["permissions"] += 1
        perm_map[code] = perm

    # 2. Roles & links
    for role_name, codes in ROLE_PERMISSIONS.items():
        role = db.session.execute(select(Role).where(Role.name == role_name)).scalar_one_or_none()
        if role is None:
            role = Role(name=role_name, description=ROLE_DESCRIPTIONS.get(role_name))
            db.session.add(role)
            db.session.flush()
            counts["roles"] += 1
        existing_perm_ids = set(
            db.session.execute(
                select(RolePermission.permission_id).where(RolePermission.role_id == role.id)
            ).scalars().all()
        )
        for code in codes:
            pid = perm_map[code].id
            if pid not in existing_perm_ids:
                db.session.add(RolePermission(role_id=role.id, permission_id=pid))

    # 3. Single poster-preserved group category for Powerlifting & Arm Wrestling
    strength_cat = db.session.execute(
        select(EventCategory).where(EventCategory.slug == "powerlifting-and-arm-wrestling")
    ).scalar_one_or_none()
    if strength_cat is None:
        strength_cat = EventCategory(
            name="Powerlifting & Arm Wrestling",
            slug="powerlifting-and-arm-wrestling",
            description="Grouped on the supplied poster while remaining individually manageable events.",
            is_poster_group=True,
            display_order=1,
            is_active=True,
        )
        db.session.add(strength_cat)
        db.session.flush()

    # 4. Ten poster-listed competitions ONLY
    for ev_data in POSTER_EVENTS:
        exists = db.session.execute(
            select(Event).where(Event.slug == ev_data["slug"])
        ).scalar_one_or_none()
        if exists is None:
            db.session.add(
                Event(
                    name=ev_data["name"],
                    slug=ev_data["slug"],
                    poster_group=ev_data["poster_group"],
                    category_id=strength_cat.id if ev_data["poster_group"] else None,
                    short_summary="Competition listed for MEGALEIO 2027. Detailed rules, eligibility, fees, and timings are to be announced.",
                    participation_mode="unconfirmed",
                    registration_status="tba",
                    is_published=True,
                    requires_payment=False,
                    visual_key=ev_data["visual_key"],
                    accent_color=ev_data["accent_color"],
                    display_order=ev_data["display_order"],
                )
            )
            counts["events"] += 1

    # 5. Poster coordinator contacts (flagged pending institutional confirmation)
    for full_name, phone, role_type, order in POSTER_COORDINATORS:
        exists = db.session.execute(
            select(CoordinatorContact).where(
                CoordinatorContact.full_name == full_name,
                CoordinatorContact.phone == phone,
            )
        ).scalar_one_or_none()
        if exists is None:
            db.session.add(
                CoordinatorContact(
                    full_name=full_name,
                    phone=phone,
                    role_type=role_type,
                    is_confirmed=False,
                    source_note="Supplied poster detail — pending institutional confirmation before production launch.",
                    display_order=order,
                    is_public=True,
                )
            )
            counts["contacts"] += 1

    # 6. Factual FAQs
    for question, answer, order in INITIAL_FAQS:
        exists = db.session.execute(
            select(FAQItem).where(FAQItem.question == question)
        ).scalar_one_or_none()
        if exists is None:
            db.session.add(
                FAQItem(
                    question=question,
                    answer=answer,
                    display_order=order,
                    is_published=True,
                )
            )
            counts["faqs"] += 1

    # 7. Site settings
    defaults = {
        "registration_banner": {
            "enabled": True,
            "message": "Competition details, rules, fees, and schedules are being finalized and will be announced once approved.",
        },
        "terms_approved": {"approved": False},
        "official_email": {"value": None},
        "social_links": {"links": []},
        "venue_directions": {"value": None, "city": "Palghar"},
    }
    for key, val in defaults.items():
        if db.session.get(SiteSetting, key) is None:
            db.session.add(SiteSetting(key=key, value=val, description=f"Default setting for {key}"))

    db.session.commit()
    return counts
