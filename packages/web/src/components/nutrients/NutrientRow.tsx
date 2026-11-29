/**
 * One nutrient row of the nutrient panel: a head line (on/off switch, name,
 * tags, intake and percentage, an "i" button with the notes) and a body
 * line (the intake meter and the min and max fields). Each part of the
 * meter has a pointer tooltip (`data-tip`).
 *
 * A row whose minimum is above its maximum shows an error icon; its
 * toggletip gives the error. The solver leaves that nutrient out until the
 * user fixes it.
 *
 * @packageDocumentation
 */

import type { CSSProperties, ReactElement } from "react"

import { DAYS_PER_YEAR, presetById } from "@diatia/diet"
import type {
    NutrientBound,
    NutrientDefinition,
    NutrientOutcome,
    RdaPresetId,
} from "@diatia/shared"

import {
    formatAmount,
    formatMoney,
    formatMoneyChange,
    formatPercent,
} from "../../format.ts"
import { niceStep } from "../../numbers.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { InfoTip } from "../common/InfoTip.tsx"
import { BoundInput } from "./BoundInput.tsx"

/** The meter track runs from 0 to this multiple of the target. */
const METER_SCALE = 2

/** The marginal cost shows the cost of this relative change of a bound. */
const MARGINAL_STEP = 0.1

/** The number of sources to name for each nutrient. */
const TOP_SOURCES = 3

/** The props of {@link NutrientRow}. */
interface NutrientRowProps {
    /** The nutrient. */
    nutrient    : NutrientDefinition
    /** The bound in the draft targets. */
    bound       : NutrientBound
    /** The bound of the preset, to mark changes. */
    presetBound : NutrientBound
    /** The preset that gives the preset value. */
    origin      : RdaPresetId | null
    /** The intake outcome, or `null` when there is no diet. */
    outcome     : NutrientOutcome | null
    /** True when the foods have data for this nutrient. */
    available   : boolean
    /** True when the minimum is above the maximum. */
    conflict    : boolean
}

/**
 * Tell if two bounds have the same values and state.
 *
 * @param a - the first bound
 * @param b - the second bound
 * @returns true when they are the same
 */
const sameBound = ( a: NutrientBound, b: NutrientBound ): boolean =>
    a.enabled === b.enabled && a.min === b.min && a.max === b.max

/**
 * Show one nutrient row.
 *
 * @param props - the row props
 * @returns the list item
 */
const NutrientRow = ( props: NutrientRowProps ): ReactElement => {
    const {
        nutrient,
        bound,
        presetBound,
        origin,
        outcome,
        available,
        conflict,
    } = props
    const { state, dispatch, currency, toDisplay, foodIndex } = useWorkbench()
    const enabled = bound.enabled && available
    const hasMin = bound.min !== null && bound.min > 0
    const reference = hasMin ? bound.min : bound.max
    const intake = outcome?.intake ?? null
    const ratio = intake !== null && reference !== null && reference > 0
        ? intake / reference
        : null
    const fill = ratio === null ? 0 : Math.min( ratio / METER_SCALE, 1 )
    const capTick = hasMin && bound.max !== null && bound.min !== null
            && bound.max / bound.min <= METER_SCALE
        ? bound.max / bound.min / METER_SCALE
        : null
    const meterStyle = {
        "--fill" : `${fill * 100}%`,
        "--tick" : `${100 / METER_SCALE}%`,
        "--cap"  : capTick === null ? "0%" : `${capTick * 100}%`,
    } as CSSProperties
    const changed = !sameBound( bound, presetBound )
    const fromOther = origin !== null && origin !== state.draft.presetId
        && !changed
    const essentialOff = nutrient.essential && !bound.enabled && available
    const binding = enabled && !conflict ? outcome?.binding ?? null : null

    const notes: string[] = []
    if ( ratio !== null ) {
        notes.push(
            `${formatPercent( ratio )} of the ${hasMin ? "minimum" : "cap"}.`,
        )
    }
    if ( outcome !== null && enabled ) {
        const { minShadowPrice, maxShadowPrice } = outcome
        if (
            binding === "min" && bound.min !== null && minShadowPrice !== null
        ) {
            const yearly = toDisplay(
                minShadowPrice * MARGINAL_STEP * bound.min * DAYS_PER_YEAR,
            )
            notes.push(
                `A 10% higher minimum costs ${
                    formatMoneyChange( yearly, currency )
                } a year.`,
            )
        }
        if (
            binding === "max" && bound.max !== null && maxShadowPrice !== null
        ) {
            const yearly = toDisplay(
                -maxShadowPrice * MARGINAL_STEP * bound.max * DAYS_PER_YEAR,
            )
            notes.push(
                `A 10% higher cap saves ${
                    formatMoney( yearly, currency )
                } a year.`,
            )
        }
    }
    if ( outcome !== null && outcome.sources.length > 0 ) {
        notes.push(
            `From ${
                outcome.sources.slice( 0, TOP_SOURCES ).map( ( source ) =>
                    `${foodIndex.get( source.foodId )?.name ?? source.foodId} ${
                        formatPercent( source.share )
                    }`
                ).join( ", " )
            }.`,
        )
    }
    if ( available && outcome !== null && outcome.missingData.length > 0 ) {
        notes.push(
            `No data for ${
                outcome.missingData.map( ( id ) =>
                    foodIndex.get( id )?.name ?? id
                ).join( ", " )
            } (counted as 0).`,
        )
    }
    if ( !available ) {
        notes.push(
            "No food of this data set has data for it. A supplement can add it.",
        )
    }
    if ( essentialOff ) {
        notes.push(
            "Essential nutrient, but off: plan another source, for example a supplement.",
        )
    }
    if ( fromOther ) {
        notes.push(
            `Target from the ${presetById( origin ).shortName} preset.`,
        )
    }
    if ( changed ) notes.push( "Changed from the preset." )

    const switchId = `nutrient-switch-${nutrient.id}`
    const errorId = `nutrient-conflict-${nutrient.id}`

    /** Format an amount with the unit of the nutrient. */
    const withUnit = ( amount: number ): string =>
        `${formatAmount( amount )} ${nutrient.unit}`
    const fillTip = intake === null
        ? undefined
        : `${nutrient.shortName}: ${withUnit( intake )}${
            ratio === null
                ? ""
                : ` · ${formatPercent( ratio )} of the ${
                    hasMin ? "minimum" : "cap"
                }`
        }`
    const tickTip = reference === null
        ? undefined
        : `${hasMin ? "Minimum" : "Cap"}: ${withUnit( reference )}`
    const capTip = bound.max === null
        ? undefined
        : `Maximum: ${withUnit( bound.max )}`
    const trackTip = reference === null
        ? "No target"
        : `Scale: 0 to ${withUnit( reference * METER_SCALE )}`
    const step = niceStep(
        presetBound.min ?? presetBound.max ?? bound.min ?? bound.max,
    )

    return (
        <li
            className="nrow"
            data-enabled={ enabled }
            data-binding={ binding ?? "none" }
            data-conflict={ conflict }
        >
            <div className="nrow-head">
                <input
                    id={ switchId }
                    type="checkbox"
                    role="switch"
                    className="switch"
                    checked={ enabled }
                    aria-checked={ enabled }
                    disabled={ !nutrient.toggleable || !available }
                    onChange={ () => {
                        dispatch( {
                            type       : "toggle-nutrient",
                            nutrientId : nutrient.id,
                        } )
                    } }
                    aria-describedby={ `${switchId}-tags` }
                />
                <label htmlFor={ switchId } className="nrow-name">
                    { nutrient.shortName }
                    { changed && (
                        <span
                            className="nrow-changed"
                            title="Changed from the preset"
                        >
                            •
                        </span>
                    ) }
                </label>
                <span id={ `${switchId}-tags` } className="nrow-tags">
                    { !available && (
                        <span className="tag tag-muted">no data</span>
                    ) }
                    { essentialOff && (
                        <span className="tag tag-warn">essential</span>
                    ) }
                    { conflict && bound.min !== null && bound.max !== null && (
                        <InfoTip
                            label={ `${nutrient.shortName}: the minimum is above the maximum` }
                            symbol="!"
                            className="info-tip-error"
                            tipId={ errorId }
                        >
                            <p>
                                { nutrient.shortName }: the minimum ({ withUnit(
                                    bound.min,
                                ) }) is above the maximum ({ withUnit(
                                    bound.max,
                                ) }). The diet leaves { nutrient.shortName }
                                {" "}
                                out until you fix it.
                            </p>
                        </InfoTip>
                    ) }
                    { binding !== null && (
                        <span
                            className="tag"
                            title={ binding === "min"
                                ? "The minimum sets the cost"
                                : "The cap sets the cost" }
                        >
                            { binding === "min" ? "binds" : "binds cap" }
                        </span>
                    ) }
                </span>
                <span className="nrow-figure">
                    <span className="nrow-value">
                        { intake === null
                            ? "–"
                            : `${formatAmount( intake )} ${nutrient.unit}` }
                    </span>
                    { ratio !== null && (
                        <span className="nrow-pct">
                            { formatPercent( ratio ) }
                        </span>
                    ) }
                </span>
                <InfoTip label={ `About ${nutrient.name}` }>
                    <p className="tip-title">
                        { nutrient.name } ({ nutrient.unit })
                    </p>
                    <p>{ nutrient.description }</p>
                    { notes.length > 0 && (
                        <ul className="tip-list">
                            { notes.map( ( note ) => (
                                <li key={ note }>{ note }</li>
                            ) ) }
                        </ul>
                    ) }
                </InfoTip>
            </div>
            <div className="nrow-body">
                <span
                    className="meter"
                    style={ meterStyle }
                    data-has-cap={ capTick !== null }
                    data-empty={ ratio === null }
                    data-tip={ trackTip }
                    aria-hidden="true"
                >
                    <span className="meter-fill" data-tip={ fillTip } />
                    <span className="meter-tick" data-tip={ tickTip } />
                    <span className="meter-cap" data-tip={ capTip } />
                </span>
                <label className="bound-field">
                    <span>min</span>
                    <BoundInput
                        key={ `${state.revision}-min` }
                        nutrientId={ nutrient.id }
                        side="min"
                        value={ bound.min }
                        step={ step }
                        fallback={ presetBound.min ?? bound.max ?? 0 }
                        label={ `${nutrient.name} minimum (${nutrient.unit})` }
                        disabled={ !enabled && !conflict }
                        invalid={ conflict }
                        errorId={ errorId }
                    />
                </label>
                <label className="bound-field">
                    <span>max</span>
                    <BoundInput
                        key={ `${state.revision}-max` }
                        nutrientId={ nutrient.id }
                        side="max"
                        value={ bound.max }
                        step={ step }
                        fallback={ presetBound.max ?? bound.min ?? 0 }
                        label={ `${nutrient.name} maximum (${nutrient.unit})` }
                        disabled={ !enabled && !conflict }
                        invalid={ conflict }
                        errorId={ errorId }
                    />
                </label>
            </div>
        </li>
    )
}

export { NutrientRow }
