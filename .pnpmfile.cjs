/**
 * pnpm install hook: tools that load the TypeScript COMPILER API get a pinned
 * TypeScript of their own.
 *
 * The workspace "tsc" is TypeScript 7, the native compiler. Its package has no
 * JS compiler API (the main export is only version data), so a tool that
 * loads "typescript" at runtime breaks under it. Each tool in
 * `PINNED_TYPESCRIPT` gets the TypeScript it supports as a REAL dependency.
 *
 * ⚠️ A `packageExtensions` entry is not enough when "typescript" is a PEER of
 * the tool, because a peer resolves from the parent (the workspace root, that
 * is TypeScript 7) and wins over an added dependency. An `overrides` entry only
 * changes the peer RANGE. So the hook removes the peer and adds the pin. A peer
 * of a package BELOW the tool then resolves from the tool's own pin, which is
 * how the `@typescript-eslint` chain under eslint-plugin-tsdoc is covered.
 *
 * Remove an entry when that tool supports TypeScript 7.
 */

/**
 * The TypeScript each compiler-API tool gets, by package name.
 *
 * - `typedoc` 0.28.x accepts TypeScript up to 6.0.x (`gen-docs`, run by the
 *   pre-commit hook).
 * - `eslint-plugin-tsdoc` 0.5.x uses `@typescript-eslint/utils` ~8.56, which
 *   accepts TypeScript below 6.0.0 (the `tsdoc/syntax` lint rule).
 *
 * @type {Readonly<Record<string, string>>}
 */
const PINNED_TYPESCRIPT = Object.freeze( {
    "typedoc": "6.0.3",
    "eslint-plugin-tsdoc": "5.9.3",
} )

/**
 * A package manifest as the hook sees it (only the fields it touches).
 *
 * @typedef {object} PackageManifest
 * @property {string} name - the package name
 * @property {Record<string, string>} [dependencies] - runtime dependencies
 * @property {Record<string, string>} [peerDependencies] - peer dependencies
 */

/**
 * Give a compiler-API tool its pinned TypeScript as a real dependency, and
 * drop its TypeScript peer so the workspace's TypeScript 7 cannot satisfy it.
 *
 * @param {PackageManifest} manifest - the manifest pnpm read
 * @returns {PackageManifest} the same manifest, changed in place
 */
const readPackage = ( manifest ) => {
    const pinned = PINNED_TYPESCRIPT[manifest.name]
    if ( pinned === undefined ) return manifest
    if ( manifest.peerDependencies !== undefined ) {
        delete manifest.peerDependencies.typescript
    }
    manifest.dependencies = { ...manifest.dependencies, typescript: pinned }
    return manifest
}

module.exports = { hooks: { readPackage } }
