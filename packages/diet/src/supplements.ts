/**
 * Vitamin and mineral supplements that a diet can use when the user adds
 * them.
 *
 * A supplement is a `Food` of the "supplements" group with a
 * `SupplementDose`. The dose is in the unit of the active ingredient,
 * for example "250 µg" of vitamin B12 or "600 mg" of elemental calcium. A
 * combination product (for example a multivitamin) has no single active
 * ingredient, so its dose is a percentage of its label dose.
 *
 * In the model, one gram of a supplement is one dose unit. So the model can
 * use a supplement like any other food: its nutrients per 100 g are the
 * nutrients of 100 dose units, and its daily amount is its dose. The
 * prices are estimates of typical store-brand prices in US dollars,
 * converted to the data set currency.
 *
 * @packageDocumentation
 */

import type {
    CurrencyCode,
    ExchangeRates,
    Food,
    FoodId,
    NutrientId,
    NutrientValues,
    SupplementCategoryId,
    SupplementDose,
} from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"

import { convertCurrency } from "./currency.ts"
import { RATES_SNAPSHOT } from "./datasets/generated/rates.ts"
import { GRAMS_PER_KG, GRAMS_PER_PORTION } from "./economics.ts"

/** The model grams of one dose unit. */
const GRAMS_PER_DOSE_UNIT = 1

/** The dose units in one 100 g model portion. */
const DOSE_UNITS_PER_PORTION = GRAMS_PER_PORTION / GRAMS_PER_DOSE_UNIT

/** The dose unit of a combination product: a percentage of the label. */
const SUPPLEMENT_PERCENT_UNIT = "%"

/** The label dose of a combination product, in percent. */
const FULL_LABEL_PERCENT = 100

/** The dose step of a combination product: a quarter of the label dose. */
const LABEL_PERCENT_STEP = 25

/** The currency of the estimated prices. */
const ESTIMATE_CURRENCY: CurrencyCode = "USD"

/** The year of the estimated prices. */
const ESTIMATE_YEAR = "2026"

/** The display names of the supplement categories. */
const SUPPLEMENT_CATEGORIES: Readonly<Record<SupplementCategoryId, string>> = {
    combination : "Combinations",
    vitamin     : "Vitamins",
    mineral     : "Minerals",
}

/** The description of one supplement. */
interface SupplementDefinition {
    /** The food ID. */
    id        : FoodId
    /** The display name. */
    name      : string
    /** The category. */
    category  : SupplementCategoryId
    /** The active ingredient and its chemical form, in words. */
    form      : string
    /** The dose unit: "µg", "mg", or "%" of the label dose. */
    unit      : string
    /** The dose of one typical tablet, in the unit. */
    label     : number
    /** The step of a dose field, in the unit. */
    step      : number
    /** The estimated price of the label dose, in US dollars. */
    priceUsd  : number
    /** The nutrients of the label dose, in canonical units. */
    nutrients : Partial<Record<NutrientId, number>>
}

/** The supplements, in display order. */
const SUPPLEMENTS: readonly SupplementDefinition[] = [
    {
        id       : "supplement-multivitamin",
        name     : "Multivitamin & minerals",
        category : "combination",
        form:
            "A typical adult A–Z tablet (about 100% of most daily values). 100% is one tablet.",
        unit      : SUPPLEMENT_PERCENT_UNIT,
        label     : FULL_LABEL_PERCENT,
        step      : LABEL_PERCENT_STEP,
        priceUsd  : 0.08,
        nutrients : {
            vitaminA        : 750,
            vitaminC        : 90,
            vitaminD        : 25,
            vitaminE        : 15,
            vitaminK        : 30,
            thiamine        : 1.2,
            riboflavin      : 1.3,
            niacin          : 16,
            vitaminB6       : 1.7,
            folate          : 400,
            vitaminB12      : 6,
            pantothenicAcid : 5,
            calcium         : 200,
            iron            : 8,
            iodine          : 150,
            magnesium       : 50,
            zinc            : 11,
            selenium        : 55,
            copper          : 0.9,
            manganese       : 2.3,
            potassium       : 80,
        },
    },
    {
        id       : "supplement-b-complex",
        name     : "Vitamin B complex",
        category : "combination",
        form:
            "A B-50 tablet: 50 mg each of B1, B2, B3 (niacinamide), B5 and B6, 400 µg folic acid and 50 µg B12. 100% is one tablet.",
        unit      : SUPPLEMENT_PERCENT_UNIT,
        label     : FULL_LABEL_PERCENT,
        step      : LABEL_PERCENT_STEP,
        priceUsd  : 0.08,
        nutrients : {
            thiamine        : 50,
            riboflavin      : 50,
            niacin          : 50,
            pantothenicAcid : 50,
            vitaminB6       : 50,
            folate          : 680,
            vitaminB12      : 50,
        },
    },
    {
        id       : "supplement-calcium-d3",
        name     : "Calcium + vitamin D3",
        category : "combination",
        form:
            "Elemental calcium as calcium carbonate, with 10 µg (400 IU) of vitamin D3 for each 600 mg",
        unit      : "mg",
        label     : 600,
        step      : 50,
        priceUsd  : 0.06,
        nutrients : { calcium: 600, vitaminD: 10 },
    },
    {
        id       : "supplement-d3-k2",
        name     : "Vitamin D3 + K2",
        category : "combination",
        form:
            "Vitamin D3 as cholecalciferol, with 100 µg of vitamin K2 (menaquinone-7) for each 25 µg",
        unit      : "µg",
        label     : 25,
        step      : 5,
        priceUsd  : 0.1,
        nutrients : { vitaminD: 25, vitaminK: 100 },
    },
    {
        id        : "supplement-vitamin-a",
        name      : "Vitamin A",
        category  : "vitamin",
        form      : "Retinol activity equivalents, as retinyl palmitate (5,000 IU)",
        unit      : "µg",
        label     : 1500,
        step      : 150,
        priceUsd  : 0.03,
        nutrients : { vitaminA: 1500 },
    },
    {
        id        : "supplement-vitamin-c",
        name      : "Vitamin C",
        category  : "vitamin",
        form      : "Ascorbic acid",
        unit      : "mg",
        label     : 500,
        step      : 50,
        priceUsd  : 0.05,
        nutrients : { vitaminC: 500 },
    },
    {
        id        : "supplement-vitamin-d",
        name      : "Vitamin D3",
        category  : "vitamin",
        form      : "Cholecalciferol (1,000 IU), usually from lanolin",
        unit      : "µg",
        label     : 25,
        step      : 5,
        priceUsd  : 0.03,
        nutrients : { vitaminD: 25 },
    },
    {
        id        : "supplement-vitamin-d2",
        name      : "Vitamin D2",
        category  : "vitamin",
        form      : "Ergocalciferol (1,000 IU), a vegan form",
        unit      : "µg",
        label     : 25,
        step      : 5,
        priceUsd  : 0.06,
        nutrients : { vitaminD: 25 },
    },
    {
        id        : "supplement-vitamin-e",
        name      : "Vitamin E",
        category  : "vitamin",
        form      : "Alpha-tocopherol, as dl-alpha-tocopheryl acetate (400 IU)",
        unit      : "mg",
        label     : 180,
        step      : 10,
        priceUsd  : 0.06,
        nutrients : { vitaminE: 180 },
    },
    {
        id        : "supplement-vitamin-k1",
        name      : "Vitamin K1",
        category  : "vitamin",
        form      : "Phylloquinone",
        unit      : "µg",
        label     : 100,
        step      : 10,
        priceUsd  : 0.05,
        nutrients : { vitaminK: 100 },
    },
    {
        id        : "supplement-vitamin-k",
        name      : "Vitamin K2",
        category  : "vitamin",
        form      : "Menaquinone-7",
        unit      : "µg",
        label     : 100,
        step      : 10,
        priceUsd  : 0.1,
        nutrients : { vitaminK: 100 },
    },
    {
        id        : "supplement-thiamine",
        name      : "Thiamine (B1)",
        category  : "vitamin",
        form      : "Thiamine hydrochloride",
        unit      : "mg",
        label     : 100,
        step      : 10,
        priceUsd  : 0.03,
        nutrients : { thiamine: 100 },
    },
    {
        id        : "supplement-riboflavin",
        name      : "Riboflavin (B2)",
        category  : "vitamin",
        form      : "Riboflavin",
        unit      : "mg",
        label     : 100,
        step      : 10,
        priceUsd  : 0.05,
        nutrients : { riboflavin: 100 },
    },
    {
        id        : "supplement-niacin",
        name      : "Niacinamide (B3)",
        category  : "vitamin",
        form      : "Niacinamide, the form that does not cause a flush",
        unit      : "mg",
        label     : 500,
        step      : 50,
        priceUsd  : 0.05,
        nutrients : { niacin: 500 },
    },
    {
        id        : "supplement-pantothenic-acid",
        name      : "Pantothenic acid (B5)",
        category  : "vitamin",
        form      : "Calcium pantothenate",
        unit      : "mg",
        label     : 500,
        step      : 50,
        priceUsd  : 0.06,
        nutrients : { pantothenicAcid: 500 },
    },
    {
        id        : "supplement-vitamin-b6",
        name      : "Vitamin B6",
        category  : "vitamin",
        form      : "Pyridoxine hydrochloride",
        unit      : "mg",
        label     : 50,
        step      : 5,
        priceUsd  : 0.03,
        nutrients : { vitaminB6: 50 },
    },
    {
        id        : "supplement-folic-acid",
        name      : "Folic acid",
        category  : "vitamin",
        form      : "Folic acid; 1 µg gives 1.7 µg dietary folate equivalents",
        unit      : "µg",
        label     : 400,
        step      : 50,
        priceUsd  : 0.02,
        nutrients : { folate: 680 },
    },
    {
        id        : "supplement-b12",
        name      : "Vitamin B12",
        category  : "vitamin",
        form      : "Cyanocobalamin",
        unit      : "µg",
        label     : 250,
        step      : 50,
        priceUsd  : 0.04,
        nutrients : { vitaminB12: 250 },
    },
    {
        id        : "supplement-calcium",
        name      : "Calcium",
        category  : "mineral",
        form      : "Elemental calcium, as calcium carbonate",
        unit      : "mg",
        label     : 600,
        step      : 50,
        priceUsd  : 0.05,
        nutrients : { calcium: 600 },
    },
    {
        id        : "supplement-iron",
        name      : "Iron",
        category  : "mineral",
        form      : "Elemental iron, as ferrous bisglycinate",
        unit      : "mg",
        label     : 18,
        step      : 1,
        priceUsd  : 0.05,
        nutrients : { iron: 18 },
    },
    {
        id        : "supplement-magnesium",
        name      : "Magnesium",
        category  : "mineral",
        form      : "Elemental magnesium, as magnesium oxide",
        unit      : "mg",
        label     : 250,
        step      : 25,
        priceUsd  : 0.08,
        nutrients : { magnesium: 250 },
    },
    {
        id       : "supplement-potassium",
        name     : "Potassium",
        category : "mineral",
        form:
            "Elemental potassium, as potassium gluconate (US tablets have at most 99 mg)",
        unit      : "mg",
        label     : 99,
        step      : 1,
        priceUsd  : 0.03,
        nutrients : { potassium: 99 },
    },
    {
        id        : "supplement-zinc",
        name      : "Zinc",
        category  : "mineral",
        form      : "Elemental zinc, as zinc gluconate",
        unit      : "mg",
        label     : 15,
        step      : 1,
        priceUsd  : 0.04,
        nutrients : { zinc: 15 },
    },
    {
        id        : "supplement-copper",
        name      : "Copper",
        category  : "mineral",
        form      : "Elemental copper, as copper gluconate",
        unit      : "mg",
        label     : 2,
        step      : 0.5,
        priceUsd  : 0.04,
        nutrients : { copper: 2 },
    },
    {
        id        : "supplement-manganese",
        name      : "Manganese",
        category  : "mineral",
        form      : "Elemental manganese, as manganese gluconate",
        unit      : "mg",
        label     : 10,
        step      : 1,
        priceUsd  : 0.05,
        nutrients : { manganese: 10 },
    },
    {
        id        : "supplement-selenium",
        name      : "Selenium",
        category  : "mineral",
        form      : "L-selenomethionine",
        unit      : "µg",
        label     : 100,
        step      : 10,
        priceUsd  : 0.04,
        nutrients : { selenium: 100 },
    },
    {
        id        : "supplement-iodine",
        name      : "Iodine",
        category  : "mineral",
        form      : "Potassium iodide",
        unit      : "µg",
        label     : 150,
        step      : 25,
        priceUsd  : 0.05,
        nutrients : { iodine: 150 },
    },
]

/**
 * Find the label dose of a supplement.
 *
 * @param id - the supplement ID
 * @returns the label dose in the dose unit, or `null` for an unknown ID
 */
const labelDoseOf = ( id: FoodId ): number | null =>
    SUPPLEMENTS.find( ( supplement ) => supplement.id === id )?.label ?? null

/**
 * Find the price of one dose unit of a supplement.
 *
 * @param food - the supplement
 * @returns the price of one dose unit, in the currency of the food price
 */
const doseUnitPrice = ( food: Food ): number =>
    food.pricePerKg / GRAMS_PER_KG * GRAMS_PER_DOSE_UNIT

/**
 * Give a dose with its unit, for example "250 µg" or "50%".
 *
 * @param amount - the dose, in the dose unit
 * @param unit - the dose unit
 * @returns the text of the dose
 */
const doseText = ( amount: number, unit: string ): string =>
    unit === SUPPLEMENT_PERCENT_UNIT
        ? `${amount.toLocaleString( "en" )}%`
        : `${amount.toLocaleString( "en" )} ${unit}`

/**
 * Convert an estimated US dollar price to a currency, with the stored rates
 * as a fallback.
 *
 * @param priceUsd - the price in US dollars
 * @param currency - the target currency
 * @param rates - the exchange rates
 * @returns the price in the target currency
 */
const estimatePrice = (
    priceUsd: number,
    currency: CurrencyCode,
    rates: ExchangeRates,
): number =>
    convertCurrency( priceUsd, ESTIMATE_CURRENCY, currency, rates )
        ?? convertCurrency(
            priceUsd,
            ESTIMATE_CURRENCY,
            currency,
            RATES_SNAPSHOT,
        )
        ?? priceUsd

/**
 * Make the food record of one supplement.
 *
 * @param supplement - the supplement
 * @param currency - the currency of the data set
 * @param rates - the exchange rates
 * @param userPrice - the price of one dose unit that the user set, in the
 *   data set currency, or `undefined` for the estimate
 * @returns the supplement as a food
 */
const supplementFood = (
    supplement: SupplementDefinition,
    currency: CurrencyCode,
    rates: ExchangeRates,
    userPrice: number | undefined,
): Food => {
    const pricePerUnit = userPrice
        ?? estimatePrice( supplement.priceUsd, currency, rates )
            / supplement.label
    const labelText = supplement.unit === SUPPLEMENT_PERCENT_UNIT
        ? "a tablet"
        : `for ${doseText( supplement.label, supplement.unit )}`
    const price: Food[ "price" ] = userPrice === undefined
        ? {
            source : "estimate",
            period : ESTIMATE_YEAR,
            detail : `About US$${
                supplement.priceUsd.toFixed( 2 )
            } ${labelText} (typical store-brand price)`,
        }
        : {
            source : "user",
            period : "current",
            detail : "Price set by the user",
        }
    const nutrientsPer100g = Object.fromEntries(
        NUTRIENT_IDS.map( ( id ) => [
            id,
            ( supplement.nutrients[ id ] ?? 0 ) / supplement.label
            * DOSE_UNITS_PER_PORTION,
        ] ),
    ) as NutrientValues
    const dose: SupplementDose = {
        category : supplement.category,
        unit     : supplement.unit,
        label    : supplement.label,
        step     : supplement.step,
    }
    return {
        id            : supplement.id,
        name          : supplement.name,
        icon          : "💊",
        group         : "supplements",
        kinds         : [],
        plantFamilies : [],
        animalSources : [],
        allergens     : [],
        traits        : [],
        nutrientsPer100g,
        pricePerKg    : pricePerUnit / GRAMS_PER_DOSE_UNIT * GRAMS_PER_KG,
        ediblePortion : 1,
        unit          : null,
        dose,
        defaultLimit  : supplement.label * GRAMS_PER_DOSE_UNIT,
        price,
        composition   : { code: "", name: supplement.form },
    }
}

/**
 * Make the food records of all supplements, priced in a currency.
 *
 * @param currency - the currency of the data set
 * @param rates - the exchange rates
 * @param userPrices - prices of one dose unit that the user set, in the
 *   data set currency, keyed by supplement ID
 * @returns the supplements as foods, in display order
 */
const supplementFoods = (
    currency: CurrencyCode,
    rates: ExchangeRates,
    userPrices: Readonly<Partial<Record<FoodId, number>>> = {},
): Food[] =>
    SUPPLEMENTS.map( ( supplement ) =>
        supplementFood( supplement, currency, rates, userPrices[ supplement.id ] )
    )

export {
    doseUnitPrice,
    GRAMS_PER_DOSE_UNIT,
    labelDoseOf,
    SUPPLEMENT_CATEGORIES,
    SUPPLEMENT_PERCENT_UNIT,
    supplementFoods,
    SUPPLEMENTS,
}
export type { SupplementDefinition }
