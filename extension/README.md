# FTL-dev

FreeMarker language support for Visual Studio Code. While you type, ftl-dev can
insert closing tags and adjust indentation in FreeMarker files. Linked editing
updates paired tag names together. The extension also applies FreeMarker-specific
editor defaults for auto-indent, linked editing, and the minimap.

<p align="center">
  <a href="https://devnathan.github.io/ftl-dev/"><img src="https://raw.githubusercontent.com/DevNathan/ftl-dev/main/site/assets/og.png" alt="ftl-dev 2.0: FreeMarker language support" width="100%"></a>
</p>

> **In 2.0:** template paths show file ftldoc on hover. The comparison operator display setting has been removed. [Project page](https://devnathan.github.io/ftl-dev/) · [Changelog](CHANGELOG.md)

## Features

- Syntax highlighting, including SQL inside `<#assign sql…>` capture blocks or blocks marked `<#-- @lang sql -->`
- Go-to / navigate definitions, imports, and paths
- Completions
- Directive closing · FTL-aware indent
- Linked editing of open/close tag names (`<#if>` ↔ `</#if>`, `<@m>` ↔ `</@m>`)
- Diagnostics · semantic tokens · outline · find references
- ftldoc doc comments (Javadoc / JSDoc style: `@param {type} [name=default]`, multi-line `@return`, `@example`, `@note`, custom `@tag`, `{@link}` / `{@code}`) in Hover, Signature Help and completion
- File ftldoc (`@file`) when hovering a literal path in `#import` or `#include`
- Hover ftldoc tags inside comments for their purpose, syntax, and examples, including the `@lang sql` highlighting marker.

### File documentation

Import and include navigation and previews read files within open workspace
folders. For a standalone file, they read files in its directory and
subdirectories. Symbol resolution also uses these boundaries. Links to files
outside those directories, including symbolic links that lead outside them,
are skipped.

Put a FreeMarker comment at the top of the target template, immediately after the `#ftl` header if the file has one. Start the comment with `@file`, then write its description on the same line or below it. Both `<#-- … -->` and `[#-- … --]` work.

```ftl
<#--
  @file Renders the account header.
  @requires `account.displayName` in the template data model.
  @usage Include this file where the header should appear.
  @example <#include "account-header.ftl">
-->
```

Use `@requires` for data or dependencies, `@exports` for public macros and functions, and `@usage` for how to call or include the file. Existing ftldoc tags such as `@example`, `@note`, `@see`, and `@since` work here too. A comment starting with `@nodoc` stays hidden. Hover the quoted path in the calling template to read the target's documentation.

## Install

- In a CodeOSS-family editor that uses [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev), search Extensions for `nathan-0910.ftl-dev`.
- For a manual install, download the VSIX from [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) and choose **Install from VSIX…**.
- ftl-dev is unavailable in Microsoft VS Code's Visual Studio Marketplace.

For a local build: `npm run package`, then **Install from VSIX…**.

[Changelog](CHANGELOG.md)

## Develop (local)

From the `extension/` directory in the [repo](https://github.com/DevNathan/ftl-dev):

```bash
npm install && npm run compile
npm test
npm run package          # → ftl-dev-*.vsix
```

For manual checks, see the [Extension Development Host setup](https://github.com/DevNathan/ftl-dev/blob/main/docs/development.md#try-the-extension-locally).

## License

This project is licensed under the [Apache License 2.0](LICENSE).
See [NOTICE](NOTICE) for attribution.

## Language

Canonical docs are **English**. Optional Korean: [README.ko.md](https://github.com/DevNathan/ftl-dev/blob/main/README.ko.md) (`*.ko.md`).
