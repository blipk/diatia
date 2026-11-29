/**
 * The diet style dropdown of the filter bar: a popup menu of the four diet
 * styles. A style sets the excluded animal sources.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { DIET_STYLES, dietStyleOf } from "@diatia/diet"

import { usePopover } from "../../hooks/usePopover.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The ID of the menu panel. */
const MENU_ID = "diet-style-menu"

/** The ID of the trigger button. */
const TRIGGER_ID = "diet-style-trigger"

/**
 * Show the diet style trigger and its menu.
 *
 * @returns the menu elements
 */
const DietStyleMenu = (): ReactElement => {
    const { state, dispatch } = useWorkbench()
    const {
        open,
        triggerRef,
        panelRef,
        onTriggerClick,
        close,
        onPanelKeyDown,
    } = usePopover<HTMLDivElement>()
    const style = dietStyleOf( state.draft.filters.excludedAnimalSources )
    const current = style === null ? null : DIET_STYLES[ style ]

    return (
        <>
            <button
                ref={ triggerRef }
                id={ TRIGGER_ID }
                type="button"
                className="button menu-trigger"
                popoverTarget={ MENU_ID }
                aria-haspopup="menu"
                aria-expanded={ open }
                onClick={ onTriggerClick }
            >
                <span aria-hidden="true">{ current?.icon ?? "🧩" }</span>
                <span>
                    <span className="menu-trigger-label">Diet style</span>
                    { current?.name ?? "Custom" }
                </span>
                <span className="chevron" aria-hidden="true" />
            </button>
            <div
                ref={ panelRef }
                id={ MENU_ID }
                popover="auto"
                className="popover-panel menu"
                onKeyDown={ onPanelKeyDown }
            >
                <div role="menu" aria-labelledby={ TRIGGER_ID }>
                    { Object.values( DIET_STYLES ).map( ( entry ) => (
                        <button
                            key={ entry.id }
                            type="button"
                            role="menuitemradio"
                            aria-checked={ style === entry.id }
                            data-menu-item
                            className="menu-item"
                            onClick={ () => {
                                dispatch( {
                                    type    : "set-diet-style",
                                    styleId : entry.id,
                                } )
                                close()
                            } }
                        >
                            <span className="menu-item-icon" aria-hidden="true">
                                { entry.icon }
                            </span>
                            <span className="menu-item-text">
                                <span>{ entry.name }</span>
                                <span className="menu-item-sub">
                                    { entry.description }
                                </span>
                            </span>
                        </button>
                    ) ) }
                </div>
            </div>
        </>
    )
}

export { DietStyleMenu }
