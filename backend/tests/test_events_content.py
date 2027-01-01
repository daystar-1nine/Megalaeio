from __future__ import annotations

from sqlalchemy import select

from app.extensions import db
from app.models import Event

EXPECTED_SLUGS = {
    "line-follower",
    "robomaze",
    "bridge-it",
    "bgmi",
    "robosoccer",
    "civil-junkyard",
    "tech-quiz",
    "business-plan-presentation",
    "powerlifting",
    "arm-wrestling",
}


def test_seeded_events_match_poster_strictly(client, app):
    res = client.get("/api/events")
    assert res.status_code == 200
    data = res.get_json()
    slugs = {e["slug"] for e in data["events"]}
    assert slugs == EXPECTED_SLUGS
    assert len(data["events"]) == 10

    # No invented fees, prizes, venues, or open registration by default
    for ev in data["events"]:
        assert ev["registration_fee_minor"] is None
        assert ev["prize_details"] is None
        assert ev["venue"] is None
        assert ev["registration_status"] == "tba"

    # Powerlifting & Arm Wrestling stay individually manageable and grouped
    grouped = [e for e in data["events"] if e["poster_group"] == "Powerlifting & Arm Wrestling"]
    assert {e["slug"] for e in grouped} == {"powerlifting", "arm-wrestling"}


def test_no_fabricated_sponsors_gallery_schedule_or_results(client):
    assert client.get("/api/sponsors").get_json()["sponsors"] == []
    assert client.get("/api/gallery").get_json()["items"] == []
    assert client.get("/api/schedules").get_json()["entries"] == []
    assert client.get("/api/results").get_json()["results"] == []


def test_site_info_and_contacts_honesty(client):
    info = client.get("/api/site-info").get_json()
    assert info["institution"] == "St. John College of Engineering and Management, Palghar"
    assert info["start_date"] == "2027-02-26"
    assert info["end_date"] == "2027-02-27"
    assert info["start_time"] is None
    assert info["associated_event"] == "MEGAHACK 7.0"
    assert info["tracks"] == ["Software", "Hardware"]

    contacts = client.get("/api/contacts").get_json()
    assert len(contacts["student_coordinators"]) == 3
    assert len(contacts["faculty_coordinators"]) == 2
    for c in contacts["student_coordinators"] + contacts["faculty_coordinators"]:
        assert c["is_confirmed"] is False


def test_event_search_filter_and_unpublished_hidden(client, app):
    with app.app_context():
        ev = db.session.execute(select(Event).where(Event.slug == "bgmi")).scalar_one()
        ev.is_published = False
        db.session.commit()

    assert client.get("/api/events/bgmi").status_code == 404
    filtered = client.get("/api/events?q=Robo").get_json()["events"]
    assert {e["slug"] for e in filtered} == {"robomaze", "robosoccer"}
    grp = client.get("/api/events?category=powerlifting-and-arm-wrestling").get_json()["events"]
    assert {e["slug"] for e in grp} == {"powerlifting", "arm-wrestling"}
