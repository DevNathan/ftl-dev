import { opendir, readFile } from "fs/promises";
import { join } from "path";
import { pathToFileURL } from "url";
import type { CancellationToken } from "vscode-languageserver";
import type { TextDocument } from "vscode-languageserver-textdocument";
import { FtlDocInput, WORKSPACE_SYMBOL_FIND_FILES_MAX } from "../../extension/src/workspaceSymbols";

// Match the extension's findFiles exclusions. Never follow directory symlinks.
const excluded = new Set(["node_modules", ".git", "out", "dist", "build", "target"]);

export async function workspaceTemplates(roots: string[], open: TextDocument[], token: CancellationToken) {
  const docs = new Map<string, FtlDocInput>();
  for (const doc of open) docs.set(doc.uri, { uri: doc.uri, text: doc.getText() });
  const pending = [...roots];
  let found = 0;
  while (pending.length && !token.isCancellationRequested) {
    const dir = await opendir(pending.pop()!).catch(() => undefined);
    if (!dir) continue;
    for await (const entry of dir) {
      if (token.isCancellationRequested) return docs;
      const path = join(dir.path, entry.name);
      if (entry.isDirectory() && !excluded.has(entry.name)) pending.push(path);
      if (!entry.isFile() || !/\.ftl[hx]?$/i.test(entry.name)) continue;
      const uri = pathToFileURL(path).href;
      if (docs.has(uri)) continue;
      const text = await readFile(path, "utf8").catch(() => undefined);
      if (text !== undefined) docs.set(uri, { uri, text });
      if (++found >= WORKSPACE_SYMBOL_FIND_FILES_MAX) return docs;
    }
  }
  return docs;
}
