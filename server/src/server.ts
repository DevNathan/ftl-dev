/**
 * FreeMarker LSP — reuses pure modules from extension/src (no vscode UI).
 * Comparison-operator presentation is intentionally not implemented here
 * (editor-local / VS Code decorations only; see ADR 0005).
 */

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import {
  CompletionItem,
  CompletionItemKind,
  Connection,
  Diagnostic,
  DiagnosticSeverity,
  DocumentSymbol,
  InitializeResult,
  InsertTextFormat,
  Location,
  MarkupKind,
  Position,
  Range,
  SymbolKind,
  TextDocumentSyncKind,
  TextEdit,
  TextDocuments,
} from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";

import {
  buildCompletions,
  completionContext,
} from "../../extension/src/catalog";
import { validateFtl, type ValidateFtlOptions } from "../../extension/src/diagnostics";
import {
  DataModelRootsCache, FTL_DATA_MODEL_FILENAME, mergeDataModelAllowlist, rootsForTemplatePath,
} from "../../extension/src/dataModelFile";
import { ftlCommentRanges, offsetInFtlComment } from "../../extension/src/comments";
import { ftldocTagHoverAt } from "../../extension/src/ftldocHover";
import { paramDocumentation } from "../../extension/src/directiveParams";
import { symbolCompletionEntries } from "../../extension/src/completion/helpers";
import {
  builtinHover,
  directiveHover,
  isLiteralTemplatePath,
  symbolHoverAt,
  templatePathAt,
  templatePathHover,
} from "../../extension/src/docs";
import {
  builtinAt,
  directiveAt,
  namedParamAt,
} from "../../extension/src/context/hoverAtCursor";
import { collectImportSymbols } from "../../extension/src/imports";
import { buildOutlineFromIndex } from "../../extension/src/outline";
import { findReferencesAt, renameSymbolAt } from "../../extension/src/references";
import { linkedTagNameRanges } from "../../extension/src/linkedEditing";
import { FTL_SEMANTIC_TOKEN_TYPES, semanticTokensForDocument } from "../../extension/src/semanticTokens";
import { searchWorkspaceSymbols } from "../../extension/src/workspaceSymbols";
import { completionDocumentation } from "./completionDocumentation";
import { IncludeWorkspaces } from "../../extension/src/includeWorkspace";
import { includeHover } from "../../extension/src/includeNavigation";
import { workspaceTemplates } from "./workspaceTemplates";
import { signatureHelpAt } from "../../extension/src/signatureHelp";
import {
  findDefinitions,
  identifierAt,
  indexFtl,
  offsetToLineCharacter,
  SymbolKind as FtlSymbolKind,
} from "../../extension/src/symbols";

function posToOffset(doc: TextDocument, pos: Position): number {
  return doc.offsetAt(pos);
}

function rangeFromOffset(
  text: string,
  offset: number,
  length: number
): Range {
  const start = offsetToLineCharacter(text, offset);
  const end = offsetToLineCharacter(text, offset + length);
  return Range.create(
    start.line,
    start.character,
    end.line,
    end.character
  );
}

function ftlKindToLsp(kind: FtlSymbolKind): SymbolKind {
  switch (kind) {
    case "macro":
      return SymbolKind.Method;
    case "function":
      return SymbolKind.Function;
    case "assign":
    case "local":
    case "global":
    default:
      return SymbolKind.Variable;
  }
}

function resolveImportPath(fromUri: string, refPath: string): string {
  if (path.isAbsolute(refPath)) {
    return path.normalize(refPath);
  }
  const fromPath = fromUri.startsWith("file:")
    ? fileUrlToPath(fromUri)
    : fromUri;
  return path.normalize(path.join(path.dirname(fromPath), refPath));
}

function fileUrlToPath(uri: string): string {
  return uri.startsWith("file:") ? fileURLToPath(uri) : uri;
}

export function startFtlLanguageServer(connection: Connection): void {
  const documents = new TextDocuments(TextDocument);

  let snippets = false;
  let completionFormat: MarkupKind | undefined;
  let roots: string[] = [];
  let validation: ValidateFtlOptions = {};
  const includes = new IncludeWorkspaces();
  function includedCalls(doc: TextDocument, offset: number) {
    if (!doc.uri.startsWith("file:")) return [];
    const file = fileURLToPath(doc.uri);
    return includes.lookup(workspaceRoot(doc) ?? path.dirname(file), file, doc.getText(), offset, () =>
      documents.all().filter(d => d.uri.startsWith("file:")).map(d => [fileURLToPath(d.uri), d.getText()]));
  }

  const models = new DataModelRootsCache();
  const watchers: fs.FSWatcher[] = [];

  function workspaceRoot(doc: TextDocument): string | undefined {
    if (!doc.uri.startsWith("file:")) return undefined;
    const file = fileURLToPath(doc.uri);
    return roots.find(root => {
      const rel = path.relative(root, file);
      return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + path.sep);
    });
  }

  function validationFor(doc: TextDocument): ValidateFtlOptions {
    if (!validation.strictVariables) return validation;
    const root = workspaceRoot(doc);
    if (!root) return validation;
    const model = models.getOrLoad(root, () => {
      const file = path.join(root, FTL_DATA_MODEL_FILENAME);
      try {
        return { kind: "ok", text: fs.readFileSync(file, "utf8") };
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return { kind: "missing" };
        return { kind: "unreadable", reason: String(err) };
      }
    }, reason => connection.console.warn(root + ": " + reason));
    const names = rootsForTemplatePath(model, path.relative(root, fileURLToPath(doc.uri)));
    return { ...validation, dataModel: mergeDataModelAllowlist(validation.dataModel ?? [], names) };
  }


  async function readTemplate(fsPath: string): Promise<string | undefined> {
    return documents.get(pathToFileURL(fsPath).href)?.getText()
      ?? fs.promises.readFile(fsPath, "utf8").catch(() => undefined);
  }

  connection.onInitialize((params): InitializeResult => {
    const itemCapabilities = params.capabilities.textDocument?.completion?.completionItem;
    snippets = itemCapabilities?.snippetSupport === true;
    completionFormat = itemCapabilities?.documentationFormat?.find(
      kind => kind === MarkupKind.Markdown || kind === MarkupKind.PlainText
    );
    const folders = params.workspaceFolders?.map(f => f.uri) ?? (params.rootUri ? [params.rootUri] : []);
    roots = folders.filter(uri => uri.startsWith("file:")).map(fileUrlToPath).sort((a, b) => b.length - a.length);
    const opts = params.initializationOptions ?? {};
    validation = {
      strictVariables: opts.strictVariables === true,
      dataModel: Array.isArray(opts.dataModel) ? opts.dataModel.filter((x: unknown) => typeof x === "string") : [],
      ftldocParams: opts.ftldoc?.validateParams !== false,
    };
    return {
      capabilities: {
        textDocumentSync: TextDocumentSyncKind.Incremental,
        completionProvider: {
          triggerCharacters: ["#", "?", ".", "<", "[", "/", " ", "("],
        },
        hoverProvider: true,
        definitionProvider: true,
        referencesProvider: true,
        documentSymbolProvider: true,
        signatureHelpProvider: {
          triggerCharacters: ["(", ",", "="],
        },
        renameProvider: true,
        workspaceSymbolProvider: true,
        linkedEditingRangeProvider: true,
        semanticTokensProvider: {
          legend: { tokenTypes: [...FTL_SEMANTIC_TOKEN_TYPES], tokenModifiers: [] },
          full: true,
        },
        documentLinkProvider: { resolveProvider: false },
      },
    };
  });

  connection.onInitialized(() => {
    if (!validation.strictVariables) return;
    for (const root of roots) {
      try {
        const watcher = fs.watch(root, { persistent: false }, (_, name) => {
          if (name && name !== FTL_DATA_MODEL_FILENAME) return;
          models.invalidate(root);
          for (const doc of documents.all()) {
            if (workspaceRoot(doc) === root) publishDiagnostics(doc);
          }
        });
        watcher.on("error", err => connection.console.warn(String(err)));
        watchers.push(watcher);
      } catch (err) {
        connection.console.warn(String(err));
      }
    }
  });
  connection.onShutdown(() => {
    includes.dispose();
    for (const watcher of watchers) watcher.close();
  });

  function publishDiagnostics(doc: TextDocument): void {
    const text = doc.getText();
    const diags: Diagnostic[] = validateFtl(text, validationFor(doc)).map((d) => {
      const start = offsetToLineCharacter(text, d.offset);
      const end = offsetToLineCharacter(text, d.offset + d.length);
      return Diagnostic.create(
        Range.create(start.line, start.character, end.line, end.character),
        d.message,
        d.severity === "error"
          ? DiagnosticSeverity.Error
          : d.severity === "information"
            ? DiagnosticSeverity.Information
            : DiagnosticSeverity.Warning,
        undefined,
        "ftl-dev"
      );
    });
    connection.sendDiagnostics({ uri: doc.uri, diagnostics: diags });
  }

  documents.onDidChangeContent((e) => publishDiagnostics(e.document));
  documents.onDidClose((e) => {
    connection.sendDiagnostics({ uri: e.document.uri, diagnostics: [] });
  });

  connection.onCompletion(async (params): Promise<CompletionItem[]> => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return [];
    }
    const text = doc.getText();
    const offset = posToOffset(doc, params.position);
    if (offsetInFtlComment(offset, ftlCommentRanges(text))) return [];
    const before = text.slice(0, offset);
    const ctx = completionContext(before);
    const index = indexFtl(text);
    const { byNs } = await collectImportSymbols(
      fileUrlToPath(doc.uri),
      index,
      readTemplate
    );

    // Same entries as the VS Code provider, incl. ftldoc documentation (0038).
    const symbolEntries = symbolCompletionEntries(index, byNs);

    return buildCompletions(ctx, symbolEntries).map((c) => {
      const item: CompletionItem = {
        label: c.label,
        kind:
          c.kind === "directive"
            ? CompletionItemKind.Keyword
            : c.kind === "builtin"
              ? CompletionItemKind.Method
              : CompletionItemKind.Variable,
        detail: c.detail,
        documentation: c.documentation
          ? completionDocumentation(c.documentation, completionFormat)
          : undefined,
      };
      const asSnippet = c.insertAsSnippet && snippets && text[offset] !== "(";
      const insert = c.insertAsSnippet && !asSnippet ? c.label : c.insertText ?? c.label;
      item.textEdit = TextEdit.replace(Range.create(doc.positionAt(offset - ctx.prefix.length), params.position), insert);
      if (asSnippet) item.insertTextFormat = InsertTextFormat.Snippet;
      return item;
    });
  });

  connection.onHover(async (params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return undefined;
    }
    const text = doc.getText();
    const offset = posToOffset(doc, params.position);
    const comments = ftlCommentRanges(text);
    const tagHelp = ftldocTagHoverAt(text, offset, comments);
    if (tagHelp) {
      return {
        contents: { kind: MarkupKind.Markdown, value: tagHelp.markdown },
        range: rangeFromOffset(text, tagHelp.start, tagHelp.end - tagHelp.start),
      };
    }
    if (offsetInFtlComment(offset, comments)) {
      return undefined;
    }
    const index = indexFtl(text);
    const ref = templatePathAt(index, offset);
    if (ref) {
      if (!doc.uri.startsWith("file:") || !isLiteralTemplatePath(text, ref)) {
        return undefined;
      }
      const targetPath = resolveImportPath(doc.uri, ref.path);
      const target = await readTemplate(targetPath);
      const md = templatePathHover(ref.path, target);
      return md
        ? {
            contents: { kind: MarkupKind.Markdown, value: md },
            range: rangeFromOffset(text, ref.pathOffset, ref.pathLength),
          }
        : undefined;
    }

    // Match VS Code FtlHoverProvider order: builtin → directive → named-param → symbol
    const builtin = builtinAt(text, offset);
    if (builtin) {
      const md = builtinHover(builtin);
      if (md) {
        return { contents: { kind: MarkupKind.Markdown, value: md } };
      }
    }

    const directive = directiveAt(text, offset);
    if (directive) {
      const md = directiveHover(directive);
      if (md) {
        return { contents: { kind: MarkupKind.Markdown, value: md } };
      }
    }

    const param = namedParamAt(text, offset);
    if (param) {
      const blurb = paramDocumentation(param.name);
      if (blurb) {
        return { contents: { kind: MarkupKind.Markdown, value: blurb } };
      }
    }

    if (!identifierAt(text, offset)) {
      return undefined;
    }
    const included = includeHover(await includedCalls(doc, offset), fileUrlToPath(doc.uri));
    if (included) return { contents: { kind: MarkupKind.Markdown, value: included } };
    // Same Markdown as VS Code (ftldoc, #local scope, #import ns) — plan 0038 AC11.
    const { byNs } = await collectImportSymbols(
      fileUrlToPath(doc.uri),
      index,
      readTemplate
    );
    const md = symbolHoverAt(text, offset, index, byNs);
    if (!md) {
      return undefined;
    }
    return { contents: { kind: MarkupKind.Markdown, value: md } };
  });

  connection.onDefinition(async (params): Promise<Location[] | undefined> => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return undefined;
    }
    const text = doc.getText();
    const offset = posToOffset(doc, params.position);
    const id = identifierAt(text, offset);
    if (!id) {
      return undefined;
    }
    const included = await includedCalls(doc, offset);
    if (included.length) return included.map(({file, text: target, symbol}) =>
      Location.create(pathToFileURL(file).href, rangeFromOffset(target, symbol.nameOffset, symbol.nameLength)));
    const index = indexFtl(text);
    const parts = id.text.split(".");
    if (parts.length === 2) {
      const [ns, sym] = parts as [string, string];
      const imp = index.pathRefs.find(
        (p) => p.kind === "import" && p.asName === ns
      );
      if (imp) {
        const targetPath = resolveImportPath(doc.uri, imp.path);
        const targetText = await readTemplate(targetPath);
        if (targetText) {
          const remote = findDefinitions(indexFtl(targetText), sym);
          const uri = pathToFileURL(targetPath).href;
          return remote.map((s) =>
            Location.create(
              uri,
              rangeFromOffset(targetText, s.nameOffset, s.nameLength)
            )
          );
        }
      }
    }
    const local = findDefinitions(index, id.text, offset);
    if (parts.length === 1 && local.length > 0) {
      return local.map((s) =>
        Location.create(
          doc.uri,
          rangeFromOffset(text, s.nameOffset, s.nameLength)
        )
      );
    }
    return undefined;
  });

  connection.onRenameRequest(params => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    const edits = renameSymbolAt(doc.getText(), doc.offsetAt(params.position), params.newName);
    if (!edits?.length) return null;
    return { changes: { [doc.uri]: edits.map(edit => TextEdit.replace(
      Range.create(doc.positionAt(edit.startOffset), doc.positionAt(edit.endOffset)), edit.newText
    )) } };
  });

  connection.languages.onLinkedEditingRange(params => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    const pair = linkedTagNameRanges(doc.getText(), doc.offsetAt(params.position));
    return pair ? {
      ranges: pair.ranges.map(([start, end]) => Range.create(doc.positionAt(start), doc.positionAt(end))),
      wordPattern: pair.wordPattern.source,
    } : null;
  });

  connection.languages.semanticTokens.on(async params => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return { data: [] };
    const data = await semanticTokensForDocument(doc.getText(), fileUrlToPath(doc.uri), readTemplate);
    return { data: Array.from(data) };
  });

  connection.onWorkspaceSymbol(async (params, token) => {
    const templates = await workspaceTemplates(roots, documents.all(), token);
    return searchWorkspaceSymbols(params.query, [...templates.values()], {
      isCancelled: () => token.isCancellationRequested,
    }).map(hit => ({
      name: hit.name,
      kind: ftlKindToLsp(hit.kind),
      location: Location.create(hit.uri, rangeFromOffset(templates.get(hit.uri)!.text, hit.nameOffset, hit.nameLength)),
    }));
  });

  connection.onReferences((params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return [];
    }
    const text = doc.getText();
    const offset = posToOffset(doc, params.position);
    const refs = findReferencesAt(text, offset, {
      includeDeclaration: params.context.includeDeclaration,
    });
    if (!refs) {
      return [];
    }
    return refs.map((r) =>
      Location.create(
        doc.uri,
        rangeFromOffset(text, r.startOffset, r.endOffset - r.startOffset)
      )
    );
  });

  connection.onDocumentSymbol((params): DocumentSymbol[] => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return [];
    }
    const text = doc.getText();
    const outline = buildOutlineFromIndex(indexFtl(text));
    return outline.map((e) => {
      const range = rangeFromOffset(text, e.nameOffset, e.nameLength);
      return DocumentSymbol.create(
        e.name,
        e.kind,
        ftlKindToLsp(e.kind),
        range,
        range
      );
    });
  });

  connection.onSignatureHelp(async (params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return undefined;
    }
    const text = doc.getText();
    const offset = posToOffset(doc, params.position);
    const local = indexFtl(text);
    const { byNs } = await collectImportSymbols(
      fileUrlToPath(doc.uri),
      local,
      readTemplate
    );
    const help = signatureHelpAt(text, offset, { local, byNs });
    if (!help) {
      return undefined;
    }
    return {
      signatures: [
        {
          label: help.label,
          parameters: help.parameters.map((p) =>
            p.documentation
              ? {
                  label: p.label,
                  documentation: {
                    kind: MarkupKind.Markdown,
                    value: p.documentation,
                  },
                }
              : { label: p.label }
          ),
          documentation:
            help.documentation && help.documentationMarkdown
              ? { kind: MarkupKind.Markdown, value: help.documentation }
              : help.documentation,
        },
      ],
      activeSignature: 0,
      activeParameter: help.activeParameter,
    };
  });

  connection.onDocumentLinks((params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) {
      return [];
    }
    const text = doc.getText();
    const index = indexFtl(text);
    return index.pathRefs.map((ref) => ({
      range: rangeFromOffset(text, ref.pathOffset, ref.pathLength),
      target: pathToFileURL(resolveImportPath(doc.uri, ref.path)).href,
    }));
  });

  documents.listen(connection);
}
