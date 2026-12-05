"""Comprehensive pytest suite for the zero-LLM static AI readiness audit engine."""

from __future__ import annotations

import ast
import io
import socket
from pathlib import Path
from urllib.robotparser import RobotFileParser

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from protego import Protego

from app.audit.checks import run_all_checks
from app.audit.fetcher import FetchResult, SafeFetchError, fetch_site_bundle, normalize_audit_url, validate_url_target
from app.audit.service import get_audit_service
from app.main import app


GOOD_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Acme Notes — Fast Markdown Knowledge Base</title>
  <meta name="description" content="Acme Notes helps indie founders organize product docs in plain Markdown." />
  <meta name="author" content="Ada Lovelace" />
  <link rel="canonical" href="https://acmenotes.example/" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "name": "Acme Notes",
        "url": "https://acmenotes.example/",
        "sameAs": ["https://github.com/acmenotes"]
      },
      {
        "@type": "WebSite",
        "name": "Acme Notes",
        "url": "https://acmenotes.example/"
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "What is Acme Notes?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Acme Notes is a fast local-first Markdown knowledge base for small teams."
            }
          }
        ]
      }
    ]
  }
  </script>
</head>
<body>
  <header><a href="/about">About</a> <a href="/contact">Contact</a></header>
  <main>
    <h1>Acme Notes</h1>
    <time datetime="2026-11-01">November 1, 2026</time>
    <h2>What does Acme Notes do?</h2>
    <p>Acme Notes turns plain Markdown files into a fast, searchable knowledge base for indie founders, students, and small product teams without lock-in.</p>
    <h2>How does syncing work?</h2>
    <p>Every note stays on your machine as a clean text file and syncs end-to-end encrypted across desktop and mobile devices in seconds.</p>
    <ul>
      <li>Plain Markdown storage with zero proprietary formats</li>
      <li>Fast offline search and keyboard-first navigation</li>
      <li>Built-in static publishing for public documentation</li>
    </ul>
    <p>More details and examples are available across our developer documentation, community forum, changelog, and open-source repository so anyone can inspect how data is stored and exported at any time.</p>
  </main>
</body>
</html>
"""

BAD_HTML = """<!doctype html>
<html>
<head><meta name="robots" content="noindex, nosnippet"></head>
<body><p>Coming soon.</p></body>
</html>
"""

SPA_ONLY_HTML = """<!doctype html>
<html>
<head><title>App</title></head>
<body>
  <div id="root"></div>
  <script src="/assets/bundle.js"></script>
</body>
</html>
"""

MALFORMED_HTML = """<html><head><title>Broken<script type="application/ld+json">{bad json}</script></head><body><h1>Broken Site</h1><p>Short text."""


def _make_mock_transport(
    *,
    html: str = GOOD_HTML,
    robots: str = "User-agent: *\nAllow: /\n",
    robots_status: int = 200,
    llms: str = "# Acme Notes\n\n> Plain Markdown docs\n",
    llms_status: int = 200,
    sitemap_status: int = 200,
    status_code: int = 200,
    redirect_to: str | None = None,
) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if redirect_to and path == "/":
            return httpx.Response(302, headers={"Location": redirect_to})
        if path == "/robots.txt":
            return httpx.Response(robots_status, text=robots)
        if path == "/llms.txt":
            return httpx.Response(llms_status, text=llms)
        if path == "/sitemap.xml":
            return httpx.Response(sitemap_status, text="<urlset></urlset>")
        return httpx.Response(status_code, text=html, headers={"content-type": "text/html; charset=utf-8"})

    return httpx.MockTransport(handler)


def test_zero_llm_imports_in_audit_and_fixes():
    """Verify no module in app/audit or app/fixes imports any LLM provider."""
    forbidden = {"google", "genai", "openai", "anthropic", "llm_service", "litellm"}
    root = Path(__file__).resolve().parents[1]
    for folder in (root / "app" / "audit", root / "app" / "fixes"):
        for py_file in folder.rglob("*.py"):
            tree = ast.parse(py_file.read_text(encoding="utf-8"), filename=str(py_file))
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        parts = set(alias.name.lower().split("."))
                        assert not (parts & forbidden), f"Forbidden LLM import {alias.name} in {py_file}"
                elif isinstance(node, ast.ImportFrom) and node.module:
                    parts = set(node.module.lower().split("."))
                    assert not (parts & forbidden), f"Forbidden LLM import {node.module} in {py_file}"


@pytest.mark.asyncio
async def test_good_site_scores_high(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])
    fetch = await fetch_site_bundle("https://acmenotes.example/", transport=_make_mock_transport())
    analysis = await run_all_checks(fetch)
    assert analysis.score >= 90
    statuses = {c.id: c.status for c in analysis.checks}
    assert statuses["robots_ai_crawlers"] == "pass"
    assert statuses["raw_html_visibility"] == "pass"
    assert statuses["structured_data"] == "pass"
    assert statuses["pagespeed"] == "not-measured"


@pytest.mark.asyncio
async def test_bad_site_and_spa_shell_detected(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])
    bad_fetch = await fetch_site_bundle("https://bad.example/", transport=_make_mock_transport(html=BAD_HTML, llms_status=404, sitemap_status=404))
    bad_analysis = await run_all_checks(bad_fetch)
    assert bad_analysis.score <= 25
    statuses = {c.id: c.status for c in bad_analysis.checks}
    assert statuses["basics_indexability"] == "fail"
    assert statuses["structured_data"] == "fail"

    spa_fetch = await fetch_site_bundle("https://spa.example/", transport=_make_mock_transport(html=SPA_ONLY_HTML))
    spa_analysis = await run_all_checks(spa_fetch)
    spa_html_check = next(c for c in spa_analysis.checks if c.id == "raw_html_visibility")
    assert spa_html_check.status == "fail"
    assert "#root" in spa_html_check.evidence


@pytest.mark.asyncio
async def test_training_bot_block_does_not_deduct_points_but_search_bot_block_does(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])

    # Blocking GPTBot (training) only -> still passes robots_ai_crawlers
    robots_training_only = "User-agent: GPTBot\nDisallow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n"
    f1 = await fetch_site_bundle("https://ok.example/", transport=_make_mock_transport(robots=robots_training_only))
    a1 = await run_all_checks(f1)
    c1 = next(c for c in a1.checks if c.id == "robots_ai_crawlers")
    assert c1.status == "pass"
    assert "GPTBot" in c1.details["blocked_training_bots"]

    # Blocking OAI-SearchBot (search) -> fails robots_ai_crawlers
    robots_search_blocked = "User-agent: OAI-SearchBot\nDisallow: /\n"
    f2 = await fetch_site_bundle("https://blocked.example/", transport=_make_mock_transport(robots=robots_search_blocked))
    a2 = await run_all_checks(f2)
    c2 = next(c for c in a2.checks if c.id == "robots_ai_crawlers")
    assert c2.status == "fail"
    assert "OAI-SearchBot" in c2.details["blocked_search_bots"]


def test_protego_vs_urllib_robotparser_wildcard_difference():
    """Demonstrate why Protego is used over stdlib urllib.robotparser for Google-spec wildcards."""
    robots_txt = (
        "User-agent: OAI-SearchBot\n"
        "Disallow: /private/*\n"
        "Allow: /private/public-*.html$\n"
    )
    protego_rp = Protego.parse(robots_txt)
    assert protego_rp.can_fetch("/private/secret.html", "OAI-SearchBot") is False
    assert protego_rp.can_fetch("/private/public-guide.html", "OAI-SearchBot") is True

    # Stdlib RobotFileParser does not support '*' wildcards (treats '*' literally and allows /private/secret.html)
    stdlib_rp = RobotFileParser()
    stdlib_rp.parse(robots_txt.splitlines())
    assert stdlib_rp.can_fetch("OAI-SearchBot", "/private/secret.html") is True


@pytest.mark.asyncio
async def test_malformed_html_handled_gracefully(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])
    fetch = await fetch_site_bundle("https://broken.example/", transport=_make_mock_transport(html=MALFORMED_HTML))
    analysis = await run_all_checks(fetch)
    assert 0 <= analysis.score <= 100


@pytest.mark.asyncio
async def test_ssrf_blocks_private_ips_schemes_redirects_and_dns_rebinding(monkeypatch):
    # Private IP & localhost & non-http schemes
    for bad in (
        "http://127.0.0.1/",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/",
        "http://[::1]/",
        "http://localhost:8000/",
        "file:///etc/passwd",
        "ftp://example.com/file",
    ):
        with pytest.raises(SafeFetchError):
            validate_url_target(bad)

    # Redirect hop to private IP
    monkeypatch.setattr(
        "app.audit.fetcher.socket.getaddrinfo",
        lambda host, *a, **kw: [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 0))],
    )
    redirect_transport = _make_mock_transport(redirect_to="http://169.254.169.254/latest/meta-data/")
    with pytest.raises(SafeFetchError) as exc_info:
        await fetch_site_bundle("https://public.example/", transport=redirect_transport)
    assert exc_info.value.code == "SSRF_BLOCKED"

    # DNS rebinding simulation: 1st call returns public IP, 2nd call returns private IP
    calls = {"n": 0}

    def fake_getaddrinfo(host, *args, **kwargs):
        calls["n"] += 1
        ip = "93.184.216.34" if calls["n"] == 1 else "127.0.0.1"
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, 0))]

    monkeypatch.setattr("app.audit.fetcher.socket.getaddrinfo", fake_getaddrinfo)
    assert validate_url_target("https://rebind.example/")[1] == ["93.184.216.34"]
    with pytest.raises(SafeFetchError):
        validate_url_target("https://rebind.example/")


@pytest.mark.asyncio
async def test_oversized_response_rejected(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])
    huge_html = "<html><body>" + ("A" * 2_200_000) + "</body></html>"
    with pytest.raises(SafeFetchError) as exc_info:
        await fetch_site_bundle("https://huge.example/", transport=_make_mock_transport(html=huge_html))
    assert exc_info.value.code == "RESPONSE_TOO_LARGE"


@pytest.mark.asyncio
async def test_paste_html_fallback_works(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda host: ["93.184.216.34"])
    fetch = await fetch_site_bundle("https://blocked-by-waf.example/", html_override=GOOD_HTML)
    analysis = await run_all_checks(fetch)
    assert analysis.score >= 70
    assert fetch.status_code == 200


def test_api_audit_lifecycle_cache_share_card_and_delete(monkeypatch):
    service = get_audit_service()
    service.clear()

    async def fake_fetch(raw_url: str, html_override=None, transport=None):
        return FetchResult(
            requested_url=raw_url,
            normalized_url=normalize_audit_url(raw_url),
            final_url=normalize_audit_url(raw_url),
            status_code=200,
            headers={"content-type": "text/html"},
            html=html_override or GOOD_HTML,
            redirect_chain=[],
            robots_txt="User-agent: *\nAllow: /\n",
            robots_status=200,
            llms_txt="# Acme Notes\n> Docs\n",
            llms_status=200,
            sitemap_present=True,
        )

    monkeypatch.setattr("app.audit.service.fetch_site_bundle", fake_fetch)

    client = TestClient(app)

    # Honeypot rejection
    hp_resp = client.post("/api/audit", json={"url": "https://acmenotes.example", "hp_field": "spam"})
    assert hp_resp.status_code == 400

    # First audit
    r1 = client.post("/api/audit", json={"url": "acmenotes.example"})
    assert r1.status_code == 200
    data1 = r1.json()
    audit_id = data1["id"]
    assert data1["cached"] is False
    assert data1["score"] >= 90

    # Cached second audit
    r2 = client.post("/api/audit", json={"url": "https://acmenotes.example/"})
    assert r2.status_code == 200
    assert r2.json()["id"] == audit_id
    assert r2.json()["cached"] is True

    # Share card PNG dimensions
    card_resp = client.get(f"/api/audit/{audit_id}/card.png")
    assert card_resp.status_code == 200
    assert card_resp.headers["content-type"] == "image/png"
    img = Image.open(io.BytesIO(card_resp.content))
    assert img.size == (1200, 630)

    # History endpoint
    hist_resp = client.get("/api/audit/history")
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()["items"]) == 1

    # Delete my result
    del_resp = client.delete(f"/api/audit/{audit_id}")
    assert del_resp.status_code == 200
    assert client.get(f"/api/audit/{audit_id}").status_code == 404
