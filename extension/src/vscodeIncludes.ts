import * as path from "path";
import * as vscode from "vscode";
import { IncludeWorkspaces } from "./includeWorkspace";

export const includeWorkspaces = new IncludeWorkspaces();

export function includedCalls(doc: vscode.TextDocument, offset: number) {
  if (doc.uri.scheme !== "file") return [];
  const root = vscode.workspace.getWorkspaceFolder(doc.uri)?.uri.fsPath ?? path.dirname(doc.uri.fsPath);
  return includeWorkspaces.lookup(root, doc.uri.fsPath, doc.getText(), offset, () =>
    vscode.workspace.textDocuments.filter(d => d.uri.scheme === "file" && d.languageId === "freemarker")
      .map(d => [d.uri.fsPath, d.getText()]));
}
