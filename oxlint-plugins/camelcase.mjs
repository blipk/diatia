/**
 * Local oxlint JS plugin providing the ESLint-core `camelcase` rule.
 *
 * oxlint has no native `camelcase`, and typescript-eslint's `naming-convention`
 * (the type-aware analog) is one of the two rules the tsgolint sidecar does not
 * implement. `camelcase` is a scope-based AST rule, so it runs under oxlint's
 * ESLint-compatible JS-plugin API (verified: `sourceCode.getScope`,
 * `getDeclaredVariables`, and ESQuery selector visitor keys are all supported).
 *
 * The rule body is vendored verbatim from ESLint core (MIT, `lib/rules/
 * camelcase.js`, author Nicholas C. Zakas) so behaviour matches the old
 * eslint.config.mjs exactly — including scope-aware reference handling and the
 * enum/import/export/label edge cases a hand-rolled version got wrong. The only
 * changes: the two `astUtils` helpers are inlined, option defaults are merged
 * explicitly (ESLint applies these via `meta.defaultOptions`), and it is wrapped
 * as an ESM plugin export.
 */

/** Inlined from ESLint `astUtils.getModuleExportName`. */
const getModuleExportName = ( node ) => {
    if ( node.type === "Identifier" ) {
        return node.name
    }
    // string literal
    return node.value
}

/** Inlined from ESLint `astUtils.isImportAttributeKey`. */
const isImportAttributeKey = ( node ) => {
    const { parent } = node

    // static import/re-export
    if ( parent.type === "ImportAttribute" && parent.key === node ) {
        return true
    }

    // dynamic import
    if (
        parent.type === "Property"
        && !parent.computed
        && ( parent.key === node
            || ( parent.value === node && parent.shorthand && !parent.method ) )
        && parent.parent.type === "ObjectExpression"
    ) {
        const objectExpression = parent.parent
        const objectExpressionParent = objectExpression.parent

        if (
            objectExpressionParent.type === "ImportExpression"
            && objectExpressionParent.options === objectExpression
        ) {
            return true
        }

        // nested key
        if (
            objectExpressionParent.type === "Property"
            && objectExpressionParent.value === objectExpression
        ) {
            return isImportAttributeKey( objectExpressionParent.key )
        }
    }

    return false
}

/**
 * ESLint-core `camelcase` rule (vendored). See file header.
 * @type {import("eslint").Rule.RuleModule}
 */
const camelcaseRule = {
    meta: {
        type: "suggestion",
        docs: { description: "Enforce camelcase naming convention" },
        schema: [
            {
                type: "object",
                properties: {
                    ignoreDestructuring: { type: "boolean" },
                    ignoreImports: { type: "boolean" },
                    ignoreGlobals: { type: "boolean" },
                    properties: { enum: [ "always", "never" ] },
                    allow: {
                        type: "array",
                        items: { type: "string" },
                        minItems: 0,
                        uniqueItems: true,
                    },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            notCamelCase: "Identifier '{{name}}' is not in camel case.",
            notCamelCasePrivate: "#{{name}} is not in camel case.",
        },
    },

    create( context ) {
        // ESLint fills these via meta.defaultOptions. Merge explicitly since
        // oxlint does not apply defaultOptions.
        const {
            allow,
            ignoreDestructuring,
            ignoreGlobals,
            ignoreImports,
            properties,
        } = {
            allow: [],
            ignoreDestructuring: false,
            ignoreGlobals: false,
            ignoreImports: false,
            properties: "always",
            ...( context.options[0] ?? {} ),
        }
        const sourceCode = context.sourceCode

        // contains reported nodes to avoid reporting twice on destructuring with shorthand notation
        const reported = new Set()

        const isUnderscored = ( name ) => {
            const nameBody = name.replace( /^_+|_+$/gu, "" )

            // if there's an underscore, it might be A_CONSTANT, which is okay
            return nameBody.includes( "_" )
                && nameBody !== nameBody.toUpperCase()
        }

        const isAllowed = ( name ) =>
            allow.some( ( entry ) =>
                name === entry || name.match( new RegExp( entry, "u" ) )
            )

        const isGoodName = ( name ) =>
            !isUnderscored( name ) || isAllowed( name )

        const isAssignmentTarget = ( node ) => {
            const parent = node.parent

            switch ( parent.type ) {
                case "AssignmentExpression":
                case "AssignmentPattern":
                    return parent.left === node

                case "Property":
                    return parent.parent.type === "ObjectPattern"
                        && parent.value === node
                case "ArrayPattern":
                case "RestElement":
                    return true

                default:
                    return false
            }
        }

        const equalsToOriginalName = ( node ) => {
            const localName = node.name
            const valueNode = node.parent.type === "AssignmentPattern"
                ? node.parent
                : node
            const parent = valueNode.parent

            switch ( parent.type ) {
                case "Property":
                    return (
                        ( parent.parent.type === "ObjectPattern"
                            || parent.parent.type === "ObjectExpression" )
                        && parent.value === valueNode
                        && !parent.computed
                        && parent.key.type === "Identifier"
                        && parent.key.name === localName
                    )

                case "ImportSpecifier":
                    return parent.local === node
                        && getModuleExportName( parent.imported ) === localName

                default:
                    return false
            }
        }

        const report = ( node ) => {
            if ( reported.has( node.range[0] ) ) {
                return
            }
            reported.add( node.range[0] )

            context.report( {
                node,
                messageId: node.type === "PrivateIdentifier"
                    ? "notCamelCasePrivate"
                    : "notCamelCase",
                data: { name: node.name },
            } )
        }

        const reportReferenceId = ( node ) => {
            /*
             * For backward compatibility, if it's in callings then ignore it.
             * Not sure why it is.
             */
            if (
                node.parent.type === "CallExpression"
                || node.parent.type === "NewExpression"
            ) {
                return
            }

            /*
             * For backward compatibility, if it's a default value of
             * destructuring/parameters then ignore it.
             */
            if (
                node.parent.type === "AssignmentPattern"
                && node.parent.right === node
            ) {
                return
            }

            // The `ignoreDestructuring` flag skips identifiers that use the property name as-is.
            if ( ignoreDestructuring && equalsToOriginalName( node ) ) {
                return
            }

            // Import attribute keys are always ignored
            if ( isImportAttributeKey( node ) ) {
                return
            }

            report( node )
        }

        return {
            // Report camelcase of global variable references ------------------
            Program( node ) {
                const scope = sourceCode.getScope( node )

                if ( !ignoreGlobals ) {
                    // Defined globals in config files or directive comments.
                    for ( const variable of scope.variables ) {
                        if (
                            variable.identifiers.length > 0
                            || isGoodName( variable.name )
                        ) {
                            continue
                        }
                        for ( const reference of variable.references ) {
                            reportReferenceId( reference.identifier )
                        }
                    }
                }

                // Undefined globals.
                for ( const reference of scope.through ) {
                    const id = reference.identifier

                    if ( isGoodName( id.name ) || isImportAttributeKey( id ) ) {
                        continue
                    }

                    reportReferenceId( id )
                }
            },

            // Report camelcase of declared variables --------------------------
            [
                [
                    "VariableDeclaration",
                    "FunctionDeclaration",
                    "FunctionExpression",
                    "ArrowFunctionExpression",
                    "ClassDeclaration",
                    "ClassExpression",
                    "CatchClause",
                ]
            ]( node ) {
                for (
                    const variable of sourceCode.getDeclaredVariables( node )
                ) {
                    if ( isGoodName( variable.name ) ) {
                        continue
                    }
                    const id = variable.identifiers[0]

                    // Report declaration.
                    if (
                        !( ignoreDestructuring && equalsToOriginalName( id ) )
                    ) {
                        report( id )
                    }

                    // For backward compatibility, report references as well.
                    for ( const reference of variable.references ) {
                        if ( reference.init ) {
                            continue // Skip the write references of initializers.
                        }
                        reportReferenceId( reference.identifier )
                    }
                }
            },

            // Report camelcase in properties ----------------------------------
            [
                [
                    "ObjectExpression > Property[computed!=true] > Identifier.key",
                    "MethodDefinition[computed!=true] > Identifier.key",
                    "PropertyDefinition[computed!=true] > Identifier.key",
                    "MethodDefinition > PrivateIdentifier.key",
                    "PropertyDefinition > PrivateIdentifier.key",
                ]
            ]( node ) {
                if (
                    properties === "never" || isImportAttributeKey( node )
                    || isGoodName( node.name )
                ) {
                    return
                }
                report( node )
            },
            "MemberExpression[computed!=true] > Identifier.property"( node ) {
                if (
                    properties === "never"
                    || !isAssignmentTarget( node.parent ) // ← ignore read-only references.
                    || isGoodName( node.name )
                ) {
                    return
                }
                report( node )
            },

            // Report camelcase in import --------------------------------------
            ImportDeclaration( node ) {
                for (
                    const variable of sourceCode.getDeclaredVariables( node )
                ) {
                    if ( isGoodName( variable.name ) ) {
                        continue
                    }
                    const id = variable.identifiers[0]

                    // Report declaration.
                    if ( !( ignoreImports && equalsToOriginalName( id ) ) ) {
                        report( id )
                    }

                    // For backward compatibility, report references as well.
                    for ( const reference of variable.references ) {
                        reportReferenceId( reference.identifier )
                    }
                }
            },

            // Report camelcase in re-export -----------------------------------
            [
                [
                    "ExportAllDeclaration > Identifier.exported",
                    "ExportSpecifier > Identifier.exported",
                ]
            ]( node ) {
                if ( isGoodName( node.name ) ) {
                    return
                }
                report( node )
            },

            // Report camelcase in labels --------------------------------------
            [
                [
                    "LabeledStatement > Identifier.label",
                    "BreakStatement > Identifier.label",
                    "ContinueStatement > Identifier.label",
                ]
            ]( node ) {
                if ( isGoodName( node.name ) ) {
                    return
                }
                report( node )
            },
        }
    },
}

/** @type {import("eslint").ESLint.Plugin} */
const plugin = {
    meta: { name: "camel" },
    rules: { camelcase: camelcaseRule },
}

export default plugin
