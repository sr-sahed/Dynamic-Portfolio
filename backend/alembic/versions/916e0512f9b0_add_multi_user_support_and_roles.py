"""add_multi_user_support_and_roles

Revision ID: 916e0512f9b0
Revises: a954523547a2
Create Date: 2026-10-18 13:38:53.961575

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '916e0512f9b0'
down_revision: Union[str, Sequence[str], None] = 'a954523547a2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Indexes
    op.create_index(op.f('ix_blog_posts_id'), 'blog_posts', ['id'], unique=False, if_not_exists=True)
    op.create_index(op.f('ix_contact_messages_id'), 'contact_messages', ['id'], unique=False, if_not_exists=True)
    op.create_index(op.f('ix_services_id'), 'services', ['id'], unique=False, if_not_exists=True)
    op.create_index(op.f('ix_startup_showcases_id'), 'startup_showcases', ['id'], unique=False, if_not_exists=True)

    # Portfolios columns
    op.add_column('portfolios', sa.Column('custom_domain', sa.String(length=255), nullable=True))
    op.add_column('portfolios', sa.Column('is_suspended', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.create_unique_constraint('uq_portfolios_custom_domain', 'portfolios', ['custom_domain'])

    # Users columns
    op.add_column('users', sa.Column('role', sa.String(length=50), server_default='portfolio_owner', nullable=False))
    op.add_column('users', sa.Column('token_version', sa.Integer(), server_default='1', nullable=False))
    op.add_column('users', sa.Column('last_login_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('users', sa.Column('created_by_id', sa.UUID(), nullable=True))
    op.create_foreign_key('fk_users_created_by_id', 'users', 'users', ['created_by_id'], ['id'], ondelete='SET NULL')

    # Backfill existing superusers to role = 'superadmin'
    op.execute("UPDATE users SET role = 'superadmin' WHERE is_superuser = true;")


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('fk_users_created_by_id', 'users', type_='foreignkey')
    op.drop_column('users', 'created_by_id')
    op.drop_column('users', 'last_login_at')
    op.drop_column('users', 'token_version')
    op.drop_column('users', 'role')
    op.drop_constraint('uq_portfolios_custom_domain', 'portfolios', type_='unique')
    op.drop_column('portfolios', 'is_suspended')
    op.drop_column('portfolios', 'custom_domain')
    op.drop_index(op.f('ix_startup_showcases_id'), table_name='startup_showcases')
    op.drop_index(op.f('ix_services_id'), table_name='services')
    op.drop_index(op.f('ix_contact_messages_id'), table_name='contact_messages')
    op.drop_index(op.f('ix_blog_posts_id'), table_name='blog_posts')

