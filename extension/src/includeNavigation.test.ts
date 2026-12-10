import assert from "node:assert/strict";
import { posix } from "node:path";
import test from "node:test";
import { IncludeGraph, includeHover } from "./includeNavigation";

const library = (doc: string) =>
  '<#--\n' + doc + '\n@param {string} who recipient\n@return greeting text\n-->\n<#function greet who><#return who></#function>';
const call = '${greet("there")}';
const include = (file: string) => '<#include "' + file + '">';
function project(files: Record<string, string>) {
  const graph = new IncludeGraph((file, ref) => posix.join(posix.dirname(file), ref));
  for (const [file, text] of Object.entries(files)) graph.update(file, text);
  return graph;
}

test("transitive include exposes the declaration, summary, parameters and return", () => {
  const a = include("B.ftl") + call;
  const c = library("C documentation");
  const graph = project({ "A.ftl": a, "B.ftl": include("C.ftl"), "C.ftl": c });
  const hits = graph.lookup("A.ftl", a.indexOf("greet"));
  assert.deepEqual(hits.map(d => [d.file, d.symbol.nameOffset]), [["C.ftl", c.indexOf("greet who")]]);
  const hover = includeHover(hits, "A.ftl")!;
  for (const word of ["C documentation", "recipient", "greeting text", "C.ftl"]) assert.ok(hover.includes(word));
});

test("parent declaration is visible through two includes, including a cycle", () => {
  const graph = project({ A: include("B") + library("Parent"), B: include("C"), C: call + include("A") });
  const hits = graph.lookup("C", call.indexOf("greet"));
  assert.deepEqual(hits.map(x => x.file), ["A"]);
});

test("sibling includes respect order and unsaved changes to callers and ftldoc", () => {
  const graph = project({ A: include("C") + include("B"), B: call, C: library("original docs") });
  const lookup = () => graph.lookup("B", call.indexOf("greet"));
  assert.deepEqual(lookup().map(h => h.file), ["C"]);
  graph.update("A", include("B") + include("C"));
  assert.deepEqual(lookup(), []);
  graph.update("A", include("C") + include("B"));
  graph.update("C", library("edited docs"));
  assert.match(includeHover(lookup(), "B")!, /edited docs/);
  graph.update("C");
  assert.deepEqual(lookup(), []);
});

test("deferred body uses the namespace at invocation, including macro calls", () => {
  const b = '<#macro run>' + call + '</#macro>';
  const graph = project({ A: include("B") + include("C") + '<@run/>', B: b, C: library("late") });
  const hits = () => graph.lookup("B", b.indexOf("greet"));
  assert.deepEqual(hits().map(h => h.file), ["C"]);
  graph.update("A", include("B") + '<@run/>' + include("C"));
  assert.deepEqual(hits(), []);
  graph.update("A", include("B") + include("C") + '<@run/>');
  assert.deepEqual(graph.lookup("A", (include("B") + include("C")).length + 2).map(h => h.file), ["B"]);
});

test("ambiguous entry points keep distinct declarations and their own docs", () => {
  const graph = project({ A1: include("C1") + include("B"), A2: include("C2") + include("B"),
    B: call, C1: library("First source"), C2: library("Second source"), unrelated: library("Wrong source") });
  const hits = graph.lookup("B", call.indexOf("greet"));
  assert.deepEqual(hits.map(h => h.file), ["C1","C2"]);
  const md = includeHover(hits, "B")!;
  assert.match(md, /First source/);
  assert.match(md, /Second source/);
  assert.doesNotMatch(md, /Wrong source/);
});

test("conditional include keeps alternatives; unconditional rebinding chooses the last", () => {
  const a = include("C1") + '<#if flag>' + include("C2") + '</#if>' + call;
  const graph = project({ A:a, C1:library("one"), C2:library("two") });
  assert.deepEqual(graph.lookup("A", a.indexOf("greet")).map(h => h.file), ["C1","C2"]);
  const b = include("C1") + include("C2") + include("C1") + call;
  graph.update("A", b);
  assert.deepEqual(graph.lookup("A", b.indexOf("greet")).map(h => h.file), ["C1"]);
});

test("literal-only include graph excludes raw text, dynamic paths, and import namespaces", () => {
  for (const directive of ['<#include "C" parse=false>', '<#include "C" + suffix>',
    '<#import "C" as c>', '<#-- <#include "C"> -->', '<#noparse><#include "C"></#noparse>']) {
    const a = directive + call;
    const graph = project({A:a, C:library("not visible")});
    assert.deepEqual(graph.lookup("A", a.indexOf("greet")), [], directive);
  }
});

test("local and parameter shadows, raw text and reassigned names do not inherit library docs", () => {
  for (const body of [
    '<#function wrap greet><#return greet("x")></#function>',
    '<#macro wrap><#local greet = 1>${greet("x")}</#macro>',
    '<#assign greet = 1>' + call,
    '<#assign str = "greet(x)">',
  ]) {
    const text = include("C") + body;
    const graph = project({ A: text, C: library("wrong source") });
    assert.deepEqual(graph.lookup("A", text.lastIndexOf("greet(")), []);
  }
});

test("repeated includes in a deep chain resolve once without exponential expansion", () => {
  const files: Record<string, string> = { "0": call, "24": library("deep") };
  for (let i = 0; i < 24; i++) files[i] = include(String(i+1)).repeat(2);
  files[0] += call;
  assert.deepEqual(project(files).lookup("0", files[0].indexOf("greet")).map(d => d.file), ["24"]);
});

test("filesystem adapter overlays unsaved templates and restores disk state after close", async () => {
  const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { IncludeWorkspaces } = await import("./includeWorkspace");
  const root = await mkdtemp(join(tmpdir(), "ftl-include-index-"));
  const store = new IncludeWorkspaces();
  try {
    const a = join(root, "a.ftl"), b = join(root, "b.ftl"), c = join(root, "c.ftl");
    await writeFile(a, include("c.ftl") + include("b.ftl"));
    await writeFile(b, call);
    await writeFile(c, library("disk docs"));
    const locate = (buffers: [string, string][] = []) =>
      store.lookup(root, b, call, call.indexOf("greet"), () => buffers);
    assert.match(includeHover(await locate(), b)!, /disk docs/);
    assert.match(includeHover(await locate([[c, library("unsaved")]]), b)!, /unsaved/);
    assert.deepEqual(await locate([[a, include("b.ftl") + include("c.ftl")]]), []);
    assert.match(includeHover(await locate(), b)!, /disk docs/);
  } finally {
    store.dispose();
    await rm(root, { recursive: true, force: true });
  }
});

test("right-hand side calls use the binding from before reassignment", () => {
  const a = include("C") + '<#assign greet = greet("x")>' + call;
  const graph = project({ A: a, C: library("previous binding") });
  assert.deepEqual(graph.lookup("A", a.indexOf("greet(")).map(d => d.file), ["C"]);
  assert.deepEqual(graph.lookup("A", a.lastIndexOf("greet(")), []);
});
