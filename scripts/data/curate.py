#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["openpyxl>=3.1"]
# ///
"""Curation helper for the food catalogue.

Commands:
    columns                  Show the source column of each nutrient, per table.
    aldi                     Read the ALDI food categories into cache/aldi/products.tsv.
    search TABLE TERM...     List foods whose name has all the terms.
    show TABLE CODE...       Show the nutrients of foods by code.
"""

import pickle
import sys

from common import DAY_SECONDS, NUTRIENT_IDS, cache_path, is_fresh
from composition import LOADERS, CompositionTable
from prices import scrape_aldi

#: Keep the parsed tables for one day, so searches are fast.
PARSED_MAX_AGE_SECONDS = DAY_SECONDS

#: The most results that `search` prints.
MAX_RESULTS = 40


def table(table_id: str) -> CompositionTable:
    """Load a table, from a pickle of the parsed table when fresh."""
    path = cache_path(f"parsed/{table_id}.pickle")
    if is_fresh(path, PARSED_MAX_AGE_SECONDS):
        with path.open("rb") as handle:
            loaded: CompositionTable = pickle.load(handle)
            return loaded
    parsed = LOADERS[table_id]()
    with path.open("wb") as handle:
        pickle.dump(parsed, handle)
    return parsed


def command_columns() -> None:
    """Print the source column of each nutrient, and the nutrients with no column."""
    for table_id in LOADERS:
        loaded = table(table_id)
        print(f"== {table_id}: {len(loaded.foods)} foods")
        for nutrient in NUTRIENT_IDS:
            print(f"   {nutrient:16} {loaded.columns.get(nutrient, '** NO COLUMN **')}")


def command_search(table_id: str, terms: list[str]) -> None:
    """Print the foods whose name contains all the terms."""
    needles = [term.lower() for term in terms]
    hits = [food for food in table(table_id).foods.values() if all(needle in food.name.lower() for needle in needles)]
    for food in hits[:MAX_RESULTS]:
        energy = food.nutrients.get("energy")
        protein = food.nutrients.get("protein")
        print(f"{food.code}\t{energy}\t{protein}\t{food.name}")
    if len(hits) > MAX_RESULTS:
        print(f"... {len(hits) - MAX_RESULTS} more")


def command_show(table_id: str, codes: list[str]) -> None:
    """Print the nutrients of foods by code."""
    foods = table(table_id).foods
    for code in codes:
        food = foods.get(code)
        if food is None:
            print(f"{code}: not found")
            continue
        values = ", ".join(f"{key}={value}" for key, value in food.nutrients.items())
        print(f"{code} {food.name}\n   {values}")


def command_aldi() -> None:
    """Read the ALDI food categories and write the products to a TSV file."""
    products = scrape_aldi()
    path = cache_path("aldi/products.tsv")
    lines = [
        f"{product.name}\t{product.price}\t{product.price_per_kg}\t{product.pack}\t{product.category}"
        for product in products
    ]
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"{len(products)} products written to {path}")


def main() -> None:
    """Run one command from the command line."""
    if len(sys.argv) < 2:
        print(__doc__)
        return
    command, *rest = sys.argv[1:]
    if command == "columns":
        command_columns()
    elif command == "aldi":
        command_aldi()
    elif command == "search":
        command_search(rest[0], rest[1:])
    elif command == "show":
        command_show(rest[0], rest[1:])
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
