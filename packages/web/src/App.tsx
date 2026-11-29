/**
 * The app shell: header, the filter bar, the main area (toolbar and
 * results), the footer, the pointer tooltip of the charts and the food
 * card.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { AppFooter } from "./components/AppFooter.tsx"
import { AppHeader } from "./components/AppHeader.tsx"
import { FoodCard } from "./components/common/FoodCard.tsx"
import { PointerTip } from "./components/common/PointerTip.tsx"
import { FilterBar } from "./components/filters/FilterBar.tsx"
import { Results } from "./components/results/Results.tsx"
import { Toolbar } from "./components/toolbar/Toolbar.tsx"
import { WorkbenchProvider } from "./state/WorkbenchProvider.tsx"

/**
 * Show the whole workbench.
 *
 * @returns the app element
 */
const App = (): ReactElement => (
    <WorkbenchProvider>
        <div className="app">
            <AppHeader />
            <FilterBar />
            <main className="main">
                <Toolbar />
                <Results />
            </main>
            <AppFooter />
        </div>
        <PointerTip />
        <FoodCard />
    </WorkbenchProvider>
)

export { App }
