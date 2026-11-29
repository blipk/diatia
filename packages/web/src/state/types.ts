/**
 * The types of the workbench state: diet variations, display settings and
 * the reducer actions.
 *
 * Only the web app uses these types, so they are not in `@diatia/shared`.
 *
 * @packageDocumentation
 */

import type {
    AllergenId,
    AnimalSourceId,
    BoundSide,
    CurrencyCode,
    DatasetId,
    DietFilters,
    DietStyleId,
    FoodGroupId,
    FoodId,
    FoodKindId,
    FoodTraitId,
    NutrientId,
    NutrientTargets,
    PlantFamilyId,
    PresetFamilyId,
    RdaPresetId,
    Sex,
} from "@diatia/shared"

import type { FavouriteKey } from "./favourites.ts"

/** A price that the user sets, in the currency that was on the screen. */
interface UserPrice {
    /** The amount. */
    amount   : number
    /** The currency of the amount. */
    currency : CurrencyCode
}

/** The settings of one supplement that the user changed. */
interface SupplementSetting {
    /**
     * The daily dose in the dose unit of the supplement (for example µg),
     * or `undefined` for the label dose.
     */
    amount?    : number
    /** The price of one dose unit, or `undefined` for the estimate. */
    unitPrice? : UserPrice
}

/**
 * One named variation: a data set, a preset, nutrient targets, food filters,
 * food limits and supplement settings.
 */
interface DietVariation {
    /** A unique ID. */
    id                 : string
    /** The display name. */
    name               : string
    /** The food data set. */
    datasetId          : DatasetId
    /** The preset that the targets started from. */
    presetId           : RdaPresetId
    /** The sex of the reference adult of the preset. */
    sex                : Sex
    /** The daily nutrient bounds. */
    targets            : NutrientTargets
    /** The food filters. */
    filters            : DietFilters
    /**
     * The changes to the default food limits, in edible grams per day.
     * `null` clears a default limit.
     */
    foodLimits         : Partial<Record<FoodId, number | null>>
    /** The dose and price changes of the supplements. */
    supplementSettings : Partial<Record<FoodId, SupplementSetting>>
    /** The time of the last save, as an ISO 8601 string. */
    updatedAt          : string
}

/** The complete workbench state. */
interface WorkbenchState {
    /**
     * The variation that the user edits. When its ID is the ID of a saved
     * variation, the draft is linked to it and "Save" updates it.
     */
    draft      : DietVariation
    /** The saved variations, newest first. */
    saved      : DietVariation[]
    /** The display currency, or `null` for the currency of the data set. */
    currency   : CurrencyCode | null
    /**
     * The favourite filter items, in the order that the user added them.
     * They do not belong to a variation.
     */
    favourites : FavouriteKey[]
    /**
     * A counter that goes up when the targets or limits change from outside
     * their inputs (a preset or a load). The inputs use it as a key, so they
     * show the new values.
     */
    revision   : number
}

/** The actions of the workbench reducer. */
type WorkbenchAction =
    | { type: "apply-preset"; familyId: PresetFamilyId }
    | { type: "set-sex"; sex: Sex }
    | {
        type       : "set-bound"
        nutrientId : NutrientId
        side       : BoundSide
        value      : number | null
    }
    | { type: "toggle-nutrient"; nutrientId: NutrientId }
    | { type: "reset-targets" }
    | { type: "set-dataset"; datasetId: DatasetId }
    | { type: "set-currency"; currency: CurrencyCode | null }
    | { type: "toggle-food"; foodId: FoodId }
    | { type: "set-foods-excluded"; foodIds: FoodId[]; excluded: boolean }
    | { type: "toggle-group"; groupId: FoodGroupId }
    | { type: "toggle-kind"; kindId: FoodKindId }
    | { type: "toggle-plant-family"; familyId: PlantFamilyId }
    | { type: "toggle-animal-source"; sourceId: AnimalSourceId }
    | { type: "toggle-allergen"; allergenId: AllergenId }
    | { type: "toggle-trait"; traitId: FoodTraitId }
    | { type: "toggle-supplement"; foodId: FoodId }
    | { type: "set-supplement-dose"; foodId: FoodId; dose: number | null }
    | {
        type      : "set-supplement-price"
        foodId    : FoodId
        unitPrice : UserPrice | null
    }
    | { type: "set-diet-style"; styleId: DietStyleId }
    | { type: "clear-filters" }
    | { type: "set-food-limit"; foodId: FoodId; limit: number | null }
    | { type: "reset-food-limit"; foodId: FoodId }
    | { type: "reset-food-limits" }
    | { type: "save"; id: string; timestamp: string }
    | { type: "save-as"; id: string; name: string; timestamp: string }
    | { type: "new-variation"; id: string }
    | { type: "load-variation"; id: string }
    | { type: "rename-variation"; id: string; name: string }
    | { type: "delete-variation"; id: string; newDraftId: string }
    | { type: "replace-state"; state: WorkbenchState }
    | { type: "toggle-favourite"; key: FavouriteKey }

export type {
    DietVariation,
    SupplementSetting,
    UserPrice,
    WorkbenchAction,
    WorkbenchState,
}
