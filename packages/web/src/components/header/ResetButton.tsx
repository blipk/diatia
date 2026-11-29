/**
 * The reset button of the header and its confirmation dialog. A reset
 * deletes all stored data (saved variations, settings, the colour scheme)
 * and starts again with the regional defaults.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { useDialog } from "../../hooks/useDialog.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The props of {@link ResetButton}. */
interface ResetButtonProps {
    /** Return the colour scheme to the system scheme. */
    onResetScheme: () => void
}

/**
 * Show the reset button and its dialog.
 *
 * @param props - the button props
 * @returns the button and the dialog
 */
const ResetButton = ( { onResetScheme }: ResetButtonProps ): ReactElement => {
    const { state, resetAll } = useWorkbench()
    const {
        ref: dialogRef,
        open: openDialog,
        close: closeDialog,
        onBackdropClick,
    } = useDialog()
    const count = state.saved.length
    return (
        <>
            <button
                type="button"
                className="icon-button"
                aria-label="Reset all saved data"
                title="Reset all saved data"
                onClick={ openDialog }
            >
                <span aria-hidden="true">↺</span>
            </button>
            <dialog
                ref={ dialogRef }
                className="dialog"
                aria-labelledby="reset-dialog-title"
                aria-describedby="reset-dialog-text"
                closedby="any"
                onClick={ onBackdropClick }
            >
                <div className="dialog-body dialog-form">
                    <h2 id="reset-dialog-title" className="dialog-title">
                        Reset all saved data?
                    </h2>
                    <p id="reset-dialog-text">
                        This deletes { count === 1
                            ? "your saved variation"
                            : `all ${count} saved variations` }{" "}
                        and your settings: targets, food filters, limits, data
                        set, currency and colour scheme. The app then starts
                        with the defaults for your region. You cannot undo this.
                    </p>
                    <div className="button-row dialog-actions">
                        <button
                            type="button"
                            className="button"
                            autoFocus
                            onClick={ closeDialog }
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="button button-danger"
                            onClick={ () => {
                                resetAll()
                                onResetScheme()
                                closeDialog()
                            } }
                        >
                            Delete and reset
                        </button>
                    </div>
                </div>
            </dialog>
        </>
    )
}

export { ResetButton }
