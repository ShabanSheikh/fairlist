from __future__ import annotations

import re
from dataclasses import dataclass, field
from urllib.parse import urlparse


@dataclass
class RobotsRules:
    disallow: list[str] = field(default_factory=list)
    allow: list[str] = field(default_factory=list)
    crawl_delay: float | None = None


def _parse_robots(text: str, user_agent: str) -> RobotsRules:
    """Minimal robots.txt parser for User-agent blocks."""
    blocks: list[tuple[str, list[tuple[str, str, str]]]] = []
    current_agents: list[str] = []
    current_rules: list[tuple[str, str, str]] = []

    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if ":" not in line:
            continue
        key, _, value = line.partition(":")
        key = key.strip().lower()
        value = value.strip()
        if key == "user-agent":
            if current_agents and current_rules:
                blocks.append((",".join(current_agents), current_rules))
            current_agents = [value.lower()]
            current_rules = []
        elif key in ("allow", "disallow", "crawl-delay") and current_agents:
            current_rules.append((key, value, value))
    if current_agents and current_rules:
        blocks.append((",".join(current_agents), current_rules))

    ua_lower = user_agent.split("/")[0].lower()
    chosen: list[tuple[str, str, str]] = []
    star: list[tuple[str, str, str]] = []
    for agents, rules in blocks:
        agent_list = agents.split(",")
        if "*" in agent_list:
            star = rules
        if any(ua_lower.startswith(a.strip()) or a.strip() in ua_lower for a in agent_list):
            chosen = rules
    rules_list = chosen or star
    disallow = [v for k, v, _ in rules_list if k == "disallow" and v]
    allow = [v for k, v, _ in rules_list if k == "allow" and v]
    delay = next((float(v) for k, v, _ in rules_list if k == "crawl-delay"), None)
    return RobotsRules(disallow=disallow, allow=allow, crawl_delay=delay)


def _path_match(rule: str, path: str) -> bool:
    if not rule:
        return False
    if rule == "/":
        return path.startswith("/")
    pattern = "^" + re.escape(rule).replace(r"\*", ".*") + "?"
    return bool(re.match(pattern, path))


def is_allowed(rules: RobotsRules, path: str) -> bool:
    path = path.split("?")[0] or "/"
    for rule in rules.allow:
        if _path_match(rule, path):
            return True
    for rule in rules.disallow:
        if _path_match(rule, path):
            return False
    return True


def path_for_url(url: str) -> str:
    parsed = urlparse(url)
    return parsed.path or "/"