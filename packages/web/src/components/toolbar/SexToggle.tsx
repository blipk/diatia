/**
 * The sex toggle beside the preset picker: a two-option radio group that
 * selects the preset of the family for a man or a woman. It is off for a
 * family with one set of values for all adults.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { familyOfPreset, hasSexVariants } from "@diatia/diet"
import type { Sex } from "@diatia/shared"

import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The options of the toggle. */
const OPTIONS: ReadonlyArray<{ value: Sex; label: string }> = [
    { value: "male", label: "Man" },
    { value: "female", label: "Woman" },
]

/**
 * Show the sex toggle.
 *
 * @returns the radio group element
 */
const SexToggle = (): ReactElement => {
    const { state, dispatch } = useWorkbench()
    const family = familyOfPreset( state.draft.presetId )
    const enabled = hasSexVariants( family )
    return (
        <fieldset
            className="segmented"
            disabled={ !enabled }
            title={ enabled
                ? "The reference adult of the targets"
                : "This preset has one set of values for all adults" }
        >
            <legend className="visually-hidden">Reference adult</legend>
            { OPTIONS.map( ( option ) => (
                <label key={ option.value } className="segmented-option">
                    <input
                        type="radio"
                        name="sex"
                        value={ option.value }
                        checked={ state.draft.sex === option.value }
                        onChange={ () => {
                            dispatch( { type: "set-sex", sex: option.value } )
                        } }
                    />
                    <span>{ option.label }</span>
                </label>
            ) ) }
        </fieldset>
    )
}

export { SexToggle }
