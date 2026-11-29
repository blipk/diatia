/**
 * The type of a nutrient-target preset: a set of recommended daily
 * intakes from a national or international authority.
 *
 * @packageDocumentation
 */

import type { NutrientId } from "./nutrients.ts"

/** The population group that a preset is for. */
type PresetPopulation = "male" | "female" | "reference"

/** The sex of the reference adult that the user selects. */
type Sex = "male" | "female"

/** The ID of a preset: a stable slug, for example "uk-rni-male". */
type RdaPresetId = string

/** The ID of a preset family: the preset ID without the sex, "uk-rni". */
type PresetFamilyId = string

/**
 * A preset family: the presets of one source for the different sexes, for
 * example the UK RNI for men and for women.
 */
interface PresetFamily {
    /** The family ID. */
    id        : PresetFamilyId
    /** The display name of the source. */
    name      : string
    /** A short name for lists. */
    shortName : string
    /** The region or authority. */
    region    : string
    /** The year of the source publication. */
    year      : number
    /** The preset of each population group that the source gives. */
    variants  : Partial<Record<PresetPopulation, RdaPresetId>>
}

/** The bound values that a preset gives for one nutrient. */
interface PresetValue {
    /** The daily minimum, when the source gives one. */
    min? : number
    /** The daily maximum, when the source gives one. */
    max? : number
}

/** One set of recommended daily intakes. */
interface RdaPreset {
    /** The preset ID. */
    id               : RdaPresetId
    /** The display name, for example "UK Reference Nutrient Intakes". */
    name             : string
    /** A short name for lists, for example "RNI". */
    shortName        : string
    /** The region or authority, used to group presets in a list. */
    region           : string
    /** The population, for example "Adult man, 19–50 years". */
    population       : string
    /** The population group. */
    sex              : PresetPopulation
    /** The year of the source publication. */
    year             : number
    /** The source publication. */
    source           : string
    /** Notes about the conversions and approximations in this preset. */
    notes            : string
    /** The values that this source gives, in canonical units. */
    values           : Partial<Record<NutrientId, PresetValue>>
    /**
     * The preset that gives the values this source does not give, or
     * `null` for a complete preset.
     */
    fallbackPresetId : RdaPresetId | null
    /**
     * When set, only these nutrients are on (for example the nine of the
     * original Stigler problem). Otherwise each nutrient uses its default.
     */
    enabledOnly?     : readonly NutrientId[]
}

export type {
    PresetFamily,
    PresetFamilyId,
    PresetPopulation,
    PresetValue,
    RdaPreset,
    RdaPresetId,
    Sex,
}
