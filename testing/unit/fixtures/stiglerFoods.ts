/**
 * The 77 foods of the Stigler diet problem.
 *
 * Source: George J. Stigler, "The Cost of Subsistence", Journal of Farm
 * Economics 27 (2), 1945, Table A (August 1939 prices). The numbers are the
 * same as in the Stigler diet sample of Google OR-Tools (Apache 2.0).
 *
 * The 1945 table gives the nutrients that one dollar of each food buys, in
 * these units: energy in 1000 kcal, protein in g, calcium in g, iron in mg,
 * vitamin A in 1000 IU, thiamine, riboflavin, niacin and ascorbic acid in mg.
 * {@link STIGLER_FOODS} converts them to the canonical units (vitamin A stays
 * in IU) and makes one 100 g model portion equal to one 1939 dollar.
 *
 * A test fixture: the regression test of the classic optimum ($39.66 a year)
 * for the solver and the diet model.
 *
 * @packageDocumentation
 */

import type {
    AllergenId,
    AnimalSourceId,
    Food,
    FoodGroupId,
    FoodId,
    NutrientValues,
} from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"

/**
 * The price per kg that makes one 100 g model portion cost exactly 1: the
 * fixture's "portion" is one 1939 dollar of the food, so the model's daily
 * cost is the daily spend in 1939 dollars.
 */
const PRICE_PER_KG_FOR_UNIT_COST = 10

/** The food groups of this fixture that the modern taxonomy renamed. */
const GROUP_RENAMES: Readonly<Record<string, FoodGroupId>> = {
    sweets    : "sweets-snacks",
    beverages : "sweets-snacks",
}

/** Grams in one avoirdupois pound. */
const GRAMS_PER_POUND = 453.592

/** Grams in one avoirdupois ounce. */
const GRAMS_PER_OUNCE = 28.3495

/** kcal in one energy unit of the 1945 table (1000 kcal). */
const KCAL_PER_TABLE_UNIT = 1000

/** mg in one calcium unit of the 1945 table (1 g). */
const MG_PER_TABLE_CALCIUM_UNIT = 1000

/** IU in one vitamin A unit of the 1945 table (1000 IU). */
const IU_PER_TABLE_VITAMIN_A_UNIT = 1000

/** Net ounces in a US No. 2 can. */
const CAN_NO_2_OUNCES = 20

/** Net ounces in a US No. 2½ can. */
const CAN_NO_2_HALF_OUNCES = 29

/** Items in one dozen. */
const DOZEN = 12

/** Approximate grams of one quart of milk. */
const MILK_QUART_GRAMS = 975

/** Approximate grams of one half pint of cream. */
const CREAM_HALF_PINT_GRAMS = 240

/** Approximate grams of one half pint of mayonnaise. */
const MAYONNAISE_HALF_PINT_GRAMS = 220

/** Approximate grams of one egg in its shell. */
const EGG_GRAMS = 57

/** Approximate grams of one whole lemon. */
const LEMON_GRAMS = 110

/** Approximate grams of one whole orange. */
const ORANGE_GRAMS = 180

/** Approximate grams of one head of lettuce. */
const LETTUCE_HEAD_GRAMS = 540

/**
 * The nine nutrient values of one row, in the units and order of the 1945
 * table.
 */
type TableNutrients = readonly [
    energy: number,
    protein: number,
    calcium: number,
    iron: number,
    vitaminA: number,
    thiamine: number,
    riboflavin: number,
    niacin: number,
    ascorbicAcid: number,
]

/** One row of the 1945 table, with the classification of this project. */
interface StiglerRow {
    /** The food ID. */
    id         : FoodId
    /** The commodity name. */
    name       : string
    /** The purchase unit. */
    unit       : string
    /** The price of one purchase unit in cents (August 1939). */
    cents      : number
    /** The nutrients per dollar, in the units of the 1945 table. */
    perDollar  : TableNutrients
    /** The culinary food group (1945-era names). */
    group      : string
    /** The approximate grams of one purchase unit, as purchased. */
    grams      : number
    /** The plant families (not used by the fixture). */
    plants?    : readonly string[]
    /** The animal sources. Empty when not given. */
    animals?   : readonly AnimalSourceId[]
    /** The allergens. Empty when not given. */
    allergens? : readonly AllergenId[]
}

/**
 * Convert pounds to grams.
 *
 * @param count - the number of pounds
 * @returns the grams
 */
const pounds = ( count: number ): number => count * GRAMS_PER_POUND

/**
 * Convert ounces to grams.
 *
 * @param count - the number of ounces
 * @returns the grams
 */
const ounces = ( count: number ): number => count * GRAMS_PER_OUNCE

/** The rows of the 1945 table, in table order. */
const STIGLER_ROWS: readonly StiglerRow[] = [
    {
        id        : "wheat-flour",
        name      : "Wheat Flour (Enriched)",
        unit      : "10 lb.",
        cents     : 36,
        perDollar : [ 44.7, 1411, 2, 365, 0, 55.4, 33.3, 441, 0 ],
        group     : "grains",
        grams     : pounds( 10 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "macaroni",
        name      : "Macaroni",
        unit      : "1 lb.",
        cents     : 14.1,
        perDollar : [ 11.6, 418, 0.7, 54, 0, 3.2, 1.9, 68, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "wheat-cereal",
        name      : "Wheat Cereal (Enriched)",
        unit      : "28 oz.",
        cents     : 24.2,
        perDollar : [ 11.8, 377, 14.4, 175, 0, 14.4, 8.8, 114, 0 ],
        group     : "grains",
        grams     : ounces( 28 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "corn-flakes",
        name      : "Corn Flakes",
        unit      : "8 oz.",
        cents     : 7.1,
        perDollar : [ 11.4, 252, 0.1, 56, 0, 13.5, 2.3, 68, 0 ],
        group     : "grains",
        grams     : ounces( 8 ),
        plants    : [ "grasses" ],
        // Malt flavouring from barley.
        allergens : [ "gluten" ],
    },
    {
        id        : "corn-meal",
        name      : "Corn Meal",
        unit      : "1 lb.",
        cents     : 4.6,
        perDollar : [ 36.0, 897, 1.7, 99, 30.9, 17.4, 7.9, 106, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
    },
    {
        id        : "hominy-grits",
        name      : "Hominy Grits",
        unit      : "24 oz.",
        cents     : 8.5,
        perDollar : [ 28.6, 680, 0.8, 80, 0, 10.6, 1.6, 110, 0 ],
        group     : "grains",
        grams     : ounces( 24 ),
        plants    : [ "grasses" ],
    },
    {
        id        : "rice",
        name      : "Rice",
        unit      : "1 lb.",
        cents     : 7.5,
        perDollar : [ 21.2, 460, 0.6, 41, 0, 2, 4.8, 60, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
    },
    {
        id        : "rolled-oats",
        name      : "Rolled Oats",
        unit      : "1 lb.",
        cents     : 7.1,
        perDollar : [ 25.3, 907, 5.1, 341, 0, 37.1, 8.9, 64, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        // Oats that are not certified gluten-free are usually contaminated.
        allergens : [ "gluten" ],
    },
    {
        id        : "white-bread",
        name      : "White Bread (Enriched)",
        unit      : "1 lb.",
        cents     : 7.9,
        perDollar : [ 15.0, 488, 2.5, 115, 0, 13.8, 8.5, 126, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "whole-wheat-bread",
        name      : "Whole Wheat Bread",
        unit      : "1 lb.",
        cents     : 9.1,
        perDollar : [ 12.2, 484, 2.7, 125, 0, 13.9, 6.4, 160, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "rye-bread",
        name      : "Rye Bread",
        unit      : "1 lb.",
        cents     : 9.1,
        perDollar : [ 12.4, 439, 1.1, 82, 0, 9.9, 3, 66, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "pound-cake",
        name      : "Pound Cake",
        unit      : "1 lb.",
        cents     : 24.8,
        perDollar : [ 8.0, 130, 0.4, 31, 18.9, 2.8, 3, 17, 0 ],
        group     : "sweets",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        animals   : [ "dairy", "eggs" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "soda-crackers",
        name      : "Soda Crackers",
        unit      : "1 lb.",
        cents     : 15.1,
        perDollar : [ 12.5, 288, 0.5, 50, 0, 0, 0, 0, 0 ],
        group     : "grains",
        grams     : pounds( 1 ),
        plants    : [ "grasses" ],
        allergens : [ "gluten" ],
    },
    {
        id        : "milk",
        name      : "Milk",
        unit      : "1 qt.",
        cents     : 11,
        perDollar : [ 6.1, 310, 10.5, 18, 16.8, 4, 16, 7, 177 ],
        group     : "dairy",
        grams     : MILK_QUART_GRAMS,
        animals   : [ "dairy" ],
    },
    {
        id        : "evaporated-milk",
        name      : "Evaporated Milk (can)",
        unit      : "14.5 oz.",
        cents     : 6.7,
        perDollar : [ 8.4, 422, 15.1, 9, 26, 3, 23.5, 11, 60 ],
        group     : "dairy",
        grams     : ounces( 14.5 ),
        animals   : [ "dairy" ],
    },
    {
        id        : "butter",
        name      : "Butter",
        unit      : "1 lb.",
        cents     : 30.8,
        perDollar : [ 10.8, 9, 0.2, 3, 44.2, 0, 0.2, 2, 0 ],
        group     : "fats-oils",
        grams     : pounds( 1 ),
        animals   : [ "dairy" ],
    },
    {
        id        : "oleomargarine",
        name      : "Oleomargarine",
        unit      : "1 lb.",
        cents     : 16.1,
        perDollar : [ 20.6, 17, 0.6, 6, 55.8, 0.2, 0, 0, 0 ],
        group     : "fats-oils",
        grams     : pounds( 1 ),
        // 1939 margarine: mixed vegetable oils churned with skim milk.
        animals   : [ "dairy" ],
    },
    {
        id        : "eggs",
        name      : "Eggs",
        unit      : "1 doz.",
        cents     : 32.6,
        perDollar : [ 2.9, 238, 1.0, 52, 18.6, 2.8, 6.5, 1, 0 ],
        group     : "eggs",
        grams     : DOZEN * EGG_GRAMS,
        animals   : [ "eggs" ],
    },
    {
        id        : "cheddar-cheese",
        name      : "Cheese (Cheddar)",
        unit      : "1 lb.",
        cents     : 24.2,
        perDollar : [ 7.4, 448, 16.4, 19, 28.1, 0.8, 10.3, 4, 0 ],
        group     : "dairy",
        grams     : pounds( 1 ),
        animals   : [ "dairy" ],
    },
    {
        id        : "cream",
        name      : "Cream",
        unit      : "1/2 pt.",
        cents     : 14.1,
        perDollar : [ 3.5, 49, 1.7, 3, 16.9, 0.6, 2.5, 0, 17 ],
        group     : "dairy",
        grams     : CREAM_HALF_PINT_GRAMS,
        animals   : [ "dairy" ],
    },
    {
        id        : "peanut-butter",
        name      : "Peanut Butter",
        unit      : "1 lb.",
        cents     : 17.9,
        perDollar : [ 15.7, 661, 1.0, 48, 0, 9.6, 8.1, 471, 0 ],
        group     : "legumes",
        grams     : pounds( 1 ),
        plants    : [ "legumes" ],
        allergens : [ "peanut" ],
    },
    {
        id        : "mayonnaise",
        name      : "Mayonnaise",
        unit      : "1/2 pt.",
        cents     : 16.7,
        perDollar : [ 8.6, 18, 0.2, 8, 2.7, 0.4, 0.5, 0, 0 ],
        group     : "fats-oils",
        grams     : MAYONNAISE_HALF_PINT_GRAMS,
        animals   : [ "eggs" ],
    },
    {
        id        : "crisco",
        name      : "Crisco",
        unit      : "1 lb.",
        cents     : 20.3,
        perDollar : [ 20.1, 0, 0, 0, 0, 0, 0, 0, 0 ],
        group     : "fats-oils",
        grams     : pounds( 1 ),
    },
    {
        id        : "lard",
        name      : "Lard",
        unit      : "1 lb.",
        cents     : 9.8,
        perDollar : [ 41.7, 0, 0, 0, 0.2, 0, 0.5, 5, 0 ],
        group     : "fats-oils",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "sirloin-steak",
        name      : "Sirloin Steak",
        unit      : "1 lb.",
        cents     : 39.6,
        perDollar : [ 2.9, 166, 0.1, 34, 0.2, 2.1, 2.9, 69, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "round-steak",
        name      : "Round Steak",
        unit      : "1 lb.",
        cents     : 36.4,
        perDollar : [ 2.2, 214, 0.1, 32, 0.4, 2.5, 2.4, 87, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "rib-roast",
        name      : "Rib Roast",
        unit      : "1 lb.",
        cents     : 29.2,
        perDollar : [ 3.4, 213, 0.1, 33, 0, 0, 2, 0, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "chuck-roast",
        name      : "Chuck Roast",
        unit      : "1 lb.",
        cents     : 22.6,
        perDollar : [ 3.6, 309, 0.2, 46, 0.4, 1, 4, 120, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "plate-beef",
        name      : "Plate",
        unit      : "1 lb.",
        cents     : 14.6,
        perDollar : [ 8.5, 404, 0.2, 62, 0, 0.9, 0, 0, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "beef-liver",
        name      : "Liver (Beef)",
        unit      : "1 lb.",
        cents     : 26.8,
        perDollar : [ 2.2, 333, 0.2, 139, 169.2, 6.4, 50.8, 316, 525 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "leg-of-lamb",
        name      : "Leg of Lamb",
        unit      : "1 lb.",
        cents     : 27.6,
        perDollar : [ 3.1, 245, 0.1, 20, 0, 2.8, 3.9, 86, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "lamb-chops",
        name      : "Lamb Chops (Rib)",
        unit      : "1 lb.",
        cents     : 36.6,
        perDollar : [ 3.3, 140, 0.1, 15, 0, 1.7, 2.7, 54, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "pork-chops",
        name      : "Pork Chops",
        unit      : "1 lb.",
        cents     : 30.7,
        perDollar : [ 3.5, 196, 0.2, 30, 0, 17.4, 2.7, 60, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "pork-loin-roast",
        name      : "Pork Loin Roast",
        unit      : "1 lb.",
        cents     : 24.2,
        perDollar : [ 4.4, 249, 0.3, 37, 0, 18.2, 3.6, 79, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "bacon",
        name      : "Bacon",
        unit      : "1 lb.",
        cents     : 25.6,
        perDollar : [ 10.4, 152, 0.2, 23, 0, 1.8, 1.8, 71, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "smoked-ham",
        name      : "Ham, smoked",
        unit      : "1 lb.",
        cents     : 27.4,
        perDollar : [ 6.7, 212, 0.2, 31, 0, 9.9, 3.3, 50, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "salt-pork",
        name      : "Salt Pork",
        unit      : "1 lb.",
        cents     : 16,
        perDollar : [ 18.8, 164, 0.1, 26, 0, 1.4, 1.8, 0, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "roasting-chicken",
        name      : "Roasting Chicken",
        unit      : "1 lb.",
        cents     : 30.3,
        perDollar : [ 1.8, 184, 0.1, 30, 0.1, 0.9, 1.8, 68, 46 ],
        group     : "poultry",
        grams     : pounds( 1 ),
        animals   : [ "poultry" ],
    },
    {
        id        : "veal-cutlets",
        name      : "Veal Cutlets",
        unit      : "1 lb.",
        cents     : 42.3,
        perDollar : [ 1.7, 156, 0.1, 24, 0, 1.4, 2.4, 57, 0 ],
        group     : "meat",
        grams     : pounds( 1 ),
        animals   : [ "meat" ],
    },
    {
        id        : "pink-salmon",
        name      : "Salmon, Pink (can)",
        unit      : "16 oz.",
        cents     : 13,
        perDollar : [ 5.8, 705, 6.8, 45, 3.5, 1, 4.9, 209, 0 ],
        group     : "seafood",
        grams     : ounces( 16 ),
        animals   : [ "fish" ],
    },
    {
        id        : "apples",
        name      : "Apples",
        unit      : "1 lb.",
        cents     : 4.4,
        perDollar : [ 5.8, 27, 0.5, 36, 7.3, 3.6, 2.7, 5, 544 ],
        group     : "fruits",
        grams     : pounds( 1 ),
        plants    : [ "rose-family" ],
    },
    {
        id        : "bananas",
        name      : "Bananas",
        unit      : "1 lb.",
        cents     : 6.1,
        perDollar : [ 4.9, 60, 0.4, 30, 17.4, 2.5, 3.5, 28, 498 ],
        group     : "fruits",
        grams     : pounds( 1 ),
        plants    : [ "bananas" ],
    },
    {
        id        : "lemons",
        name      : "Lemons",
        unit      : "1 doz.",
        cents     : 26,
        perDollar : [ 1.0, 21, 0.5, 14, 0, 0.5, 0, 4, 952 ],
        group     : "fruits",
        grams     : DOZEN * LEMON_GRAMS,
        plants    : [ "citrus" ],
    },
    {
        id        : "oranges",
        name      : "Oranges",
        unit      : "1 doz.",
        cents     : 30.9,
        perDollar : [ 2.2, 40, 1.1, 18, 11.1, 3.6, 1.3, 10, 1998 ],
        group     : "fruits",
        grams     : DOZEN * ORANGE_GRAMS,
        plants    : [ "citrus" ],
    },
    {
        id        : "green-beans",
        name      : "Green Beans",
        unit      : "1 lb.",
        cents     : 7.1,
        perDollar : [ 2.4, 138, 3.7, 80, 69, 4.3, 5.8, 37, 862 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "legumes" ],
    },
    {
        id        : "cabbage",
        name      : "Cabbage",
        unit      : "1 lb.",
        cents     : 3.7,
        perDollar : [ 2.6, 125, 4.0, 36, 7.2, 9, 4.5, 26, 5369 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "brassicas" ],
    },
    {
        id        : "carrots",
        name      : "Carrots",
        unit      : "1 bunch",
        cents     : 4.7,
        perDollar : [ 2.7, 73, 2.8, 43, 188.5, 6.1, 4.3, 89, 608 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "umbellifers" ],
    },
    {
        id        : "celery",
        name      : "Celery",
        unit      : "1 stalk",
        cents     : 7.3,
        perDollar : [ 0.9, 51, 3.0, 23, 0.9, 1.4, 1.4, 9, 313 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "umbellifers" ],
    },
    {
        id        : "lettuce",
        name      : "Lettuce",
        unit      : "1 head",
        cents     : 8.2,
        perDollar : [ 0.4, 27, 1.1, 22, 112.4, 1.8, 3.4, 11, 449 ],
        group     : "vegetables",
        grams     : LETTUCE_HEAD_GRAMS,
        plants    : [ "asters" ],
    },
    {
        id        : "onions",
        name      : "Onions",
        unit      : "1 lb.",
        cents     : 3.6,
        perDollar : [ 5.8, 166, 3.8, 59, 16.6, 4.7, 5.9, 21, 1184 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "alliums" ],
    },
    {
        id        : "potatoes",
        name      : "Potatoes",
        unit      : "15 lb.",
        cents     : 34,
        perDollar : [ 14.3, 336, 1.8, 118, 6.7, 29.4, 7.1, 198, 2522 ],
        group     : "vegetables",
        grams     : pounds( 15 ),
        plants    : [ "nightshades" ],
    },
    {
        id        : "spinach",
        name      : "Spinach",
        unit      : "1 lb.",
        cents     : 8.1,
        perDollar : [ 1.1, 106, 0, 138, 918.4, 5.7, 13.8, 33, 2755 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "amaranths" ],
    },
    {
        id        : "sweet-potatoes",
        name      : "Sweet Potatoes",
        unit      : "1 lb.",
        cents     : 5.1,
        perDollar : [ 9.6, 138, 2.7, 54, 290.7, 8.4, 5.4, 83, 1912 ],
        group     : "vegetables",
        grams     : pounds( 1 ),
        plants    : [ "morning-glories" ],
    },
    {
        id        : "canned-peaches",
        name      : "Peaches (can)",
        unit      : "No. 2 1/2",
        cents     : 16.8,
        perDollar : [ 3.7, 20, 0.4, 10, 21.5, 0.5, 1, 31, 196 ],
        group     : "fruits",
        grams     : ounces( CAN_NO_2_HALF_OUNCES ),
        plants    : [ "rose-family" ],
    },
    {
        id        : "canned-pears",
        name      : "Pears (can)",
        unit      : "No. 2 1/2",
        cents     : 20.4,
        perDollar : [ 3.0, 8, 0.3, 8, 0.8, 0.8, 0.8, 5, 81 ],
        group     : "fruits",
        grams     : ounces( CAN_NO_2_HALF_OUNCES ),
        plants    : [ "rose-family" ],
    },
    {
        id        : "canned-pineapple",
        name      : "Pineapple (can)",
        unit      : "No. 2 1/2",
        cents     : 21.3,
        perDollar : [ 2.4, 16, 0.4, 8, 2, 2.8, 0.8, 7, 399 ],
        group     : "fruits",
        grams     : ounces( CAN_NO_2_HALF_OUNCES ),
        plants    : [ "bromeliads" ],
    },
    {
        id        : "canned-asparagus",
        name      : "Asparagus (can)",
        unit      : "No. 2",
        cents     : 27.7,
        perDollar : [ 0.4, 33, 0.3, 12, 16.3, 1.4, 2.1, 17, 272 ],
        group     : "vegetables",
        grams     : ounces( CAN_NO_2_OUNCES ),
        plants    : [ "asparagus" ],
    },
    {
        id        : "canned-green-beans",
        name      : "Green Beans (can)",
        unit      : "No. 2",
        cents     : 10,
        perDollar : [ 1.0, 54, 2, 65, 53.9, 1.6, 4.3, 32, 431 ],
        group     : "vegetables",
        grams     : ounces( CAN_NO_2_OUNCES ),
        plants    : [ "legumes" ],
    },
    {
        id        : "pork-and-beans",
        name      : "Pork and Beans (can)",
        unit      : "16 oz.",
        cents     : 7.1,
        perDollar : [ 7.5, 364, 4, 134, 3.5, 8.3, 7.7, 56, 0 ],
        group     : "legumes",
        grams     : ounces( 16 ),
        // Navy beans in tomato sauce with salt pork.
        plants    : [ "legumes", "nightshades" ],
        animals   : [ "meat" ],
    },
    {
        id        : "canned-corn",
        name      : "Corn (can)",
        unit      : "No. 2",
        cents     : 10.4,
        perDollar : [ 5.2, 136, 0.2, 16, 12, 1.6, 2.7, 42, 218 ],
        group     : "vegetables",
        grams     : ounces( CAN_NO_2_OUNCES ),
        plants    : [ "grasses" ],
    },
    {
        id        : "canned-peas",
        name      : "Peas (can)",
        unit      : "No. 2",
        cents     : 13.8,
        perDollar : [ 2.3, 136, 0.6, 45, 34.9, 4.9, 2.5, 37, 370 ],
        group     : "vegetables",
        grams     : ounces( CAN_NO_2_OUNCES ),
        plants    : [ "legumes" ],
    },
    {
        id        : "canned-tomatoes",
        name      : "Tomatoes (can)",
        unit      : "No. 2",
        cents     : 8.6,
        perDollar : [ 1.3, 63, 0.7, 38, 53.2, 3.4, 2.5, 36, 1253 ],
        group     : "vegetables",
        grams     : ounces( CAN_NO_2_OUNCES ),
        plants    : [ "nightshades" ],
    },
    {
        id        : "tomato-soup",
        name      : "Tomato Soup (can)",
        unit      : "10 1/2 oz.",
        cents     : 7.6,
        perDollar : [ 1.6, 71, 0.6, 43, 57.9, 3.5, 2.4, 67, 862 ],
        group     : "vegetables",
        grams     : ounces( 10.5 ),
        plants    : [ "nightshades", "grasses" ],
        // Condensed tomato soup is thickened with wheat flour.
        allergens : [ "gluten" ],
    },
    {
        id        : "dried-peaches",
        name      : "Peaches, Dried",
        unit      : "1 lb.",
        cents     : 15.7,
        perDollar : [ 8.5, 87, 1.7, 173, 86.8, 1.2, 4.3, 55, 57 ],
        group     : "fruits",
        grams     : pounds( 1 ),
        plants    : [ "rose-family" ],
    },
    {
        id        : "dried-prunes",
        name      : "Prunes, Dried",
        unit      : "1 lb.",
        cents     : 9,
        perDollar : [ 12.8, 99, 2.5, 154, 85.7, 3.9, 4.3, 65, 257 ],
        group     : "fruits",
        grams     : pounds( 1 ),
        plants    : [ "rose-family" ],
    },
    {
        id        : "raisins",
        name      : "Raisins, Dried",
        unit      : "15 oz.",
        cents     : 9.4,
        perDollar : [ 13.5, 104, 2.5, 136, 4.5, 6.3, 1.4, 24, 136 ],
        group     : "fruits",
        grams     : ounces( 15 ),
        plants    : [ "grapes" ],
    },
    {
        id        : "dried-peas",
        name      : "Peas, Dried",
        unit      : "1 lb.",
        cents     : 7.9,
        perDollar : [ 20.0, 1367, 4.2, 345, 2.9, 28.7, 18.4, 162, 0 ],
        group     : "legumes",
        grams     : pounds( 1 ),
        plants    : [ "legumes" ],
    },
    {
        id        : "lima-beans-dried",
        name      : "Lima Beans, Dried",
        unit      : "1 lb.",
        cents     : 8.9,
        perDollar : [ 17.4, 1055, 3.7, 459, 5.1, 26.9, 38.2, 93, 0 ],
        group     : "legumes",
        grams     : pounds( 1 ),
        plants    : [ "legumes" ],
    },
    {
        id        : "navy-beans-dried",
        name      : "Navy Beans, Dried",
        unit      : "1 lb.",
        cents     : 5.9,
        perDollar : [ 26.9, 1691, 11.4, 792, 0, 38.4, 24.6, 217, 0 ],
        group     : "legumes",
        grams     : pounds( 1 ),
        plants    : [ "legumes" ],
    },
    {
        id        : "coffee",
        name      : "Coffee",
        unit      : "1 lb.",
        cents     : 22.4,
        perDollar : [ 0, 0, 0, 0, 0, 4, 5.1, 50, 0 ],
        group     : "beverages",
        grams     : pounds( 1 ),
        plants    : [ "coffee-family" ],
    },
    {
        id        : "tea",
        name      : "Tea",
        unit      : "1/4 lb.",
        cents     : 17.4,
        perDollar : [ 0, 0, 0, 0, 0, 0, 2.3, 42, 0 ],
        group     : "beverages",
        grams     : pounds( 0.25 ),
        plants    : [ "tea-family" ],
    },
    {
        id        : "cocoa",
        name      : "Cocoa",
        unit      : "8 oz.",
        cents     : 8.6,
        perDollar : [ 8.7, 237, 3, 72, 0, 2, 11.9, 40, 0 ],
        group     : "beverages",
        grams     : ounces( 8 ),
        plants    : [ "mallows" ],
    },
    {
        id        : "chocolate",
        name      : "Chocolate",
        unit      : "8 oz.",
        cents     : 16.2,
        perDollar : [ 8.0, 77, 1.3, 39, 0, 0.9, 3.4, 14, 0 ],
        group     : "sweets",
        grams     : ounces( 8 ),
        plants    : [ "mallows" ],
    },
    {
        id        : "sugar",
        name      : "Sugar",
        unit      : "10 lb.",
        cents     : 51.7,
        perDollar : [ 34.9, 0, 0, 0, 0, 0, 0, 0, 0 ],
        group     : "sweets",
        grams     : pounds( 10 ),
        // Cane (grass) or beet (amaranth) sugar: the table does not say.
    },
    {
        id        : "corn-syrup",
        name      : "Corn Syrup",
        unit      : "24 oz.",
        cents     : 13.7,
        perDollar : [ 14.7, 0, 0.5, 74, 0, 0, 0, 5, 0 ],
        group     : "sweets",
        grams     : ounces( 24 ),
        plants    : [ "grasses" ],
    },
    {
        id        : "molasses",
        name      : "Molasses",
        unit      : "18 oz.",
        cents     : 13.6,
        perDollar : [ 9.0, 0, 10.3, 244, 0, 1.9, 7.5, 146, 0 ],
        group     : "sweets",
        grams     : ounces( 18 ),
        plants    : [ "grasses" ],
    },
    {
        id        : "strawberry-preserves",
        name      : "Strawberry Preserves",
        unit      : "1 lb.",
        cents     : 20.5,
        perDollar : [ 6.4, 11, 0.4, 7, 0.2, 0.2, 0.4, 3, 0 ],
        group     : "sweets",
        grams     : pounds( 1 ),
        plants    : [ "rose-family" ],
    },
]

/**
 * Convert the nutrients of one row to the canonical units.
 *
 * @param values - the nutrients in the units of the 1945 table
 * @returns the nutrients in canonical units
 */
const toCanonicalNutrients = ( values: TableNutrients ): NutrientValues => {
    const [
        energy,
        protein,
        calcium,
        iron,
        vitaminA,
        thiamine,
        riboflavin,
        niacin,
        ascorbicAcid,
    ] = values
    const none = Object.fromEntries(
        NUTRIENT_IDS.map( ( id ) => [ id, null ] ),
    ) as NutrientValues
    return {
        ...none,
        energy   : energy * KCAL_PER_TABLE_UNIT,
        protein,
        calcium  : calcium * MG_PER_TABLE_CALCIUM_UNIT,
        iron,
        // IU, not µg: the fixture's targets use the 1943 IU values.
        vitaminA : vitaminA * IU_PER_TABLE_VITAMIN_A_UNIT,
        thiamine,
        riboflavin,
        niacin,
        vitaminC : ascorbicAcid,
    }
}

/**
 * Convert one row to a food record in which one 100 g portion is one 1939
 * dollar of the food.
 *
 * @param row - the table row
 * @returns the food
 */
const toFood = ( row: StiglerRow ): Food => ( {
    id               : row.id,
    name             : row.name,
    icon             : "",
    group            : GROUP_RENAMES[ row.group ] ?? ( row.group as FoodGroupId ),
    kinds            : [],
    plantFamilies    : [],
    animalSources    : row.animals ?? [],
    allergens        : row.allergens ?? [],
    traits           : [],
    nutrientsPer100g : toCanonicalNutrients( row.perDollar ),
    pricePerKg       : PRICE_PER_KG_FOR_UNIT_COST,
    ediblePortion    : 1,
    unit             : null,
    defaultLimit     : null,
    price            : {
        source : "converted",
        period : "1939-08",
        detail : `${row.cents} cents per ${row.unit} (${
            Math.round( row.grams )
        } g)`,
    },
    composition: { code: row.id, name: row.name },
} )

/** The 77 foods of 1939, with one dollar of each as one model portion. */
const STIGLER_FOODS: readonly Food[] = STIGLER_ROWS.map( toFood )

export { STIGLER_FOODS }
