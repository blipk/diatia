/**
 * The React context of the workbench: the state, the dispatch function, the
 * selected data set and its foods, the solved outcome and the money
 * conversion.
 *
 * @packageDocumentation
 */

import type { Dispatch } from "react"
import { createContext, useContext } from "react"

import type {
    CurrencyCode,
    DietOutcome,
    ExchangeRates,
    Food,
    FoodDataset,
    FoodId,
    FoodLimits,
    NutrientId,
} from "@diatia/shared"

import type { RegionDefaults } from "../locale.ts"
import type { WorkbenchAction, WorkbenchState } from "./types.ts"

/** Where the exchange rates come from. */
type RatesStatus = "loading" | "live" | "snapshot"

/** The state of the live price refresh. */
interface LivePriceStatus {
    /** True when the data set has prices that can be refreshed live. */
    supported : boolean
    /** The refresh state. */
    status    : "idle" | "loading" | "live" | "error"
    /** The newest period of the live prices, when loaded. */
    period    : string | null
    /** Load the live prices. */
    refresh   : () => void
}

/** The value of the workbench context. */
interface WorkbenchContextValue {
    /** The workbench state. */
    state          : WorkbenchState
    /** Send an action to the workbench reducer. */
    dispatch       : Dispatch<WorkbenchAction>
    /** The selected data set. */
    dataset        : FoodDataset
    /** The foods of the data set, with live prices when loaded. */
    foods          : readonly Food[]
    /** The supplements, priced in the data set currency. */
    supplements    : readonly Food[]
    /** All foods and supplements, keyed by ID. */
    foodIndex      : ReadonlyMap<FoodId, Food>
    /** The food limits of the draft, in edible grams per day. */
    limits         : FoodLimits
    /** The nutrients with data in the foods and the added supplements. */
    available      : ReadonlySet<NutrientId>
    /** The nutrients whose minimum is above their maximum (not solved). */
    conflicts      : readonly NutrientId[]
    /** The solved outcome of the draft variation. */
    outcome        : DietOutcome
    /** The daily cost with the same targets and no exclusions, if any. */
    unfilteredCost : number | null
    /** The exchange rates. */
    rates          : ExchangeRates
    /** Where the exchange rates come from. */
    ratesStatus    : RatesStatus
    /** The display currency. */
    currency       : CurrencyCode
    /**
     * Convert an amount in the data set currency to the display currency.
     * Returns `null` when a rate is missing.
     */
    toDisplay      : ( amount: number ) => number | null
    /** The live price refresh. */
    livePrices     : LivePriceStatus
    /** The regional defaults of the visitor. */
    regionDefaults : RegionDefaults
    /** The time of the last solve of the draft, in ms. */
    solveMs        : number
    /** Delete all stored data and start again with the defaults. */
    resetAll       : () => void
}

/** The workbench context. `WorkbenchProvider` gives its value. */
const WorkbenchContext = createContext<WorkbenchContextValue | null>( null )

/**
 * Read the workbench context.
 *
 * @returns the workbench context value
 * @throws Error when no `WorkbenchProvider` is above the component
 */
const useWorkbench = (): WorkbenchContextValue => {
    const value = useContext( WorkbenchContext )
    if ( value === null ) {
        throw new Error( "useWorkbench needs a WorkbenchProvider above it." )
    }
    return value
}

export { useWorkbench, WorkbenchContext }
export type { LivePriceStatus, RatesStatus, WorkbenchContextValue }
