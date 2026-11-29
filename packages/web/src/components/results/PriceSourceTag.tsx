/**
 * A short tag that names the source of a food price when it differs from
 * the main price source of the data set. The full source is in the title
 * and in the notes of the food.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { PRICE_SOURCE_LABELS, PRICE_SOURCE_SHORT_LABELS } from "@diatia/diet"
import type { Food, FoodDataset } from "@diatia/shared"

/** The props of {@link PriceSourceTag}. */
interface PriceSourceTagProps {
    /** The food. */
    food    : Food
    /** The data set of the food. */
    dataset : FoodDataset
}

/**
 * Show the price source of a food when it is not the main source.
 *
 * @param props - the tag props
 * @returns the tag, or `null` for a food with a main-source price
 */
const PriceSourceTag = (
    { food, dataset }: PriceSourceTagProps,
): ReactElement | null => {
    if ( food.price.source === dataset.primaryPriceSource ) return null
    return (
        <span
            className="source-tag"
            data-source={ food.price.source }
            title={ `${
                PRICE_SOURCE_LABELS[ food.price.source ]
            }: ${food.price.detail} (${food.price.period})` }
        >
            { PRICE_SOURCE_SHORT_LABELS[ food.price.source ] }
        </span>
    )
}

export { PriceSourceTag }
