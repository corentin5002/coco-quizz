from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    # Folder where Directus stores uploaded files, mounted read-only in this service.
    media_dir: Path = Path("/media")


settings = Settings()
