/**
 * The preset picker: a custom select whose panel lists the families of
 * nutrient-target presets, grouped by region. The region of the visitor
 * (from the time zone) comes first. The sex toggle beside the picker
 * selects the preset of the family for men or women.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import {
    familyOfPreset,
    hasSexVariants,
    PRESET_FAMILIES,
    presetById,
} from "@diatia/diet"
import type { PresetFamily } from "@diatia/shared"

import { usePopover } from "../../hooks/usePopover.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The ID of the picker panel. */
const PANEL_ID = "preset-picker-panel"

/** The ID of the picker trigger. */
const TRIGGER_ID = "preset-picker-trigger"

/**
 * Group the preset families by region, with one region first.
 *
 * @param firstRegion - the region to put first
 * @returns the regions and their families, in display order
 */
const familiesByRegion = (
    firstRegion: string,
): Array<[ string, PresetFamily[] ]> => {
    const groups = new Map<string, PresetFamily[]>()
    for ( const family of PRESET_FAMILIES ) {
        const list = groups.get( family.region ) ?? []
        list.push( family )
        groups.set( family.region, list )
    }
    const entries = [ ...groups.entries() ]
    return [
        ...entries.filter( ( [ region ] ) => region === firstRegion ),
        ...entries.filter( ( [ region ] ) => region !== firstRegion ),
    ]
}

/**
 * Show the preset picker trigger and its panel.
 *
 * @returns the picker element
 */
const PresetPicker = (): ReactElement => {
    const { state, dispatch, regionDefaults } = useWorkbench()
    const {
        open,
        triggerRef,
        panelRef,
        onTriggerClick,
        close,
        onPanelKeyDown,
    } = usePopover<HTMLDivElement>()
    const preset = presetById( state.draft.presetId )
    const current = familyOfPreset( state.draft.presetId )
    const groups = familiesByRegion( regionDefaults.presetRegion )

    return (
        <div className="picker">
            <button
                ref={ triggerRef }
                id={ TRIGGER_ID }
                type="button"
                className="picker-trigger"
                popoverTarget={ PANEL_ID }
                aria-haspopup="dialog"
                aria-expanded={ open }
                onClick={ onTriggerClick }
                title={ `${preset.name}: ${preset.population}` }
            >
                <span className="picker-text">
                    <span className="picker-kicker">
                        Targets · { current.region }
                    </span>
                    <span className="picker-value">
                        { current.shortName }
                        <span className="picker-value-sub">
                            { preset.population }
                        </span>
                    </span>
                </span>
                <span className="chevron" aria-hidden="true" />
            </button>
            <div
                ref={ panelRef }
                id={ PANEL_ID }
                popover="auto"
                role="dialog"
                aria-labelledby={ TRIGGER_ID }
                className="popover-panel picker-panel"
                onKeyDown={ onPanelKeyDown }
            >
                <h2 className="picker-heading">Nutrient target presets</h2>
                { groups.map( ( [ region, families ] ) => (
                    <div
                        key={ region }
                        role="group"
                        aria-label={ region }
                        className="picker-group"
                    >
                        <h3 className="picker-group-title">
                            { region }
                            { region === regionDefaults.presetRegion && (
                                <span className="picker-group-note">
                                    your region
                                </span>
                            ) }
                        </h3>
                        { families.map( ( family ) => (
                            <button
                                key={ family.id }
                                type="button"
                                className="picker-option"
                                data-menu-item
                                aria-current={ family.id === current.id
                                    ? "true"
                                    : undefined }
                                onClick={ () => {
                                    dispatch( {
                                        type     : "apply-preset",
                                        familyId : family.id,
                                    } )
                                    close()
                                } }
                            >
                                <span className="picker-option-name">
                                    { family.shortName } ({ family.year })
                                </span>
                                <span className="picker-option-sub">
                                    { family.name } · { hasSexVariants( family )
                                        ? "men and women"
                                        : "one set for all adults" }
                                </span>
                            </button>
                        ) ) }
                    </div>
                ) ) }
            </div>
        </div>
    )
}

export { PresetPicker }
