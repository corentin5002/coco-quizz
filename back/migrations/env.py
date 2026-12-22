from logging.config import fileConfig

from alembic import context

from app.database import engine
from app.models import Base

if context.config.config_file_name:
    fileConfig(context.config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def include_name(name: str | None, type_: str, _parent_names: dict) -> bool:
    """Directus keeps its own tables in this database: autogenerate must not drop them."""
    return type_ != "table" or name in target_metadata.tables


def include_object(item, _name: str | None, type_: str, _reflected: bool, _compare_to) -> bool:
    """Same for the foreign keys Directus adds from our tables to its own (uploaded files)."""
    return type_ != "foreign_key_constraint" or not any(
        element.target_fullname.startswith("directus_") for element in item.elements
    )


with engine.connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        include_name=include_name,
        include_object=include_object,
    )
    with context.begin_transaction():
        context.run_migrations()
