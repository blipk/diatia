"""Download current food prices from the public price sources.

Sources:

- BLS Average Price Data (US city average), official API v1. The API allows
  25 series per request and 25 requests per day, so the results are cached
  for one day.
- INSEE "Prix moyens de vente de détail" (metropolitan France), through the
  DBnomics API.
- Open Food Facts "Open Prices" (crowd-sourced, ODbL): the median price per
  kg of the recent prices of a category in one country.
- ALDI Australia shelf prices, read from the public category pages (allowed
  by https://www.aldi.com.au/robots.txt), slowly and with a generic client
  name.
- Frankfurter (ECB reference rates) for exchange rates.

All prices come out as a price per kg as purchased, in the local currency.
"""

import csv
import datetime
import html
import io
import json
import re
import statistics
from dataclasses import dataclass
from typing import TYPE_CHECKING

from common import DAY_SECONDS, POLITE_DELAY_SECONDS, fetch_cached, fetch_json, safe_name, url_with_query

if TYPE_CHECKING:
    from collections.abc import Iterable

#: Prices are cached for one day.
PRICE_MAX_AGE_SECONDS = DAY_SECONDS

#: The BLS public API v1 (no key).
BLS_API_URL = "https://api.bls.gov/publicAPI/v1/timeseries/data/"

#: The most series in one BLS v1 request.
BLS_SERIES_PER_REQUEST = 25

#: The USDA ERS fruit prices (2023 annual averages, CSV).
ERS_FRUIT_URL = "https://www.ers.usda.gov/media/6210/all-fruits-average-prices-csv-format.csv?v=11873"

#: The USDA ERS vegetable prices (2023 annual averages, CSV).
ERS_VEGETABLE_URL = "https://www.ers.usda.gov/media/6240/all-vegetables-average-prices-csv-format.csv?v=11712"

#: The year of the ERS prices.
ERS_YEAR = 2023

#: The BLS CPI series that brings ERS prices to today (fruits and vegetables,
#: US city average, not seasonally adjusted).
ERS_CPI_SERIES = "CUUR0000SAF113"

#: Grams in one pound.
GRAMS_PER_POUND = 453.592

#: Millilitres in one US pint.
MILLILITRES_PER_PINT = 473.176

#: Months in a year.
MONTHS_PER_YEAR = 12

#: The DBnomics series API.
DBNOMICS_SERIES_URL = "https://api.db.nomics.world/v22/series"

#: The DBnomics dataset of the INSEE average retail prices.
INSEE_DATASET = "INSEE/IPC-PM-2015"

#: The Open Prices API.
OPEN_PRICES_URL = "https://prices.openfoodfacts.org/api/v1/prices"

#: Records per Open Prices page.
OPEN_PRICES_PAGE_SIZE = 100

#: The most Open Prices pages to read for one category.
OPEN_PRICES_MAX_PAGES = 5

#: Only Open Prices records from the last this many days are used.
OPEN_PRICES_MAX_AGE_DAYS = 548

#: An Open Prices median needs at least this many records.
OPEN_PRICES_MIN_RECORDS = 5

#: The Frankfurter API (ECB reference rates).
FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest"

#: The ALDI Australia site.
ALDI_BASE_URL = "https://www.aldi.com.au"

#: The ALDI food categories to read (parent categories include their children).
ALDI_CATEGORIES: tuple[str, ...] = (
    "/products/fruits-vegetables/k/950000000",
    "/products/meat-seafood/k/940000000",
    "/products/dairy-eggs-fridge/k/960000000",
    "/products/pantry/k/970000000",
    "/products/bakery/k/920000000",
    "/products/freezer/k/980000000",
    "/products/deli-chilled-meats/k/930000000",
)

#: The most pages to read in one ALDI category.
ALDI_MAX_PAGES = 60

#: Grams in one kg.
GRAMS_PER_KG = 1000.0

#: Grams per 100 g.
HUNDRED_GRAMS = 100.0


@dataclass
class Observation:
    """One price observation: a value for one period."""

    #: The value in the unit of its source.
    value: float
    #: The period, for example "2026-10".
    period: str


@dataclass
class AldiProduct:
    """One ALDI product tile."""

    #: The product name, for example "Rolled Oats 900g".
    name: str
    #: The shelf price in AUD.
    price: float
    #: The price per kg (or per litre) in AUD, when it can be found.
    price_per_kg: float | None
    #: The pack size text, for example "900 g".
    pack: str
    #: The category path that listed it.
    category: str
    #: True when the unit price is per litre (or mL), not per kg.
    per_volume: bool = False


@dataclass
class ErsPrice:
    """One USDA ERS retail price, brought to today with the CPI."""

    #: The price per kg as purchased, in USD, at today's price level.
    per_kg: float
    #: The CPI factor that was applied.
    cpi_factor: float
    #: The CPI period of today's price level.
    cpi_period: str


@dataclass
class OpenPricesMedian:
    """The median price per kg of an Open Prices category."""

    #: The median price per kg as purchased.
    price_per_kg: float
    #: The number of records in the median.
    count: int
    #: The newest record date.
    latest: str


# --------------------------------------------------------------------- BLS


def fetch_bls(series_ids: "Iterable[str]") -> dict[str, Observation]:
    """Fetch the latest value of each BLS series (US city average prices)."""
    ids = sorted(set(series_ids))
    result: dict[str, Observation] = {}
    for start in range(0, len(ids), BLS_SERIES_PER_REQUEST):
        chunk = ids[start : start + BLS_SERIES_PER_REQUEST]
        body = json.dumps({"seriesid": chunk}).encode()
        payload = fetch_json(
            BLS_API_URL,
            f"bls/latest_{start}_{safe_name('_'.join(chunk))[:60]}.json",
            PRICE_MAX_AGE_SECONDS,
            data=body,
            headers={"Content-Type": "application/json"},
        )
        assert isinstance(payload, dict)
        if payload.get("status") != "REQUEST_SUCCEEDED":
            raise RuntimeError(f"BLS request failed: {payload.get('message')}")
        for series in payload["Results"]["series"]:
            points = [point for point in series["data"] if point["value"] not in ("-", "")]
            if not points:
                continue
            newest = points[0]
            month = newest["period"].removeprefix("M")
            result[series["seriesID"]] = Observation(value=float(newest["value"]), period=f"{newest['year']}-{month}")
    return result


def fetch_bls_monthly(series_id: str, start_year: int) -> list[Observation]:
    """Fetch the monthly values of one BLS series from a start year, oldest first."""
    end_year = datetime.date.today().year
    body = json.dumps({"seriesid": [series_id], "startyear": str(start_year), "endyear": str(end_year)}).encode()
    payload = fetch_json(
        BLS_API_URL,
        f"bls/history_{series_id}_{start_year}.json",
        PRICE_MAX_AGE_SECONDS,
        data=body,
        headers={"Content-Type": "application/json"},
    )
    assert isinstance(payload, dict)
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(f"BLS request failed: {payload.get('message')}")
    points = [
        Observation(value=float(point["value"]), period=f"{point['year']}-{point['period'].removeprefix('M')}")
        for point in payload["Results"]["series"][0]["data"]
        if point["period"].startswith("M") and point["period"] != "M13" and point["value"] not in ("-", "")
    ]
    return sorted(points, key=lambda point: point.period)


def ers_cpi_factor() -> tuple[float, str]:
    """Return the CPI factor from the ERS year to the latest month, and that month."""
    points = fetch_bls_monthly(ERS_CPI_SERIES, ERS_YEAR)
    base = [point.value for point in points if point.period.startswith(f"{ERS_YEAR}-")]
    if len(base) != MONTHS_PER_YEAR:
        raise RuntimeError(f"Expected 12 CPI months for {ERS_YEAR}, got {len(base)}")
    latest = points[-1]
    return latest.value / statistics.mean(base), latest.period


def fetch_ers() -> dict[str, ErsPrice]:
    """Read the USDA ERS fruit and vegetable prices, keyed by "Item|Form".

    Only prices per pound and per pint are kept. Prices per pint are stored
    per kg of a liquid with a density of 1; the build divides by the density.
    """
    factor, period = ers_cpi_factor()
    prices: dict[str, ErsPrice] = {}
    for name, url in (("fruit", ERS_FRUIT_URL), ("vegetable", ERS_VEGETABLE_URL)):
        text = fetch_cached(url, f"ers/{name}.csv", PRICE_MAX_AGE_SECONDS * 30).decode("utf-8-sig")
        for row in csv.reader(io.StringIO(text)):
            if len(row) < 4 or not row[2]:
                continue
            try:
                price = float(row[2])
            except ValueError:
                continue
            unit = row[3].strip().lower()
            if unit == "per pound":
                grams = GRAMS_PER_POUND
            elif unit.startswith("per pint"):
                grams = MILLILITRES_PER_PINT
            else:
                continue
            key = f"{row[0].strip()}|{row[1].strip()}"
            prices[key] = ErsPrice(per_kg=price / grams * GRAMS_PER_KG * factor, cpi_factor=factor, cpi_period=period)
    return prices


# ------------------------------------------------------------------- INSEE


def fetch_insee(series_codes: "Iterable[str]") -> dict[str, Observation]:
    """Fetch the latest value of each INSEE average-price series (EUR)."""
    codes = sorted(set(series_codes))
    if not codes:
        return {}
    query = {
        "observations": "1",
        "series_ids": ",".join(f"{INSEE_DATASET}/{code}" for code in codes),
        "limit": "1000",
    }
    payload = fetch_json(
        url_with_query(DBNOMICS_SERIES_URL, query),
        f"insee/latest_{len(codes)}_{safe_name(codes[0])}.json",
        PRICE_MAX_AGE_SECONDS,
    )
    assert isinstance(payload, dict)
    result: dict[str, Observation] = {}
    for doc in payload["series"]["docs"]:
        pairs = [(period, value) for period, value in zip(doc["period"], doc["value"], strict=True) if value not in (None, "NA")]
        if pairs:
            period, value = pairs[-1]
            result[doc["series_code"]] = Observation(value=float(value), period=str(period))
    return result


# ------------------------------------------------------------- Open Prices


def open_prices_records(country: str, tag: str, *, raw: bool) -> list[dict[str, object]]:
    """Read the recent Open Prices records of one category in one country."""
    since = (datetime.date.today() - datetime.timedelta(days=OPEN_PRICES_MAX_AGE_DAYS)).isoformat()
    records: list[dict[str, object]] = []
    for page in range(1, OPEN_PRICES_MAX_PAGES + 1):
        query = {
            "location__osm_address_country_code": country,
            "date__gte": since,
            "size": str(OPEN_PRICES_PAGE_SIZE),
            "page": str(page),
            "order_by": "-date",
            ("category_tag" if raw else "product__categories_tags__contains"): tag,
        }
        payload = fetch_json(
            url_with_query(OPEN_PRICES_URL, query),
            f"open_prices/{country}/{safe_name(tag)}_{'raw' if raw else 'pkg'}_{page}.json",
            PRICE_MAX_AGE_SECONDS,
            delay_seconds=POLITE_DELAY_SECONDS / 2,
        )
        assert isinstance(payload, dict)
        items = payload.get("items", [])
        assert isinstance(items, list)
        records.extend(items)
        if len(items) < OPEN_PRICES_PAGE_SIZE:
            break
    return records


def record_price_per_kg(record: dict[str, object], currency: str, density: float) -> float | None:
    """Return the price per kg of one Open Prices record, or None when unknown."""
    if record.get("currency") != currency:
        return None
    price = record.get("price")
    if not isinstance(price, int | float) or price <= 0:
        return None
    price_per = record.get("price_per")
    if price_per == "KILOGRAM":
        return float(price)
    if price_per == "UNIT":
        return None
    product = record.get("product")
    if not isinstance(product, dict):
        return None
    quantity = product.get("product_quantity")
    unit = str(product.get("product_quantity_unit") or "").lower()
    if not isinstance(quantity, int | float) or quantity <= 0 or unit not in ("g", "ml"):
        return None
    grams = float(quantity) * (density if unit == "ml" else 1.0)
    return float(price) / (grams / GRAMS_PER_KG)


def open_prices_median(
    country: str,
    currency: str,
    tags: "Iterable[str]",
    *,
    raw: bool,
    density: float = 1.0,
) -> OpenPricesMedian | None:
    """Return the median price per kg of the recent records of the categories."""
    values: list[float] = []
    latest = ""
    for tag in tags:
        for record in open_prices_records(country, tag, raw=raw):
            value = record_price_per_kg(record, currency, density)
            if value is None:
                continue
            values.append(value)
            latest = max(latest, str(record.get("date") or ""))
    if len(values) < OPEN_PRICES_MIN_RECORDS:
        return None
    return OpenPricesMedian(price_per_kg=statistics.median(values), count=len(values), latest=latest)


# -------------------------------------------------------------------- ALDI

#: A product tile starts with this markup.
ALDI_TILE_START = '<div class="product-tile"'

#: The product name.
ALDI_NAME_PATTERN = re.compile(r'product-tile__name"[^>]*><p[^>]*>([^<]*)')

#: The pack size.
ALDI_PACK_PATTERN = re.compile(r'product-tile__unit-of-measurement"><p>([^<]*)')

#: The unit price, for example "($0.30 per 100 g)".
ALDI_UNIT_PRICE_PATTERN = re.compile(r'product-tile__comparison-price"><p>\(\$([\d.,]+) per ([\d.]*)\s*(g|kg|ml|l|ea)\)', re.I)

#: The shelf price and its interval, for example "$11.99" and "/1 kg".
ALDI_PRICE_PATTERN = re.compile(r'base-price__regular"><span>\$([\d.,]+)</span>(?:.*?base-price__interval">([^<]*))?', re.S)

#: A pack size such as "900 g", "2 kg", "1 L" or "500 mL".
ALDI_SIZE_PATTERN = re.compile(r"([\d.]+)\s*(g|kg|ml|l)\b", re.I)


def unit_to_grams(amount: float, unit: str) -> float | None:
    """Convert an amount in g, kg, mL or L to grams (1 mL = 1 g)."""
    unit = unit.lower()
    if unit in ("g", "ml"):
        return amount
    if unit in ("kg", "l"):
        return amount * GRAMS_PER_KG
    return None


def parse_aldi_tile(tile: str, category: str) -> AldiProduct | None:
    """Parse one product tile; None when it has no name or price."""
    name_match = ALDI_NAME_PATTERN.search(tile)
    price_match = ALDI_PRICE_PATTERN.search(tile)
    if name_match is None or price_match is None:
        return None
    name = html.unescape(name_match.group(1)).strip()
    price = float(price_match.group(1).replace(",", ""))
    interval = (price_match.group(2) or "").strip()
    pack_match = ALDI_PACK_PATTERN.search(tile)
    pack = html.unescape(pack_match.group(1)).strip() if pack_match else ""
    price_per_kg: float | None = None
    per_volume = False
    unit_match = ALDI_UNIT_PRICE_PATTERN.search(tile)
    if unit_match is not None:
        amount = float(unit_match.group(2) or "1")
        grams = unit_to_grams(amount, unit_match.group(3))
        if grams:
            price_per_kg = float(unit_match.group(1).replace(",", "")) / grams * GRAMS_PER_KG
            per_volume = unit_match.group(3).lower() in ("ml", "l")
    if price_per_kg is None:
        size_match = ALDI_SIZE_PATTERN.search(interval) or ALDI_SIZE_PATTERN.search(pack) or ALDI_SIZE_PATTERN.search(name)
        if size_match is not None:
            grams = unit_to_grams(float(size_match.group(1)), size_match.group(2))
            if grams:
                price_per_kg = price / grams * GRAMS_PER_KG
                per_volume = size_match.group(2).lower() in ("ml", "l")
    return AldiProduct(
        name=name,
        price=price,
        price_per_kg=price_per_kg,
        pack=pack,
        category=category,
        per_volume=per_volume,
    )


def scrape_aldi_category(path: str) -> list[AldiProduct]:
    """Read all pages of one ALDI category."""
    products: list[AldiProduct] = []
    seen: set[str] = set()
    for page in range(1, ALDI_MAX_PAGES + 1):
        url = f"{ALDI_BASE_URL}{path}" + (f"?page={page}" if page > 1 else "")
        body = fetch_cached(
            url,
            f"aldi/{safe_name(path)}_{page}.html",
            PRICE_MAX_AGE_SECONDS,
            delay_seconds=POLITE_DELAY_SECONDS * 1.5,
        ).decode("utf-8", errors="replace")
        tiles = body.split(ALDI_TILE_START)[1:]
        page_products = [product for tile in tiles if (product := parse_aldi_tile(tile, path)) is not None]
        new = [product for product in page_products if product.name not in seen]
        if not new:
            break
        for product in new:
            seen.add(product.name)
        products.extend(new)
        if f"page={page + 1}" not in body:
            break
    return products


def scrape_aldi() -> list[AldiProduct]:
    """Read all the ALDI food categories."""
    products: list[AldiProduct] = []
    names: set[str] = set()
    for path in ALDI_CATEGORIES:
        for product in scrape_aldi_category(path):
            if product.name not in names:
                names.add(product.name)
                products.append(product)
    return products


# --------------------------------------------------------------------- FX


def fetch_rates(base: str) -> tuple[str, dict[str, float]]:
    """Fetch the ECB reference rates for one base currency (date, rates)."""
    payload = fetch_json(url_with_query(FRANKFURTER_URL, {"base": base}), f"fx/{base}.json", PRICE_MAX_AGE_SECONDS)
    assert isinstance(payload, dict)
    rates = {str(key): float(value) for key, value in payload["rates"].items()}
    rates[base] = 1.0
    return str(payload["date"]), rates


__all__ = [
    "AldiProduct",
    "ErsPrice",
    "Observation",
    "OpenPricesMedian",
    "fetch_bls",
    "fetch_ers",
    "fetch_insee",
    "fetch_rates",
    "open_prices_median",
    "scrape_aldi",
]
