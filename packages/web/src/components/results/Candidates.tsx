/**
 * The "nearly chosen" list: allowed foods that the diet does not use, with
 * the price cut that would bring each one into the diet.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import type { DietSolution } from "@diatia/shared"

import { formatPercent, formatPreciseMoney } from "../../format.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { InfoTip } from "../common/InfoTip.tsx"
import { PriceSourceTag } from "./PriceSourceTag.tsx"

/** The number of candidates to show. */
const CANDIDATE_LIMIT = 8

/** The props of {@link Candidates}. */
interface CandidatesProps {
    /** The diet. */
    solution: DietSolution
}

/**
 * Show the candidates that are nearest to entering the diet.
 *
 * @param props - the list props
 * @returns the section element
 */
const Candidates = ( { solution }: CandidatesProps ): ReactElement => {
    const { dataset, foodIndex, currency, toDisplay } = useWorkbench()
    const shown = solution.candidates
        .filter( ( candidate ) => candidate.priceDropToEnter !== null )
        .slice( 0, CANDIDATE_LIMIT )
    return (
        <section
            className="card candidates-card"
            aria-labelledby="candidates-heading"
        >
            <h2 id="candidates-heading" className="card-title">
                Nearly chosen
                <InfoTip label="About the nearly chosen foods">
                    <p>
                        The price cut that brings a food into the diet, when all
                        other prices stay the same (from the reduced cost of the
                        food). { solution.iterations } simplex pivots.
                    </p>
                </InfoTip>
            </h2>
            { shown.length === 0
                ? (
                    <p className="hint">
                        No other allowed food can enter the diet.
                    </p>
                )
                : (
                    <div
                        className="table-wrap"
                        role="region"
                        aria-labelledby="candidates-heading"
                        tabIndex={ 0 }
                    >
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th scope="col">Food</th>
                                    <th scope="col" className="num">Per kg</th>
                                    <th scope="col" className="num">Cut</th>
                                </tr>
                            </thead>
                            <tbody>
                                { shown.map( ( candidate ) => {
                                    const food = foodIndex.get(
                                        candidate.foodId,
                                    )
                                    if ( food === undefined ) return null
                                    return (
                                        <tr key={ candidate.foodId }>
                                            <th scope="row">
                                                <span
                                                    className="food-cell"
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
                                            </th>
                                            <td className="num">
                                                <span className="price-cell">
                                                    <PriceSourceTag
                                                        food={ food }
                                                        dataset={ dataset }
                                                    />
                                                    { formatPreciseMoney(
                                                        toDisplay(
                                                            food.pricePerKg,
                                                        ),
                                                        currency,
                                                    ) }
                                                </span>
                                            </td>
                                            <td className="num">
                                                { formatPercent(
                                                    candidate.priceDropToEnter
                                                        ?? 0,
                                                ) }
                                            </td>
                                        </tr>
                                    )
                                } ) }
                            </tbody>
                        </table>
                    </div>
                ) }
        </section>
    )
}

export { Candidates }
