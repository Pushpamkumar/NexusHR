import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    
    # API credentials for Free LLM / Embeddings
    GEMINI_API_KEY: str = "mock-gemini-key"
    HUGGINGFACE_API_KEY: str = "mock-huggingface-key"
    
    # Chroma configurations
    CHROMA_PERSIST_DIR: str = "data/chroma"

    class Config:
        env_file = ".env"
        env_file_encoding = 'utf-8'
        extra = "ignore"

settings = Settings() # Reload config
