/**
 * The "Nutrients per day" panel: the intake of each nutrient against its
 * target, with the targets themselves (on/off, min, max) in the same rows.
 * The three categories (energy and macronutrients, vitamins, minerals) are
 * columns side by side when there is room. The panel shows the targets also
 * when no diet exists, so they can be fixed.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import {
    NUTRIENT_CATEGORIES,
    NUTRIENTS_BY_CATEGORY,
    resolvePreset,
} from "@diatia/diet"
import type { DietSolution, NutrientId } from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"

import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { NutrientRow } from "./NutrientRow.tsx"

/** The props of {@link NutrientPanel}. */
interface NutrientPanelProps {
    /** The diet, or `null` when no diet exists. */
    solution: DietSolution | null
}

/**
 * Show the nutrient rows, in a column for each category.
 *
 * @param props - the panel props
 * @returns the section element
 */
const NutrientPanel = ( { solution }: NutrientPanelProps ): ReactElement => {
    const { state, dispatch, available, conflicts } = useWorkbench()
    const { targets, presetId } = state.draft
    const preset = resolvePreset( presetId )
    const changedCount = NUTRIENT_IDS.filter( ( id: NutrientId ) => {
        const bound = targets[ id ]
        const original = preset.targets[ id ]
        return bound.enabled !== original.enabled
            || bound.min !== original.min
            || bound.max !== original.max
    } ).length

    return (
        <section
            className="card nutrient-card"
            aria-labelledby="nutrients-heading"
        >
            <div className="card-heading-row">
                <h2 id="nutrients-heading" className="card-title">
                    Nutrients per day
                </h2>
                <div className="button-row">
                    <p className="hint" aria-live="polite">
                        { conflicts.length > 0 && (
                            <span className="text-critical">
                                { conflicts.length } in conflict.{ " " }
                            </span>
                        ) }
                        { changedCount > 0 && `${changedCount} changed.` }
                    </p>
                    <button
                        type="button"
                        className="button button-small"
                        disabled={ changedCount === 0 }
                        onClick={ () => {
                            dispatch( { type: "reset-targets" } )
                        } }
                    >
                        Reset targets
                    </button>
                </div>
            </div>
            <div className="nutrient-columns">
                { NUTRIENTS_BY_CATEGORY.map( ( [ category, nutrients ] ) => {
                    const onCount =
                        nutrients.filter( ( nutrient ) =>
                            targets[ nutrient.id ].enabled
                            && available.has( nutrient.id )
                        ).length
                    const headingId = `nutrient-group-${category}`
                    return (
                        <section
                            key={ category }
                            className="nutrient-group"
                            aria-labelledby={ headingId }
                        >
                            <h3
                                id={ headingId }
                                className="nutrient-group-title"
                            >
                                { NUTRIENT_CATEGORIES[ category ] }
                                <span className="summary-count">
                                    { onCount } of { nutrients.length } on
                                </span>
                            </h3>
                            <ul className="nrow-list">
                                { nutrients.map( ( nutrient ) => (
                                    <NutrientRow
                                        key={ nutrient.id }
                                        nutrient={ nutrient }
                                        bound={ targets[ nutrient.id ] }
                                        presetBound={ preset
                                            .targets[ nutrient.id ] }
                                        origin={ preset.origins[ nutrient.id ] }
                                        outcome={ solution?.nutrients.find( (
                                            entry,
                                        ) => entry.nutrientId === nutrient.id )
                                            ?? null }
                                        available={ available.has(
                                            nutrient.id,
                                        ) }
                                        conflict={ conflicts.includes(
                                            nutrient.id,
                                        ) }
                                    />
                                ) ) }
                            </ul>
                        </section>
                    )
                } ) }
            </div>
        </section>
    )
}

export { NutrientPanel }
