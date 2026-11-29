# @diatia/lp

A dependency-free solver for small linear programs. It uses the two-phase
simplex method on a dense tableau. It returns the optimal values, the dual
values (shadow prices) of the constraints and the reduced costs of the
variables.

API reference: [docs/api/lp](../../docs/api/lp/index.html). The program and
result types are in [@diatia/shared](../shared/README.md)
([`lp.ts`](../shared/src/lp.ts)).

## Contents

- [Usage](#usage)
- [Algorithm](#algorithm)
- [Duals and reduced costs](#duals-and-reduced-costs)
- [Limits](#limits)
- [Tests](#tests)

## Usage

```ts
import { solveLinearProgram } from "@diatia/lp"

const result = solveLinearProgram( {
    sense       : "minimize",
    objective   : [ 2, 3 ],
    constraints : [
        { coefficients: [ 1, 1 ], relation: ">=", rhs: 4 },
        { coefficients: [ 1, 3 ], relation: ">=", rhs: 6 },
    ],
} )

if ( result.status === "optimal" ) {
    result.values         // [ 3, 1 ]
    result.objectiveValue // 9
    result.duals          // [ 1.5, 0.5 ]
}
```

All variables are non-negative. The relation of a constraint is `<=`, `>=`
or `=`. The status is `optimal`, `infeasible`, `unbounded` or
`iteration-limit`. A program with wrong dimensions or values that are not
finite causes a `RangeError`.

Options ([`SimplexOptions`](../shared/src/lp.ts)):

| Option          | Default  | Use                                                |
| --------------- | -------- | -------------------------------------------------- |
| `tolerance`     | `1e-9`   | Pivot, reduced-cost and feasibility tolerance      |
| `maxIterations` | `10000`  | Maximum number of pivots over the two phases       |

## Algorithm

Source: [`src/simplex.ts`](src/simplex.ts).

1. **Normalise.** Each row with a negative right side is multiplied by −1 and
   its relation is flipped.
2. **Lay out the columns.** Each `<=` row gets a slack column (+1). Each `>=`
   row gets a surplus column (−1). Each `>=` and `=` row gets an artificial
   column (+1). The artificial columns come last. The slack and artificial
   columns make the first basis, an identity matrix.
3. **Phase 1.** Minimise the sum of the artificial variables. A positive
   minimum means that the program is infeasible. After phase 1, artificial
   variables that are still basic (at zero) are pivoted out. A row with no
   usable entry is redundant and stays as it is.
4. **Phase 2.** Optimise the real objective (a maximisation is solved as the
   minimisation of the negated objective). Artificial columns cannot enter.

Both phases use **Bland's rule**: the entering column is the lowest eligible
column with a negative reduced cost, and ties in the ratio test go to the row
with the lowest basic column. Bland's rule prevents cycling on degenerate
programs. The tests include Beale's cycling example.

The reduced costs are calculated again for each pivot from the cost vector.
This costs O(m · n) for each pivot, which is small for the diet programs
(about 20 rows and 80 columns).

## Duals and reduced costs

The identity columns of the first basis stay in the tableau. At the optimum,
these columns hold the inverse of the basis matrix B⁻¹, so the duals are
`y = c_B · B⁻¹` with no second solve.

The duals and the reduced costs use the sense of the program:

- `duals[i]` is the change of the objective value for each unit of increase
  of the right side of constraint `i`. For a minimisation with a `>=` row,
  the dual is zero or more.
- `reducedCosts[j]` is the change of the objective value for each unit of
  increase of variable `j` from zero.

A normalised row (right side made positive) gets the sign of its dual back,
so the caller does not need to know about the normalisation.

## Limits

- The tableau is dense. It is correct for any size, but it is slow for
  programs with thousands of rows or columns.
- The solver does not scale the rows. Callers with very different row
  magnitudes should scale them (the diet model divides each row by its bound).
- There are no integer variables and no bounds other than `x >= 0`. Add an
  upper bound as a `<=` row.

## Tests

The tests are in [`testing/unit/lp`](../../testing/unit/lp). They use no
mocks. Each test solves a program with a known answer:

- textbook maximisation and minimisation programs, with their duals;
- reduced costs of variables at zero;
- equality rows, negative right sides and redundant equality rows;
- a finite-difference check: each dual is equal to the slope of the
  objective value when its right side changes;
- infeasible, unbounded and iteration-limit results;
- Beale's degenerate example (no cycling);
- empty programs and malformed input (`RangeError`).

Run them from the repository root with `pnpm test`.
