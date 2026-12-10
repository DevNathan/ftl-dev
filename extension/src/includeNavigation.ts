import { isLiteralTemplatePath, symbolHover } from "./docs";
import { ftlCodeRanges, rangeCursor, scanDirectiveClose } from "./scan";
import { FtlSymbol, identifierAt, indexFtl } from "./symbols";

type CallKind = "function" | "macro";
type Event = { at: number; kind: "include" | "assign" | CallKind; name: string; optional: boolean };
type Definition = { file: string; text: string; symbol: FtlSymbol };
type Bindings = Map<string, Set<Definition>>;
type Template = ReturnType<typeof analyzeIncludes>;

export function callAt(text: string, offset: number) {
  const id = identifierAt(text, offset);
  if (!id || id.text.includes(".") || /[.?\w]/.test(text[id.start - 1] ?? "")) return;
  const macro = /[<\[]@$/.test(text.slice(Math.max(0, id.start - 2), id.start));
  if (macro || /^\s*\(/.test(text.slice(id.end))) return id;
}

function analyzeIncludes(file: string, text: string, resolve: (from: string, path: string) => string | undefined) {
  const index = indexFtl(text);
  const isCode = rangeCursor(ftlCodeRanges(text));
  const definitions: Definition[] = index.symbols
    .filter(s => (s.kind === "macro" || s.kind === "function") && isCode(s.nameOffset))
    .map(symbol => ({ file, text, symbol }));
  const includes = new Set<string>();
  const events = new Map<FtlSymbol | undefined, Event[]>();
  const calls = new Map<number, FtlSymbol | undefined>();
  const refs = new Map(index.pathRefs.map(ref => [ref.pathOffset, ref]));
  // Record directive boundaries and actual expression calls, skipping literal text via isCode.
  const tokens = /[<\[]\/?#\s*(\w+)|[<\[]@(\w+)|\b([A-Za-z_]\w*)(?=\s*\()/g;
  let depth = 0;
  for (const match of text.matchAll(tokens)) {
    const start = match.index!;
    if (!isCode(start)) continue;
    let at = start;
    let kind: Event["kind"], name: string;
    if (match[1]) {
      const directive = match[1];
      if (/^(if|switch|list|items|attempt)$/.test(directive)) {
        depth = Math.max(0, depth + (match[0][1] === "/" ? -1 : 1));
      }
      const after = start + match[0].length;
      if (directive === "assign" && match[0][1] !== "/") {
        const assigned = /^\s+([A-Za-z_]\w*)\s*=/.exec(text.slice(after));
        if (!assigned) continue;
        // Evaluate calls in the right-hand side before the assignment takes effect.
        at = scanDirectiveClose(text, after, text[start] === "<" ? ">" : "]");
        if (at < 0) continue;
        kind = "assign";
        name = assigned[1];
      } else {
        if (directive !== "include" || match[0][1] === "/") continue;
        const quote = /^\s*["']/.exec(text.slice(after));
        const ref = quote && refs.get(after + quote[0].length);
        if (!ref || !isLiteralTemplatePath(text, ref)) continue;
        const end = scanDirectiveClose(text, after, text[start] === "<" ? ">" : "]");
        if (end < 0) continue;
        const options = text.slice(ref.pathOffset + ref.pathLength + 1, end);
        // Only literal paths; parse=false includes plain text, not declarations.
        if (!/^\s*(?:\/|$|(?:parse|encoding|ignore_missing|ignoreMissing)\s*=)/.test(options)
          || /\bparse\s*=\s*["']?(?:false|no|n|0)\b/i.test(options)) continue;
        const target = resolve(file, ref.path);
        if (!target) continue;
        name = target;
        kind = "include";
        includes.add(target);
      }
    } else {
      name = match[2] ?? match[3];
      kind = match[2] ? "macro" : "function";
      if (kind === "macro") {
        at += 2;
        if (text[at + name.length] === ".") continue;
      } else if (/[.?\w]/.test(text[start - 1] ?? "")) continue;
    }
    const owner = definitions.find(({ symbol: s }) =>
      s.scopeStart !== undefined && s.scopeEnd !== undefined && at >= s.scopeStart && at < s.scopeEnd)?.symbol;
    if (kind === "function" || kind === "macro") {
      if (owner?.params?.some(param => param.name === name)) continue;
      if (index.symbols.some(s => s.kind === "local" && s.name === name &&
        s.scopeStart !== undefined && s.scopeEnd !== undefined && at >= s.scopeStart && at < s.scopeEnd)) continue;
      calls.set(at, owner);
    }
    const list = events.get(owner) ?? [];
    list.push({ at, kind, name, optional: depth > 0 });
    events.set(owner, list);
  }
  for (const list of events.values()) list.sort((a, b) => a.at - b.at);
  return { text, definitions, includes, events, calls };
}

function merge(target: Bindings, other: Bindings) {
  for (const [name, defs] of other) {
    const existing = target.get(name);
    target.set(name, existing ? new Set([...existing, ...defs]) : defs);
  }
}

/** One graph per workspace/virtual project. Reverse edges change with the source buffer. */
export class IncludeGraph {
  private files = new Map<string, Template>();
  private parents = new Map<string, Set<string>>();

  constructor(private resolve: (from: string, path: string) => string | undefined) {}

  update(file: string, text?: string) {
    const old = this.files.get(file);
    if (old?.text === text) return;
    for (const target of old?.includes ?? []) {
      const parents = this.parents.get(target);
      parents?.delete(file);
      if (!parents?.size) this.parents.delete(target);
    }
    if (text === undefined) { this.files.delete(file); return; }
    const template = analyzeIncludes(file, text, this.resolve);
    this.files.set(file, template);
    for (const target of template.includes) {
      const callers = this.parents.get(target) ?? new Set<string>();
      callers.add(file);
      this.parents.set(target, callers);
    }
  }

  lookup(file: string, at: number): Definition[] {
    const source = this.files.get(file);
    if (!source?.calls.has(at)) return [];
    const roots = new Set<string>();
    const seen = new Set<string>();
    const pending = [file];
    while (pending.length) {
      const parent = pending.pop()!;
      if (seen.has(parent)) continue;
      seen.add(parent);
      const callers = this.parents.get(parent);
      if (callers?.size) pending.push(...callers);
      else roots.add(parent);
    }
    // Cyclic entry chains can coexist with ordinary roots for the same fragment.
    const covered = new Set<string>();
    const forward = [...roots];
    while (forward.length) {
      const next = forward.pop()!;
      if (covered.has(next) || !seen.has(next)) continue;
      covered.add(next);
      for (const child of this.files.get(next)?.includes ?? []) forward.push(child);
    }
    for (const candidate of seen) if (!covered.has(candidate)) roots.add(candidate);

    const hits = new Set<Definition>();
    for (const root of roots) {
      const active = new Set<string | FtlSymbol>();
      const ids = new Map<string | FtlSymbol, number>();
      function id(key: string | FtlSymbol) {
        if (!ids.has(key)) ids.set(key, ids.size);
        return ids.get(key)!;
      }
      // Repeated includes/calls with the same bindings and recursion guards have
      // the same effects. Replay that summary instead of expanding the tree again.
      const summaries = new Map<string, Bindings>();
      let reached = false;
      const namespace: Bindings = new Map();
      const run = (path: string, bindings: Bindings, body?: FtlSymbol) => {
        const key = body ?? path;
        const template = this.files.get(path);
        if (!template || active.has(key)) return;
        const events = template.events.get(body) ?? [];
        if (body && !events.length) return;
        const signature = JSON.stringify([
          [...active].map(id), id(key),
          [...bindings.values()].flatMap(defs => [...defs].map(d => id(d.symbol))).sort((a, b) => a - b),
        ]);
        const summary = summaries.get(signature);
        if (summary) {
          bindings.clear();
          for (const [name, defs] of summary) bindings.set(name, defs);
          return;
        }
        active.add(key);
        if (!body) {
          for (const def of template.definitions) bindings.set(def.symbol.name, new Set([def]));
        }
        for (const event of events) {
          const state = event.optional ? new Map(bindings) : bindings;
          if (event.kind === "assign") {
            state.delete(event.name);
          } else if (event.kind === "include") {
            run(event.name, state);
          } else {
            const candidates = [...(state.get(event.name) ?? [])].filter(d => d.symbol.kind === event.kind);
            if (path === file && event.at === at) {
              reached = true;
              for (const def of candidates) hits.add(def);
            }
            if (candidates.length === 1) {
              run(candidates[0].file, state, candidates[0].symbol);
            } else if (candidates.length > 1) {
              const before = new Map(state);
              state.clear();
              for (const def of candidates) {
                const branch = new Map(before);
                run(def.file, branch, def.symbol);
                merge(state, branch);
              }
            }
          }
          if (state !== bindings) merge(bindings, state);
        }
        active.delete(key);
        summaries.set(signature, new Map(bindings));
      };
      run(root, namespace);
      // Bodies with no visible invocation may be called by an external entry point.
      const owner = source.calls.get(at);
      if (!reached && owner && [...(namespace.get(owner.name) ?? [])].some(d => d.symbol === owner)) {
        run(file, namespace, owner);
      }
    }
    return [...hits].sort((a, b) => a.file.localeCompare(b.file) || a.symbol.nameOffset - b.symbol.nameOffset);
  }
}

export function includeHover(hits: Definition[], source: string): string | undefined {
  return hits.length ? hits.map(({symbol, file}) =>
    symbolHover(symbol.name, symbol.kind, file === source ? undefined : file, symbol.doc)
  ).join("\n\n---\n\n") : undefined;
}
