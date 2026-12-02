from __future__ import annotations

from fairlist_worker import extract


def test_listing_match_keys():
    sid = "11111111-1111-1111-1111-111111111111"
    url = "http://127.0.0.1:8099/jobs/a"
    primary = extract.listing_match_key(sid, url, "REQ-1", "CA|ON|Toronto")
    assert primary == (sid, url)

    alt = extract.listing_match_key_alt(sid, "REQ-1", "CA|ON|Toronto")
    assert alt == (sid, "REQ-1", "CA|ON|Toronto")
    assert extract.listing_match_key_alt(sid, None, "x") is None


def test_html_and_redirect_closure_signals():
    assert extract.html_indicates_closed("<h1>This position has been filled</h1>")
    assert extract.redirect_indicates_closure(302, "/careers")
    assert not extract.redirect_indicates_closure(200, None)