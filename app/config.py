import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DATABASE_URL = os.getenv("ANCHORVERSE_DB", str(DATA_DIR / "anchorverse.db"))
