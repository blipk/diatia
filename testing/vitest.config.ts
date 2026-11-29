/**
 * Vitest configuration: mock-free unit tests for the monorepo. Run from the
 * repository root with `pnpm test`.
 *
 * Projects:
 * - `lp` (node): the simplex solver against programs with known optima.
 * - `diet` (node): the data set, the presets, the filters and the diet
 *   model, including the classic Stigler result.
 * - `web` (node): the pure parts of the web app (the workbench reducer and
 *   the regional defaults of a time zone).
 */

import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

const testingDir = fileURLToPath( new URL( ".", import.meta.url ) )

export default defineConfig( {
    test: {
        projects: [
            {
                test: {
                    name        : "lp",
                    root        : testingDir,
                    environment : "node",
                    include     : [ "unit/lp/**/*.test.ts" ],
                },
            },
            {
                test: {
                    name        : "diet",
                    root        : testingDir,
                    environment : "node",
                    include     : [ "unit/diet/**/*.test.ts" ],
                },
            },
            {
                test: {
                    name        : "web",
                    root        : testingDir,
                    environment : "node",
                    include     : [ "unit/web/**/*.test.ts" ],
                },
            },
        ],
    },
} )
