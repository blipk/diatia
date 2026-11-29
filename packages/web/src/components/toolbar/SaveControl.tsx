/**
 * The split save button: the large part saves at once (it updates the
 * linked variation, or saves a new one with a generic name); the small icon
 * part opens a dialog to save a new variation with a chosen name.
 *
 * @packageDocumentation
 */

import type { ReactElement, SubmitEvent } from "react"
import { useState } from "react"

import { useDialog } from "../../hooks/useDialog.ts"
import { linkedVariation, nextGenericName } from "../../state/workbench.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The value of the dialog's save button. */
const SAVE_VALUE = "save"

/**
 * Show the split save button and its name dialog.
 *
 * @returns the save control elements
 */
const SaveControl = (): ReactElement => {
    const { state, dispatch } = useWorkbench()
    const { ref: dialogRef, open: showDialog, onBackdropClick } = useDialog()
    const [ message, setMessage ] = useState( "" )
    const [ dialogKey, setDialogKey ] = useState( 0 )
    const linked = linkedVariation( state )
    const suggested = nextGenericName( state.saved )

    const handleSave = (): void => {
        dispatch( {
            type      : "save",
            id        : crypto.randomUUID(),
            timestamp : new Date().toISOString(),
        } )
        setMessage(
            linked === undefined
                ? `Saved as “${suggested}”.`
                : `Saved “${linked.name}”.`,
        )
    }

    const openDialog = (): void => {
        setDialogKey( ( key ) => key + 1 )
        showDialog()
    }

    const handleSubmit = ( event: SubmitEvent<HTMLFormElement> ): void => {
        const { submitter } = event.nativeEvent
        if (
            !( submitter instanceof HTMLButtonElement )
            || submitter.value !== SAVE_VALUE
        ) {
            return
        }
        const name = new FormData( event.currentTarget ).get( "name" )
        const finalName = typeof name === "string" && name.trim() !== ""
            ? name.trim()
            : suggested
        dispatch( {
            type      : "save-as",
            id        : crypto.randomUUID(),
            name      : finalName,
            timestamp : new Date().toISOString(),
        } )
        setMessage( `Saved as “${finalName}”.` )
    }

    return (
        <div className="save-control">
            <p className="visually-hidden" aria-live="polite">{ message }</p>
            <div
                className="split-button"
                role="group"
                aria-label="Save the variation"
            >
                <button
                    type="button"
                    className="split-main"
                    onClick={ handleSave }
                    title={ linked === undefined
                        ? `Save as “${suggested}”`
                        : `Save the changes to “${linked.name}”` }
                >
                    <span aria-hidden="true">💾</span>
                    Save
                </button>
                <button
                    type="button"
                    className="split-icon"
                    onClick={ openDialog }
                    aria-label="Save as… (choose a name)"
                    title="Save as… (choose a name)"
                >
                    <span aria-hidden="true">✏️</span>
                </button>
            </div>
            <dialog
                ref={ dialogRef }
                className="dialog"
                aria-labelledby="save-dialog-title"
                closedby="any"
                onClick={ onBackdropClick }
            >
                <form
                    key={ dialogKey }
                    method="dialog"
                    className="dialog-body dialog-form"
                    onSubmit={ handleSubmit }
                >
                    <h2 id="save-dialog-title" className="dialog-title">
                        Save variation as
                    </h2>
                    <div className="field">
                        <label htmlFor="save-name">Name</label>
                        <input
                            id="save-name"
                            name="name"
                            type="text"
                            defaultValue={ suggested }
                            autoComplete="off"
                            autoFocus
                            required
                        />
                    </div>
                    <div className="button-row dialog-actions">
                        <button
                            type="submit"
                            value="cancel"
                            className="button"
                            formNoValidate
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            value={ SAVE_VALUE }
                            className="button button-primary"
                        >
                            Save
                        </button>
                    </div>
                </form>
            </dialog>
        </div>
    )
}

export { SaveControl }
