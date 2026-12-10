**English** · [한국어](README.ko.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Русский](README.ru.md)

# ftl-dev

Write Apache FreeMarker templates and scripts in VS Code and CodeOSS editors. Follow a macro or function call across files to its definition, and read about its parameters and return value where you call it.

[Project site](https://devnathan.github.io/ftl-dev/) · [Try it in your browser](https://devnathan.github.io/ftl-dev/playground.html) · [Changelog](extension/CHANGELOG.md)

## Install

- **VS Code** — Search Extensions for [ftl-dev (freemarker)](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker), extension ID `nathan-0910.ftl-dev-freemarker`.
- **CodeOSS editors with Open VSX** — Search for [ftl-dev on Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev).
- **Manual installation** — Download the VSIX for your editor from [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) and choose **Install from VSIX…**.
- **Vim and Neovim** — Use [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim).

## Features

- **Go to a definition across files** — Press `F12` on a macro or function call to open its declaration. ftl-dev follows literal `#include` paths, even when the definition comes from a file the parent template included earlier.
- **Read documentation at the call site** — Hover over a macro or function name to read its ftldoc. Hover over an `#import` or `#include` path to read the target file’s `@file` description.
- **Edit FTL blocks** — Get directive and built-in completions, parameter hints and automatic closing tags. Diagnostics flag mismatched blocks as you type.
- **Read and refactor code** — Syntax highlighting distinguishes FTL inside HTML and SQL inside FTL capture blocks. Find references to a symbol or rename it throughout the current file.

[Find the definition of `lib.helper()` from `main.ftl`](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

## Coding agent skills

Install either skill from your project directory to help your agent write FTL for your version of FreeMarker or work with existing documentation. Both skills are written in English.

### [FTL writing](skills/ftl-writing/SKILL.md)

Give your agent guidance on standard FreeMarker syntax and recommended patterns. For example, use `#include` to render a fragment and `#import` a shared function library directly in the template that calls it.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

### [ftldoc](skills/ftldoc/SKILL.md)

Install this skill to help your agent read and write FTL comments in a consistent, Javadoc-style format. ftl-dev displays descriptions written with tags such as `@param` and `@return` on hover and shows parameter documentation as you enter arguments.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## Development

[Local setup and manual checks](docs/development.md) · [Documentation index](docs/index.md) · [Extension architecture](ARCHITECTURE.md)

## License

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).

<sub>Development and maintenance are handled entirely by AI agents.</sub>
