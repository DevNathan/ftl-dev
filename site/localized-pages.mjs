// Render complete HTML per language so links, search crawlers and no-JS readers see the same copy.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const siteUrl = "https://devnathan.github.io/ftl-dev/";
const languages = [
  { tag: "en", native: "English", english: "English", og: "en_US" },
  { tag: "ko", native: "한국어", english: "Korean", og: "ko_KR" },
  { tag: "zh-CN", native: "简体中文", english: "Chinese (Simplified)", og: "zh_CN" },
  { tag: "ja", native: "日本語", english: "Japanese", og: "ja_JP" },
  { tag: "es", native: "Español", english: "Spanish", og: "es_ES" },
  { tag: "ru", native: "Русский", english: "Russian", og: "ru_RU" },
];
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const json = value => JSON.stringify(value).replaceAll("<", "\\u003c");

function menu(language, label, page, prefix) {
  const items = languages.map(({ tag, native, english }) =>
    `<li><a href="${prefix}${tag}/${page}" hreflang="${tag}"${tag === language.tag ? ' aria-current="page"' : ""}><strong lang="${tag}">${native}</strong><small lang="en">${english}</small></a></li>`).join("\n");
  return `<details class="language-picker"><summary aria-label="${escape(label)} · ${language.native}">${language.native}</summary><ul>${items}</ul></details>`;
}

function seo(language, title, description, page, entry) {
  const url = siteUrl + (entry ? "" : language.tag + "/") + page;
  const alternates = languages.map(({ tag }) =>
    `<link rel="alternate" hreflang="${tag}" href="${siteUrl}${tag}/${page}">`);
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    `<link rel="canonical" href="${url}">`,
    ...alternates,
    `<link rel="alternate" hreflang="x-default" href="${siteUrl}${page}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="${language.og}">`,
    `<meta property="og:title" content="${escape(title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:image" content="${siteUrl}assets/ftl-dev-banner.png">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].join("\n");
}

export function writeLocalizedPages(out, templates, version) {
  const urls = [];
  for (const language of languages) {
    const copy = JSON.parse(readFileSync(new URL(`./src/locales/${language.tag}.json`, import.meta.url)));
    function message(key) {
      if (typeof copy[key] !== "string") throw new Error(`Missing ${language.tag} translation: ${key}`);
      return copy[key];
    }
    for (const [file, template] of Object.entries(templates)) {
      const playground = file === "playground.html";
      const page = playground ? file : "";
      const keys = ["noProblems", "editing", "line", "column", "limit", "error", "language", "problemSummary", "coloringLoading", "coloringError"];
      for (const entry of language.tag === "en" ? [false, true] : [false]) {
        const folder = entry ? out : join(out, language.tag);
        const pieces = {
          locale: language.tag, entry: entry ? ' data-language-entry' : '', assetRoot: entry ? "" : "../",
          languageMenu: menu(language, copy.langMenu, page, entry ? "" : "../"),
          seo: seo(language, playground ? copy.editorTitle : copy.siteTitle, playground ? copy.editorDescription : copy.siteDescription, page, entry),
          playgroundMessages: json(Object.fromEntries(keys.map(key => [key, message(key)]))),
        };
        const html = template
          .replace(/\{\{ui:(\w+)\}\}/g, (_, key) => message(key))
          .replace(/\{\{js:(\w+)\}\}/g, (_, key) => json(message(key)))
          .replace(/\{\{(\w+)\}\}/g, (token, key) => key === "version" ? version : pieces[key] ?? token);
        if (/\{\{[\w:.-]+\}\}/.test(html)) throw new Error(`Unresolved placeholder in ${file} (${language.tag})`);
        mkdirSync(folder, { recursive: true });
        writeFileSync(join(folder, file), html);
        urls.push(siteUrl + (entry ? "" : language.tag + "/") + page);
      }
    }
  }
  writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`);
}
