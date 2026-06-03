from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:postgres@db:5432/postgres"
    REDIS_URL: str = "redis://redis:6379/0"
    PROJECT_NAME: str = "SoClean Agentic AI Content System"
    N8N_WEBHOOK_URL: str = ""
    N8N_WEBHOOK_SECRET: str = ""

    class Config:
        env_file = ".env"

settings = Settings()
