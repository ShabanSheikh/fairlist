from __future__ import annotations

from fairlist_worker.robots import _parse_robots, is_allowed


def test_robots_allow_feed():
    text = "User-agent: *\nAllow: /\n"
    rules = _parse_robots(text, "FairListBot/1.0")
    assert is_allowed(rules, "/feed.json")