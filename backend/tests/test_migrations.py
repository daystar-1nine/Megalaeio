from __future__ import annotations

from pathlib import Path

from alembic import command
from alembic.config import Config

from app import create_app
from app.extensions import db
from app.models import Event
from app.seeds import seed_all


def test_alembic_clean_upgrade_seed_downgrade_and_reupgrade(tmp_path: Path):
    db_path = tmp_path / "migration_test.db"
    url = f"sqlite:///{db_path.as_posix()}"

    backend_dir = Path(__file__).resolve().parent.parent
    cfg = Config(str(backend_dir / "alembic.ini"))
    cfg.set_main_option("script_location", str(backend_dir / "migrations"))
    cfg.set_main_option("sqlalchemy.url", url)

    command.upgrade(cfg, "head")

    app = create_app("testing", config_overrides={"SQLALCHEMY_DATABASE_URI": url})
    with app.app_context():
        c1 = seed_all()
        assert c1["events"] == 10
        c2 = seed_all()
        assert c2["events"] == 0
        assert db.session.query(Event).count() == 10
        db.session.remove()

    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
