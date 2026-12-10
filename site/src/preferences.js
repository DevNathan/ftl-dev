// Only the two unqualified entry URLs negotiate a language. A shared locale URL always wins.
(() => {
  const root = document.documentElement;
  let saved;
  try {
    saved = localStorage.getItem("ftl-dev-lang");
    const theme = localStorage.getItem("ftl-dev-theme");
    if (theme === "light" || theme === "dark") root.dataset.theme = theme;
  } catch { /* Use system preferences when storage is unavailable. */ }
  if (!root.hasAttribute("data-language-entry")) return;

  const supported = [...document.querySelectorAll('link[rel="alternate"][hreflang]')]
    .map(link => link.hreflang).filter(tag => tag !== "x-default");
  const preferences = [saved, ...(navigator.languages || []), navigator.language].filter(Boolean);
  // Match the requested languages first. A regional language such as ca-ES
  // can still use the country's supported language if none of them match.
  let chosen;
  for (const preference of preferences) {
    const base = preference.toLowerCase().split("-")[0];
    chosen = supported.find(tag => tag.toLowerCase().split("-")[0] === base);
    if (chosen) break;
  }
  if (!chosen) {
    const byRegion = {
      KR: "ko", KP: "ko", JP: "ja", CN: "zh-CN", TW: "zh-CN", HK: "zh-CN", MO: "zh-CN",
      RU: "ru", ES: "es", MX: "es", AR: "es", BO: "es", CL: "es", CO: "es", CR: "es",
      CU: "es", DO: "es", EC: "es", SV: "es", GT: "es", HN: "es", NI: "es", PA: "es",
      PY: "es", PE: "es", PR: "es", UY: "es", VE: "es", GQ: "es",
      US: "en", GB: "en", AU: "en", NZ: "en", CA: "en", IE: "en",
    };
    for (const preference of preferences) {
      try { chosen = byRegion[new Intl.Locale(preference).region]; } catch { continue; }
      if (chosen) break;
    }
  }
  const page = location.pathname.endsWith("/playground.html") ? "playground.html" : "";
  location.replace((chosen || "en") + "/" + page + location.search + location.hash);
})();
