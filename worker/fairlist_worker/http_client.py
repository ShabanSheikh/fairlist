from __future__ import annotations

import ipaddress
import socket
import threading
import time
from urllib.parse import urlparse

import httpx

LOCAL_ALLOWLIST_HOSTS = frozenset(
    {
        "127.0.0.1",
        "localhost",
        "fixture-source",
        "host.docker.internal",
    }
)


class SSRFError(ValueError):
    pass


def resolve_host_ips(hostname: str) -> list[str]:
    try:
        infos = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise SSRFError(f"Cannot resolve host: {hostname}") from exc
    return list({info[4][0] for info in infos})


def is_private_or_link_local_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_reserved
        or ip.is_multicast
    )


def validate_url_for_fetch(url: str, *, allow_local_sources: bool) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFError(f"Unsupported scheme: {parsed.scheme}")
    host = (parsed.hostname or "").lower()
    if not host:
        raise SSRFError("Missing hostname")

    if allow_local_sources and host in LOCAL_ALLOWLIST_HOSTS:
        return

    if host in LOCAL_ALLOWLIST_HOSTS:
        raise SSRFError(f"Local host blocked without ALLOW_LOCAL_SOURCES: {host}")

    for ip in resolve_host_ips(host):
        if is_private_or_link_local_ip(ip):
            raise SSRFError(f"Blocked private/link-local address {ip} for host {host}")


class SyncCrawlHttpClient:
    def __init__(
        self,
        *,
        user_agent: str,
        timeout_seconds: float,
        allow_local_sources: bool,
        per_host_concurrency: int = 1,
    ) -> None:
        self.user_agent = user_agent
        self.allow_local_sources = allow_local_sources
        self._timeout = httpx.Timeout(timeout_seconds)
        self._locks: dict[str, threading.Semaphore] = {}
        self._per_host = max(1, per_host_concurrency)
        self._client = httpx.Client(
            headers={"User-Agent": user_agent},
            timeout=self._timeout,
            follow_redirects=False,
        )

    def close(self) -> None:
        self._client.close()

    def _sem(self, url: str) -> threading.Semaphore:
        host = (urlparse(url).hostname or "default").lower()
        if host not in self._locks:
            self._locks[host] = threading.Semaphore(self._per_host)
        return self._locks[host]

    def fetch(self, url: str, *, max_429_retries: int = 5) -> httpx.Response:
        validate_url_for_fetch(url, allow_local_sources=self.allow_local_sources)
        sem = self._sem(url)
        with sem:
            attempt = 0
            while True:
                response = self._client.get(url)
                if response.status_code != 429:
                    return response
                attempt += 1
                if attempt > max_429_retries:
                    return response
                retry_after = response.headers.get("Retry-After", "1")
                try:
                    wait = float(retry_after)
                except ValueError:
                    wait = 1.0
                time.sleep(min(wait, 30.0))
                time.sleep(0.05 * (2**attempt))