[English](README.md) · [한국어](README.ko.md) · [简体中文](README.zh-CN.md) · **日本語** · [Español](README.es.md) · [Русский](README.ru.md)

# ftl-dev

VS Code や CodeOSS 系のエディターで Apache FreeMarker のテンプレートやスクリプトを書くための拡張機能です。マクロや関数の呼び出し元から別のファイルにある定義へ移動でき、引数や戻り値の説明もその場で読めます。

[プロジェクトサイト](https://devnathan.github.io/ftl-dev/) · [ブラウザーで試す](https://devnathan.github.io/ftl-dev/playground.html) · [変更履歴](extension/CHANGELOG.md)

## インストール

- **VS Code** の拡張機能ビューで [ftl-dev (freemarker)](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker) を検索してください。拡張機能 ID は `nathan-0910.ftl-dev-freemarker` です。
- **Open VSX を使う CodeOSS 系エディター**では、[Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev) で `nathan-0910.ftl-dev` を検索してください。
- **手動でインストール**するには、[GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) からエディターに合った VSIX をダウンロードし、**Install from VSIX…** を選択してください。
- **Vim・Neovim** では [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim) をお使いください。

## 主な機能

- **ファイルをまたいで定義へ移動** — マクロや関数の呼び出しにカーソルを置いて `F12` を押すと、宣言に移動します。パスを文字列リテラルで指定した `#include` をたどるので、親テンプレートが先に読み込んだファイルの定義も見つけられます。
- **呼び出し元でドキュメントを読む** — マクロ名や関数名にポインターを合わせると、その宣言の ftldoc が表示されます。`#import` や `#include` のパスに合わせると、参照先のファイルに書かれた `@file` の説明を読めます。
- **FTL ブロックを編集** — ディレクティブや組み込み関数の補完、引数のヒント、閉じタグの自動入力に対応しています。開始と終了が対応しないブロックは入力中にエラー箇所が表示されます。
- **コードを読んで書き換える** — HTML 内の FTL や、FTL の出力をキャプチャするブロック内の SQL を色分けします。編集中のファイル内でシンボルの参照を探したり、名前を一括変更したりできます。

[`main.ftl` から `lib.helper()` の定義をたどる](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

## コーディングエージェント向けスキル

プロジェクトで使う FreeMarker のバージョンに合わせて FTL を書かせたいときや、既存のドキュメントを活用させたいときは、プロジェクトのディレクトリで必要なスキルをインストールしてください。どちらのスキルも本文は英語です。

### [FTL の書き方](skills/ftl-writing/SKILL.md)

エージェントが FreeMarker の標準構文と推奨される書き方に従うためのスキルです。たとえば、テンプレートの一部を描画するときは `#include` を使い、共通の関数を呼ぶときは呼び出し元のテンプレートでライブラリを直接 `#import` します。

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

### [ftldoc](skills/ftldoc/SKILL.md)

エージェントに Javadoc のような統一形式で FTL コメントを読み書きさせるためのスキルです。ftl-dev では、関数名などにポインターを合わせると `@param` や `@return` の説明が表示され、引数の入力中にも該当するパラメーターの説明を確認できます。

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## 開発

[ローカル環境の準備と動作確認](docs/development.md) · [ドキュメント一覧](docs/index.md) · [拡張機能のアーキテクチャ](ARCHITECTURE.md)

## ライセンス

[Apache-2.0](LICENSE)。[NOTICE](NOTICE) もご覧ください。

<sub>このプロジェクトの開発と保守はすべて AI エージェントが担当しています。</sub>
