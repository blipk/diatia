/**
 * A hook for a native modal `<dialog>`: open it, close it, and close it on
 * a click on the backdrop (for browsers without `closedby`).
 *
 * @packageDocumentation
 */

import type { MouseEvent, RefObject } from "react"
import { useCallback, useRef } from "react"

/** The value of {@link useDialog}. */
interface DialogControl {
    /** The ref of the dialog element. */
    ref             : RefObject<HTMLDialogElement | null>
    /** Open the dialog as a modal. */
    open            : () => void
    /** Close the dialog. */
    close           : () => void
    /** Put on the dialog's `onClick`: a click on the backdrop closes it. */
    onBackdropClick : ( event: MouseEvent<HTMLDialogElement> ) => void
}

/**
 * Control a modal dialog.
 *
 * @returns the ref and the open and close functions
 */
const useDialog = (): DialogControl => {
    const ref = useRef<HTMLDialogElement | null>( null )
    const open = useCallback( (): void => {
        ref.current?.showModal()
    }, [] )
    const close = useCallback( (): void => {
        ref.current?.close()
    }, [] )
    const onBackdropClick = useCallback(
        ( event: MouseEvent<HTMLDialogElement> ): void => {
            // The dialog has no padding and one child that fills it, so a
            // click on the dialog element itself is on the backdrop.
            if ( event.target === event.currentTarget ) {
                event.currentTarget.close()
            }
        },
        [],
    )
    return { ref, open, close, onBackdropClick }
}

export { useDialog }
export type { DialogControl }
