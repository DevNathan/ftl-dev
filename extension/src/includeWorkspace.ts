// Node adapter shared by the native VS Code provider and the standalone LSP.
import { watch, FSWatcher } from "fs";
import { readdir, readFile } from "fs/promises";
import * as path from "path";
import { callAt, IncludeGraph } from "./includeNavigation";

const excluded = new Set([".git", "node_modules", "build", "out", "dist", "target"]);
const isTemplate = (file: string) => /\.ftl[hx]?$/i.test(file);

function within(root: string, file: string) {
  const rel = path.relative(root, file);
  return rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel);
}

class Project {
  readonly graph: IncludeGraph;
  private disk?: Promise<Map<string, string>>;
  private watchers = new Map<string, FSWatcher>();
  private previousDisk?: Map<string, string>;
  private overlays = new Set<string>();
  private changed = new Set<string>();
  private watchFailed = false;
  private closed = false;

  constructor(private root: string) {
    this.graph = new IncludeGraph((from, target) =>
      target.startsWith("/") ? path.resolve(root, "." + target) : path.resolve(path.dirname(from), target));
  }

  private async scan() {
    const texts = new Map<string, string>();
    const pending = [this.root];
    while (pending.length && !this.closed) {
      const dir = pending.pop()!;
      if (!this.watchers.has(dir)) {
        try {
          const watcher = watch(dir, { persistent: false }, (event, name) => {
            if (event === "rename" || !name) this.disk = undefined;
            else if (isTemplate(name)) this.changed.add(path.join(dir, name));
          });
          watcher.on("error", () => {
            watcher.close();
            this.watchers.delete(dir);
            this.disk = undefined;
          });
          this.watchers.set(dir, watcher);
        } catch { this.watchFailed = true; }
      }
      const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
      for (const entry of entries) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory() && !excluded.has(entry.name)) pending.push(file);
        if (!entry.isFile() || !isTemplate(file)) continue;
        const text = await readFile(file, "utf8").catch(() => undefined);
        if (text !== undefined) texts.set(file, text);
      }
    }
    return texts;
  }

  async resolve(file: string, at: number, buffers: Iterable<readonly [string, string]>) {
    if (!this.disk || this.watchFailed) {
      this.watchFailed = false;
      this.changed.clear();
      this.disk = this.scan();
    } else if (this.changed.size) {
      const changes = [...this.changed];
      this.changed.clear();
      this.disk = this.disk.then(async previous => {
        const next = new Map(previous);
        for (const path of changes) {
          if (!previous.has(path)) continue;
          const text = await readFile(path, "utf8").catch(() => undefined);
          if (text === undefined) next.delete(path);
          else next.set(path, text);
        }
        return next;
      });
    }

    const disk = await this.disk;
    if (disk !== this.previousDisk) {
      for (const previous of this.previousDisk?.keys() ?? []) {
        if (!disk.has(previous)) this.graph.update(previous);
      }
      for (const [path, text] of disk) this.graph.update(path, text);
      this.previousDisk = disk;
    }
    const open = new Map([...buffers].filter(([key]) => within(this.root, key)));
    for (const previous of this.overlays) {
      if (!open.has(previous)) this.graph.update(previous, disk.get(previous));
    }
    for (const [path, text] of open) this.graph.update(path, text);
    this.overlays = new Set(open.keys());
    return this.graph.lookup(file, at);
  }

  dispose() {
    this.closed = true;
    for (const watcher of this.watchers.values()) watcher.close();
    this.watchers.clear();
  }
}

export class IncludeWorkspaces {
  private projects = new Map<string, Project>();

  async lookup(root: string, file: string, text: string, offset: number, open: () => Array<[string, string]>) {
    const call = callAt(text, offset);
    if (!call) return [];
    let project = this.projects.get(root);
    if (!project) {
      project = new Project(root);
      this.projects.set(root, project);
    }
    return project.resolve(file, call.start, [...open(), [file, text]]);
  }

  dispose() {
    for (const project of this.projects.values()) project.dispose();
    this.projects.clear();
  }
}
