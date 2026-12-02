from __future__ import annotations

from unittest.mock import patch

import pytest

from fairlist_worker.http_client import SSRFError, validate_url_for_fetch


def test_local_allowed_with_flag():
    validate_url_for_fetch("http://127.0.0.1:8099/feed.json", allow_local_sources=True)
    validate_url_for_fetch("http://fixture-source:8099/jobs/x", allow_local_sources=True)


def test_local_blocked_without_flag():
    with pytest.raises(SSRFError, match="ALLOW_LOCAL_SOURCES"):
        validate_url_for_fetch("http://127.0.0.1:8099/feed.json", allow_local_sources=False)


def test_private_ip_resolution_blocked():
    def fake_getaddrinfo(host, *args, **kwargs):
        return [(2, 1, 6, "", ("10.0.0.5", 0))]

    with patch("fairlist_worker.http_client.socket.getaddrinfo", fake_getaddrinfo):
        with pytest.raises(SSRFError, match="private"):
            validate_url_for_fetch("http://evil.example/jobs", allow_local_sources=False)


def test_unsupported_scheme():
    with pytest.raises(SSRFError, match="scheme"):
        validate_url_for_fetch("file:///etc/passwd", allow_local_sources=True)