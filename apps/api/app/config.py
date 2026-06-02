from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:postgres@db:5432/postgres"
    REDIS_URL: str = "redis://redis:6379/0"
    PROJECT_NAME: str = "SoClean Agentic AI Content System"

    class Config:
        env_file = ".env"

settings = Settings()
