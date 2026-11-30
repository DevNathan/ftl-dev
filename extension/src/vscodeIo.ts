import { readFile, realpath, stat } from "fs/promises";
import * as path from "path";
import * as vscode from "vscode";
import { resolveImportFsPath } from "./imports";

export function isWithinDirectory(directory: string, filePath: string): boolean {
  const relative = path.relative(directory, filePath);
  return relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative);
}

async function readableFilePath(
  target: vscode.Uri,
  source?: vscode.Uri
): Promise<string | undefined> {
  const folder = vscode.workspace.getWorkspaceFolder(target);
  const standalone = source?.scheme === "file" &&
    !vscode.workspace.getWorkspaceFolder(source);
  const root = folder?.uri.fsPath ??
    (standalone ? path.dirname(source.fsPath) : undefined);
  if (!root || !isWithinDirectory(root, target.fsPath)) {
    return undefined;
  }

  try {
    const [realRoot, realTarget] = await Promise.all([
      realpath(root),
      realpath(target.fsPath),
    ]);
    if (
      isWithinDirectory(realRoot, realTarget) &&
      (await stat(realTarget)).isFile()
    ) {
      return realTarget;
    }
  } catch {
    // Missing or inaccessible files do not contribute template information.
  }
  return undefined;
}

/** Read an imported template for completion, signatures, or semantic tokens. */
export async function readFsPath(
  fsPath: string,
  source: vscode.Uri
): Promise<string | undefined> {
  return source.scheme === "file"
    ? readUri(vscode.Uri.file(fsPath), source)
    : undefined;
}

export async function readUri(
  uri: vscode.Uri,
  source?: vscode.Uri
): Promise<string | undefined> {
  try {
    if (uri.scheme === "file") {
      const filePath = await readableFilePath(uri, source);
      return filePath === undefined ? undefined : await readFile(filePath, "utf8");
    }
    if (!vscode.workspace.getWorkspaceFolder(uri)) {
      return undefined;
    }
    const data = await vscode.workspace.fs.readFile(uri);
    return Buffer.from(data).toString("utf8");
  } catch {
    return undefined;
  }
}

/** Resolve a local template link within an open folder or standalone directory. */
export async function resolveImportUri(
  fromDoc: vscode.Uri,
  refPath: string
): Promise<vscode.Uri | undefined> {
  if (fromDoc.scheme !== "file") {
    return undefined;
  }
  const target = vscode.Uri.file(resolveImportFsPath(fromDoc.fsPath, refPath));
  return await readableFilePath(target, fromDoc) === undefined ? undefined : target;
}
