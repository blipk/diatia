/**
 * The number field for the daily dose of an added supplement, in the dose
 * unit of the supplement (for example µg or mg). The diet takes exactly
 * this dose. An empty field returns to the label dose.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import type { Food } from "@diatia/shared"

import { formatDose } from "../../format.ts"
import { supplementDose } from "../../state/workbench.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { NumberField } from "./NumberField.tsx"

/** The props of {@link DoseInput}. */
interface DoseInputProps {
    /** The supplement. */
    food: Food
}

/**
 * Show the dose field of a supplement.
 *
 * @param props - the field props
 * @returns the field element, or `null` for a food with no dose
 */
const DoseInput = ( { food }: DoseInputProps ): ReactElement | null => {
    const { state, dispatch } = useWorkbench()
    const { dose } = food
    if ( dose === undefined ) return null
    const changed =
        state.draft.supplementSettings[ food.id ]?.amount !== undefined
    const label = formatDose( dose.label, dose.unit )
    return (
        <span
            className="limit-field"
            data-fixed="true"
            data-changed={ changed }
        >
            <NumberField
                className="limit-input"
                name={ `dose-${food.id}` }
                value={ supplementDose( state.draft, food ) }
                step={ dose.step }
                fallback={ dose.label }
                ariaLabel={ `Daily dose of ${food.name} (${dose.unit})` }
                onChange={ ( next ) => {
                    dispatch( {
                        type   : "set-supplement-dose",
                        foodId : food.id,
                        dose   : next,
                    } )
                } }
            />
            <span className="limit-unit" aria-hidden="true">{ dose.unit }</span>
            { changed && (
                <button
                    type="button"
                    className="icon-button icon-button-tiny"
                    aria-label={ `Use the label dose of ${food.name}, ${label}` }
                    title={ `Label dose: ${label}` }
                    onClick={ () => {
                        dispatch( {
                            type   : "set-supplement-dose",
                            foodId : food.id,
                            dose   : null,
                        } )
                    } }
                >
                    <span aria-hidden="true">↺</span>
                </button>
            ) }
        </span>
    )
}

export { DoseInput }
