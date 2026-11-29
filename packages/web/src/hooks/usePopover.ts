/**
 * A hook for a `popover="auto"` panel that opens from a trigger button
 * (`popoverTarget`): it tracks the open state, positions the panel below
 * the trigger where CSS anchor positioning is missing, and moves focus into
 * the panel when a keyboard opened it.
 *
 * @packageDocumentation
 */

import type { KeyboardEvent, MouseEvent, RefObject } from "react"
import { useCallback, useEffect, useRef, useState } from "react"

import { placeBelow, supportsAnchorPositioning } from "./positioning.ts"

/** The selector of the items that arrow keys move between. */
const ITEM_SELECTOR = "[data-menu-item]:not(:disabled)"

/** The value of {@link usePopover}. */
interface PopoverControl<T extends HTMLElement> {
    /** True while the panel is open. */
    open           : boolean
    /** The ref of the trigger button. */
    triggerRef     : RefObject<HTMLButtonElement | null>
    /** The ref of the popover panel. */
    panelRef       : RefObject<T | null>
    /** Put on the trigger's `onClick`: remembers keyboard opens. */
    onTriggerClick : ( event: MouseEvent<HTMLButtonElement> ) => void
    /** Close the panel and return focus to the trigger. */
    close          : () => void
    /** Put on the panel's `onKeyDown`: arrow, Home and End move between items. */
    onPanelKeyDown : ( event: KeyboardEvent<T> ) => void
}

/**
 * Control a popover panel and its trigger.
 *
 * @returns the refs, the open state and the event handlers
 */
const usePopover = <T extends HTMLElement>(): PopoverControl<T> => {
    const [ open, setOpen ] = useState( false )
    const triggerRef = useRef<HTMLButtonElement | null>( null )
    const panelRef = useRef<T | null>( null )
    const openedByKeyboard = useRef( false )

    useEffect( () => {
        const panel = panelRef.current
        if ( panel === null ) return
        /** Follow the popover state and place and focus the panel on open. */
        const handleToggle = ( event: Event ): void => {
            const isOpen = ( event as ToggleEvent ).newState === "open"
            setOpen( isOpen )
            if ( !isOpen ) return
            const trigger = triggerRef.current
            if ( trigger !== null && !supportsAnchorPositioning() ) {
                placeBelow( trigger, panel )
            }
            if ( openedByKeyboard.current ) {
                const selected = panel.querySelector<HTMLElement>(
                    "[data-menu-item][aria-checked=\"true\"]",
                )
                const first = panel.querySelector<HTMLElement>( ITEM_SELECTOR )
                ;( selected ?? first )?.focus()
            }
        }
        panel.addEventListener( "toggle", handleToggle )
        return () => {
            panel.removeEventListener( "toggle", handleToggle )
        }
    }, [] )

    const onTriggerClick = useCallback(
        ( event: MouseEvent<HTMLButtonElement> ): void => {
            // A click from the keyboard (Enter or Space) has no click count.
            openedByKeyboard.current = event.detail === 0
        },
        [],
    )

    const close = useCallback( (): void => {
        triggerRef.current?.focus(
            { focusVisible: openedByKeyboard.current },
        )
        panelRef.current?.hidePopover()
    }, [] )

    const onPanelKeyDown = useCallback( ( event: KeyboardEvent<T> ): void => {
        const keys = [ "ArrowDown", "ArrowUp", "Home", "End" ]
        if ( !keys.includes( event.key ) || panelRef.current === null ) return
        const items = [
            ...panelRef.current.querySelectorAll<HTMLElement>( ITEM_SELECTOR ),
        ]
        if ( items.length === 0 ) return
        const current = items.findIndex( ( item ) =>
            item === document.activeElement
        )
        let next = 0
        if ( event.key === "End" ) next = items.length - 1
        else if ( event.key === "ArrowDown" ) {
            next = ( current + 1 ) % items.length
        } else if ( event.key === "ArrowUp" ) {
            next = ( current - 1 + items.length ) % items.length
        }
        event.preventDefault()
        items[ next ].focus()
    }, [] )

    return { open, triggerRef, panelRef, onTriggerClick, close, onPanelKeyDown }
}

export { usePopover }
export type { PopoverControl }
