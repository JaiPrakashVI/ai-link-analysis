"""Hardened SSRF-safe HTTP fetcher for static AI Readiness Audits."""

from dataclasses import dataclass, field
import ipaddress
import socket
from typing import Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlsplit, urlunsplit, parse_qsl, urlencode
import httpx
from protego import Protego

USER_AGENT = "CitelineAuditBot/1.0 (+https://citeline.app/bot)"
MAX_REDIRECTS = 5
REQUEST_TIMEOUT_SECONDS = 10.0
MAX_RESPONSE_BYTES = 2 * 1024 * 1024  # ~2 MB cap for Render 512MB free tier
ALLOWED_PORTS = {None, 80, 443}
TRACKING_PARAMS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "fbclid", "gclid", "mc_cid", "mc_eid", "ref", "source",
}


class SafeFetchError(Exception):
    """Structured error raised when a URL cannot be safely fetched."""

    def __init__(self, code: str, message: str, status_code: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


@dataclass
class FetchResult:
    requested_url: str
    normalized_url: str
    final_url: str
    status_code: int
    headers: Dict[str, str]
    html: str
    redirect_chain: List[str] = field(default_factory=list)
    robots_txt: Optional[str] = None
    robots_status: Optional[int] = None
    llms_txt: Optional[str] = None
    llms_status: Optional[int] = None
    sitemap_present: Optional[bool] = None
    blocked_by_target_robots: bool = False


def normalize_audit_url(raw_url: str) -> str:
    """Normalize URL: default https, lowercase host, strip fragment and tracking params."""
    trimmed = (raw_url or "").strip()
    if not trimmed:
        raise SafeFetchError("INVALID_URL", "Please enter a website URL.", 422)

    if "://" not in trimmed:
        trimmed = f"https://{trimmed}"

    parts = urlsplit(trimmed)
    scheme = parts.scheme.lower()
    if scheme not in {"http", "https"}:
        raise SafeFetchError(
            "INVALID_URL",
            "Only http:// and https:// URLs are supported.",
            422,
        )

    if parts.username or parts.password:
        raise SafeFetchError("INVALID_URL", "URLs with embedded credentials are not allowed.", 422)

    if not parts.hostname:
        raise SafeFetchError("INVALID_URL", "Missing domain name in URL.", 422)

    try:
        port = parts.port
    except ValueError as exc:
        raise SafeFetchError("INVALID_URL", "Invalid port in URL.", 422) from exc

    if port not in ALLOWED_PORTS:
        raise SafeFetchError(
            "INVALID_URL",
            "Only standard web ports (80 and 443) are allowed.",
            400,
        )

    host = parts.hostname.lower()
    netloc = f"[{host}]" if ":" in host else host
    if port is not None and not ((scheme == "http" and port == 80) or (scheme == "https" and port == 443)):
        netloc = f"{netloc}:{port}"

    filtered_qs = [
        (k, v)
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
        if k.lower() not in TRACKING_PARAMS
    ]
    query = urlencode(filtered_qs)
    path = parts.path or "/"
    return urlunsplit((scheme, netloc, path, query, ""))


def _is_prohibited_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped:
        ip_obj = ip_obj.ipv4_mapped
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
        or str(ip_obj).startswith("100.64.")  # CGNAT
        or str(ip_obj) == "169.254.169.254"
    )


def resolve_and_validate_host(hostname: str) -> List[str]:
    """Resolve DNS A/AAAA records and block all private/metadata/loopback destinations."""
    try:
        ip_literal = ipaddress.ip_address(hostname.strip("[]"))
        if _is_prohibited_ip(ip_literal):
            raise SafeFetchError(
                "SSRF_BLOCKED",
                f"Access to private or reserved IP '{hostname}' is blocked.",
                400,
            )
        return [str(ip_literal)]
    except ValueError:
        pass

    try:
        infos = socket.getaddrinfo(hostname, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror as exc:
        raise SafeFetchError(
            "DNS_UNREACHABLE",
            f"Could not find a public IP address for '{hostname}'.",
            400,
        ) from exc

    resolved_ips: List[str] = []
    for info in infos:
        raw_ip = info[4][0].split("%")[0]
        try:
            ip_obj = ipaddress.ip_address(raw_ip)
        except ValueError:
            continue
        if _is_prohibited_ip(ip_obj):
            raise SafeFetchError(
                "SSRF_BLOCKED",
                f"Domain '{hostname}' resolves to a private or restricted IP.",
                400,
            )
        if raw_ip not in resolved_ips:
            resolved_ips.append(raw_ip)

    if not resolved_ips:
        raise SafeFetchError("DNS_UNREACHABLE", f"No usable IP found for '{hostname}'.", 400)
    return resolved_ips


def validate_url_target(url: str) -> Tuple[str, List[str]]:
    """Normalize and validate URL + DNS resolution."""
    normalized = normalize_audit_url(url)
    parts = urlsplit(normalized)
    assert parts.hostname is not None
    ips = resolve_and_validate_host(parts.hostname)
    return normalized, ips


async def _read_bounded_text(response: httpx.Response, max_bytes: int = MAX_RESPONSE_BYTES) -> str:
    """Read streamed HTTP response up to max_bytes to prevent decompression/memory bombs."""
    chunks: List[bytes] = []
    total = 0
    async for chunk in response.aiter_bytes(chunk_size=16384):
        total += len(chunk)
        if total > max_bytes:
            raise SafeFetchError(
                "RESPONSE_TOO_LARGE",
                f"Page exceeded the {max_bytes // (1024 * 1024)} MB safety limit.",
                422,
            )
        chunks.append(chunk)
    raw = b"".join(chunks)
    encoding = response.encoding or "utf-8"
    return raw.decode(encoding, errors="replace")


async def _fetch_with_ssrf_redirects(
    client: httpx.AsyncClient,
    url: str,
    accept_types: Tuple[str, ...],
) -> Tuple[str, int, Dict[str, str], str, List[str]]:
    """Fetch a URL manually following up to MAX_REDIRECTS with SSRF re-validation on every hop."""
    current_url = url
    redirect_chain: List[str] = []

    for _ in range(MAX_REDIRECTS + 1):
        current_url, _ = validate_url_target(current_url)
        async with client.stream("GET", current_url, follow_redirects=False) as resp:
            if resp.status_code in {301, 302, 303, 307, 308}:
                loc = resp.headers.get("location")
                if not loc:
                    raise SafeFetchError("TARGET_ERROR", "Redirect response missing Location header.", 502)
                redirect_chain.append(current_url)
                current_url = urljoin(current_url, loc)
                continue

            content_type = (resp.headers.get("content-type") or "").lower()
            if content_type and not any(t in content_type for t in accept_types):
                raise SafeFetchError(
                    "NON_HTML_CONTENT",
                    f"Target returned '{content_type.split(';')[0]}' instead of an HTML page.",
                    422,
                )

            text = await _read_bounded_text(resp)
            headers_lower = {k.lower(): v for k, v in resp.headers.items()}
            return current_url, resp.status_code, headers_lower, text, redirect_chain

    raise SafeFetchError("TOO_MANY_REDIRECTS", f"Exceeded {MAX_REDIRECTS} redirect hops.", 502)


async def fetch_site_bundle(
    raw_url: str,
    html_override: Optional[str] = None,
    transport: Optional[httpx.AsyncBaseTransport] = None,
) -> FetchResult:
    """Safely fetch homepage, robots.txt, llms.txt, and sitemap.xml check."""
    normalized, _ = validate_url_target(raw_url)
    parts = urlsplit(normalized)
    origin = f"{parts.scheme}://{parts.netloc}"

    if html_override is not None:
        return FetchResult(
            requested_url=raw_url,
            normalized_url=normalized,
            final_url=normalized,
            status_code=200,
            headers={"content-type": "text/html"},
            html=html_override[:MAX_RESPONSE_BYTES],
        )

    headers = {"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml,text/plain"}
    timeout = httpx.Timeout(REQUEST_TIMEOUT_SECONDS, connect=5.0)

    async with httpx.AsyncClient(headers=headers, timeout=timeout, transport=transport) as client:
        # 1. Fetch robots.txt first so we respect it for our own fetcher
        robots_txt: Optional[str] = None
        robots_status: Optional[int] = None
        try:
            _, r_status, _, r_text, _ = await _fetch_with_ssrf_redirects(
                client, f"{origin}/robots.txt", ("text/plain", "text/html")
            )
            robots_status = r_status
            if r_status == 200:
                robots_txt = r_text
        except SafeFetchError:
            pass
        except httpx.HTTPError:
            pass

        if robots_txt:
            rp = Protego.parse(robots_txt)
            if not rp.can_fetch(normalized, USER_AGENT):
                raise SafeFetchError(
                    "BLOCKED_BY_ROBOTS",
                    "This site's robots.txt blocks CitelineAuditBot. You can paste your page HTML instead.",
                    403,
                )

        # 2. Fetch target homepage
        try:
            final_url, status_code, resp_headers, html, chain = await _fetch_with_ssrf_redirects(
                client, normalized, ("text/html", "application/xhtml+xml")
            )
        except httpx.TimeoutException as exc:
            raise SafeFetchError(
                "TARGET_TIMEOUT",
                f"Timed out after {REQUEST_TIMEOUT_SECONDS:.0f}s reaching {normalized}.",
                504,
            ) from exc
        except httpx.HTTPError as exc:
            raise SafeFetchError(
                "TARGET_UNREACHABLE",
                f"Could not connect to {normalized}: {exc}",
                502,
            ) from exc

        if status_code in {403, 429}:
            raise SafeFetchError(
                "BLOCKED_BY_WAF",
                f"Target site returned HTTP {status_code} (likely a firewall/WAF). Use Paste-HTML mode instead.",
                status_code,
            )

        # 3. Fetch /llms.txt (optional)
        llms_txt: Optional[str] = None
        llms_status: Optional[int] = None
        try:
            _, l_status, _, l_text, _ = await _fetch_with_ssrf_redirects(
                client, f"{origin}/llms.txt", ("text/plain", "text/markdown", "text/html")
            )
            llms_status = l_status
            if l_status == 200:
                llms_txt = l_text
        except (SafeFetchError, httpx.HTTPError):
            pass

        # 4. Check /sitemap.xml (HEAD/GET lightweight check)
        sitemap_present: Optional[bool] = None
        try:
            s_resp = await client.get(f"{origin}/sitemap.xml", follow_redirects=True)
            sitemap_present = s_resp.status_code == 200 and "xml" in (s_resp.headers.get("content-type") or "").lower()
        except httpx.HTTPError:
            sitemap_present = False

        return FetchResult(
            requested_url=raw_url,
            normalized_url=normalized,
            final_url=final_url,
            status_code=status_code,
            headers=resp_headers,
            html=html,
            redirect_chain=chain,
            robots_txt=robots_txt,
            robots_status=robots_status,
            llms_txt=llms_txt,
            llms_status=llms_status,
            sitemap_present=sitemap_present,
        )
