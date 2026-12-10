import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const preferences = readFileSync(new URL("../src/preferences.js", import.meta.url), "utf8");
const languages = ["en", "ko", "zh-CN", "ja", "es", "ru"];

function defaultRoute(requested, { saved, entry = true } = {}) {
  let target;
  runInNewContext(preferences, {
    document: {
      documentElement: { dataset: {}, hasAttribute: () => entry },
      querySelectorAll: () => [...languages, "x-default"].map(hreflang => ({ hreflang })),
    },
    localStorage: { getItem: key => key === "ftl-dev-lang" ? saved : null },
    navigator: { languages: requested },
    location: {
      pathname: "/ftl-dev/playground.html", search: "?file=switch.ftl", hash: "#content",
      replace: url => { target = url; },
    },
  });
  return target;
}

test("neutral entry selects a supported locale and keeps the file query and fragment", () => {
  for (const [requested, expected] of [
    [["ja-JP"], "ja"], [["ko-KR"], "ko"], [["zh-Hans-SG"], "zh-CN"], [["es-MX"], "es"],
    [["ru-KZ"], "ru"], [["fr-FR", "es-AR"], "es"], [["ca-ES"], "es"], [["de-DE"], "en"],
  ]) {
    assert.equal(defaultRoute(requested), expected + "/playground.html?file=switch.ftl#content");
  }
});

test("manual preference wins at the neutral entry and explicit locale URLs stay put", () => {
  assert.match(defaultRoute(["ja-JP"], { saved: "ko" }), /^ko\//);
  assert.equal(defaultRoute(["ja-JP"], { saved: "ko", entry: false }), undefined);
});

test("every locale contains all page and interaction messages", () => {
  const load = lang => JSON.parse(readFileSync(new URL(`../src/locales/${lang}.json`, import.meta.url)));
  const keys = Object.keys(load("en")).sort();
  for (const lang of languages) {
    const copy = load(lang);
    assert.deepEqual(Object.keys(copy).sort(), keys, lang);
    assert.ok(Object.values(copy).every(value => typeof value === "string" && value.trim()));
  }
});
