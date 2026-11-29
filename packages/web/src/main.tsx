/**
 * The entry point of the web app: mount the app on `#root`.
 *
 * @packageDocumentation
 */

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"

import { App } from "./App.tsx"

/** The ID of the element that holds the app. */
const ROOT_ID = "root"

const container = document.getElementById( ROOT_ID )
if ( container === null ) {
    throw new Error( `The page has no #${ROOT_ID} element.` )
}

createRoot( container ).render(
    <StrictMode>
        <App />
    </StrictMode>,
)
