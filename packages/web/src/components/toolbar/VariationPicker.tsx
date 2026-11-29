/**
 * The saved-variation picker: a custom select whose panel lists the saved
 * variations (open, rename, delete). The draft is linked to the variation
 * that the user opened or saved last; a change of the preset keeps that
 * link, and "Save" then updates the variation.
 *
 * @packageDocumentation
 */

import type { ReactElement, SubmitEvent } from "react"
import { useState } from "react"

import {
    DATASETS,
    DIET_STYLES,
    dietStyleOf,
    hasNoFilters,
    presetById,
} from "@diatia/diet"

import { usePopover } from "../../hooks/usePopover.ts"
import type { DietVariation } from "../../state/types.ts"
import { draftSaveStatus, linkedVariation } from "../../state/workbench.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The ID of the picker panel. */
const PANEL_ID = "variation-picker-panel"

/** The ID of the picker trigger. */
const TRIGGER_ID = "variation-picker-trigger"

/**
 * Describe a variation in a few words.
 *
 * @param variation - the variation
 * @returns the summary, for example "United States · DRI · Vegan"
 */
const describeVariation = ( variation: DietVariation ): string => {
    const preset = presetById( variation.presetId )
    const style = dietStyleOf( variation.filters.excludedAnimalSources )
    const parts = [ DATASETS[ variation.datasetId ].name, preset.shortName ]
    if ( style !== null && style !== "omnivore" ) {
        parts.push( DIET_STYLES[ style ].name )
    } else if ( style === null ) parts.push( "custom diet" )
    if ( !hasNoFilters( variation.filters ) && style === "omnivore" ) {
        parts.push( "filtered" )
    }
    return parts.join( " · " )
}

/** The props of {@link VariationRow}. */
interface VariationRowProps {
    /** The variation. */
    variation : DietVariation
    /** True when the draft is linked to this variation. */
    current   : boolean
    /** Close the picker. */
    onDone    : () => void
}

/**
 * Show one saved variation with its open, rename and delete actions.
 *
 * @param props - the row props
 * @returns the list item
 */
const VariationRow = (
    { variation, current, onDone }: VariationRowProps,
): ReactElement => {
    const { dispatch } = useWorkbench()
    const [ mode, setMode ] = useState<"view" | "rename" | "delete">( "view" )

    const handleRename = ( event: SubmitEvent<HTMLFormElement> ): void => {
        event.preventDefault()
        const name = new FormData( event.currentTarget ).get( "name" )
        if ( typeof name === "string" && name.trim() !== "" ) {
            dispatch( { type: "rename-variation", id: variation.id, name } )
        }
        setMode( "view" )
    }

    if ( mode === "rename" ) {
        return (
            <li className="picker-row">
                <form className="rename-form" onSubmit={ handleRename }>
                    <label
                        htmlFor={ `rename-${variation.id}` }
                        className="visually-hidden"
                    >
                        New name for { variation.name }
                    </label>
                    <input
                        id={ `rename-${variation.id}` }
                        name="name"
                        type="text"
                        defaultValue={ variation.name }
                        required
                        autoFocus
                        autoComplete="off"
                    />
                    <button
                        type="submit"
                        className="button button-small button-primary"
                    >
                        Rename
                    </button>
                    <button
                        type="button"
                        className="button button-small"
                        onClick={ () => {
                            setMode( "view" )
                        } }
                    >
                        Cancel
                    </button>
                </form>
            </li>
        )
    }

    return (
        <li className="picker-row" data-current={ current }>
            <button
                type="button"
                className="picker-option"
                data-menu-item
                aria-current={ current ? "true" : undefined }
                onClick={ () => {
                    dispatch( { type: "load-variation", id: variation.id } )
                    onDone()
                } }
            >
                <span className="picker-option-name">{ variation.name }</span>
                <span className="picker-option-sub">
                    { describeVariation( variation ) }
                </span>
            </button>
            { mode === "delete"
                ? (
                    <span className="picker-row-actions">
                        <button
                            type="button"
                            className="button button-small button-danger"
                            onClick={ () => {
                                dispatch( {
                                    type       : "delete-variation",
                                    id         : variation.id,
                                    newDraftId : crypto.randomUUID(),
                                } )
                            } }
                        >
                            Delete
                        </button>
                        <button
                            type="button"
                            className="button button-small"
                            autoFocus
                            onClick={ () => {
                                setMode( "view" )
                            } }
                        >
                            Keep
                        </button>
                    </span>
                )
                : (
                    <span className="picker-row-actions">
                        <button
                            type="button"
                            className="icon-button"
                            aria-label={ `Rename ${variation.name}` }
                            title="Rename"
                            onClick={ () => {
                                setMode( "rename" )
                            } }
                        >
                            <span aria-hidden="true">✏️</span>
                        </button>
                        <button
                            type="button"
                            className="icon-button"
                            aria-label={ `Delete ${variation.name}` }
                            title="Delete"
                            onClick={ () => {
                                setMode( "delete" )
                            } }
                        >
                            <span aria-hidden="true">🗑️</span>
                        </button>
                    </span>
                ) }
        </li>
    )
}

/**
 * Show the variation picker trigger and its panel.
 *
 * @returns the picker element
 */
const VariationPicker = (): ReactElement => {
    const { state, dispatch } = useWorkbench()
    const {
        open,
        triggerRef,
        panelRef,
        onTriggerClick,
        close,
        onPanelKeyDown,
    } = usePopover<HTMLDivElement>()
    const linked = linkedVariation( state )
    const status = draftSaveStatus( state )

    return (
        <div className="picker picker-variation">
            <button
                ref={ triggerRef }
                id={ TRIGGER_ID }
                type="button"
                className="picker-trigger"
                popoverTarget={ PANEL_ID }
                aria-haspopup="dialog"
                aria-expanded={ open }
                onClick={ onTriggerClick }
            >
                <span className="picker-text">
                    <span className="picker-kicker">
                        Saved variation
                        { state.saved.length > 0
                            ? ` · ${state.saved.length}`
                            : "" }
                    </span>
                    <span className="picker-value">
                        { linked?.name ?? "Not saved" }
                        { status === "changed" && (
                            <span className="unsaved-tag">unsaved changes</span>
                        ) }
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
                <h2 className="picker-heading">Saved variations</h2>
                { state.saved.length === 0
                    ? <p className="hint">No saved variations.</p>
                    : (
                        <ul className="picker-list">
                            { state.saved.map( ( variation ) => (
                                <VariationRow
                                    key={ variation.id }
                                    variation={ variation }
                                    current={ variation.id === state.draft.id }
                                    onDone={ close }
                                />
                            ) ) }
                        </ul>
                    ) }
                { linked !== undefined && (
                    <button
                        type="button"
                        className="button button-small picker-new"
                        data-menu-item
                        onClick={ () => {
                            dispatch( {
                                type : "new-variation",
                                id   : crypto.randomUUID(),
                            } )
                            close()
                        } }
                    >
                        <span aria-hidden="true">＋</span>
                        Start a new variation from these settings
                    </button>
                ) }
            </div>
        </div>
    )
}

export { VariationPicker }
