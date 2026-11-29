/**
 * The toolbar at the top of the main area: the preset picker and the sex
 * toggle on the left; the saved-variation picker and the split save button
 * on the right.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { PresetPicker } from "./PresetPicker.tsx"
import { SaveControl } from "./SaveControl.tsx"
import { SexToggle } from "./SexToggle.tsx"
import { VariationPicker } from "./VariationPicker.tsx"

/**
 * Show the toolbar.
 *
 * @returns the toolbar element
 */
const Toolbar = (): ReactElement => (
    <div className="toolbar">
        <h2 className="visually-hidden">Least-cost diet</h2>
        <div className="toolbar-group">
            <PresetPicker />
            <SexToggle />
        </div>
        <div className="toolbar-group toolbar-end">
            <VariationPicker />
            <SaveControl />
        </div>
    </div>
)

export { Toolbar }
