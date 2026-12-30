"""Initial schema for the election check post system.

The schema is declared once in the SQLAlchemy models, so this revision builds it
from that metadata instead of duplicating every column by hand. PostGIS must be
enabled first: database/init.sql runs it when the container is created.

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-29
"""
from alembic import op

from app.database.session import Base
from app.models import models  # noqa: F401  (registers every table)

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    bind.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS postgis")
    Base.metadata.create_all(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
