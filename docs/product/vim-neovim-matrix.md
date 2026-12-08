# FreeMarker features in Vim and Neovim

Compared on 2026-11-24. The newest packaged extension in this checkout is 1.0.2. Its activation module registers the same eleven language providers as the 2.1.0 extension source. The comparison below uses the current source for provider behavior, diagnostics, grammar and editing rules.

The test profiles use Vim 9.2 with yegappan/lsp and Neovim 0.12.6 with its built-in client. Both use the separate Vim runtime and the compiled stdio server in this repository. A plugin-manager install of the runtime alone supplies the editor-local rows.

| VSIX feature | Vim test profile | Neovim test profile | Scope |
|---|---|---|---|
| File detection and lexical coloring | Runtime | Runtime | All three extensions, angle and square directives, nested comments, built-ins, named parameters, quoted interpolation and raw strings. Common ftldoc tags, parameter names and types have syntax groups. |
| Embedded HTML and SQL | Shared Vim syntax | Shared Vim syntax | HTML tags, attributes, comments and entities; SQL in angle-bracket `sql*` captures or the capture following `@lang sql`. SQL interpolation, bind parameters, quote escapes and the return to FTL at the closer are covered by the upstream examples. With syntax enabled, `</` completes the innermost HTML element or FTL block. |
| Pairing, Enter and indent | Runtime | Runtime | FTL block and capture tags, user directives, branch alignment, nested expressions, inline and multiline tag completion. Slash distinguishes a terminator from a division operator or a slash inside a string. Tab width follows editor settings. |
| Delimiters and selection wrapping | Opt-in runtime | Opt-in runtime | The development profiles enable all five VSIX surrounding pairs for characterwise and linewise selections. Insert mode pairs delimiters in code and skips generated closers. |
| Block navigation, comments and folding | Runtime | Runtime | Matchit `%` on common blocks, line/selection comment toggle, `gf` on ordinary import paths, optional FTL block folds. Test profiles enable folding with all folds open. |
| Completion | LSP | LSP | Catalog, in-file and imported symbols, prefix replacement and client-aware function snippets. Both profiles use manual omni-completion with up to five visible rows. Normal-mode `K` opens documentation. |
| Hover and signature help | LSP | LSP | Built-ins, directives, named parameters, symbols, literal import paths and ftldoc. |
| Definitions and document links | LSP | LSP | Scoped local definitions, imported definitions and include/import links. Imports consult an open buffer before reading disk. |
| References and rename | LSP | LSP | Same-document name matching, including occurrences in interpolations. Rendered text, string literals and comments are excluded from edits. Shadowed names require review. |
| Document outline and workspace symbols | LSP | LSP | Search open buffers and up to 200 additional templates under the initial workspace roots. Open text wins. Results capped at 500. |
| Diagnostics | LSP | LSP | Shared validator, optional strict variables, ftldoc parameter validation and per-template data model roots. Strict mode watches the workspace root for model-file changes. |
| Semantic highlighting | LSP, enabled | LSP, enabled | Functions, macros, variables and namespaces. Appearance follows each client's highlight groups. |
| Linked tag editing | Shared Vimscript | Shared Vimscript | Editing either FTL name mirrors it while typing, including dotted names and square brackets. Both edits share an undo block. The same keyboard test runs in both editors with and without the development LSP profile. |

## Decisions for the maintainer

| Feature | Gap and reason | Decision |
|---|---|---|
| Presentation | VS Code's minimap, file icon theme and colored bracket pairs belong to its workbench. Vim and Neovim use separate theme and file-browser plugins. | Choose specific integrations only if these visuals are wanted. |
| Language server delivery | The two local profiles use a compiled server from the sibling checkout. Distribution of the independent Vim runtime currently installs syntax and editing helpers. | Choose a release artifact and update policy if a single end-user install should also supply the server. |

The runtime implements common FTL editing cases. The tests do not establish full TextMate scope parity or identical behavior in malformed mixed-language templates. The source comparison and server implementations are in [extension activation](../../extension/src/extension.ts), [language configuration](../../extension/language-configuration.json), [grammar](../../extension/syntaxes/freemarker.tmLanguage.json) and [the shared server](../../server/src/server.ts).

## Reproduce

In the sibling Vim checkout, run `bash test/run.sh` for the editing suite in both editors. With this server compiled, `bash test/lsp-smoke.sh` starts both real clients and checks import navigation, rename and the server-backed features. Launch `bash test/dev.sh vim` or `bash test/dev.sh nvim` for a writable playground. See the [Vim runtime](https://github.com/DevNathan/ftl-dev.vim) and the [repository split decision](../decisions/0005-vim-neovim-port.md).

The Vim checkout’s `node test/compare-embedded.mjs` runs the upstream HTML and SQL TextMate assertions, applies the same spans to both Vim runtimes and compares their syntax stacks across each fixture.
