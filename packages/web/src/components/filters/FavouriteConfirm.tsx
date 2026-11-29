/**
 * The confirm control that a filter item shows after a double click: a
 * button that adds (or removes) the favourite, and an inline cancel button.
 * Escape, or a focus move out of the control, cancels.
 *
 * @packageDocumentation
 */

import type { FocusEvent, KeyboardEvent, ReactElement } from "react"

/** The props of {@link FavouriteConfirm}. */
interface FavouriteConfirmProps {
    /** The name of the item, for the accessible names. */
    label     : string
    /** True when the item is a favourite now (the control removes it). */
    favourite : boolean
    /** Add or remove the favourite. */
    onConfirm : () => void
    /** Cancel. */
    onCancel  : () => void
}

/**
 * Show the confirm control of a favourite.
 *
 * @param props - the control props
 * @returns the control element
 */
const FavouriteConfirm = (
    { label, favourite, onConfirm, onCancel }: FavouriteConfirmProps,
): ReactElement => {
    /** Escape cancels. */
    const handleKeyDown = ( event: KeyboardEvent<HTMLSpanElement> ): void => {
        if ( event.key !== "Escape" ) return
        event.preventDefault()
        event.stopPropagation()
        onCancel()
    }

    /** A focus move out of the control cancels. */
    const handleBlur = ( event: FocusEvent<HTMLSpanElement> ): void => {
        const next = event.relatedTarget
        if ( next instanceof Node && event.currentTarget.contains( next ) ) {
            return
        }
        onCancel()
    }

    return (
        <span
            className="favourite-confirm"
            role="group"
            aria-label={ favourite
                ? `Remove ${label} from the favourites?`
                : `Add ${label} to the favourites?` }
            data-favourite={ favourite }
            onKeyDown={ handleKeyDown }
            onBlur={ handleBlur }
        >
            <button
                type="button"
                className="favourite-confirm-main"
                autoFocus
                onClick={ onConfirm }
            >
                <span aria-hidden="true">{ favourite ? "☆" : "★" }</span>
                { favourite ? "Unfavourite" : "Favourite" }
            </button>
            <button
                type="button"
                className="favourite-confirm-cancel"
                aria-label="Cancel"
                title="Cancel"
                onClick={ onCancel }
            >
                <span aria-hidden="true">✕</span>
            </button>
        </span>
    )
}

export { FavouriteConfirm }
