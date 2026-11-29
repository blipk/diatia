/**
 * The headline figures of a diet: daily and annual cost, the cost of the
 * food filters and the number of foods.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { DAYS_PER_YEAR } from "@diatia/diet"
import type { DietSolution } from "@diatia/shared"

import {
    formatMoney,
    formatMoneyChange,
    formatPercentChange,
    formatPreciseMoney,
} from "../../format.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** Relative differences below this count as no change. */
const SAME_COST_LIMIT = 0.0005

/** The props of {@link KpiRow}. */
interface KpiRowProps {
    /** The diet. */
    solution: DietSolution
}

/**
 * Show the stat tiles of a diet.
 *
 * @param props - the row props
 * @returns the row element
 */
const KpiRow = ( { solution }: KpiRowProps ): ReactElement => {
    const { currency, toDisplay, unfilteredCost } = useWorkbench()
    const daily = toDisplay( solution.costPerDay )
    const annual = daily === null ? null : daily * DAYS_PER_YEAR
    let filterValue = "All foods"
    let filterSub = "No food removed"
    if ( unfilteredCost !== null && unfilteredCost > 0 ) {
        const change = ( solution.costPerDay - unfilteredCost ) / unfilteredCost
        const extra = toDisplay(
            ( solution.costPerDay - unfilteredCost ) * DAYS_PER_YEAR,
        )
        filterValue = Math.abs( change ) < SAME_COST_LIMIT
            ? "No extra cost"
            : formatPercentChange( change )
        filterSub = `${formatMoneyChange( extra, currency )} a year`
    }
    const limited = solution.items.filter( ( item ) => item.atLimit ).length
    const dailyText = formatPreciseMoney( daily, currency )
    const annualText = formatMoney( annual, currency )
    // Each value is keyed by its text, so a new value plays the entrance
    // animation of `.kpi-value`.
    return (
        <dl className="kpi-row">
            <div className="kpi kpi-hero">
                <dt>Cost per day</dt>
                <dd key={ dailyText } className="kpi-value kpi-value-hero">
                    { dailyText }
                </dd>
                <dd className="kpi-sub">{ currency }</dd>
            </div>
            <div className="kpi">
                <dt>Cost per year</dt>
                <dd key={ annualText } className="kpi-value">{ annualText }</dd>
            </div>
            <div className="kpi">
                <dt>Cost of the food filters</dt>
                <dd key={ filterValue } className="kpi-value">
                    { filterValue }
                </dd>
                <dd className="kpi-sub">{ filterSub }</dd>
            </div>
            <div className="kpi">
                <dt>Foods used</dt>
                <dd key={ solution.items.length } className="kpi-value">
                    { solution.items.length }
                </dd>
                <dd className="kpi-sub">
                    { limited } at limit · { solution.allowedFoodIds.length }
                    {" "}
                    allowed
                </dd>
            </div>
        </dl>
    )
}

export { KpiRow }
