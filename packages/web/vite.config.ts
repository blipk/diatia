/**
 * Vite configuration of the Diatia web app.
 *
 * The generated food data sets go into their own chunk, and React into
 * another, so the browser caches them apart from the app code (the data
 * sets change only when the data pipeline runs again).
 */

import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig( {
    plugins : [ react() ],
    build   : {
        rolldownOptions: {
            output: {
                codeSplitting: {
                    groups: [
                        { name: "datasets", test: /datasets[\\/]generated/ },
                        {
                            name: "react",
                            test:
                                /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                        },
                    ],
                },
            },
        },
    },
} )
