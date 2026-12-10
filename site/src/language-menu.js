(() => {
  const picker = document.querySelector(".language-picker");
  const summary = picker.querySelector("summary");
  const items = [...picker.querySelectorAll("a")];
  function preserveLocation() {
    for (const item of items) {
      const url = new URL(item.href);
      url.search = location.search;
      url.hash = location.hash;
      item.href = url.href;
    }
  }
  picker.addEventListener("toggle", () => { if (picker.open) preserveLocation(); });
  picker.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    preserveLocation();
    try { localStorage.setItem("ftl-dev-lang", link.hreflang); } catch { /* Optional. */ }
  });
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      picker.open = false;
      summary.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      picker.open = true;
      const index = items.indexOf(document.activeElement);
      const next = event.key === "ArrowDown" ? index + 1 : index <= 0 ? items.length - 1 : index - 1;
      items[next % items.length].focus();
    }
  });
  document.addEventListener("click", event => { if (!picker.contains(event.target)) picker.open = false; });
  picker.addEventListener("focusout", event => { if (!picker.contains(event.relatedTarget)) picker.open = false; });
})();
