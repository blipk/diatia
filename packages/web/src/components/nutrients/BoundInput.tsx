/**
 * A number field for one nutrient bound. It nudges by a step that suits the
 * size of the bound (for example 100 kcal for energy, 0.1 µg for vitamin
 * B12). An empty field removes the bound.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import type { BoundSide, NutrientId } from "@diatia/shared"

import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { NumberField } from "../common/NumberField.tsx"

/** The props of {@link BoundInput}. */
interface BoundInputProps {
    /** The nutrient of the bound. */
    nutrientId : NutrientId
    /** The side of the bound. */
    side       : BoundSide
    /** The current bound, or `null` for no bound. */
    value      : number | null
    /** The wheel and drag step. */
    step       : number
    /** The start value of a nudge in an empty field. */
    fallback   : number
    /** The accessible name, for example "Energy minimum (kcal)". */
    label      : string
    /** True when the nutrient is off. */
    disabled   : boolean
    /** True when the minimum is above the maximum. */
    invalid    : boolean
    /** The ID of the element that describes the error, when invalid. */
    errorId?   : string
}

/**
 * Show a number field that sets one nutrient bound.
 *
 * @param props - the field props
 * @returns the field element
 */
const BoundInput = ( props: BoundInputProps ): ReactElement => {
    const {
        nutrientId,
        side,
        value,
        step,
        fallback,
        label,
        disabled,
        invalid,
        errorId,
    } = props
    const { dispatch } = useWorkbench()
    return (
        <NumberField
            className="bound-input"
            name={ `${nutrientId}-${side}` }
            value={ value }
            step={ step }
            fallback={ fallback }
            ariaLabel={ label }
            disabled={ disabled }
            invalid={ invalid }
            describedBy={ invalid ? errorId : undefined }
            onChange={ ( next ) => {
                dispatch( { type: "set-bound", nutrientId, side, value: next } )
            } }
        />
    )
}

export { BoundInput }
