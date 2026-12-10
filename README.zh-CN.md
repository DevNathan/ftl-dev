[English](README.md) · [한국어](README.ko.md) · **简体中文** · [日本語](README.ja.md) · [Español](README.es.md) · [Русский](README.ru.md)

# ftl-dev

在 VS Code 和 CodeOSS 系列编辑器中编写 Apache FreeMarker 模板和脚本。你可以从宏或函数的调用处跳转到其他文件中的定义，也可以就地查看参数和返回值的说明。

[项目主页](https://devnathan.github.io/ftl-dev/) · [在浏览器中试用](https://devnathan.github.io/ftl-dev/playground.html) · [更新日志](extension/CHANGELOG.md)

## 安装

- **VS Code** — 在扩展视图中搜索 [ftl-dev (freemarker)](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker)，扩展 ID 为 `nathan-0910.ftl-dev-freemarker`。
- **使用 Open VSX 的 CodeOSS 编辑器** — 在 [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev) 中搜索 `nathan-0910.ftl-dev`。
- **手动安装** — 从 [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) 下载适用于当前编辑器的 VSIX，然后选择 **Install from VSIX…**。
- **Vim 和 Neovim** — 请使用 [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim)。

## 主要功能

- **跨文件跳转到定义** — 在宏或函数调用处按 `F12` 即可打开声明。ftl-dev 会沿着使用字符串字面量的 `#include` 路径查找，即使定义位于父模板先前包含的文件中也能找到。
- **在调用处查看文档** — 将鼠标悬停在宏或函数名上即可阅读其 ftldoc。悬停在 `#import` 或 `#include` 的路径上则会显示目标文件的 `@file` 说明。
- **编辑 FTL 块** — 支持指令和内建函数补全、参数提示及自动闭合标签。输入时，编辑器会标出不匹配的块。
- **阅读和重构代码** — 语法高亮可区分 HTML 中的 FTL 和 FTL 捕获块中的 SQL。你可以在当前文件中查找符号引用或统一重命名。

[从 `main.ftl` 查找 `lib.helper()` 的定义](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

## 编程智能体技能

在项目目录中安装所需技能，让智能体按项目使用的 FreeMarker 版本编写 FTL，或使用已有文档。两项技能的说明均为英文。

### [FTL 编写指南](skills/ftl-writing/SKILL.md)

指导智能体使用标准 FreeMarker 语法和推荐写法。例如，用 `#include` 渲染模板片段，并在调用共享函数的模板中直接用 `#import` 导入函数库。

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

### [ftldoc](skills/ftldoc/SKILL.md)

该技能指导智能体按类似 Javadoc 的统一格式读写 FTL 注释。悬停时可查看 `@param`、`@return` 等标签的说明；输入实参时也能看到对应的参数说明。

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## 开发

[本地设置与手动检查](docs/development.md) · [文档索引](docs/index.md) · [扩展架构](ARCHITECTURE.md)

## 许可证

[Apache-2.0](LICENSE)。另见 [NOTICE](NOTICE)。

<sub>本项目的开发和维护均由 AI 智能体负责。</sub>
