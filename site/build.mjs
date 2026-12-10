// Builds the GitHub Pages site into ./dist.
// Code samples in src/samples/*.ftl are highlighted with the extension's own
// grammar (../extension/syntaxes/freemarker.tmLanguage.json), with HTML and
// SQL embedded, so the page shows what the extension really produces.
import { createHighlighter } from "shiki";
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeLocalizedPages } from "./localized-pages.mjs";
import { codeThemes } from "./src/code-themes.js";

const here = dirname(fileURLToPath(import.meta.url));
const grammar = JSON.parse(
  readFileSync(join(here, "../extension/syntaxes/freemarker.tmLanguage.json"), "utf8")
);
const version = JSON.parse(readFileSync(join(here, "../extension/package.json"), "utf8")).version;
const preferences = readFileSync(join(here, "src/preferences.js"), "utf8");

const highlighter = await createHighlighter({
  themes: codeThemes,
  langs: ["html", "sql", { ...grammar, name: "freemarker", embeddedLangs: ["html", "sql"] }],
});

// Squiggles drawn on samples (0-based line / character), like the editor shows them.
const decorations = {
  // Follow the first call to greet back to its declaration in the landing-page demo.
  hero: [
    { start: { line: 3, character: 9 }, end: { line: 3, character: 17 }, properties: { class: "doc-type" } },
    { start: { line: 3, character: 18 }, end: { line: 3, character: 22 }, properties: { class: "doc-name" } },
    { start: { line: 3, character: 23 }, end: { line: 3, character: 35 }, properties: { class: "doc-text" } },
    { start: { line: 13, character: 19 }, end: { line: 13, character: 24 }, properties: { class: "demo-call" } },
    { start: { line: 7, character: 11 }, end: { line: 7, character: 16 }, properties: { class: "demo-definition" } },
  ],
  diag: [{ start: { line: 3, character: 2 }, end: { line: 3, character: 11 }, properties: { class: "squiggle" } }],
};

const samples = {};
for (const file of readdirSync(join(here, "src/samples"))) {
  if (!file.endsWith(".ftl")) continue;
  const code = readFileSync(join(here, "src/samples", file), "utf8").replace(/\n$/, "");
  samples[file.replace(/\.ftl$/, "")] = highlighter.codeToHtml(code, {
    lang: "freemarker",
    themes: { light: "github-light", dark: "github-dark" },
    defaultColor: false,
    decorations: decorations[file.replace(/\.ftl$/, "")] ?? [],
  });
  const title = ({ "hero.ftl": "greeting.ftl", "diag.ftl": "switch.ftl" })[file] ?? file;
  samples[file.replace(/\.ftl$/, "")] = samples[file.replace(/\.ftl$/, "")]
    .replace("<pre ", `<pre tabindex="0" role="region" aria-label="${title}" `);
}

// Show the same diagnostic as the extension, including on translated pages.
const diagnosticsBundle = await build({
  entryPoints: [join(here, "../extension/src/diagnostics.ts")],
  bundle: true, write: false, platform: "node", format: "esm",
});
const { validateFtl } = await import("data:text/javascript;base64," +
  Buffer.from(diagnosticsBundle.outputFiles[0].contents).toString("base64"));
const switchSource = readFileSync(join(here, "src/samples/diag.ftl"), "utf8");
const switchDiagnostic = validateFtl(switchSource).find(issue => issue.offset === switchSource.indexOf("<#case"));
if (!switchDiagnostic) throw new Error("Missing diagnostic for the switch.ftl demo");
const message = switchDiagnostic.message.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

let html = readFileSync(join(here, "src/index.html"), "utf8")
  .replaceAll("{{switchDiagnostic}}", () => message);
html = html.replace(/\{\{sample:([\w-]+)\}\}/g, (_, name) => {
  if (!(name in samples)) throw new Error(`missing sample: ${name}`);
  return samples[name];
});
for (const file of ["code-inspector.css", "code-inspector.js", "landing-sections.css", "landing-sections.js"]) {
  html = html.replace(`{{${file}}}`, () => readFileSync(join(here, "src", file), "utf8"));
}
const out = join(here, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(here, "public"), out, { recursive: true });

cpSync(join(here, "assets"), join(out, "assets"), { recursive: true });
cpSync(join(here, "../extension/icons/ftl-dev.png"), join(out, "assets/ftl-dev.png"));
const shared = {
  preferences,
  languageMenuStyles: readFileSync(join(here, "src/language-menu.css"), "utf8"),
  languageMenuScript: readFileSync(join(here, "src/language-menu.js"), "utf8"),
};
const templates = { "index.html": html, "playground.html": readFileSync(join(here, "src/playground.html"), "utf8") };
for (const file of Object.keys(templates)) {
  templates[file] = templates[file].replace(/\{\{(preferences|languageMenuStyles|languageMenuScript)\}\}/g, (_, key) => shared[key]);
}
writeLocalizedPages(out, templates, version);
cpSync(join(here, "src/playground.css"), join(out, "assets/playground.css"));

const playgroundSamples = {
  "hero.ftl": readFileSync(join(here, "src/samples/hero.ftl"), "utf8"),
  "switch.ftl": switchSource,
};
for (const group of ["playground", "navigation", "ftldoc"]) {
  const directory = join(here, "../tests/fixtures", group);
  for (const file of readdirSync(directory).sort()) {
    if (/\.ftl[hx]?$/.test(file)) {
      playgroundSamples[`${group}/${file}`] = readFileSync(join(directory, file), "utf8");
    }
  }
}
writeFileSync(join(out, "assets/playground-samples.json"), JSON.stringify(playgroundSamples));
await build({
  entryPoints: [join(here, "src/playground.js")],
  outdir: join(out, "assets"),
  entryNames: "playground",
  chunkNames: "chunks/[name]-[hash]",
  splitting: true,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
});
writeFileSync(join(out, ".nojekyll"), "");
console.log(`site built (v${version}, ${Object.keys(playgroundSamples).length} editable examples) → dist/`);
