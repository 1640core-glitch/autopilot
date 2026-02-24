import json
from pathlib import Path

from dotenv import load_dotenv
import os

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow

BASE_DIR = Path(__file__).parent
ENV_PATH = BASE_DIR / ".env"
TOKENS_DIR = BASE_DIR / "tokens"

load_dotenv(ENV_PATH)


def get_credentials(scopes: list[str], account: str = "default") -> Credentials:
    token_dir = TOKENS_DIR / account
    token_dir.mkdir(parents=True, exist_ok=True)
    token_path = token_dir / "token.json"

    creds = None

    if token_path.exists():
        with open(token_path, "r") as f:
            token_data = json.load(f)
        existing_scopes = set(token_data.get("scopes", []))
        required_scopes = set(scopes)
        if existing_scopes != required_scopes:
            token_path.unlink()
        else:
            creds = Credentials.from_authorized_user_file(str(token_path), scopes)

    if creds and creds.valid:
        return creds

    if creds and creds.expired and creds.refresh_token:
        creds.refresh(Request())
        token_path.write_text(creds.to_json())
        return creds

    client_id = os.environ["GOOGLE_CLIENT_ID"]
    client_secret = os.environ["GOOGLE_CLIENT_SECRET"]

    client_config = {
        "installed": {
            "client_id": client_id,
            "client_secret": client_secret,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": ["http://localhost"],
        }
    }

    flow = InstalledAppFlow.from_client_config(client_config, scopes)
    creds = flow.run_local_server(port=0)
    token_path.write_text(creds.to_json())
    return creds
