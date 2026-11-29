/**
 * The diet table: one row per food of the least-cost diet, with its daily
 * amount, its daily limit (editable in the row), its cost and share, its
 * price and a button that removes the food. The notes of each food are
 * behind an "i" button.
 *
 * @packageDocumentation
 */

import type { CSSProperties, ReactElement } from "react"

import {
    DAYS_PER_YEAR,
    doseUnitPrice,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    isLimitChanged,
    isSupplement,
    PRICE_SOURCE_LABELS,
    SUPPLEMENT_PERCENT_UNIT,
} from "@diatia/diet"
import type { DietItem, DietSolution, Food } from "@diatia/shared"

import {
    formatDose,
    formatFoodAmount,
    formatMass,
    formatMoney,
    formatPercent,
    formatPreciseMoney,
} from "../../format.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { DoseInput } from "../common/DoseInput.tsx"
import { InfoTip } from "../common/InfoTip.tsx"
import { LimitInput } from "../common/LimitInput.tsx"
import { PriceSourceTag } from "./PriceSourceTag.tsx"

/** The limit note shows the saving of this relative rise of a limit. */
const LIMIT_STEP = 0.1

/** The props of {@link DietTable}. */
interface DietTableProps {
    /** The diet. */
    solution: DietSolution
}

/**
 * Show the live price control of a data set with live prices.
 *
 * @returns the control, or `null` when the data set has no live prices
 */
const LivePriceControl = (): ReactElement | null => {
    const { livePrices } = useWorkbench()
    if ( !livePrices.supported ) return null
    let note = ""
    if ( livePrices.status === "loading" ) note = "Loading…"
    if ( livePrices.status === "live" ) {
        note = `Live INSEE ${livePrices.period ?? "latest"}`
    }
    if ( livePrices.status === "error" ) note = "Live prices failed"
    return (
        <span className="live-prices hint">
            <span aria-live="polite">{ note }</span>
            <button
                type="button"
                className="button button-small"
                onClick={ livePrices.refresh }
                disabled={ livePrices.status === "loading" }
            >
                <span aria-hidden="true">⟳</span> Live INSEE prices
            </button>
        </span>
    )
}

/** The price of a food in the price column, and its unit. */
interface ColumnPrice {
    /** The price, in the data set currency. */
    price     : number
    /** The unit of the price, for example "kg" or "250 µg". */
    priceUnit : string
}

/**
 * Find the price of a food for the price column: the price per kg, or
 * for a supplement the price of its label dose (one tablet).
 *
 * @param food - the food
 * @returns the price and its unit
 */
const priceOf = ( food: Food ): ColumnPrice => {
    if ( food.dose === undefined ) {
        return { price: food.pricePerKg, priceUnit: "kg" }
    }
    return {
        price     : doseUnitPrice( food ) * food.dose.label,
        priceUnit : food.dose.unit === SUPPLEMENT_PERCENT_UNIT
            ? "tablet"
            : formatDose( food.dose.label, food.dose.unit ),
    }
}

/**
 * Make the notes of one food of the diet.
 *
 * @param food - the food
 * @param item - the diet item
 * @param limitNote - the note about the limit, or `null`
 * @returns the notes
 */
const foodNotes = (
    food: Food,
    item: DietItem,
    limitNote: string | null,
): string[] => {
    const kinds = food.kinds.map( ( id ) => FOOD_KINDS[ id ].name )
    const notes = [
        [ FOOD_GROUPS[ food.group ].name, ...kinds ].join( " · " ),
    ]
    if ( food.traits.length > 0 ) {
        notes.push(
            food.traits.map( ( id ) => FOOD_TRAITS[ id ].name ).join( ", " ),
        )
    }
    if ( food.composition.name !== "" ) {
        notes.push( `Data: ${food.composition.name}.` )
    }
    if ( food.ediblePortion < 1 ) {
        notes.push(
            `${formatMass( item.purchasedGrams )} as bought (${
                formatPercent( food.ediblePortion )
            } edible).`,
        )
    }
    notes.push(
        `Price: ${
            PRICE_SOURCE_LABELS[ food.price.source ]
        }, ${food.price.detail} (${food.price.period}).`,
    )
    if ( limitNote !== null ) notes.push( limitNote )
    return notes
}

/**
 * Show one row per food of the diet and a total row.
 *
 * @param props - the table props
 * @returns the section element
 */
const DietTable = ( { solution }: DietTableProps ): ReactElement => {
    const { state, dispatch, dataset, foodIndex, currency, toDisplay } =
        useWorkbench()
    const { foodLimits } = state.draft
    // Supplement doses do not count in the total weight.
    const totalGrams = solution.items.reduce( ( sum, item ) => {
        const food = foodIndex.get( item.foodId )
        return food === undefined || isSupplement( food )
            ? sum
            : sum + item.edibleGrams
    }, 0 )
    return (
        <section className="card diet-card" aria-labelledby="diet-caption">
            <div className="card-heading-row">
                <h2 id="diet-caption" className="card-title">The diet</h2>
                <LivePriceControl />
            </div>
            { solution.items.length === 0
                ? (
                    <p className="hint">
                        No food is needed: no target has a minimum.
                    </p>
                )
                : (
                    <div
                        className="table-wrap"
                        role="region"
                        aria-labelledby="diet-caption"
                        tabIndex={ 0 }
                    >
                        <table className="data-table diet-table">
                            <thead>
                                <tr>
                                    <th scope="col">Food</th>
                                    <th scope="col" className="num">Per day</th>
                                    <th scope="col">Max per day</th>
                                    <th scope="col" className="num">Cost</th>
                                    <th scope="col">Share of cost</th>
                                    <th scope="col" className="num">Price</th>
                                    <th scope="col">
                                        <span className="visually-hidden">
                                            Remove
                                        </span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                { solution.items.map( ( item ) => {
                                    const food = foodIndex.get( item.foodId )
                                    if ( food === undefined ) return null
                                    const barStyle = {
                                        "--bar": `${item.share * 100}%`,
                                    } as CSSProperties
                                    const saving =
                                        item.atLimit && item.limit !== null
                                            && item.limitShadowPrice !== null
                                            ? toDisplay(
                                                -item.limitShadowPrice
                                                    * LIMIT_STEP * item.limit
                                                    * DAYS_PER_YEAR,
                                            )
                                            : null
                                    const limitNote = saving === null
                                        ? null
                                        : `At its limit: 10% more would save ${
                                            formatMoney( saving, currency )
                                        } a year.`
                                    const { price, priceUnit } = priceOf(
                                        food,
                                    )
                                    return (
                                        <tr
                                            key={ item.foodId }
                                            data-at-limit={ item.atLimit }
                                        >
                                            <th scope="row">
                                                <span className="food-cell">
                                                    <span
                                                        className="food-label"
                                                        data-food={ food.id }
                                                    >
                                                        <span
                                                            className="food-icon"
                                                            aria-hidden="true"
                                                        >
                                                            { food.icon }
                                                        </span>
                                                        <span className="food-name">
                                                            { food.name }
                                                        </span>
                                                    </span>
                                                    <InfoTip
                                                        label={ `About ${food.name}` }
                                                    >
                                                        <p className="tip-title">
                                                            { food.name }
                                                        </p>
                                                        <ul className="tip-list">
                                                            { foodNotes(
                                                                food,
                                                                item,
                                                                limitNote,
                                                            ).map( ( note ) => (
                                                                <li
                                                                    key={ note }
                                                                >
                                                                    { note }
                                                                </li>
                                                            ) ) }
                                                        </ul>
                                                    </InfoTip>
                                                </span>
                                            </th>
                                            <td className="num">
                                                { formatFoodAmount(
                                                    item.edibleGrams,
                                                    food,
                                                ) }
                                            </td>
                                            <td>
                                                { item.fixed
                                                    ? (
                                                        <DoseInput
                                                            food={ food }
                                                        />
                                                    )
                                                    : (
                                                        <LimitInput
                                                            food={ food }
                                                            limit={ item.limit }
                                                            changed={ isLimitChanged(
                                                                food,
                                                                foodLimits,
                                                            ) }
                                                            atLimit={ item
                                                                .atLimit }
                                                        />
                                                    ) }
                                            </td>
                                            <td className="num">
                                                { formatPreciseMoney(
                                                    toDisplay(
                                                        item.costPerDay,
                                                    ),
                                                    currency,
                                                ) }
                                            </td>
                                            <td>
                                                <span className="share">
                                                    <span
                                                        className="share-bar"
                                                        style={ barStyle }
                                                        data-tip={ `${food.name}: ${
                                                            formatPercent(
                                                                item.share,
                                                            )
                                                        } of the daily cost, ${
                                                            formatPreciseMoney(
                                                                toDisplay(
                                                                    item.costPerDay,
                                                                ),
                                                                currency,
                                                            )
                                                        }` }
                                                        aria-hidden="true"
                                                    />
                                                    <span className="share-value">
                                                        { formatPercent(
                                                            item.share,
                                                        ) }
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="num">
                                                <span className="price-cell">
                                                    <PriceSourceTag
                                                        food={ food }
                                                        dataset={ dataset }
                                                    />
                                                    { formatPreciseMoney(
                                                        toDisplay( price ),
                                                        currency,
                                                    ) }
                                                    <span className="price-unit">
                                                        /{ priceUnit }
                                                    </span>
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="icon-button icon-button-small"
                                                    aria-label={ `Remove ${food.name} from the allowed foods` }
                                                    title="Remove from the allowed foods"
                                                    onClick={ () => {
                                                        if (
                                                            isSupplement( food )
                                                        ) {
                                                            dispatch( {
                                                                type:
                                                                    "toggle-supplement",
                                                                foodId: food.id,
                                                            } )
                                                        } else {
                                                            dispatch( {
                                                                type:
                                                                    "toggle-food",
                                                                foodId: food.id,
                                                            } )
                                                        }
                                                    } }
                                                >
                                                    <span aria-hidden="true">
                                                        🚫
                                                    </span>
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                } ) }
                            </tbody>
                            <tfoot>
                                <tr>
                                    <th scope="row">Total</th>
                                    <td className="num">
                                        { formatMass( totalGrams ) }
                                    </td>
                                    <td />
                                    <td className="num">
                                        { formatPreciseMoney(
                                            toDisplay( solution.costPerDay ),
                                            currency,
                                        ) }
                                    </td>
                                    <td colSpan={ 3 } />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                ) }
        </section>
    )
}

export { DietTable }
