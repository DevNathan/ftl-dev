# ftl-dev

[English](https://github.com/DevNathan/ftl-dev/blob/main/README.md) · [한국어](https://github.com/DevNathan/ftl-dev/blob/main/README.ko.md) · [简体中文](https://github.com/DevNathan/ftl-dev/blob/main/README.zh-CN.md) · [日本語](https://github.com/DevNathan/ftl-dev/blob/main/README.ja.md) · [Español](https://github.com/DevNathan/ftl-dev/blob/main/README.es.md) · [Русский](https://github.com/DevNathan/ftl-dev/blob/main/README.ru.md)

ftl-dev is an independent extension for editing Apache FreeMarker templates and scripts in VS Code and CodeOSS editors. Jump from a macro or function call to its definition across files, read its documentation at the call site, and catch mismatched blocks as you type.

[Project site](https://devnathan.github.io/ftl-dev/) · [Try it in your browser](https://devnathan.github.io/ftl-dev/playground.html) · [Changelog](https://github.com/DevNathan/ftl-dev/blob/main/extension/CHANGELOG.md)

## Install

Search your editor’s Extensions view for the ID below. For a manual installation, download the matching file from [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) and choose **Install from VSIX…**.

| Editor and registry | Extension ID | Release file |
| --- | --- | --- |
| VS Code · [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker) | `nathan-0910.ftl-dev-freemarker` | `ftl-dev-freemarker-X.Y.Z.vsix` |
| CodeOSS editors using [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev) | `nathan-0910.ftl-dev` | `ftl-dev-X.Y.Z.vsix` |

For Vim and Neovim, install [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim). File icons for `.ftl`, `.ftlh` and `.ftlx` come from your editor’s file icon theme.

## Features

- **Follow a call across files.** Press `F12` on a macro or function call to open its declaration. ftl-dev follows imports and literal `#include` paths, including definitions supplied by a parent template or an earlier sibling include. If different entry templates supply different definitions, you can choose a destination.
- **Read documentation where you work.** Hover over a call to read the declaration’s ftldoc. Parameter descriptions also appear in signature help, and documented symbols carry their descriptions into completion suggestions. Hover over a quoted `#import` or `#include` path to read the target file’s `@file` comment.
- **Edit FTL blocks.** Get directive and built-in completions, automatic closing tags, FTL-aware indentation, and diagnostics for mismatched blocks. Linked editing keeps paired opening and closing tag names in sync.
- **Read and refactor code.** Syntax highlighting distinguishes FTL inside HTML and SQL in capture blocks such as `<#assign sql…>` or blocks marked `<#-- @lang sql -->`. Use the outline to browse declarations, find references, or rename a symbol in the current file.

[Try Go to Definition on `lib.helper()` in the browser](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

### Document a file with ftldoc

Place an `@file` comment at the top of the template, immediately after the `#ftl` header if it has one. Both angle-bracket and square-bracket FreeMarker comments work.

```ftl
<#--
  @file Renders the account header.
  @requires account.displayName in the template data model.
  @usage Include this file where the header should appear.
  @example <#include "account-header.ftl">
-->
```

In the calling template, hover over `"account-header.ftl"` to read that description. For individual macros and functions, put the comment directly above the declaration. Use `@param` for parameters and `@return` for a function’s result. Hover over a tag inside a comment for its syntax and examples. See the [ftldoc examples](https://github.com/DevNathan/ftl-dev/blob/main/skills/ftldoc/references/examples.md) for optional parameters, custom tags and inline links.

Navigation and file previews resolve paths within open workspace folders. For a standalone file, the search covers its directory and subdirectories. These boundaries also apply to symbolic links.

## Coding agent skills

Run the command for the skill you want in your project directory. Both skills are written in English.

**[FTL writing](https://github.com/DevNathan/ftl-dev/blob/main/skills/ftl-writing/SKILL.md)** guides your agent through standard FreeMarker syntax and recommended patterns for your version. For example, use `#include` to render a fragment and `#import` a shared library directly in the template that calls its functions.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

**[ftldoc](https://github.com/DevNathan/ftl-dev/blob/main/skills/ftldoc/SKILL.md)** helps your agent read and write FTL comments in a consistent, Javadoc-style format. The same comments document files, calls and arguments in the editor.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## Development

From the repository’s `extension/` directory, run:

```sh
npm install
npm run compile
npm test
npm run package
```

[Local setup and manual checks](https://github.com/DevNathan/ftl-dev/blob/main/docs/development.md) · [Documentation index](https://github.com/DevNathan/ftl-dev/blob/main/docs/index.md) · [Extension architecture](https://github.com/DevNathan/ftl-dev/blob/main/ARCHITECTURE.md)

## License

[Apache-2.0](https://github.com/DevNathan/ftl-dev/blob/main/LICENSE). See [NOTICE](https://github.com/DevNathan/ftl-dev/blob/main/NOTICE) for attribution. Apache FreeMarker and FreeMarker are trademarks of the Apache Software Foundation.
