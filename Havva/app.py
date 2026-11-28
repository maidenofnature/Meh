"""HAVVA — Beyond Form. Run with Python 3.12+ and `python app.py`."""
import json
import os
from pathlib import Path
from urllib.parse import urlparse

from flask import Flask, render_template

BASE_DIR = Path(__file__).resolve().parent


def safe_url(value):
    """Only render explicit web URLs; empty destinations stay honest placeholders."""
    if not isinstance(value, str):
        return ""
    parsed = urlparse(value)
    return value if parsed.scheme in {"https", "http"} and parsed.netloc else ""


def create_app(profile_path=None):
    app = Flask(__name__)
    app.config["PROFILE_PATH"] = Path(profile_path or BASE_DIR / "data/profile.json")
    app.jinja_env.filters["safe_url"] = safe_url

    @app.get("/")
    def index():
        # Read on each request so content edits do not require a server restart.
        with app.config["PROFILE_PATH"].open(encoding="utf-8") as source:
            profile = json.load(source)
        return render_template("index.html", profile=profile)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False)
