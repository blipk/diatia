"""Shared paths, constants and a cached HTTP client for the data pipeline.

Every download goes through :func:`fetch_cached`. A cached file is used
again until it is older than its maximum age, so a rebuild does not call
the remote services again and stays inside their rate limits.
"""

import json
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Mapping

#: The folder of the pipeline scripts.
SCRIPT_DIR = Path(__file__).resolve().parent

#: The root of the repository.
REPO_ROOT = SCRIPT_DIR.parent.parent

#: The download cache (ignored by git).
CACHE_DIR = SCRIPT_DIR / "cache"

#: The folder of the generated TypeScript data sets.
OUTPUT_DIR = REPO_ROOT / "packages" / "diet" / "src" / "datasets" / "generated"

#: The curated food catalogue.
CATALOGUE_PATH = SCRIPT_DIR / "catalogue.toml"

#: A generic client name. It identifies the tool, not a person.
USER_AGENT = "diatia-data-pipeline/0.2 (+offline nutrition study)"

#: Seconds in one day.
DAY_SECONDS = 86_400

#: Pause between requests to the same polite-use services, in seconds.
POLITE_DELAY_SECONDS = 1.0

#: Timeout of one request, in seconds.
REQUEST_TIMEOUT_SECONDS = 120

#: The IDs of the canonical nutrients, in display order. Keep in step with
#: `NUTRIENT_IDS` in packages/shared/src/nutrients.ts.
NUTRIENT_IDS: tuple[str, ...] = (
    "energy",
    "protein",
    "carbohydrate",
    "fat",
    "saturatedFat",
    "sugars",
    "fiber",
    "sodium",
    "calcium",
    "iron",
    "magnesium",
    "phosphorus",
    "potassium",
    "zinc",
    "copper",
    "manganese",
    "selenium",
    "iodine",
    "vitaminA",
    "vitaminC",
    "vitaminD",
    "vitaminE",
    "vitaminK",
    "thiamine",
    "riboflavin",
    "niacin",
    "vitaminB6",
    "folate",
    "vitaminB12",
    "pantothenicAcid",
)


def cache_path(name: str) -> Path:
    """Return the path of a cache file, and make its folder."""
    path = CACHE_DIR / name
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def is_fresh(path: Path, max_age_seconds: float) -> bool:
    """Tell if a cache file exists and is younger than the maximum age."""
    return path.exists() and time.time() - path.stat().st_mtime < max_age_seconds


def fetch_cached(
    url: str,
    name: str,
    max_age_seconds: float,
    *,
    data: bytes | None = None,
    headers: "Mapping[str, str] | None" = None,
    delay_seconds: float = 0.0,
) -> bytes:
    """Download a URL into the cache, or read it from the cache when fresh.

    Args:
        url: The URL to download.
        name: The cache file name (relative to the cache folder).
        max_age_seconds: Use the cached copy when it is younger than this.
        data: A request body. When given, the request is a POST.
        headers: Extra request headers.
        delay_seconds: A pause before a real download (polite use).

    Returns:
        The response body.
    """
    path = cache_path(name)
    if is_fresh(path, max_age_seconds):
        return path.read_bytes()
    if delay_seconds > 0:
        time.sleep(delay_seconds)
    request = urllib.request.Request(url, data=data, headers={"User-Agent": USER_AGENT, **(headers or {})})
    print(f"  download {url[:110]}")
    with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
        body: bytes = response.read()
    path.write_bytes(body)
    return body


def fetch_json(
    url: str,
    name: str,
    max_age_seconds: float,
    **kwargs: "float | bytes | Mapping[str, str] | None",
) -> object:
    """Download a URL with :func:`fetch_cached` and parse it as JSON."""
    body = fetch_cached(url, name, max_age_seconds, **kwargs)  # type: ignore[arg-type]
    return json.loads(body)


def url_with_query(base: str, query: "Mapping[str, str]") -> str:
    """Return a URL with an encoded query string."""
    return f"{base}?{urllib.parse.urlencode(query)}"


def safe_name(text: str) -> str:
    """Make a string safe to use as a cache file name."""
    return "".join(char if char.isalnum() or char in "-_." else "_" for char in text)[:150]


__all__ = [
    "CACHE_DIR",
    "CATALOGUE_PATH",
    "DAY_SECONDS",
    "NUTRIENT_IDS",
    "OUTPUT_DIR",
    "POLITE_DELAY_SECONDS",
    "REPO_ROOT",
    "SCRIPT_DIR",
    "USER_AGENT",
    "cache_path",
    "fetch_cached",
    "fetch_json",
    "is_fresh",
    "safe_name",
    "url_with_query",
]
