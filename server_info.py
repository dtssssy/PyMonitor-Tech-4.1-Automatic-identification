"""Best-effort local runtime public IP and country detection for PyMonitor."""
import logging
import time
from datetime import datetime, timezone

import requests

log = logging.getLogger("pymonitor.server_info")
TIMEOUT = 5


def _public_ip(version):
    endpoints = (
        ("https://api.ipify.org",) if version == 4 else ("https://api6.ipify.org",)
    )
    for endpoint in endpoints:
        try:
            response = requests.get(endpoint, timeout=TIMEOUT, headers={"User-Agent": "PyMonitor/4.1"})
            response.raise_for_status()
            value = response.text.strip()
            import ipaddress
            parsed = ipaddress.ip_address(value)
            if parsed.version == version:
                return value
        except Exception as exc:
            log.debug("IPv%s detection unavailable: %s", version, exc)
    return ""


def _flag(country_code):
    code = (country_code or "").upper()
    if len(code) != 2 or not code.isalpha():
        return "🌐"
    return "".join(chr(127397 + ord(char)) for char in code)


def detect_server_info():
    """Return a serializable snapshot. Any network failure is non-fatal."""
    ipv4 = _public_ip(4)
    ipv6 = _public_ip(6)
    primary = ipv4 or ipv6
    result = {
        "ipv4": ipv4 or "暂不可用", "ipv6": ipv6 or "暂不可用",
        "country_code": "--", "country_name": "暂未识别", "city": "",
        "flag": "🌐", "status": "unavailable", "updated_at": int(time.time()),
    }
    if primary:
        try:
            response = requests.get("https://ipapi.co/{}/json/".format(primary), timeout=TIMEOUT,
                                    headers={"User-Agent": "PyMonitor/4.1"})
            response.raise_for_status()
            data = response.json()
            if not data.get("error"):
                code = str(data.get("country_code") or "").upper()
                result.update({
                    "country_code": code or "--",
                    "country_name": data.get("country_name") or "未知地区",
                    "city": data.get("city") or "",
                    "flag": _flag(code), "status": "ok",
                })
        except Exception as exc:
            log.warning("Server country lookup failed: %s", exc)
            result["status"] = "partial"
    return result


def format_updated(timestamp):
    try:
        return datetime.fromtimestamp(int(timestamp), timezone.utc).astimezone().strftime("%Y-%m-%d %H:%M:%S %Z")
    except (TypeError, ValueError, OSError):
        return "尚未更新"
