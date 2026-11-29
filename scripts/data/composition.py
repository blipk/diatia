"""Load the three food composition tables into one common shape.

Each loader returns a mapping from the table's own food code to a
:class:`Composition`: the food name and one value per canonical nutrient
(per 100 g edible portion). A value of ``None`` means "no data".

Sources and licences:

- USDA FoodData Central, SR Legacy (2018), public domain (CC0).
- ANSES Ciqual 2025 (English), CC BY 4.0 / Licence Ouverte Etalab 2.0.
- FSANZ Australian Food Composition Database (AFCD) Release 3,
  CC BY-SA 3.0 AU.
"""

import csv
import io
import re
import zipfile
from dataclasses import dataclass, field
from typing import TYPE_CHECKING

import openpyxl

from common import DAY_SECONDS, NUTRIENT_IDS, fetch_cached

if TYPE_CHECKING:
    from collections.abc import Iterable

#: Composition tables change rarely. Use the cached copy for 30 days.
TABLE_MAX_AGE_SECONDS = 30 * DAY_SECONDS

#: The USDA FoodData Central SR Legacy CSV archive.
USDA_URL = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip"

#: The Ciqual 2025 table in English.
CIQUAL_URL = "https://zenodo.org/records/17550133/files/Table%20Ciqual%202025_ENG_2025_11_03.xlsx?download=1"

#: The AFCD Release 3 nutrient profiles.
AFCD_URL = (
    "https://www.foodstandards.gov.au/sites/default/files/2025-12/AFCD%20Release%203%20-%20Nutrient%20profiles.xlsx"
)

#: kJ in one kcal.
KJ_PER_KCAL = 4.184

#: µg of beta-carotene with the vitamin A activity of 1 µg retinol (RE).
BETA_CAROTENE_PER_RETINOL_EQUIVALENT = 6.0

#: The USDA nutrient ID of each canonical nutrient. SR Legacy has no iodine.
USDA_NUTRIENT_IDS: dict[str, str] = {
    "energy": "1008",
    "protein": "1003",
    "carbohydrate": "1005",
    "fat": "1004",
    "saturatedFat": "1258",
    "sugars": "2000",
    "fiber": "1079",
    "sodium": "1093",
    "calcium": "1087",
    "iron": "1089",
    "magnesium": "1090",
    "phosphorus": "1091",
    "potassium": "1092",
    "zinc": "1095",
    "copper": "1098",
    "manganese": "1101",
    "selenium": "1103",
    "iodine": "1100",
    "vitaminA": "1106",
    "vitaminC": "1162",
    "vitaminD": "1114",
    "vitaminE": "1109",
    "vitaminK": "1185",
    "thiamine": "1165",
    "riboflavin": "1166",
    "niacin": "1167",
    "vitaminB6": "1175",
    "folate": "1190",
    "vitaminB12": "1178",
    "pantothenicAcid": "1170",
}

#: Header patterns (regular expressions on the normalised header) for Ciqual.
CIQUAL_COLUMNS: dict[str, str] = {
    "energy": r"^energy, regulation eu no 1169 2011 \(kcal",
    "protein": r"^protein \(g",
    "carbohydrate": r"^carbohydrate \(g",
    "fat": r"^fat \(g",
    "saturatedFat": r"^fa saturated \(g",
    "sugars": r"^sugars \(g",
    "fiber": r"^fibres \(g",
    "sodium": r"^sodium \(mg",
    "calcium": r"^calcium \(mg",
    "iron": r"^iron \(mg",
    "magnesium": r"^magnesium \(mg",
    "phosphorus": r"^phosphorus \(mg",
    "potassium": r"^potassium \(mg",
    "zinc": r"^zinc \(mg",
    "copper": r"^copper \(mg",
    "manganese": r"^manganese \(mg",
    "selenium": r"^selenium \(µg",
    "iodine": r"^iodine \(µg",
    "vitaminA": r"^vitamin a activity, retinol equivalent",
    "vitaminC": r"^vitamin c \(mg",
    "vitaminD": r"^vitamin d \(µg",
    "vitaminE": r"^alpha-tocopherol",
    "vitaminK": r"^vitamin k1 \(µg",
    "thiamine": r"^vitamin b1 ",
    "riboflavin": r"^vitamin b2 ",
    "niacin": r"^vitamin b3 ",
    "vitaminB6": r"^vitamin b6 \(mg",
    "folate": r"^vitamin b9 or total folates, dietary folate equivalents",
    "vitaminB12": r"^vitamin b12",
    "pantothenicAcid": r"^vitamin b5 ",
}

#: Header patterns (regular expressions on the normalised header) for AFCD.
AFCD_COLUMNS: dict[str, str] = {
    "energy": r"^energy with dietary fibre, equated \(kj\)",
    "protein": r"^protein \(g\)",
    "carbohydrate": r"^available carbohydrate, with sugar alcohols \(g\)",
    "fat": r"^fat, total \(g\)",
    "saturatedFat": r"^total saturated fatty acids.*\(g\)",
    "sugars": r"^total sugars \(g\)",
    "fiber": r"^total dietary fibre \(g\)",
    "sodium": r"^sodium \(na\) \(mg\)",
    "calcium": r"^calcium \(ca\) \(mg\)",
    "iron": r"^iron \(fe\) \(mg\)",
    "magnesium": r"^magnesium \(mg\) \(mg\)",
    "phosphorus": r"^phosphorus \(p\) \(mg\)",
    "potassium": r"^potassium \(k\) \(mg\)",
    "zinc": r"^zinc \(zn\) \(mg\)",
    "copper": r"^copper \(cu\) \(mg\)",
    "manganese": r"^manganese \(mn\) \(mg\)",
    "selenium": r"^selenium \(se\) \(ug\)",
    "iodine": r"^iodine \(i\) \(ug\)",
    "vitaminA": r"^vitamin a retinol equivalents \(ug\)",
    "vitaminC": r"^vitamin c \(mg\)",
    "vitaminD": r"^vitamin d3 equivalents \(ug\)",
    "vitaminE": r"^vitamin e \(mg\)",
    "vitaminK": r"^vitamin k",
    "thiamine": r"^thiamin \(b1\) \(mg\)",
    "riboflavin": r"^riboflavin \(b2\) \(mg\)",
    "niacin": r"^niacin \(b3\) \(mg\)",
    "vitaminB6": r"^pyridoxine \(b6\) \(mg\)",
    "folate": r"^dietary folate equivalents \(ug\)",
    "vitaminB12": r"^cobalamin \(b12\) \(ug\)",
    "pantothenicAcid": r"^pantothenic acid \(b5\) \(mg\)",
}

#: The AFCD sheet with all foods per 100 g.
AFCD_SHEET = "All solids & liquids per 100 g"

#: The row (1-based) of the AFCD column headers.
AFCD_HEADER_ROW = 3


@dataclass
class Composition:
    """The nutrients of one food in one composition table."""

    #: The food code in its table.
    code: str
    #: The food name in its table.
    name: str
    #: One value per canonical nutrient, per 100 g; ``None`` for no data.
    nutrients: dict[str, float | None] = field(default_factory=dict)


@dataclass
class CompositionTable:
    """A loaded composition table."""

    #: The table ID: ``usda``, ``ciqual`` or ``afcd``.
    table_id: str
    #: The foods, keyed by code.
    foods: dict[str, Composition]
    #: The source column of each nutrient, for the review report.
    columns: dict[str, str]


def normalise_header(header: object) -> str:
    """Collapse whitespace and line breaks of a header and make it lower case."""
    return re.sub(r"\s+", " ", str(header)).strip().lower()


def match_columns(headers: "Iterable[object]", patterns: dict[str, str]) -> dict[str, int]:
    """Find the column index of each nutrient by its header pattern."""
    normalised = [normalise_header(header) for header in headers]
    found: dict[str, int] = {}
    for nutrient, pattern in patterns.items():
        for index, header in enumerate(normalised):
            if re.search(pattern, header):
                found[nutrient] = index
                break
    return found


def parse_ciqual_value(raw: object) -> float | None:
    """Parse a Ciqual cell: comma decimals, "traces" and "< x" are 0, "-" is no data."""
    if raw is None:
        return None
    text = str(raw).strip().lower()
    if text in ("", "-"):
        return None
    if text == "traces" or text.startswith("<"):
        return 0.0
    try:
        return float(text.replace(",", "."))
    except ValueError:
        return None


def parse_number(raw: object) -> float | None:
    """Parse a numeric cell, ``None`` for an empty cell."""
    if raw is None or raw == "":
        return None
    try:
        return float(str(raw).replace(",", "."))
    except ValueError:
        return None


def load_usda() -> CompositionTable:
    """Load USDA FoodData Central SR Legacy, keyed by NDB number."""
    body = fetch_cached(USDA_URL, "usda/sr_legacy.zip", TABLE_MAX_AGE_SECONDS)
    wanted = {value: key for key, value in USDA_NUTRIENT_IDS.items()}
    with zipfile.ZipFile(io.BytesIO(body)) as archive:

        def rows(name: str) -> "Iterable[dict[str, str]]":
            """Read one CSV file of the archive."""
            path = next(entry for entry in archive.namelist() if entry.endswith(f"/{name}"))
            with archive.open(path) as handle:
                yield from csv.DictReader(io.TextIOWrapper(handle, encoding="utf-8"))

        ndb_by_fdc = {row["fdc_id"]: row["NDB_number"] for row in rows("sr_legacy_food.csv")}
        foods: dict[str, Composition] = {}
        fdc_to_food: dict[str, Composition] = {}
        for row in rows("food.csv"):
            ndb = ndb_by_fdc.get(row["fdc_id"])
            if ndb is None:
                continue
            food = Composition(code=ndb, name=row["description"], nutrients=dict.fromkeys(NUTRIENT_IDS))
            foods[ndb] = food
            fdc_to_food[row["fdc_id"]] = food
        for row in rows("food_nutrient.csv"):
            nutrient = wanted.get(row["nutrient_id"])
            food = fdc_to_food.get(row["fdc_id"])
            if nutrient is not None and food is not None:
                food.nutrients[nutrient] = parse_number(row["amount"])
    columns = {key: f"FDC nutrient {value}" for key, value in USDA_NUTRIENT_IDS.items()}
    return CompositionTable(table_id="usda", foods=foods, columns=columns)


def load_ciqual() -> CompositionTable:
    """Load ANSES Ciqual 2025 (English), keyed by alim_code."""
    body = fetch_cached(CIQUAL_URL, "ciqual/ciqual_2025_eng.xlsx", TABLE_MAX_AGE_SECONDS)
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    sheet = book.worksheets[0]
    rows = sheet.iter_rows(values_only=True)
    headers = list(next(rows))
    columns = match_columns(headers, CIQUAL_COLUMNS)
    code_index = headers.index("alim_code")
    name_index = headers.index("alim_nom_eng")
    retinol_index = match_columns(headers, {"r": r"^retinol \(µg"}).get("r")
    carotene_index = match_columns(headers, {"b": r"^beta-carotene \(µg"}).get("b")
    foods: dict[str, Composition] = {}
    for row in rows:
        code = str(row[code_index]).strip()
        nutrients: dict[str, float | None] = {
            nutrient: parse_ciqual_value(row[columns[nutrient]]) if nutrient in columns else None
            for nutrient in NUTRIENT_IDS
        }
        if nutrients["vitaminA"] is None and retinol_index is not None and carotene_index is not None:
            retinol = parse_ciqual_value(row[retinol_index])
            carotene = parse_ciqual_value(row[carotene_index])
            if retinol is not None or carotene is not None:
                nutrients["vitaminA"] = (retinol or 0.0) + (carotene or 0.0) / BETA_CAROTENE_PER_RETINOL_EQUIVALENT
        foods[code] = Composition(code=code, name=re.sub(r"\s+", " ", str(row[name_index])), nutrients=nutrients)
    used = {key: normalise_header(headers[index]) for key, index in columns.items()}
    return CompositionTable(table_id="ciqual", foods=foods, columns=used)


def load_afcd() -> CompositionTable:
    """Load FSANZ AFCD Release 3, keyed by Public Food Key."""
    body = fetch_cached(AFCD_URL, "afcd/afcd_r3_nutrient_profiles.xlsx", TABLE_MAX_AGE_SECONDS)
    book = openpyxl.load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    sheet = book[AFCD_SHEET]
    rows = sheet.iter_rows(min_row=AFCD_HEADER_ROW, values_only=True)
    headers = list(next(rows))
    columns = match_columns(headers, AFCD_COLUMNS)
    code_index = headers.index("Public Food Key")
    name_index = headers.index("Food Name")
    foods: dict[str, Composition] = {}
    for row in rows:
        if row[code_index] is None:
            continue
        code = str(row[code_index]).strip()
        nutrients: dict[str, float | None] = {
            nutrient: parse_number(row[columns[nutrient]]) if nutrient in columns else None
            for nutrient in NUTRIENT_IDS
        }
        energy_kj = nutrients["energy"]
        nutrients["energy"] = None if energy_kj is None else energy_kj / KJ_PER_KCAL
        foods[code] = Composition(code=code, name=str(row[name_index]), nutrients=nutrients)
    used = {key: normalise_header(headers[index]) for key, index in columns.items()}
    return CompositionTable(table_id="afcd", foods=foods, columns=used)


#: The loader of each table ID.
LOADERS = {"usda": load_usda, "ciqual": load_ciqual, "afcd": load_afcd}

__all__ = [
    "LOADERS",
    "Composition",
    "CompositionTable",
    "load_afcd",
    "load_ciqual",
    "load_usda",
]
