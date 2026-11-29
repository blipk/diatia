#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["openpyxl>=3.1"]
# ///
"""Build the Diatia food data sets from the catalogue and the public sources.

For each region (us, fr, au) this script:

1. reads the curated foods from catalogue.toml,
2. takes the nutrients per 100 g from the region's composition table,
3. finds a current price per kg in the price-source order of the catalogue,
4. writes a typed TypeScript module to packages/diet/src/datasets/generated/.

It also writes an exchange-rate snapshot (ECB rates, base EUR) that the app
uses when the live rates cannot load. Downloads are cached in cache/, so a
second run within a day does not call the remote services again.

Usage:
    ./build_datasets.py            build all data sets
    ./build_datasets.py --report   also print each food and its price source
"""

import datetime
import json
import statistics
import sys
import tomllib
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

from common import CATALOGUE_PATH, NUTRIENT_IDS, OUTPUT_DIR, cache_path
from composition import LOADERS, CompositionTable
from prices import (
    AldiProduct,
    ErsPrice,
    Observation,
    fetch_bls,
    fetch_ers,
    fetch_insee,
    fetch_rates,
    open_prices_median,
    scrape_aldi,
)

if TYPE_CHECKING:
    from collections.abc import Mapping

#: Grams in one kg.
GRAMS_PER_KG = 1000.0

#: Digits kept for nutrient values and prices in the output.
OUTPUT_DIGITS = 4

#: The currency of the rate snapshot base.
RATES_BASE = "EUR"

#: The catalogue tables that map one list value to food IDs.
LIST_ATTRIBUTES: tuple[str, ...] = ("kinds", "traits")


@dataclass(frozen=True)
class Region:
    """The static description of one regional data set."""

    #: The data set ID.
    dataset_id: str
    #: The display name.
    name: str
    #: The ISO 4217 currency of its prices.
    currency: str
    #: The ISO 3166 country code for Open Prices.
    country: str
    #: The composition table ID.
    table_id: str
    #: The catalogue key of the composition code.
    code_key: str
    #: The display name of the composition source.
    composition_name: str
    #: The URL of the composition source.
    composition_url: str
    #: The licence of the composition source.
    composition_licence: str
    #: The primary price source kind.
    primary_price: str


#: The three regions.
REGIONS: tuple[Region, ...] = (
    Region(
        dataset_id="us",
        name="United States",
        currency="USD",
        country="US",
        table_id="usda",
        code_key="usda",
        composition_name="USDA FoodData Central, SR Legacy",
        composition_url="https://fdc.nal.usda.gov/",
        composition_licence="Public domain (CC0 1.0)",
        primary_price="bls",
    ),
    Region(
        dataset_id="fr",
        name="France (Europe)",
        currency="EUR",
        country="FR",
        table_id="ciqual",
        code_key="ciqual",
        composition_name="ANSES Ciqual 2025",
        composition_url="https://doi.org/10.57745/RDMHWY",
        composition_licence="Licence Ouverte Etalab 2.0 / CC BY 4.0",
        primary_price="insee",
    ),
    Region(
        dataset_id="au",
        name="Australia",
        currency="AUD",
        country="AU",
        table_id="afcd",
        code_key="afcd",
        composition_name="FSANZ Australian Food Composition Database, Release 3",
        composition_url="https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd",
        composition_licence="CC BY-SA 3.0 AU",
        primary_price="aldi",
    ),
)

#: The description of each price source kind.
PRICE_SOURCES: dict[str, dict[str, str]] = {
    "bls": {
        "name": "US Bureau of Labor Statistics, Average Price Data (US city average)",
        "url": "https://www.bls.gov/cpi/factsheets/average-prices.htm",
        "licence": "Public domain",
    },
    "ers": {
        "name": "USDA ERS fruit and vegetable retail prices (2023), updated with the BLS fruit and vegetable CPI",
        "url": "https://www.ers.usda.gov/data-products/fruit-and-vegetable-prices",
        "licence": "Public domain",
    },
    "insee": {
        "name": "INSEE, average retail prices (metropolitan France), via DBnomics",
        "url": "https://db.nomics.world/INSEE/IPC-PM-2015",
        "licence": "Licence Ouverte Etalab 2.0",
    },
    "aldi": {
        "name": "ALDI Australia shelf prices (aldi.com.au product pages)",
        "url": "https://www.aldi.com.au/products",
        "licence": "Public web page; prices for reference only",
    },
    "open-prices": {
        "name": "Open Food Facts Open Prices (crowd-sourced median)",
        "url": "https://prices.openfoodfacts.org/",
        "licence": "ODbL 1.0",
    },
    "converted": {
        "name": "US price converted with the median AUD/USD food price ratio",
        "url": "https://www.frankfurter.dev/",
        "licence": "Derived",
    },
}


@dataclass
class ResolvedPrice:
    """A price per kg as purchased, with its source."""

    #: The price per kg as purchased, in the region's currency.
    per_kg: float
    #: The source kind.
    source: str
    #: The period or date of the price.
    period: str
    #: A short description of the source detail.
    detail: str
    #: The series ID, for live refresh (official series only).
    series_id: str | None = None
    #: The grams of one unit of the series.
    series_grams: float | None = None


@dataclass
class BuildContext:
    """Everything the build loads once."""

    #: The catalogue foods.
    foods: list[dict[str, object]]
    #: The composition tables, keyed by table ID.
    tables: dict[str, CompositionTable] = field(default_factory=dict)
    #: The BLS observations, keyed by series ID.
    bls: dict[str, Observation] = field(default_factory=dict)
    #: The INSEE observations, keyed by series code.
    insee: dict[str, Observation] = field(default_factory=dict)
    #: The USDA ERS prices, keyed by "Item|Form".
    ers: dict[str, ErsPrice] = field(default_factory=dict)
    #: The ALDI products, keyed by name.
    aldi: dict[str, AldiProduct] = field(default_factory=dict)
    #: The date of the ALDI read.
    aldi_date: str = ""
    #: The report lines.
    report: list[str] = field(default_factory=list)


def region_entry(food: "Mapping[str, object]", region: Region) -> dict[str, object] | None:
    """Return the region table of a catalogue food, or None."""
    entry = food.get(region.dataset_id)
    return entry if isinstance(entry, dict) else None


def number(value: object, default: float) -> float:
    """Read a number from the catalogue, with a default."""
    return float(value) if isinstance(value, int | float) else default


def strings(value: object) -> list[str]:
    """Read a list of strings from the catalogue."""
    return [str(item) for item in value] if isinstance(value, list) else []


def table(catalogue: "Mapping[str, object]", name: str) -> dict[str, object]:
    """Read one attribute table of the catalogue (empty when it is missing)."""
    value = catalogue.get(name, {})
    if not isinstance(value, dict):
        raise ValueError(f"[{name}] must be a table")
    return value


def apply_attributes(catalogue: "Mapping[str, object]", foods: list[dict[str, object]]) -> None:
    """Copy the kind, trait, unit and limit tables of the catalogue onto the foods.

    The tables map an attribute to food IDs. After this step each food has
    "kinds" and "traits" lists, and optionally "unit" and "limit_g".

    Raises:
        ValueError: when a table names an unknown food or a limit in units
            for a food without a unit.
    """
    by_id = {str(food["id"]): food for food in foods}

    def food_for(food_id: str, name: str) -> dict[str, object]:
        """Find a food by ID, or stop with the table name."""
        food = by_id.get(food_id)
        if food is None:
            raise ValueError(f"Unknown food ID {food_id!r} in [{name}]")
        return food

    for name in LIST_ATTRIBUTES:
        values: dict[str, list[str]] = {}
        for value, food_ids in table(catalogue, name).items():
            for food_id in strings(food_ids):
                food_for(food_id, name)
                values.setdefault(food_id, []).append(str(value))
        for food_id, food in by_id.items():
            food[name] = values.get(food_id, [])
    for food_id, unit in table(catalogue, "units").items():
        food_for(food_id, "units")["unit"] = unit
    for food_id, limit in table(catalogue, "limits").items():
        food = food_for(food_id, "limits")
        if isinstance(limit, dict):
            unit = food.get("unit")
            if not isinstance(unit, dict):
                raise ValueError(f"[limits] {food_id} uses units, but the food has no unit")
            food["limit_g"] = number(limit.get("units"), 0.0) * number(unit.get("grams"), 0.0)
        else:
            food["limit_g"] = number(limit, 0.0)


def unit_record(value: object) -> dict[str, object] | None:
    """Make the output record of a food unit, or None."""
    if not isinstance(value, dict):
        return None
    return {"one": str(value["one"]), "many": str(value["many"]), "grams": number(value.get("grams"), 0.0)}


def official_price(context: BuildContext, entry: "Mapping[str, object]") -> ResolvedPrice | None:
    """Return the BLS or INSEE price of a food, when it has one."""
    for kind, key, grams_key, observations in (
        ("bls", "bls", "bls_grams", context.bls),
        ("insee", "insee", "insee_grams", context.insee),
    ):
        series = entry.get(key)
        if not isinstance(series, str):
            continue
        observation = observations.get(series)
        if observation is None:
            continue
        grams = number(entry.get(grams_key), GRAMS_PER_KG)
        return ResolvedPrice(
            per_kg=observation.value / (grams / GRAMS_PER_KG),
            source=kind,
            period=observation.period,
            detail=series,
            series_id=series,
            series_grams=grams,
        )
    return None


def ers_price(context: BuildContext, entry: "Mapping[str, object]", density: float) -> ResolvedPrice | None:
    """Return the USDA ERS price of a food (US only), brought to today with the CPI."""
    key = entry.get("ers")
    if not isinstance(key, str):
        return None
    price = context.ers.get(key)
    if price is None:
        context.report.append(f"   ! ERS item not found: {key}")
        return None
    per_kg = price.per_kg / density if key.endswith("|Juice") else price.per_kg
    return ResolvedPrice(
        per_kg=per_kg,
        source="ers",
        period=price.cpi_period,
        detail=f"{key}, 2023 x CPI {price.cpi_factor:.3f}",
    )


def aldi_price(context: BuildContext, entry: "Mapping[str, object]", density: float) -> ResolvedPrice | None:
    """Return the median ALDI price per kg of the listed products."""
    values: list[float] = []
    names: list[str] = []
    for name in strings(entry.get("aldi")):
        product = context.aldi.get(name)
        if product is None or product.price_per_kg is None:
            context.report.append(f"   ! ALDI product not found or without unit price: {name}")
            continue
        values.append(product.price_per_kg / density if product.per_volume else product.price_per_kg)
        names.append(name)
    each = entry.get("aldi_each")
    if isinstance(each, dict):
        for name, grams in each.items():
            product = context.aldi.get(str(name))
            if product is None:
                context.report.append(f"   ! ALDI product not found: {name}")
                continue
            values.append(product.price / (number(grams, GRAMS_PER_KG) / GRAMS_PER_KG))
            names.append(f"{name} (~{grams} g)")
    if not values:
        return None
    return ResolvedPrice(
        per_kg=statistics.median(values),
        source="aldi",
        period=context.aldi_date,
        detail="; ".join(names),
    )


def open_price(food: "Mapping[str, object]", region: Region, density: float) -> ResolvedPrice | None:
    """Return the Open Prices median of a food in a region.

    The loose-item median comes first when it has enough records: packaged
    items of loose produce are often small premium packs.
    """
    for tags, raw in ((strings(food.get("op_raw")), True), (strings(food.get("op")), False)):
        if not tags:
            continue
        median = open_prices_median(region.country, region.currency, tags, raw=raw, density=density)
        if median is not None:
            kind = "loose" if raw else "packaged"
            return ResolvedPrice(
                per_kg=median.price_per_kg,
                source="open-prices",
                period=median.latest,
                detail=f"median of {median.count} {kind} prices",
            )
    return None


def resolve_price(
    context: BuildContext,
    food: "Mapping[str, object]",
    region: Region,
    entry: "Mapping[str, object]",
) -> ResolvedPrice | None:
    """Find the price of a food in a region, in the catalogue's source order."""
    density = number(food.get("density"), 1.0)
    return (
        official_price(context, entry)
        or ers_price(context, entry, density)
        or aldi_price(context, entry, density)
        or open_price(food, region, density)
    )


def edible_yield(food: "Mapping[str, object]", entry: "Mapping[str, object]") -> float:
    """Return the edible fraction of a food in a region."""
    return number(entry.get("yield"), number(food.get("yield"), 1.0))


def rounded(value: float | None) -> float | None:
    """Round a value to the output precision (significant digits)."""
    if value is None:
        return None
    return float(f"{value:.{OUTPUT_DIGITS + 2}g}")


def build_food(
    food: "Mapping[str, object]",
    entry: "Mapping[str, object]",
    table: CompositionTable,
    code: str,
    price: ResolvedPrice,
) -> dict[str, object]:
    """Make the output record of one food."""
    composition = table.foods[code]
    price_record: dict[str, object] = {
        "source": price.source,
        "period": price.period,
        "detail": price.detail,
    }
    if price.series_id is not None:
        price_record["seriesId"] = price.series_id
        price_record["seriesGrams"] = price.series_grams
    return {
        "id": food["id"],
        "name": food["name"],
        "icon": food.get("icon", ""),
        "group": food["group"],
        "kinds": strings(food.get("kinds")),
        "plantFamilies": strings(food.get("plants")),
        "animalSources": strings(food.get("animals")),
        "allergens": strings(food.get("allergens")),
        "traits": strings(food.get("traits")),
        "nutrientsPer100g": {nutrient: rounded(composition.nutrients.get(nutrient)) for nutrient in NUTRIENT_IDS},
        "pricePerKg": rounded(price.per_kg),
        "ediblePortion": edible_yield(food, entry),
        "unit": unit_record(food.get("unit")),
        "defaultLimit": limit if isinstance(limit := food.get("limit_g"), float) else None,
        "price": price_record,
        "composition": {"code": code, "name": composition.name},
    }


def conversion_ratio(prices: "Mapping[str, Mapping[str, float]]") -> tuple[float, int]:
    """Return the median AU/US ratio of edible prices of the foods priced in both."""
    ratios = [
        prices["au"][food_id] / prices["us"][food_id]
        for food_id in prices["au"]
        if food_id in prices["us"] and prices["us"][food_id] > 0
    ]
    if not ratios:
        raise RuntimeError("No food has both a US and an Australian price.")
    return statistics.median(ratios), len(ratios)


def build_region(
    context: BuildContext,
    region: Region,
    edible_prices: dict[str, dict[str, float]],
    usd_to_aud: float,
) -> dict[str, object]:
    """Build the data set of one region."""
    table = context.tables[region.table_id]
    foods: list[dict[str, object]] = []
    unpriced: list[tuple["Mapping[str, object]", "Mapping[str, object]", str]] = []
    context.report.append(f"== {region.dataset_id}: {region.name}")
    for food in context.foods:
        entry = region_entry(food, region)
        if entry is None:
            continue
        code = entry.get(region.code_key)
        if not isinstance(code, str) or code not in table.foods:
            context.report.append(f"   - {food['id']}: no composition code {code!r}")
            continue
        price = resolve_price(context, food, region, entry)
        if price is None:
            unpriced.append((food, entry, code))
            continue
        foods.append(build_food(food, entry, table, code, price))
        edible_prices[region.dataset_id][str(food["id"])] = price.per_kg / edible_yield(food, entry)
    if region.dataset_id == "au":
        ratio, matched = conversion_ratio(edible_prices)
        context.report.append(f"   AUD/USD food price ratio: {ratio:.3f} from {matched} foods (FX {usd_to_aud:.4f})")
        for food, entry, code in unpriced:
            us_edible = edible_prices["us"].get(str(food["id"]))
            if us_edible is None:
                context.report.append(f"   - {food['id']}: no price")
                continue
            per_kg = us_edible * ratio * edible_yield(food, entry)
            price = ResolvedPrice(
                per_kg=per_kg,
                source="converted",
                period=datetime.date.today().isoformat(),
                detail=f"US price x {ratio:.3f} (median AUD/USD price ratio of {matched} foods)",
            )
            foods.append(build_food(food, entry, table, code, price))
    else:
        for food, _entry, _code in unpriced:
            context.report.append(f"   - {food['id']}: no price")
    coverage = {
        nutrient: sum(1 for food in foods if food["nutrientsPer100g"][nutrient] is not None)  # type: ignore[index]
        for nutrient in NUTRIENT_IDS
    }
    sources = sorted({str(food["price"]["source"]) for food in foods})  # type: ignore[index]
    for food in foods:
        context.report.append(
            f"   + {food['id']:22} {food['pricePerKg']:>9} {region.currency}/kg  {food['price']['source']}"  # type: ignore[index]
            f"  ({food['price']['detail']})"  # type: ignore[index]
        )
    return {
        "id": region.dataset_id,
        "name": region.name,
        "currency": region.currency,
        "builtAt": datetime.date.today().isoformat(),
        "composition": {
            "name": region.composition_name,
            "url": region.composition_url,
            "licence": region.composition_licence,
        },
        "primaryPriceSource": region.primary_price,
        "priceSources": {kind: PRICE_SOURCES[kind] for kind in sources},
        "nutrientCoverage": coverage,
        "foods": foods,
    }


def write_module(path_name: str, constant: str, type_name: str, value: object, note: str) -> None:
    """Write a generated TypeScript module that exports one typed constant."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    body = json.dumps(value, ensure_ascii=False, indent=2)
    text = (
        "/**\n"
        f" * {note}\n"
        " *\n"
        " * Generated by scripts/data/build_datasets.py. Do not edit by hand:\n"
        " * run `pnpm data:build` to make it again.\n"
        " *\n"
        " * @packageDocumentation\n"
        " */\n\n"
        f'import type {{ {type_name} }} from "@diatia/shared"\n\n'
        f"/** {note} */\n"
        f"const {constant}: {type_name} = {body}\n\n"
        f"export {{ {constant} }}\n"
    )
    (OUTPUT_DIR / path_name).write_text(text, encoding="utf-8")


def load_context() -> BuildContext:
    """Load the catalogue, the tables and the prices."""
    with CATALOGUE_PATH.open("rb") as handle:
        catalogue = tomllib.load(handle)
    foods: list[dict[str, object]] = catalogue["food"]
    ids = [str(food["id"]) for food in foods]
    duplicates = {food_id for food_id in ids if ids.count(food_id) > 1}
    if duplicates:
        raise ValueError(f"Duplicate catalogue IDs: {sorted(duplicates)}")
    apply_attributes(catalogue, foods)
    context = BuildContext(foods=foods)
    print("Loading composition tables ...")
    for table_id, loader in LOADERS.items():
        context.tables[table_id] = loader()
    print("Loading prices ...")
    us_entries = [entry for food in foods if (entry := food.get("us")) and isinstance(entry, dict)]
    fr_entries = [entry for food in foods if (entry := food.get("fr")) and isinstance(entry, dict)]
    context.bls = fetch_bls(str(entry["bls"]) for entry in us_entries if "bls" in entry)
    context.insee = fetch_insee(str(entry["insee"]) for entry in fr_entries if "insee" in entry)
    context.ers = fetch_ers()
    context.aldi = {product.name: product for product in scrape_aldi()}
    aldi_files = sorted(cache_path("aldi").glob("*.html"))
    stamp = max((path.stat().st_mtime for path in aldi_files), default=datetime.datetime.now().timestamp())
    context.aldi_date = datetime.date.fromtimestamp(stamp).isoformat()
    return context


def main() -> None:
    """Build every data set and the rate snapshot."""
    context = load_context()
    rates_date, usd_rates = fetch_rates("USD")
    edible_prices: dict[str, dict[str, float]] = {region.dataset_id: {} for region in REGIONS}
    for region in REGIONS:
        dataset = build_region(context, region, edible_prices, usd_rates["AUD"])
        constant = f"DATASET_{region.dataset_id.upper()}"
        write_module(
            f"{region.dataset_id}.ts",
            constant,
            "FoodDataset",
            dataset,
            f"The {region.name} food data set ({len(dataset['foods'])} foods).",  # type: ignore[arg-type]
        )
        print(f"  {region.dataset_id}: {len(dataset['foods'])} foods")  # type: ignore[arg-type]
    base_date, base_rates = fetch_rates(RATES_BASE)
    write_module(
        "rates.ts",
        "RATES_SNAPSHOT",
        "ExchangeRates",
        {"base": RATES_BASE, "date": base_date, "rates": base_rates, "source": "ECB reference rates via Frankfurter"},
        f"Exchange-rate snapshot (ECB reference rates, {rates_date}).",
    )
    report = "\n".join(context.report)
    cache_path("report.txt").write_text(report, encoding="utf-8")
    if "--report" in sys.argv:
        print(report)
    print(f"Report written to {cache_path('report.txt')}")


if __name__ == "__main__":
    main()
