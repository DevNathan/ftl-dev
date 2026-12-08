import { Lexer, type Token, type Tokens } from "marked";
import { MarkupKind, type CompletionItem } from "vscode-languageserver";

function blocks(tokens: Token[]): string {
  return tokens.filter(token => token.type !== "space").map(plainText).join("\n\n");
}

function plainText(token: Token): string {
  switch (token.type) {
    case "br": return "\n";
    case "blockquote": return blocks(token.tokens ?? []);
    case "list": {
      const list = token as Tokens.List;
      return list.items.map((item, i) => {
        const bullet = list.ordered ? `${Number(list.start) + i}.` : "•";
        return `${bullet} ${blocks(item.tokens)}`;
      }).join("\n");
    }
    case "link":
    case "image": {
      const label = token.tokens?.map(plainText).join("") ?? token.text;
      return label && label !== token.href ? `${label} (${token.href})` : token.href;
    }
    default:
      if ("tokens" in token && token.tokens) return token.tokens.map(plainText).join("");
      return "text" in token ? token.text : token.raw;
  }
}

export function completionDocumentation(markdown: string, format?: MarkupKind): CompletionItem["documentation"] {
  if (format === MarkupKind.Markdown) return { kind: format, value: markdown };
  const value = blocks(Lexer.lex(markdown, { gfm: false }));
  return format === MarkupKind.PlainText ? { kind: format, value } : value;
}
