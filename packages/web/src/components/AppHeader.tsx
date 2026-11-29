/**
 * The page header: the app name, the data set and currency selectors, and
 * the colour scheme, reset and about buttons.
 *
 * @packageDocumentation
 */

import type { ChangeEvent, ReactElement } from "react"

import { currencyCodes, DATASET_LIST } from "@diatia/diet"
import { DATASET_IDS } from "@diatia/shared"

import { useWorkbench } from "../state/WorkbenchContext.ts"
import { useColorScheme } from "../theme.ts"
import { AboutButton } from "./header/AboutButton.tsx"
import { ResetButton } from "./header/ResetButton.tsx"

/** The flag of each data set, for the selector. */
const DATASET_FLAGS: Readonly<Record<string, string>> = {
    us : "🇺🇸",
    fr : "🇫🇷",
    au : "🇦🇺",
}

/** The value of the currency option that follows the data set. */
const AUTO_CURRENCY = "auto"

/**
 * Show the app name, the global selectors and the header buttons.
 *
 * @returns the header element
 */
const AppHeader = (): ReactElement => {
    const { state, dispatch, dataset, rates, ratesStatus } = useWorkbench()
    const colorScheme = useColorScheme()

    const handleDataset = ( event: ChangeEvent<HTMLSelectElement> ): void => {
        const datasetId = DATASET_IDS.find( ( id ) =>
            id === event.currentTarget.value
        )
        if ( datasetId !== undefined ) {
            dispatch( { type: "set-dataset", datasetId } )
        }
    }
    const handleCurrency = ( event: ChangeEvent<HTMLSelectElement> ): void => {
        const { value } = event.currentTarget
        dispatch( {
            type     : "set-currency",
            currency : value === AUTO_CURRENCY ? null : value,
        } )
    }

    const ratesNote = ratesStatus === "live"
        ? `ECB reference rates of ${rates.date} (live)`
        : `ECB reference rates of ${rates.date} (stored snapshot)`
    const nextScheme = colorScheme.scheme === "dark" ? "light" : "dark"

    return (
        <header className="app-header">
            <div className="app-header-inner">
                <h1 className="app-title">Diatia</h1>
                <div className="header-controls">
                    <div className="field field-inline">
                        <label htmlFor="dataset">Foods &amp; prices</label>
                        <select
                            id="dataset"
                            name="dataset"
                            value={ state.draft.datasetId }
                            onChange={ handleDataset }
                        >
                            { DATASET_LIST.map( ( entry ) => (
                                <option key={ entry.id } value={ entry.id }>
                                    { DATASET_FLAGS[ entry.id ] } { entry.name }
                                </option>
                            ) ) }
                        </select>
                    </div>
                    <div className="field field-inline">
                        <label htmlFor="currency">Currency</label>
                        <select
                            id="currency"
                            name="currency"
                            value={ state.currency ?? AUTO_CURRENCY }
                            onChange={ handleCurrency }
                            title={ ratesNote }
                        >
                            <option value={ AUTO_CURRENCY }>
                                { dataset.currency } (data set)
                            </option>
                            { currencyCodes( rates ).map( ( code ) => (
                                <option key={ code } value={ code }>
                                    { code }
                                </option>
                            ) ) }
                        </select>
                    </div>
                    <div className="header-buttons">
                        <button
                            type="button"
                            className="icon-button"
                            aria-label={ `Switch to ${nextScheme} colours` }
                            title={ `Switch to ${nextScheme} colours` }
                            onClick={ colorScheme.toggle }
                        >
                            <span aria-hidden="true">
                                { colorScheme.scheme === "dark" ? "🌙" : "☀️" }
                            </span>
                        </button>
                        <ResetButton onResetScheme={ colorScheme.reset } />
                        <AboutButton />
                    </div>
                </div>
            </div>
        </header>
    )
}

export { AppHeader }
