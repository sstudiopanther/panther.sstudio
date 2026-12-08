from __future__ import annotations

import asyncio
import html
import logging
import os
import re
import sqlite3
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager, closing
from datetime import datetime
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, field_validator

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
ADMIN_ID = os.getenv("TELEGRAM_ADMIN_ID", "").strip()
ALLOWED_ORIGINS = [
    o.strip().rstrip("/") for o in os.getenv("FRONTEND_URL", "").split(",") if o.strip()
]
DB_PATH = Path(os.getenv("DATABASE_PATH") or BASE_DIR / "inquiries.db")
TELEGRAM_API_BASE = os.getenv("TELEGRAM_API_BASE", "https://api.telegram.org").rstrip("/")
TRUST_PROXY = os.getenv("TRUST_PROXY", "").strip().lower() in {"1", "true", "yes"}
LOCAL_TZ = ZoneInfo("Europe/Chisinau")

SUCCESS_MESSAGE = "Solicitarea a fost trimisă cu succes! Te vom contacta în curând."
DELIVERY_ERROR = "Nu am putut trimite solicitarea acum. Te rugăm să încerci din nou."

IP_LIMITS = [(5, 10 * 60), (20, 24 * 3600)]
GLOBAL_LIMIT = (100, 3600)
MAX_BODY_BYTES = 16 * 1024

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("panther")
logging.getLogger("httpx").setLevel(logging.WARNING)   # httpx would log the URL containing the token
logging.getLogger("httpcore").setLevel(logging.WARNING)


class ApiError(Exception):
    def __init__(self, status: int, message: str, headers: dict | None = None):
        self.status, self.message, self.headers = status, message, headers or {}


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as con, con:
        con.execute("PRAGMA journal_mode=WAL")
        con.execute(
            """CREATE TABLE IF NOT EXISTS inquiries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                name TEXT NOT NULL,
                business TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                project TEXT NOT NULL,
                message TEXT NOT NULL,
                telegram_message_id INTEGER
            )"""
        )


def save_inquiry(data: "Inquiry", created_at: str, telegram_message_id: int) -> None:
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as con, con:
        con.execute(
            """INSERT INTO inquiries
               (created_at, name, business, email, phone, project, message, telegram_message_id)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (created_at, data.name, data.business, str(data.email), data.phone,
             data.project, data.message, telegram_message_id),
        )


ProjectType = Literal["Website", "Web Design", "Web Development", "Bot Telegram", "Altceva"]
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_PHONE = re.compile(r"^\+?[0-9\s().-]{6,20}$")

FIELD_ERRORS = {
    "name": "Introdu numele tău (minimum 2 caractere).",
    "business": "Numele afacerii este prea lung (maximum 80 de caractere).",
    "email": "Introdu o adresă de e-mail validă.",
    "phone": "Introdu un număr de telefon valid.",
    "project": "Alege tipul proiectului.",
    "message": "Scrie un mesaj (minimum 10 caractere).",
}


class Inquiry(BaseModel):
    name: str
    business: str = ""
    email: EmailStr
    phone: str
    project: ProjectType
    message: str
    website: str = ""  # honeypot

    @field_validator("name", "business", "email", "phone", "project", "message", "website",
                     mode="before")
    @classmethod
    def _clean(cls, v):
        if not isinstance(v, str):
            raise ValueError("invalid")
        return _CONTROL.sub("", v).strip()

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        if not 2 <= len(v) <= 80:
            raise ValueError("invalid")
        return v

    @field_validator("business")
    @classmethod
    def _business(cls, v: str) -> str:
        if len(v) > 80:
            raise ValueError("invalid")
        return v

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: str) -> str:
        if not _PHONE.match(v) or sum(c.isdigit() for c in v) < 6:
            raise ValueError("invalid")
        return v

    @field_validator("message")
    @classmethod
    def _message(cls, v: str) -> str:
        if not 10 <= len(v) <= 1500:
            raise ValueError("invalid")
        return v


class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._last_cleanup = time.monotonic()

    def check(self, key: str, rules: list[tuple[int, int]]) -> int:
        now = time.monotonic()
        if now - self._last_cleanup > 3600:
            self._cleanup(now)
        hits = self._hits[key]
        longest = max(w for _, w in rules)
        while hits and now - hits[0] > longest:
            hits.popleft()
        for limit, window in rules:
            recent = [t for t in hits if now - t <= window]
            if len(recent) >= limit:
                return max(1, int(window - (now - recent[0])) + 1)
        hits.append(now)
        return 0

    def _cleanup(self, now: float) -> None:
        for k in [k for k, v in self._hits.items() if not v or now - v[-1] > 24 * 3600]:
            del self._hits[k]
        self._last_cleanup = now


limiter = RateLimiter()


def client_ip(request: Request) -> str:
    if TRUST_PROXY:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"


async def guard(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin and origin.rstrip("/") not in ALLOWED_ORIGINS:
        raise ApiError(403, "Cerere respinsă.")
    wait = limiter.check("global", [GLOBAL_LIMIT]) or limiter.check(f"ip:{client_ip(request)}", IP_LIMITS)
    if wait:
        raise ApiError(429, "Ai trimis prea multe cereri. Încearcă din nou peste câteva minute.",
                       {"Retry-After": str(wait)})


def build_telegram_text(d: Inquiry, now: datetime) -> str:
    e = html.escape
    return (
        "🔔 <b>CERERE NOUĂ — PANTHER.SSTUDIO</b>\n\n"
        f"👤 Nume: {e(d.name)}\n"
        f"🏢 Afacere: {e(d.business) if d.business else '—'}\n"
        f"📧 E-mail: {e(str(d.email))}\n"
        f"📱 Telefon: {e(d.phone)}\n"
        f"💻 Tipul proiectului: {e(d.project)}\n"
        f"📝 Mesaj:\n{e(d.message)}\n\n"
        f"🕒 Data: {now:%d.%m.%Y %H:%M}"
    )


async def send_to_telegram(client: httpx.AsyncClient, text: str) -> int:
    url = f"{TELEGRAM_API_BASE}/bot{BOT_TOKEN}/sendMessage"
    payload = {"chat_id": ADMIN_ID, "text": text, "parse_mode": "HTML",
               "disable_web_page_preview": True}
    try:
        resp = await client.post(url, json=payload)
    except httpx.HTTPError as exc:
        log.error("Telegram: cerere eșuată (%s)", type(exc).__name__)
        raise ApiError(502, DELIVERY_ERROR)
    try:
        body = resp.json()
    except ValueError:
        body = {}
    message_id = (body.get("result") or {}).get("message_id") if isinstance(body, dict) else None
    if resp.status_code == 200 and body.get("ok") is True and isinstance(message_id, int):
        return message_id
    log.error("Telegram a respins cererea: status=%s error_code=%s description=%s",
              resp.status_code, body.get("error_code"), body.get("description"))
    raise ApiError(502, DELIVERY_ERROR)


@asynccontextmanager
async def lifespan(app: FastAPI):
    missing = [n for n, v in [("TELEGRAM_BOT_TOKEN", BOT_TOKEN), ("TELEGRAM_ADMIN_ID", ADMIN_ID),
                              ("FRONTEND_URL", ALLOWED_ORIGINS)] if not v]
    if missing:
        raise RuntimeError(f"Lipsesc variabile de mediu: {', '.join(missing)} (vezi .env.example)")
    if "*" in ALLOWED_ORIGINS:
        raise RuntimeError("FRONTEND_URL nu poate fi '*'. Pune adresa exactă a site-ului.")
    init_db()
    async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=15.0)) as client:
        app.state.http = client
        yield


app = FastAPI(title="Panther.Sstudio API", lifespan=lifespan,
              docs_url=None, redoc_url=None, openapi_url=None)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["Content-Type"],
    allow_credentials=False,
    max_age=600,
)


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    length = request.headers.get("content-length")
    if length and length.isdigit() and int(length) > MAX_BODY_BYTES:
        return JSONResponse({"ok": False, "message": "Cerere prea mare."}, status_code=413)
    return await call_next(request)


@app.exception_handler(ApiError)
async def api_error_handler(_: Request, exc: ApiError):
    return JSONResponse({"ok": False, "message": exc.message}, status_code=exc.status,
                        headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError):
    errors: dict[str, str] = {}
    for err in exc.errors():
        loc = [p for p in err.get("loc", ()) if p != "body"]
        field = str(loc[0]) if loc else ""
        if field in FIELD_ERRORS:
            errors.setdefault(field, FIELD_ERRORS[field])
    return JSONResponse(
        {"ok": False, "message": "Verifică datele introduse.", "errors": errors}, status_code=422)


@app.exception_handler(Exception)
async def unexpected_error_handler(_: Request, exc: Exception):
    log.error("Eroare neașteptată: %s", type(exc).__name__)
    return JSONResponse({"ok": False, "message": DELIVERY_ERROR}, status_code=500)


@app.get("/api/health")
async def health():
    return {"ok": True}


@app.post("/api/contact")
async def contact(data: Inquiry, request: Request, _: None = Depends(guard)):
    if data.website:
        return {"ok": True, "message": SUCCESS_MESSAGE}

    now = datetime.now(LOCAL_TZ)
    message_id = await send_to_telegram(request.app.state.http, build_telegram_text(data, now))

    try:
        await asyncio.to_thread(save_inquiry, data, now.isoformat(timespec="seconds"), message_id)
    except Exception as exc:
        log.error("Salvarea în SQLite a eșuat după livrarea Telegram (%s)", type(exc).__name__)

    return {"ok": True, "message": SUCCESS_MESSAGE}