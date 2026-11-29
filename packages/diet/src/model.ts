/**
 * The least-cost diet model.
 *
 * The decision variable `x_f` is the daily amount of food `f` in edible
 * 100 g portions. Each food has a cost per portion `c_f` (its price per kg
 * as purchased, divided by its edible fraction, per 100 g). Each enabled
 * nutrient with a minimum adds a `>=` row and each enabled nutrient with a
 * maximum adds a `<=` row:
 *
 * ```text
 * minimise   Σ c_f · x_f
 * subject to Σ n_{i,f} · x_f >= min_i   (each enabled nutrient i with a minimum)
 *            Σ n_{i,f} · x_f <= max_i   (each enabled nutrient i with a maximum)
 *            x_f <= L_f / 100           (each food f with a limit of L_f grams)
 *            x_f  = F_f / 100           (each food f with a fixed amount of F_f grams)
 *            x_f >= 0
 * ```
 *
 * `n_{i,f}` is the amount of nutrient `i` in 100 g of food `f`; a food with
 * no data counts as zero. A nutrient that no food of the data set (or of
 * the added supplements) has data for is not used. Each row is divided by
 * its bound, so the right sides are 1 (or 0) and the tableau values stay
 * near 1.
 *
 * When no diet meets the bounds, an elastic program finds the closest diet:
 * each nutrient row gets a non-negative slack and the objective is the sum
 * of the relative slacks. The food limits and fixed amounts stay hard rows.
 *
 * @packageDocumentation
 */

import { solveLinearProgram } from "@diatia/lp"
import type {
    BoundSide,
    DietFilters,
    DietInfeasibility,
    DietItem,
    DietOutcome,
    DietProblem,
    DietSolution,
    FixedAmounts,
    Food,
    FoodCandidate,
    FoodId,
    FoodLimits,
    LinearConstraint,
    LinearProgram,
    NutrientId,
    NutrientOutcome,
    NutrientShortfall,
    NutrientTargets,
    OptimalSolution,
} from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"

import { GRAMS_PER_PORTION, PORTIONS_PER_KG } from "./economics.ts"
import { allowedFoods, isSupplement } from "./filters.ts"

/** Amounts at or below this many portions count as zero. */
const AMOUNT_EPSILON = 1e-7

/** Costs and values at or below this size count as zero. */
const VALUE_EPSILON = 1e-9

/** An intake this near to a bound (relative to the bound) touches it. */
const BINDING_RELATIVE_TOLERANCE = 1e-6

/** Relative slacks of the elastic program at or below this count as zero. */
const SHORTFALL_EPSILON = 1e-7

/**
 * The weight of the daily cost in the elastic program. It is small, so
 * the closest diet is found first and the cheapest of those second.
 */
const ELASTIC_COST_WEIGHT = 1e-6

/** One bound row of the diet program. */
interface BoundRow {
    /** The nutrient of the row. */
    nutrientId : NutrientId
    /** The side of the bound. */
    side       : BoundSide
    /** The value of the bound. */
    value      : number
    /** The divisor of the row: the bound, or 1 for a bound of 0. */
    scale      : number
}

/**
 * One food row of the diet program: a daily limit (`<=`) or a fixed daily
 * amount (`=`) of one food.
 */
interface FoodRow {
    /** A limit or a fixed amount. */
    kind      : "limit" | "fixed"
    /** The index of the food in the allowed foods. */
    foodIndex : number
    /** The amount, in edible grams per day. */
    grams     : number
    /** The amount, in edible 100 g portions per day. */
    portions  : number
}

/**
 * Tell if any food has data for a nutrient.
 *
 * @param foods - the foods
 * @param nutrientId - the nutrient
 * @returns true when at least one food has a value
 */
const hasData = ( foods: readonly Food[], nutrientId: NutrientId ): boolean =>
    foods.some( ( food ) => food.nutrientsPer100g[ nutrientId ] !== null )

/**
 * Return the cost of one edible 100 g portion of a food.
 *
 * @param food - the food
 * @returns the cost per edible portion, in the data set currency
 */
const portionCost = ( food: Food ): number =>
    food.pricePerKg / food.ediblePortion / PORTIONS_PER_KG

/**
 * Return the amount of a nutrient in 100 g of a food (zero for no data).
 *
 * @param food - the food
 * @param nutrientId - the nutrient
 * @returns the amount per 100 g
 */
const amountOf = ( food: Food, nutrientId: NutrientId ): number =>
    food.nutrientsPer100g[ nutrientId ] ?? 0

/**
 * Make the bound rows of a set of targets. Disabled nutrients, nutrients
 * with no data, and minimums of zero or less give no row.
 *
 * @param targets - the nutrient targets
 * @param available - the nutrients with data
 * @returns the rows, in nutrient order, minimum before maximum
 */
const boundRows = (
    targets: NutrientTargets,
    available: ReadonlySet<NutrientId>,
): BoundRow[] =>
    NUTRIENT_IDS.flatMap( ( nutrientId ) => {
        const { enabled, min, max } = targets[ nutrientId ]
        if ( !enabled || !available.has( nutrientId ) ) return []
        const rows: BoundRow[] = []
        if ( min !== null && min > 0 ) {
            rows.push( { nutrientId, side: "min", value: min, scale: min } )
        }
        if ( max !== null ) {
            const scale = max > 0 ? max : 1
            rows.push( { nutrientId, side: "max", value: max, scale } )
        }
        return rows
    } )

/**
 * Make the food rows of the allowed foods: a fixed row for a food with a
 * fixed amount, else a limit row for a food with a limit. The caller
 * removes the foods with a limit or fixed amount of zero or less first.
 *
 * @param foods - the allowed foods
 * @param limits - the food limits, in edible grams per day
 * @param fixed - the fixed amounts, in edible grams per day
 * @returns the rows, in food order
 */
const foodRows = (
    foods: readonly Food[],
    limits: FoodLimits,
    fixed: FixedAmounts,
): FoodRow[] =>
    foods.flatMap( ( food, foodIndex ): FoodRow[] => {
        const fixedGrams = fixed[ food.id ]
        if ( fixedGrams !== undefined ) {
            return [ {
                kind     : "fixed",
                foodIndex,
                grams    : fixedGrams,
                portions : fixedGrams / GRAMS_PER_PORTION,
            } ]
        }
        const grams = limits[ food.id ]
        if ( grams === undefined ) return []
        return [ {
            kind     : "limit",
            foodIndex,
            grams,
            portions : grams / GRAMS_PER_PORTION,
        } ]
    } )

/**
 * Make the linear program of a diet: minimise the daily cost subject to
 * the nutrient rows and the food rows (in this order).
 *
 * @param foods - the allowed foods (one variable each)
 * @param rows - the nutrient bound rows
 * @param foodRowList - the food limit and fixed-amount rows
 * @returns the linear program
 */
const buildDietProgram = (
    foods: readonly Food[],
    rows: readonly BoundRow[],
    foodRowList: readonly FoodRow[] = [],
): LinearProgram => {
    const nutrientConstraints: LinearConstraint[] = rows.map( ( row ) => ( {
        coefficients: foods.map( ( food ) =>
            amountOf( food, row.nutrientId ) / row.scale
        ),
        relation : row.side === "min" ? ">=" : "<=",
        rhs      : row.value / row.scale,
    } ) )
    const foodConstraints: LinearConstraint[] = foodRowList.map( ( row ) => ( {
        coefficients: foods.map( ( _food, index ) =>
            index === row.foodIndex ? 1 / row.portions : 0
        ),
        relation : row.kind === "fixed" ? "=" : "<=",
        rhs      : 1,
    } ) )
    return {
        sense       : "minimize",
        objective   : foods.map( portionCost ),
        constraints : [ ...nutrientConstraints, ...foodConstraints ],
    }
}

/**
 * Tell if an intake touches a bound.
 *
 * @param intake - the intake
 * @param bound - the bound
 * @returns true when the intake is equal to the bound within tolerance
 */
const touches = ( intake: number, bound: number ): boolean =>
    Math.abs( intake - bound )
    <= BINDING_RELATIVE_TOLERANCE * Math.max( 1, Math.abs( bound ) )

/**
 * Make the outcome of each nutrient of an optimal diet.
 *
 * @param foods - the allowed foods
 * @param targets - the nutrient targets
 * @param available - the nutrients with data
 * @param rows - the bound rows of the program
 * @param result - the optimal LP solution
 * @returns the outcome of each nutrient, in nutrient order
 */
const nutrientOutcomes = (
    foods: readonly Food[],
    targets: NutrientTargets,
    available: ReadonlySet<NutrientId>,
    rows: readonly BoundRow[],
    result: OptimalSolution,
): NutrientOutcome[] => {
    /** The shadow price of one row, per unit of the real (unscaled) bound. */
    const shadowPrice = (
        nutrientId: NutrientId,
        side: BoundSide,
    ): number | null => {
        const index = rows.findIndex( ( row ) =>
            row.nutrientId === nutrientId && row.side === side
        )
        return index >= 0 ? result.duals[ index ] / rows[ index ].scale : null
    }
    return NUTRIENT_IDS.map( ( nutrientId ) => {
        const { enabled, min, max } = targets[ nutrientId ]
        const isAvailable = available.has( nutrientId )
        const used = enabled && isAvailable
        const intake = foods.reduce(
            ( sum, food, index ) =>
                sum + amountOf( food, nutrientId ) * result.values[ index ],
            0,
        )
        let binding: BoundSide | null = null
        if ( used && min !== null && min > 0 && touches( intake, min ) ) {
            binding = "min"
        } else if ( used && max !== null && touches( intake, max ) ) {
            binding = "max"
        }
        const sources = foods
            .map( ( food, index ) => ( {
                foodId : food.id,
                amount : amountOf( food, nutrientId ) * result.values[ index ],
                share  : 0,
            } ) )
            .filter( ( source ) => source.amount > VALUE_EPSILON )
            .map( ( source ) => ( {
                ...source,
                share: source.amount / intake,
            } ) )
            .sort( ( a, b ) => b.amount - a.amount )
        const missingData = foods
            .filter( ( food, index ) =>
                result.values[ index ] > AMOUNT_EPSILON
                && food.nutrientsPer100g[ nutrientId ] === null
            )
            .map( ( food ) => food.id )
        return {
            nutrientId,
            enabled        : used,
            available      : isAvailable,
            intake,
            min,
            max,
            binding,
            minShadowPrice : shadowPrice( nutrientId, "min" ),
            maxShadowPrice : shadowPrice( nutrientId, "max" ),
            sources,
            missingData,
        }
    } )
}

/**
 * Make the candidate list: the allowed foods that the diet does not use,
 * with the price fall that brings each one into the diet.
 *
 * The reduced cost `d` of a food is `c − y · n`, where `c` is its cost per
 * portion, `y` are the shadow prices and `n` its nutrients per portion. A
 * price fall to the fraction `p` of the old price makes the cost `p · c`, so
 * the food can enter when `p · c <= y · n = c − d`: the price must fall by
 * the fraction `d / c`.
 *
 * @param foods - the allowed foods
 * @param result - the optimal LP solution
 * @returns the candidates, nearest to entering first
 */
const foodCandidates = (
    foods: readonly Food[],
    result: OptimalSolution,
): FoodCandidate[] =>
    foods
        .map( ( food, index ) => ( { food, index } ) )
        .filter( ( { index } ) => result.values[ index ] <= AMOUNT_EPSILON )
        .map( ( { food, index } ) => {
            const cost = portionCost( food )
            const reducedCost = result.reducedCosts[ index ]
            const value = cost - reducedCost
            return {
                foodId           : food.id,
                reducedCost,
                priceDropToEnter : value > VALUE_EPSILON && cost > VALUE_EPSILON
                    ? Math.min( 1, Math.max( 0, reducedCost / cost ) )
                    : null,
            }
        } )
        .sort( ( a, b ) =>
            ( a.priceDropToEnter ?? Number.POSITIVE_INFINITY )
            - ( b.priceDropToEnter ?? Number.POSITIVE_INFINITY )
        )

/**
 * Make the diet solution from an optimal LP solution.
 *
 * @param foods - the allowed foods
 * @param targets - the nutrient targets
 * @param available - the nutrients with data
 * @param rows - the bound rows of the program
 * @param foodRowList - the food rows of the program
 * @param result - the optimal LP solution
 * @returns the diet solution
 */
const buildSolution = (
    foods: readonly Food[],
    targets: NutrientTargets,
    available: ReadonlySet<NutrientId>,
    rows: readonly BoundRow[],
    foodRowList: readonly FoodRow[],
    result: OptimalSolution,
): DietSolution => {
    const costPerDay = result.objectiveValue
    const items: DietItem[] = foods
        .map( ( food, index ) => {
            const portions = result.values[ index ]
            const itemCost = portions * portionCost( food )
            const rowIndex = foodRowList.findIndex( ( row ) =>
                row.foodIndex === index
            )
            const row = rowIndex >= 0 ? foodRowList[ rowIndex ] : null
            const limit = row?.kind === "limit" ? row : null
            return {
                foodId         : food.id,
                edibleGrams    : portions * GRAMS_PER_PORTION,
                purchasedGrams : portions * GRAMS_PER_PORTION
                    / food.ediblePortion,
                costPerDay       : itemCost,
                share            : costPerDay > 0 ? itemCost / costPerDay : 0,
                limit            : limit?.grams ?? null,
                atLimit          : limit !== null && touches( portions, limit.portions ),
                fixed            : row?.kind === "fixed",
                limitShadowPrice : limit === null
                    ? null
                    : result.duals[ rows.length + rowIndex ] / limit.grams,
            }
        } )
        .filter( ( item ) =>
            item.edibleGrams > AMOUNT_EPSILON * GRAMS_PER_PORTION
        )
        .sort( ( a, b ) => b.costPerDay - a.costPerDay )
    return {
        status         : "optimal",
        costPerDay,
        items,
        nutrients      : nutrientOutcomes( foods, targets, available, rows, result ),
        candidates     : foodCandidates( foods, result ),
        allowedFoodIds : foods.map( ( food ) => food.id ),
        constraints    : rows.length + foodRowList.length,
        iterations     : result.iterations,
    }
}

/**
 * Find the bounds that no diet of the allowed foods can meet, with an
 * elastic program that minimises the sum of the relative misses. The food
 * limits and fixed amounts stay hard rows.
 *
 * @param foods - the allowed foods
 * @param targets - the nutrient targets
 * @param available - the nutrients with data
 * @param foodRowList - the food rows
 * @returns the infeasibility report
 */
const diagnoseInfeasibility = (
    foods: readonly Food[],
    targets: NutrientTargets,
    available: ReadonlySet<NutrientId>,
    foodRowList: readonly FoodRow[],
): DietInfeasibility => {
    const used = ( id: NutrientId ): boolean =>
        targets[ id ].enabled && available.has( id )
    const conflicts = NUTRIENT_IDS.filter( ( id ) => {
        const { min, max } = targets[ id ]
        return used( id ) && min !== null && max !== null && min > max
    } )
    const unsupplied = NUTRIENT_IDS.filter( ( id ) => {
        const { min } = targets[ id ]
        return used( id ) && min !== null && min > 0
            && foods.every( ( food ) => amountOf( food, id ) <= 0 )
    } )
    const rows = boundRows( targets, available )
    const program = buildDietProgram( foods, rows, foodRowList )
    const slackCount = rows.length
    const elastic: LinearProgram = {
        sense     : "minimize",
        objective : [
            ...program.objective.map( ( cost ) => cost * ELASTIC_COST_WEIGHT ),
            ...rows.map( () => 1 ),
        ],
        constraints: program.constraints.map( ( constraint, rowIndex ) => ( {
            ...constraint,
            coefficients: [
                ...constraint.coefficients,
                ...Array.from( { length: slackCount }, ( _unused, slack ) => {
                    if ( slack !== rowIndex ) return 0
                    return rows[ rowIndex ].side === "min" ? 1 : -1
                } ),
            ],
        } ) ),
    }
    const result = solveLinearProgram( elastic )
    const shortfalls: NutrientShortfall[] = []
    const atLimit: FoodId[] = []
    if ( result.status === "optimal" ) {
        for ( const row of foodRowList ) {
            if (
                row.kind === "limit"
                && touches( result.values[ row.foodIndex ], row.portions )
            ) {
                atLimit.push( foods[ row.foodIndex ].id )
            }
        }
        rows.forEach( ( row, rowIndex ) => {
            const slack = result.values[ foods.length + rowIndex ]
            if ( slack <= SHORTFALL_EPSILON ) return
            const miss = slack * row.scale
            shortfalls.push( {
                nutrientId : row.nutrientId,
                bound      : row.side,
                required   : row.value,
                closest    : row.side === "min"
                    ? row.value - miss
                    : row.value + miss,
                gap: slack,
            } )
        } )
        shortfalls.sort( ( a, b ) => b.gap - a.gap )
    }
    return {
        status         : "infeasible",
        conflicts,
        unsupplied,
        shortfalls,
        atLimit,
        allowedFoodIds : foods.map( ( food ) => food.id ),
    }
}

/**
 * Find the nutrients that at least one food of a data set has data for.
 *
 * @param foods - all the foods of the data set
 * @returns the nutrients with data
 */
const availableNutrients = ( foods: readonly Food[] ): Set<NutrientId> =>
    new Set( NUTRIENT_IDS.filter( ( id ) => hasData( foods, id ) ) )

/**
 * Select the foods whose data counts for the available nutrients: all the
 * foods of the data set, and only the supplements that the filters add.
 *
 * @param foods - all the foods, supplements included
 * @param filters - the filters
 * @returns the foods that count for the nutrient data
 */
const dataFoods = ( foods: readonly Food[], filters: DietFilters ): Food[] =>
    foods.filter( ( food ) =>
        !isSupplement( food ) || filters.supplements.includes( food.id )
    )

/**
 * Solve a diet problem: find the least-cost daily diet of the allowed foods
 * that meets all the enabled nutrient bounds, the food limits and the fixed
 * amounts.
 *
 * @param problem - the targets, the filters, the limits and fixed amounts
 * @param foods - all the foods of the data set, and the supplements
 * @returns the diet, the infeasibility report or a solver failure
 */
const solveDiet = (
    problem: DietProblem,
    foods: readonly Food[],
): DietOutcome => {
    const limits = problem.limits ?? {}
    const fixed = problem.fixed ?? {}
    const available = availableNutrients( dataFoods( foods, problem.filters ) )
    const allowed = allowedFoods( foods, problem.filters ).filter( ( food ) => {
        // A fixed amount replaces the limit; 0 of either removes the food.
        const amount = fixed[ food.id ] ?? limits[ food.id ]
        return food.pricePerKg > 0 && food.ediblePortion > 0
            && ( amount === undefined || amount > 0 )
    } )
    const rows = boundRows( problem.targets, available )
    const foodRowList = foodRows( allowed, limits, fixed )
    const result = solveLinearProgram(
        buildDietProgram( allowed, rows, foodRowList ),
    )
    if ( result.status === "optimal" ) {
        return buildSolution(
            allowed,
            problem.targets,
            available,
            rows,
            foodRowList,
            result,
        )
    }
    if ( result.status === "infeasible" ) {
        return diagnoseInfeasibility(
            allowed,
            problem.targets,
            available,
            foodRowList,
        )
    }
    return {
        status: "error",
        message:
            `The simplex solver stopped without a result (${result.status}).`,
    }
}

export {
    availableNutrients,
    buildDietProgram,
    dataFoods,
    portionCost,
    solveDiet,
}
