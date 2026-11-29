#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["openpyxl>=3.1"]
# ///
"""Download the composition tables into the cache and print their headers.

A helper for curation: run it once to see the column names of each table.
"""

import csv
import io
import zipfile

import openpyxl

from common import cache_path, fetch_cached
from composition import AFCD_URL, CIQUAL_URL, TABLE_MAX_AGE_SECONDS, USDA_URL

#: Rows to print from the top of each spreadsheet.
PREVIEW_ROWS = 4


def preview_xlsx(name: str, url: str) -> None:
    """Download a spreadsheet and print the first rows of each sheet."""
    body = fetch_cached(url, name, TABLE_MAX_AGE_SECONDS)
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    for sheet in book.worksheets:
        print(f"== {name} / {sheet.title} ({sheet.max_row} rows x {sheet.max_column} cols)")
        for index, row in enumerate(sheet.iter_rows(values_only=True)):
            if index >= PREVIEW_ROWS:
                break
            print([cell for cell in row if cell is not None][:80])


def preview_usda() -> None:
    """Download the USDA archive and print its files and nutrient list."""
    body = fetch_cached(USDA_URL, "usda/sr_legacy.zip", TABLE_MAX_AGE_SECONDS)
    with zipfile.ZipFile(io.BytesIO(body)) as archive:
        print("== usda files:", archive.namelist())
        nutrient_name = next(name for name in archive.namelist() if name.endswith("/nutrient.csv") or name == "nutrient.csv")
        with archive.open(nutrient_name) as handle:
            reader = csv.DictReader(io.TextIOWrapper(handle, encoding="utf-8"))
            rows = list(reader)
    out = cache_path("usda/nutrients.tsv")
    out.write_text("\n".join("\t".join(row.values()) for row in rows), encoding="utf-8")
    print(f"   wrote {len(rows)} nutrient rows to {out}")


def main() -> None:
    """Preview all three tables."""
    preview_usda()
    preview_xlsx("ciqual/ciqual_2025_eng.xlsx", CIQUAL_URL)
    preview_xlsx("afcd/afcd_r3_nutrient_profiles.xlsx", AFCD_URL)


if __name__ == "__main__":
    main()
