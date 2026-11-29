/**
 * Nutrient-target presets: recommended daily intakes from authorities around
 * the world, and the function that turns a preset into nutrient targets.
 *
 * Each preset gives the values that its source publishes. A value that the
 * source does not give comes from the preset's fallback preset (usually the
 * US/Canada DRI for the same sex); {@link resolvePreset} reports where each
 * value comes from. Conventions:
 *
 * - Energy is a typical value for a moderately active adult.
 * - Carbohydrate and fat ranges are the acceptable ranges as a share of the
 *   preset energy, in grams. Saturated fat and sodium are caps.
 * - Vitamin A is in µg retinol (activity) equivalents.
 * - Each preset summarises one reference adult. Do not use the values as
 *   medical or dietary advice.
 *
 * @packageDocumentation
 */

import type {
    NutrientId,
    NutrientTargets,
    PresetFamily,
    PresetFamilyId,
    RdaPreset,
    RdaPresetId,
    Sex,
} from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"

import { NUTRIENTS } from "./nutrients.ts"

/** The ID of the preset of the original 1945 Stigler problem. */
const STIGLER_PRESET_ID: RdaPresetId = "stigler-1943"

/** The ID of the default preset of a new variation. */
const DEFAULT_PRESET_ID: RdaPresetId = "us-dri-male"

/** The note for total sugars, which few authorities cap. */
const SUGARS_NOTE = "The total sugars cap (90 g) is the EU/UK reference intake."

/** All presets. */
const RDA_PRESETS: readonly RdaPreset[] = [
    {
        id         : "us-dri-male",
        name       : "US/Canada Dietary Reference Intakes",
        shortName  : "DRI",
        region     : "United States & Canada",
        population : "Man, 31–50 years",
        sex        : "male",
        year       : 2019,
        source:
            "National Academies DRI tables (RDA or AI; sodium CDRR 2019); energy and saturated fat from the Dietary Guidelines for Americans 2020–2025",
        notes:
            `Carbohydrate and fat are the AMDR (45–65% and 20–35% of 2,600 kcal); saturated fat is under 10% of energy. ${SUGARS_NOTE}`,
        fallbackPresetId : null,
        values           : {
            energy          : { min: 2600 },
            protein         : { min: 56 },
            carbohydrate    : { min: 293, max: 423 },
            fat             : { min: 58, max: 101 },
            saturatedFat    : { max: 29 },
            sugars          : { max: 90 },
            fiber           : { min: 38 },
            sodium          : { max: 2300 },
            calcium         : { min: 1000 },
            iron            : { min: 8 },
            magnesium       : { min: 420 },
            phosphorus      : { min: 700 },
            potassium       : { min: 3400 },
            zinc            : { min: 11 },
            copper          : { min: 0.9 },
            manganese       : { min: 2.3 },
            selenium        : { min: 55 },
            iodine          : { min: 150 },
            vitaminA        : { min: 900 },
            vitaminC        : { min: 90 },
            vitaminD        : { min: 15 },
            vitaminE        : { min: 15 },
            vitaminK        : { min: 120 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.3 },
            niacin          : { min: 16 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "us-dri-female",
        name       : "US/Canada Dietary Reference Intakes",
        shortName  : "DRI",
        region     : "United States & Canada",
        population : "Woman, 31–50 years",
        sex        : "female",
        year       : 2019,
        source:
            "National Academies DRI tables (RDA or AI; sodium CDRR 2019); energy and saturated fat from the Dietary Guidelines for Americans 2020–2025",
        notes:
            `Carbohydrate and fat are the AMDR (45–65% and 20–35% of 2,000 kcal); saturated fat is under 10% of energy. ${SUGARS_NOTE}`,
        fallbackPresetId : null,
        values           : {
            energy          : { min: 2000 },
            protein         : { min: 46 },
            carbohydrate    : { min: 225, max: 325 },
            fat             : { min: 44, max: 78 },
            saturatedFat    : { max: 22 },
            sugars          : { max: 90 },
            fiber           : { min: 25 },
            sodium          : { max: 2300 },
            calcium         : { min: 1000 },
            iron            : { min: 18 },
            magnesium       : { min: 320 },
            phosphorus      : { min: 700 },
            potassium       : { min: 2600 },
            zinc            : { min: 8 },
            copper          : { min: 0.9 },
            manganese       : { min: 1.8 },
            selenium        : { min: 55 },
            iodine          : { min: 150 },
            vitaminA        : { min: 700 },
            vitaminC        : { min: 75 },
            vitaminD        : { min: 15 },
            vitaminE        : { min: 15 },
            vitaminK        : { min: 90 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.1 },
            niacin          : { min: 14 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "us-fda-dv",
        name       : "US FDA Daily Values (food labels)",
        shortName  : "FDA Daily Values",
        region     : "United States & Canada",
        population : "Label reference, adults and children 4+ years",
        sex        : "reference",
        year       : 2016,
        source     : "US FDA, 21 CFR 101.9 (2016 Nutrition Facts rule)",
        notes:
            "Label reference values on a 2,000 kcal diet, not individual requirements. Total sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2000 },
            protein         : { min: 50 },
            carbohydrate    : { min: 275 },
            fat             : { max: 78 },
            saturatedFat    : { max: 20 },
            fiber           : { min: 28 },
            sodium          : { max: 2300 },
            calcium         : { min: 1300 },
            iron            : { min: 18 },
            magnesium       : { min: 420 },
            phosphorus      : { min: 1250 },
            potassium       : { min: 4700 },
            zinc            : { min: 11 },
            copper          : { min: 0.9 },
            manganese       : { min: 2.3 },
            selenium        : { min: 55 },
            iodine          : { min: 150 },
            vitaminA        : { min: 900 },
            vitaminC        : { min: 90 },
            vitaminD        : { min: 20 },
            vitaminE        : { min: 15 },
            vitaminK        : { min: 120 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.3 },
            niacin          : { min: 16 },
            vitaminB6       : { min: 1.7 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "uk-rni-male",
        name       : "UK Reference Nutrient Intakes",
        shortName  : "RNI",
        region     : "United Kingdom",
        population : "Man, 19–50 years",
        sex        : "male",
        year       : 1991,
        source:
            "COMA Dietary Reference Values (1991); SACN fibre (2015) and energy; UK guideline caps for fat, saturates, sugars and salt",
        notes:
            "Sodium is the 6 g salt cap. Carbohydrate, vitamin E, vitamin K, manganese and pantothenic acid come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy       : { min: 2500 },
            protein      : { min: 55.5 },
            fat          : { max: 95 },
            saturatedFat : { max: 30 },
            sugars       : { max: 90 },
            fiber        : { min: 30 },
            sodium       : { max: 2400 },
            calcium      : { min: 700 },
            iron         : { min: 8.7 },
            magnesium    : { min: 300 },
            phosphorus   : { min: 550 },
            potassium    : { min: 3500 },
            zinc         : { min: 9.5 },
            copper       : { min: 1.2 },
            selenium     : { min: 75 },
            iodine       : { min: 140 },
            vitaminA     : { min: 700 },
            vitaminC     : { min: 40 },
            vitaminD     : { min: 10 },
            thiamine     : { min: 1.0 },
            riboflavin   : { min: 1.3 },
            niacin       : { min: 17 },
            vitaminB6    : { min: 1.4 },
            folate       : { min: 200 },
            vitaminB12   : { min: 1.5 },
        },
    },
    {
        id         : "uk-rni-female",
        name       : "UK Reference Nutrient Intakes",
        shortName  : "RNI",
        region     : "United Kingdom",
        population : "Woman, 19–50 years",
        sex        : "female",
        year       : 1991,
        source:
            "COMA Dietary Reference Values (1991); SACN fibre (2015) and energy; UK reference intakes for fat, saturates, sugars and salt",
        notes:
            "Sodium is the 6 g salt cap. Carbohydrate, vitamin E, vitamin K, manganese and pantothenic acid come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy       : { min: 2000 },
            protein      : { min: 45 },
            fat          : { max: 70 },
            saturatedFat : { max: 20 },
            sugars       : { max: 90 },
            fiber        : { min: 30 },
            sodium       : { max: 2400 },
            calcium      : { min: 700 },
            iron         : { min: 14.8 },
            magnesium    : { min: 270 },
            phosphorus   : { min: 550 },
            potassium    : { min: 3500 },
            zinc         : { min: 7 },
            copper       : { min: 1.2 },
            selenium     : { min: 60 },
            iodine       : { min: 140 },
            vitaminA     : { min: 600 },
            vitaminC     : { min: 40 },
            vitaminD     : { min: 10 },
            thiamine     : { min: 0.8 },
            riboflavin   : { min: 1.1 },
            niacin       : { min: 13 },
            vitaminB6    : { min: 1.2 },
            folate       : { min: 200 },
            vitaminB12   : { min: 1.5 },
        },
    },
    {
        id         : "eu-nrv",
        name       : "EU Nutrient Reference Values (food labels)",
        shortName  : "EU NRV",
        region     : "European Union",
        population : "Label reference, adults",
        sex        : "reference",
        year       : 2011,
        source     : "Regulation (EU) No 1169/2011, Annex XIII (reference intakes)",
        notes:
            "Label reference values, not individual requirements. Sodium is the 6 g salt reference intake. Fibre comes from the EFSA (man) preset.",
        fallbackPresetId : "efsa-male",
        values           : {
            energy          : { min: 2000 },
            protein         : { min: 50 },
            carbohydrate    : { min: 260 },
            fat             : { max: 70 },
            saturatedFat    : { max: 20 },
            sugars          : { max: 90 },
            sodium          : { max: 2400 },
            calcium         : { min: 800 },
            iron            : { min: 14 },
            magnesium       : { min: 375 },
            phosphorus      : { min: 700 },
            potassium       : { min: 2000 },
            zinc            : { min: 10 },
            copper          : { min: 1 },
            manganese       : { min: 2 },
            selenium        : { min: 55 },
            iodine          : { min: 150 },
            vitaminA        : { min: 800 },
            vitaminC        : { min: 80 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 12 },
            vitaminK        : { min: 75 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.4 },
            niacin          : { min: 16 },
            vitaminB6       : { min: 1.4 },
            folate          : { min: 200 },
            vitaminB12      : { min: 2.5 },
            pantothenicAcid : { min: 6 },
        },
    },
    {
        id         : "efsa-male",
        name       : "EFSA Dietary Reference Values",
        shortName  : "EFSA DRV",
        region     : "European Union",
        population : "Man, 25–50 years, 70 kg, PAL 1.6",
        sex        : "male",
        year       : 2017,
        source:
            "EFSA, Dietary Reference Values for nutrients, summary report (2017); PRI or AI",
        notes:
            "Protein 0.83 g/kg; zinc for a phytate intake of 600 mg/day; sodium is the safe and adequate intake, used as a cap. Saturated fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2600 },
            protein         : { min: 58 },
            carbohydrate    : { min: 293, max: 390 },
            fat             : { min: 58, max: 101 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 950 },
            iron            : { min: 11 },
            magnesium       : { min: 350 },
            phosphorus      : { min: 550 },
            potassium       : { min: 3500 },
            zinc            : { min: 11.7 },
            copper          : { min: 1.6 },
            manganese       : { min: 3 },
            selenium        : { min: 70 },
            iodine          : { min: 150 },
            vitaminA        : { min: 750 },
            vitaminC        : { min: 110 },
            vitaminD        : { min: 15 },
            vitaminE        : { min: 13 },
            vitaminK        : { min: 70 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.6 },
            niacin          : { min: 17.4 },
            vitaminB6       : { min: 1.7 },
            folate          : { min: 330 },
            vitaminB12      : { min: 4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "efsa-female",
        name       : "EFSA Dietary Reference Values",
        shortName  : "EFSA DRV",
        region     : "European Union",
        population : "Woman, 25–50 years, 58 kg, PAL 1.6",
        sex        : "female",
        year       : 2017,
        source:
            "EFSA, Dietary Reference Values for nutrients, summary report (2017); PRI or AI",
        notes:
            "Protein 0.83 g/kg; iron for premenopausal women; zinc for a phytate intake of 600 mg/day; sodium is the safe and adequate intake, used as a cap. Saturated fat and sugars come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy          : { min: 2100 },
            protein         : { min: 48 },
            carbohydrate    : { min: 236, max: 315 },
            fat             : { min: 47, max: 82 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 950 },
            iron            : { min: 16 },
            magnesium       : { min: 300 },
            phosphorus      : { min: 550 },
            potassium       : { min: 3500 },
            zinc            : { min: 9.3 },
            copper          : { min: 1.3 },
            manganese       : { min: 3 },
            selenium        : { min: 70 },
            iodine          : { min: 150 },
            vitaminA        : { min: 650 },
            vitaminC        : { min: 95 },
            vitaminD        : { min: 15 },
            vitaminE        : { min: 11 },
            vitaminK        : { min: 70 },
            thiamine        : { min: 0.9 },
            riboflavin      : { min: 1.6 },
            niacin          : { min: 14 },
            vitaminB6       : { min: 1.6 },
            folate          : { min: 330 },
            vitaminB12      : { min: 4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "anz-nrv-male",
        name       : "Australia/NZ Nutrient Reference Values",
        shortName  : "NRV",
        region     : "Australia & New Zealand",
        population : "Man, 31–50 years",
        sex        : "male",
        year       : 2017,
        source:
            "NHMRC, Nutrient Reference Values for Australia and New Zealand (2006, sodium 2017); RDI or AI",
        notes:
            "Energy is a typical estimated requirement for a moderately active man. Sodium is the suggested dietary target, used as a cap. Carbohydrate, fat, saturated fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2800 },
            protein         : { min: 64 },
            fiber           : { min: 30 },
            sodium          : { max: 2000 },
            calcium         : { min: 1000 },
            iron            : { min: 8 },
            magnesium       : { min: 420 },
            phosphorus      : { min: 1000 },
            potassium       : { min: 3800 },
            zinc            : { min: 14 },
            copper          : { min: 1.7 },
            manganese       : { min: 5.5 },
            selenium        : { min: 70 },
            iodine          : { min: 150 },
            vitaminA        : { min: 900 },
            vitaminC        : { min: 45 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 10 },
            vitaminK        : { min: 70 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.3 },
            niacin          : { min: 16 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 6 },
        },
    },
    {
        id         : "anz-nrv-female",
        name       : "Australia/NZ Nutrient Reference Values",
        shortName  : "NRV",
        region     : "Australia & New Zealand",
        population : "Woman, 31–50 years",
        sex        : "female",
        year       : 2017,
        source:
            "NHMRC, Nutrient Reference Values for Australia and New Zealand (2006, sodium 2017); RDI or AI",
        notes:
            "Energy is a typical estimated requirement for a moderately active woman. Sodium is the suggested dietary target, used as a cap. Carbohydrate, fat, saturated fat and sugars come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy          : { min: 2200 },
            protein         : { min: 46 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 1000 },
            iron            : { min: 18 },
            magnesium       : { min: 320 },
            phosphorus      : { min: 1000 },
            potassium       : { min: 2800 },
            zinc            : { min: 8 },
            copper          : { min: 1.2 },
            manganese       : { min: 5 },
            selenium        : { min: 60 },
            iodine          : { min: 150 },
            vitaminA        : { min: 700 },
            vitaminC        : { min: 45 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 7 },
            vitaminK        : { min: 60 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.1 },
            niacin          : { min: 14 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 4 },
        },
    },
    {
        id         : "who-fao-male",
        name       : "WHO/FAO Recommended Nutrient Intakes",
        shortName  : "WHO/FAO RNI",
        region     : "International",
        population : "Man, 19–50 years, 70 kg, PAL 1.75",
        sex        : "male",
        year       : 2004,
        source:
            "WHO/FAO, Vitamin and Mineral Requirements in Human Nutrition (2004); FAO/WHO/UNU energy (2004) and protein (2007); WHO sodium, potassium and fat guidelines (2012–2023)",
        notes:
            "Iron for a diet with 10% bioavailability; zinc for moderate bioavailability. Phosphorus, copper, manganese, carbohydrate, fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2900 },
            protein         : { min: 58 },
            saturatedFat    : { max: 32 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 1000 },
            iron            : { min: 13.7 },
            magnesium       : { min: 260 },
            potassium       : { min: 3510 },
            zinc            : { min: 7 },
            selenium        : { min: 34 },
            iodine          : { min: 150 },
            vitaminA        : { min: 600 },
            vitaminC        : { min: 45 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 10 },
            vitaminK        : { min: 65 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.3 },
            niacin          : { min: 16 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "who-fao-female",
        name       : "WHO/FAO Recommended Nutrient Intakes",
        shortName  : "WHO/FAO RNI",
        region     : "International",
        population : "Woman, 19–50 years, 55 kg, PAL 1.75",
        sex        : "female",
        year       : 2004,
        source:
            "WHO/FAO, Vitamin and Mineral Requirements in Human Nutrition (2004); FAO/WHO/UNU energy (2004) and protein (2007); WHO sodium, potassium and fat guidelines (2012–2023)",
        notes:
            "Iron for a diet with 10% bioavailability; zinc for moderate bioavailability. Phosphorus, copper, manganese, carbohydrate, fat and sugars come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy          : { min: 2250 },
            protein         : { min: 46 },
            saturatedFat    : { max: 25 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 1000 },
            iron            : { min: 29.4 },
            magnesium       : { min: 220 },
            potassium       : { min: 3510 },
            zinc            : { min: 4.9 },
            selenium        : { min: 26 },
            iodine          : { min: 150 },
            vitaminA        : { min: 500 },
            vitaminC        : { min: 45 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 7.5 },
            vitaminK        : { min: 55 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.1 },
            niacin          : { min: 14 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "codex-nrv",
        name       : "Codex Alimentarius NRVs (food labels)",
        shortName  : "Codex NRV",
        region     : "International",
        population : "Label reference, general population 36+ months",
        sex        : "reference",
        year       : 2017,
        source:
            "Codex Alimentarius, Guidelines on Nutrition Labelling CXG 2-1985 (NRV-R and NRV-NCD, rev. 2017)",
        notes:
            "Label reference values, not individual requirements. Iron for 10% bioavailability, zinc for 22% absorption. Carbohydrate, fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2000 },
            protein         : { min: 50 },
            saturatedFat    : { max: 20 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 1000 },
            iron            : { min: 22 },
            magnesium       : { min: 310 },
            phosphorus      : { min: 700 },
            potassium       : { min: 3500 },
            zinc            : { min: 14 },
            copper          : { min: 0.9 },
            manganese       : { min: 3 },
            selenium        : { min: 60 },
            iodine          : { min: 150 },
            vitaminA        : { min: 800 },
            vitaminC        : { min: 100 },
            vitaminD        : { min: 5 },
            vitaminE        : { min: 9 },
            vitaminK        : { min: 60 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.2 },
            niacin          : { min: 15 },
            vitaminB6       : { min: 1.3 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "india-icmr-male",
        name       : "ICMR-NIN Recommended Dietary Allowances",
        shortName  : "ICMR-NIN RDA",
        region     : "India",
        population : "Man, 65 kg, moderate activity",
        sex        : "male",
        year       : 2020,
        source:
            "ICMR-National Institute of Nutrition, Nutrient Requirements for Indians (2020)",
        notes:
            "The nutrients that this summary does not give come from the WHO/FAO (man) preset, and from the US DRI (man) preset after that.",
        fallbackPresetId : "who-fao-male",
        values           : {
            energy     : { min: 2710 },
            protein    : { min: 54 },
            calcium    : { min: 1000 },
            iron       : { min: 19 },
            magnesium  : { min: 440 },
            zinc       : { min: 17 },
            vitaminA   : { min: 1000 },
            vitaminC   : { min: 80 },
            vitaminD   : { min: 15 },
            thiamine   : { min: 1.8 },
            riboflavin : { min: 2.5 },
            niacin     : { min: 18 },
            vitaminB6  : { min: 2.4 },
            folate     : { min: 300 },
            vitaminB12 : { min: 2.5 },
        },
    },
    {
        id         : "india-icmr-female",
        name       : "ICMR-NIN Recommended Dietary Allowances",
        shortName  : "ICMR-NIN RDA",
        region     : "India",
        population : "Woman, 55 kg, moderate activity",
        sex        : "female",
        year       : 2020,
        source:
            "ICMR-National Institute of Nutrition, Nutrient Requirements for Indians (2020)",
        notes:
            "The nutrients that this summary does not give come from the WHO/FAO (woman) preset, and from the US DRI (woman) preset after that.",
        fallbackPresetId : "who-fao-female",
        values           : {
            energy     : { min: 2130 },
            protein    : { min: 46 },
            calcium    : { min: 1000 },
            iron       : { min: 29 },
            magnesium  : { min: 370 },
            zinc       : { min: 13.2 },
            vitaminA   : { min: 840 },
            vitaminC   : { min: 65 },
            vitaminD   : { min: 15 },
            thiamine   : { min: 1.4 },
            riboflavin : { min: 1.9 },
            niacin     : { min: 14 },
            vitaminB6  : { min: 1.9 },
            folate     : { min: 220 },
            vitaminB12 : { min: 2.5 },
        },
    },
    {
        id         : "japan-dri-male",
        name       : "Dietary Reference Intakes for Japanese",
        shortName  : "DRIs",
        region     : "Japan",
        population : "Man, 30–49 years, activity level II",
        sex        : "male",
        year       : 2020,
        source:
            "Ministry of Health, Labour and Welfare, Dietary Reference Intakes for Japanese (2020); RDA, AI or DG",
        notes:
            "Sodium is the salt goal (under 7.5 g). Carbohydrate, fat, saturated fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2700 },
            protein         : { min: 65 },
            fiber           : { min: 21 },
            sodium          : { max: 2950 },
            calcium         : { min: 750 },
            iron            : { min: 7.5 },
            magnesium       : { min: 370 },
            phosphorus      : { min: 1000 },
            potassium       : { min: 2500 },
            zinc            : { min: 11 },
            copper          : { min: 0.9 },
            manganese       : { min: 4 },
            selenium        : { min: 30 },
            iodine          : { min: 130 },
            vitaminA        : { min: 900 },
            vitaminC        : { min: 100 },
            vitaminD        : { min: 8.5 },
            vitaminE        : { min: 6 },
            vitaminK        : { min: 150 },
            thiamine        : { min: 1.4 },
            riboflavin      : { min: 1.6 },
            niacin          : { min: 15 },
            vitaminB6       : { min: 1.4 },
            folate          : { min: 240 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "japan-dri-female",
        name       : "Dietary Reference Intakes for Japanese",
        shortName  : "DRIs",
        region     : "Japan",
        population : "Woman, 30–49 years, activity level II",
        sex        : "female",
        year       : 2020,
        source:
            "Ministry of Health, Labour and Welfare, Dietary Reference Intakes for Japanese (2020); RDA, AI or DG",
        notes:
            "Iron for women with menstruation. Sodium is the salt goal (under 6.5 g). Carbohydrate, fat, saturated fat and sugars come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy          : { min: 2050 },
            protein         : { min: 50 },
            fiber           : { min: 18 },
            sodium          : { max: 2560 },
            calcium         : { min: 650 },
            iron            : { min: 10.5 },
            magnesium       : { min: 290 },
            phosphorus      : { min: 800 },
            potassium       : { min: 2000 },
            zinc            : { min: 8 },
            copper          : { min: 0.7 },
            manganese       : { min: 3.5 },
            selenium        : { min: 25 },
            iodine          : { min: 130 },
            vitaminA        : { min: 700 },
            vitaminC        : { min: 100 },
            vitaminD        : { min: 8.5 },
            vitaminE        : { min: 5.5 },
            vitaminK        : { min: 150 },
            thiamine        : { min: 1.1 },
            riboflavin      : { min: 1.2 },
            niacin          : { min: 12 },
            vitaminB6       : { min: 1.1 },
            folate          : { min: 240 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "china-dri-male",
        name       : "Chinese Dietary Reference Intakes",
        shortName  : "DRIs",
        region     : "China",
        population : "Man, 18–49 years, moderate activity",
        sex        : "male",
        year       : 2013,
        source:
            "Chinese Nutrition Society, Chinese Dietary Reference Intakes (2013); RNI or AI",
        notes:
            "Sodium is the proposed intake for preventing chronic disease, used as a cap. Carbohydrate, fat, saturated fat and sugars come from the US DRI (man) preset.",
        fallbackPresetId : "us-dri-male",
        values           : {
            energy          : { min: 2600 },
            protein         : { min: 65 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 800 },
            iron            : { min: 12 },
            magnesium       : { min: 330 },
            phosphorus      : { min: 720 },
            potassium       : { min: 2000 },
            zinc            : { min: 12.5 },
            copper          : { min: 0.8 },
            manganese       : { min: 4.5 },
            selenium        : { min: 60 },
            iodine          : { min: 120 },
            vitaminA        : { min: 800 },
            vitaminC        : { min: 100 },
            vitaminD        : { min: 10 },
            vitaminE        : { min: 14 },
            vitaminK        : { min: 80 },
            thiamine        : { min: 1.4 },
            riboflavin      : { min: 1.4 },
            niacin          : { min: 15 },
            vitaminB6       : { min: 1.4 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : "china-dri-female",
        name       : "Chinese Dietary Reference Intakes",
        shortName  : "DRIs",
        region     : "China",
        population : "Woman, 18–49 years, moderate activity",
        sex        : "female",
        year       : 2013,
        source:
            "Chinese Nutrition Society, Chinese Dietary Reference Intakes (2013); RNI or AI",
        notes:
            "Sodium is the proposed intake for preventing chronic disease, used as a cap. Carbohydrate, fat, saturated fat and sugars come from the US DRI (woman) preset.",
        fallbackPresetId : "us-dri-female",
        values           : {
            energy          : { min: 2100 },
            protein         : { min: 55 },
            fiber           : { min: 25 },
            sodium          : { max: 2000 },
            calcium         : { min: 800 },
            iron            : { min: 20 },
            magnesium       : { min: 330 },
            phosphorus      : { min: 720 },
            potassium       : { min: 2000 },
            zinc            : { min: 7.5 },
            copper          : { min: 0.8 },
            manganese       : { min: 4.5 },
            selenium        : { min: 60 },
            iodine          : { min: 120 },
            vitaminA        : { min: 700 },
            vitaminC        : { min: 100 },
            vitaminD        : { min: 10 },
            vitaminE        : { min: 14 },
            vitaminK        : { min: 80 },
            thiamine        : { min: 1.2 },
            riboflavin      : { min: 1.2 },
            niacin          : { min: 12 },
            vitaminB6       : { min: 1.4 },
            folate          : { min: 400 },
            vitaminB12      : { min: 2.4 },
            pantothenicAcid : { min: 5 },
        },
    },
    {
        id         : STIGLER_PRESET_ID,
        name       : "Stigler problem (NRC 1943)",
        shortName  : "Stigler 1943",
        region     : "Historical",
        population : "Moderately active man, 154 lb (70 kg)",
        sex        : "male",
        year       : 1943,
        source:
            "National Research Council, Recommended Dietary Allowances (1943), as used in G. J. Stigler, The Cost of Subsistence (1945)",
        notes:
            "Only the nine nutrients of the original problem are on. Vitamin A converts from 5,000 IU at 0.3 µg retinol per IU.",
        fallbackPresetId : "us-dri-male",
        enabledOnly      : [
            "energy",
            "protein",
            "calcium",
            "iron",
            "vitaminA",
            "thiamine",
            "riboflavin",
            "niacin",
            "vitaminC",
        ],
        values: {
            energy     : { min: 3000 },
            protein    : { min: 70 },
            calcium    : { min: 800 },
            iron       : { min: 12 },
            vitaminA   : { min: 1500 },
            thiamine   : { min: 1.8 },
            riboflavin : { min: 2.7 },
            niacin     : { min: 18 },
            vitaminC   : { min: 75 },
        },
    },
]

/** The presets, keyed by ID. */
const RDA_PRESETS_BY_ID: ReadonlyMap<RdaPresetId, RdaPreset> = new Map(
    RDA_PRESETS.map( ( preset ) => [ preset.id, preset ] ),
)

/**
 * Find the family ID of a preset: the preset ID without its sex suffix, for
 * example "uk-rni" for "uk-rni-female".
 *
 * @param preset - the preset
 * @returns the family ID
 */
const familyIdOf = ( preset: RdaPreset ): PresetFamilyId => {
    const suffix = `-${preset.sex}`
    return preset.sex !== "reference" && preset.id.endsWith( suffix )
        ? preset.id.slice( 0, -suffix.length )
        : preset.id
}

/** The preset families, in the order of their first preset. */
const PRESET_FAMILIES: readonly PresetFamily[] = ( () => {
    const families = new Map<PresetFamilyId, PresetFamily>()
    for ( const preset of RDA_PRESETS ) {
        const id = familyIdOf( preset )
        const family = families.get( id ) ?? {
            id,
            name      : preset.name,
            shortName : preset.shortName,
            region    : preset.region,
            year      : preset.year,
            variants  : {},
        }
        family.variants[ preset.sex ] = preset.id
        families.set( id, family )
    }
    return [ ...families.values() ]
} )()

/** The preset families, keyed by ID. */
const PRESET_FAMILIES_BY_ID: ReadonlyMap<PresetFamilyId, PresetFamily> =
    new Map(
        PRESET_FAMILIES.map( ( family ) => [ family.id, family ] ),
    )

/**
 * Find the family of a preset.
 *
 * @param presetId - the preset ID
 * @returns the family (the default family for an unknown ID)
 */
const familyOfPreset = ( presetId: RdaPresetId ): PresetFamily => {
    const id = familyIdOf( presetById( presetId ) )
    return PRESET_FAMILIES_BY_ID.get( id ) ?? PRESET_FAMILIES[ 0 ]
}

/**
 * Tell if a preset family has different presets for men and women.
 *
 * @param family - the family
 * @returns true when the family has a male and a female preset
 */
const hasSexVariants = ( family: PresetFamily ): boolean =>
    family.variants.male !== undefined && family.variants.female !== undefined

/**
 * Find the preset of a family for a sex: the preset for that sex, else the
 * reference preset, else any preset of the family.
 *
 * @param familyId - the family ID
 * @param sex - the sex of the reference adult
 * @returns the preset ID
 */
const presetIdFor = ( familyId: PresetFamilyId, sex: Sex ): RdaPresetId => {
    const family = PRESET_FAMILIES_BY_ID.get( familyId )
    if ( family === undefined ) return DEFAULT_PRESET_ID
    const { variants } = family
    return variants[ sex ]
        ?? variants.reference
        ?? variants.male
        ?? variants.female
        ?? DEFAULT_PRESET_ID
}

/** The targets of a preset, with the preset that gives each value. */
interface ResolvedPreset {
    /** The nutrient targets. */
    targets : NutrientTargets
    /**
     * The preset that gives each nutrient's values, or `null` when no preset
     * gives a value.
     */
    origins : Record<NutrientId, RdaPresetId | null>
}

/**
 * Find a preset by ID.
 *
 * @param id - the preset ID
 * @returns the preset, or the default preset when the ID is not known
 */
const presetById = ( id: RdaPresetId ): RdaPreset =>
    RDA_PRESETS_BY_ID.get( id )
        ?? RDA_PRESETS_BY_ID.get( DEFAULT_PRESET_ID )
        ?? RDA_PRESETS[ 0 ]

/**
 * Turn a preset into nutrient targets: take each value from the preset, or
 * from its fallback chain, and set the on/off state.
 *
 * @param presetId - the preset ID
 * @returns the targets and the origin of each value
 */
const resolvePreset = ( presetId: RdaPresetId ): ResolvedPreset => {
    const preset = presetById( presetId )
    const chain: RdaPreset[] = []
    let link: RdaPreset | undefined = preset
    while ( link !== undefined && !chain.includes( link ) ) {
        chain.push( link )
        link = link.fallbackPresetId === null
            ? undefined
            : RDA_PRESETS_BY_ID.get( link.fallbackPresetId )
    }
    const entries = NUTRIENT_IDS.map( ( id ) => {
        const owner = chain.find( ( entry ) => entry.values[ id ] !== undefined )
        const value = owner?.values[ id ]
        const min = value?.min ?? null
        const max = value?.max ?? null
        const wanted = preset.enabledOnly === undefined
            ? NUTRIENTS[ id ].defaultEnabled
            : preset.enabledOnly.includes( id )
        const enabled = !NUTRIENTS[ id ].toggleable
            || ( wanted && ( min !== null || max !== null ) )
        return { id, bound: { enabled, min, max }, origin: owner?.id ?? null }
    } )
    return {
        targets: Object.fromEntries(
            entries.map( ( entry ) => [ entry.id, entry.bound ] ),
        ) as NutrientTargets,
        origins: Object.fromEntries(
            entries.map( ( entry ) => [ entry.id, entry.origin ] ),
        ) as Record<NutrientId, RdaPresetId | null>,
    }
}

export {
    DEFAULT_PRESET_ID,
    familyOfPreset,
    hasSexVariants,
    PRESET_FAMILIES,
    PRESET_FAMILIES_BY_ID,
    presetById,
    presetIdFor,
    RDA_PRESETS,
    RDA_PRESETS_BY_ID,
    resolvePreset,
    STIGLER_PRESET_ID,
}
export type { ResolvedPreset }
