/**
 * The provider of the workbench context. It holds the reducer state, saves
 * it to `localStorage`, loads the live exchange rates and (on request) live
 * prices, and solves the draft variation.
 *
 * Nutrients whose minimum is above their maximum are left out of the solve
 * (and marked in the nutrient list), so the rest of the targets still give
 * a diet while the user fixes them.
 *
 * @packageDocumentation
 */

import type { ReactElement, ReactNode } from "react"
import { useCallback, useEffect, useMemo, useReducer, useState } from "react"

import {
    availableNutrients,
    conflictingNutrients,
    convertCurrency,
    dataFoods,
    datasetById,
    effectiveLimits,
    GRAMS_PER_DOSE_UNIT,
    hasNoFilters,
    indexFoods,
    RATES_SNAPSHOT,
    solveDiet,
    supplementFoods,
    withoutConflicts,
    withoutExclusions,
} from "@diatia/diet"
import type {
    CurrencyCode,
    DatasetId,
    ExchangeRates,
    Food,
    FoodId,
} from "@diatia/shared"

import type { LivePrice } from "../live.ts"
import { fetchInseePrices, fetchLiveRates, hasLivePrices } from "../live.ts"
import { REGION_DEFAULTS } from "../locale.ts"
import { timedSolve } from "../solve.ts"
import {
    clearStoredData,
    loadWorkbenchState,
    saveWorkbenchState,
} from "./storage.ts"
import type { WorkbenchState } from "./types.ts"
import {
    createInitialState,
    supplementDose,
    workbenchReducer,
} from "./workbench.ts"
import type {
    LivePriceStatus,
    RatesStatus,
    WorkbenchContextValue,
} from "./WorkbenchContext.ts"
import { WorkbenchContext } from "./WorkbenchContext.ts"

/** The props of {@link WorkbenchProvider}. */
interface WorkbenchProviderProps {
    /** The components that use the workbench. */
    children: ReactNode
}

/** The live prices loaded for one data set. */
interface LivePriceSet {
    /** The data set of the prices. */
    datasetId : DatasetId
    /** The prices, keyed by food ID. */
    prices    : ReadonlyMap<FoodId, LivePrice>
}

/**
 * Make a fresh state with the regional defaults of the visitor.
 *
 * @returns a new workbench state
 */
const freshWorkbench = (): WorkbenchState =>
    createInitialState(
        crypto.randomUUID(),
        new Date().toISOString(),
        REGION_DEFAULTS,
    )

/**
 * Make the first state: the stored state, or a new default variation.
 *
 * @returns the first workbench state
 */
const initWorkbench = (): WorkbenchState =>
    loadWorkbenchState( freshWorkbench() )

/**
 * Apply live prices to the foods of a data set.
 *
 * @param foods - the foods
 * @param prices - the live prices
 * @returns the foods with their live prices
 */
const withLivePrices = (
    foods: readonly Food[],
    prices: ReadonlyMap<FoodId, LivePrice> | undefined,
): readonly Food[] => {
    if ( prices === undefined || prices.size === 0 ) return foods
    return foods.map( ( food ) => {
        const live = prices.get( food.id )
        if ( live === undefined ) return food
        return {
            ...food,
            pricePerKg : live.pricePerKg,
            price      : { ...food.price, period: `${live.period} (live)` },
        }
    } )
}

/**
 * Convert the supplement prices that the user set to the data set currency.
 *
 * @param settings - the supplement settings of the draft
 * @param currency - the data set currency
 * @param rates - the exchange rates
 * @returns the prices of one dose unit in the data set currency, keyed by
 *   ID
 */
const userPricesIn = (
    settings: WorkbenchState[ "draft" ][ "supplementSettings" ],
    currency: CurrencyCode,
    rates: ExchangeRates,
): Partial<Record<FoodId, number>> => {
    const prices: Partial<Record<FoodId, number>> = {}
    for ( const [ id, setting ] of Object.entries( settings ) ) {
        const price = setting?.unitPrice
        if ( price === undefined ) continue
        const converted =
            convertCurrency( price.amount, price.currency, currency, rates )
                ?? convertCurrency(
                    price.amount,
                    price.currency,
                    currency,
                    RATES_SNAPSHOT,
                )
        if ( converted !== null ) prices[ id ] = converted
    }
    return prices
}

/**
 * Give the workbench state, the data set and the solved draft to the
 * components below.
 *
 * @param props - the provider props
 * @returns the provider element
 */
const WorkbenchProvider = (
    { children }: WorkbenchProviderProps,
): ReactElement => {
    const [ state, dispatch ] = useReducer(
        workbenchReducer,
        undefined,
        initWorkbench,
    )
    const [ rates, setRates ] = useState<ExchangeRates>( RATES_SNAPSHOT )
    const [ ratesStatus, setRatesStatus ] = useState<RatesStatus>( "loading" )
    const [ live, setLive ] = useState<LivePriceSet | null>( null )
    const [ liveStatus, setLiveStatus ] = useState<LivePriceStatus[ "status" ]>(
        "idle",
    )

    useEffect( () => {
        saveWorkbenchState( state )
    }, [ state ] )

    useEffect( () => {
        const controller = new AbortController()
        fetchLiveRates( controller.signal )
            .then( ( loaded ) => {
                setRates( loaded )
                setRatesStatus( "live" )
            } )
            .catch( ( error: unknown ) => {
                if ( controller.signal.aborted ) return
                console.warn(
                    "Diatia: live rates failed; using the snapshot.",
                    error,
                )
                setRatesStatus( "snapshot" )
            } )
        return () => {
            controller.abort()
        }
    }, [] )

    const { datasetId, targets, filters, foodLimits, supplementSettings } =
        state.draft
    const dataset = datasetById( datasetId )
    const liveForDataset = live?.datasetId === datasetId
        ? live.prices
        : undefined
    const foods = useMemo(
        () => withLivePrices( dataset.foods, liveForDataset ),
        [ dataset, liveForDataset ],
    )
    const userPrices = useMemo(
        () => userPricesIn( supplementSettings, dataset.currency, rates ),
        [ supplementSettings, dataset.currency, rates ],
    )
    const supplements = useMemo(
        () => supplementFoods( dataset.currency, rates, userPrices ),
        [ dataset.currency, rates, userPrices ],
    )
    const fixed = useMemo(
        () =>
            Object.fromEntries(
                supplements
                    .filter( ( food ) =>
                        filters.supplements.includes( food.id )
                    )
                    .map( ( food ) => [
                        food.id,
                        supplementDose( state.draft, food )
                        * GRAMS_PER_DOSE_UNIT,
                    ] ),
            ),
        [ supplements, filters.supplements, state.draft ],
    )
    const allFoods = useMemo(
        () => [ ...foods, ...supplements ],
        [ foods, supplements ],
    )
    const foodIndex = useMemo( () => indexFoods( allFoods ), [ allFoods ] )
    const limits = useMemo(
        () => effectiveLimits( allFoods, foodLimits ),
        [ allFoods, foodLimits ],
    )
    const available = useMemo(
        () => availableNutrients( dataFoods( allFoods, filters ) ),
        [ allFoods, filters ],
    )
    const conflicts = useMemo( () => conflictingNutrients( targets ), [
        targets,
    ] )
    const solvable = useMemo( () => withoutConflicts( targets ), [ targets ] )

    const refreshLivePrices = useCallback( () => {
        setLiveStatus( "loading" )
        fetchInseePrices( dataset.foods, new AbortController().signal )
            .then( ( prices ) => {
                setLive( { datasetId: dataset.id, prices } )
                setLiveStatus( "live" )
            } )
            .catch( ( error: unknown ) => {
                console.warn( "Diatia: live prices failed.", error )
                setLiveStatus( "error" )
            } )
    }, [ dataset ] )

    const { outcome, solveMs } = useMemo(
        () =>
            timedSolve(
                { targets: solvable, filters, limits, fixed },
                allFoods,
            ),
        [ solvable, filters, limits, fixed, allFoods ],
    )
    const unfilteredCost = useMemo( () => {
        if ( hasNoFilters( filters ) ) return null
        const result = solveDiet(
            {
                targets : solvable,
                filters : withoutExclusions( filters ),
                limits,
                fixed,
            },
            allFoods,
        )
        return result.status === "optimal" ? result.costPerDay : null
    }, [ solvable, filters, limits, fixed, allFoods ] )

    const resetAll = useCallback( (): void => {
        clearStoredData()
        dispatch( { type: "replace-state", state: freshWorkbench() } )
    }, [] )

    const currency = state.currency ?? dataset.currency
    const toDisplay = useCallback(
        ( amount: number ): number | null =>
            convertCurrency( amount, dataset.currency, currency, rates ),
        [ dataset.currency, currency, rates ],
    )

    const livePeriod = liveForDataset === undefined
        ? null
        : [ ...liveForDataset.values() ]
            .map( ( price ) => price.period )
            .sort()
            .at( -1 ) ?? null

    const value = useMemo<WorkbenchContextValue>(
        () => ( {
            state,
            dispatch,
            dataset,
            foods,
            supplements,
            foodIndex,
            limits,
            available,
            conflicts,
            outcome,
            unfilteredCost,
            rates,
            ratesStatus,
            currency,
            toDisplay,
            livePrices: {
                supported : hasLivePrices( dataset.foods ),
                status    : liveForDataset === undefined && liveStatus === "live"
                    ? "idle"
                    : liveStatus,
                period  : livePeriod,
                refresh : refreshLivePrices,
            },
            regionDefaults: REGION_DEFAULTS,
            solveMs,
            resetAll,
        } ),
        [
            state,
            dataset,
            foods,
            supplements,
            foodIndex,
            limits,
            available,
            conflicts,
            outcome,
            unfilteredCost,
            rates,
            ratesStatus,
            currency,
            toDisplay,
            liveForDataset,
            liveStatus,
            livePeriod,
            refreshLivePrices,
            resetAll,
            solveMs,
        ],
    )

    return <WorkbenchContext value={ value }>{ children }</WorkbenchContext>
}

export { WorkbenchProvider }
