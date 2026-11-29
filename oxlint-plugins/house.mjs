/**
 * Local oxlint JS plugin `house`: the repository rules that no off-the-shelf
 * rule covers.
 *
 *   - `house/require-catch-log`: a `catch` block must log the error or throw
 *     it again. It must not hide the error.
 *
 * Registered in `.oxlintrc.json` (`jsPlugins`) under the `house` namespace.
 * Adapted from the `cw` plugin of the cosmic-weather reference repository.
 */

/**
 * Return true when `node` is a call to an allowed logger: `console.method(…)`
 * (the object name matches), `obj.method(…)` (the method name matches) or a
 * bare `logger(…)` (the callee name matches).
 */
const isLoggerCall = ( node, loggers ) => {
    if ( node.type !== "CallExpression" ) return false
    const callee = node.callee
    if ( callee.type === "MemberExpression" && !callee.computed ) {
        if (
            callee.object.type === "Identifier"
            && loggers.includes( callee.object.name )
        ) return true
        if (
            callee.property.type === "Identifier"
            && loggers.includes( callee.property.name )
        ) return true
    }
    return callee.type === "Identifier" && loggers.includes( callee.name )
}

/**
 * Walk the subtree at `node`. Return true when a logger call (or, when
 * allowed, a `throw`) occurs in it. Nested functions count too.
 */
const handlesError = ( node, loggers, allowThrow ) => {
    let found = false
    const visit = ( n ) => {
        if (
            found || n === null || typeof n !== "object"
            || typeof n.type !== "string"
        ) return
        if ( allowThrow && n.type === "ThrowStatement" ) {
            found = true
            return
        }
        if ( isLoggerCall( n, loggers ) ) {
            found = true
            return
        }
        for ( const key of Object.keys( n ) ) {
            if ( key === "parent" ) continue
            const child = n[key]
            if ( Array.isArray( child ) ) child.forEach( visit )
            else visit( child )
        }
    }
    visit( node )
    return found
}

/** @type {import("eslint").Rule.RuleModule} */
const requireCatchLogRule = {
    meta: {
        type: "suggestion",
        docs: {
            description:
                "Require a catch block to log the error or throw it again, never hide it",
        },
        schema: [
            {
                type: "object",
                properties: {
                    loggers: { type: "array", items: { type: "string" } },
                    allowThrow: { type: "boolean" },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            silentCatch:
                "This catch block hides the error. Log it (console.* or a configured logger) or throw it again. If silence is intended, add `// oxlint-disable-next-line house/require-catch-log` with a reason.",
        },
    },
    create( context ) {
        const options = context.options[0] ?? {}
        const loggers = options.loggers ?? [ "console" ]
        const allowThrow = options.allowThrow ?? true

        return {
            CatchClause( node ) {
                if ( !handlesError( node.body, loggers, allowThrow ) ) {
                    context.report( {
                        node: node.body,
                        messageId: "silentCatch",
                    } )
                }
            },
        }
    },
}

/** @type {import("eslint").ESLint.Plugin} */
const plugin = {
    meta: { name: "house" },
    rules: {
        "require-catch-log": requireCatchLogRule,
    },
}

export default plugin
