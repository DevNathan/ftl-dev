// The landing page keeps real highlighted samples available before the controls load.
(() => {
  const editor = document.getElementById("code-inspector");
  const source = editor.querySelector(".scene-source");
  const sheet = source.querySelector(".source-sheet");
  const call = sheet.querySelector(".demo-call");
  const declaration = sheet.querySelector(".demo-definition");
  const docLine = sheet.querySelector(".doc-name").closest(".line");
  const card = sheet.querySelector(".inline-doc");
  const wire = sheet.querySelector(".trace-wire path");
  const errors = editor.querySelector(".scene-error");
  const badBranch = errors.querySelector(".squiggle");
  const tokens = [...errors.querySelectorAll(".line span")];
  const keyword = tokens.find(token => token.textContent === "case");
  tokens.find(token => token.textContent === "on").classList.add("mixed-branch");
  const footer = editor.querySelector(".window-footer");
  const normalLink = footer.getAttribute("href");
  const controls = [...editor.querySelectorAll("[data-scene]")];
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const animations = new Set();

  function animate(element, frames, duration) {
    if (!motion.matches || !element.animate) return;
    const effect = element.animate(frames, { duration, easing: "ease-out" });
    animations.add(effect);
    effect.onfinish = effect.oncancel = () => animations.delete(effect);
  }

  function placeOverlay(play = false) {
    const scene = editor.dataset.scene;
    if (scene !== "definition" && scene !== "docs") return;
    const origin = sheet.getBoundingClientRect();
    const from = call.getBoundingClientRect();
    if (scene === "definition") {
      const end = declaration.getBoundingClientRect();
      const x1 = from.left - origin.left + from.width / 2;
      const x2 = end.left - origin.left + end.width / 2;
      const y1 = from.bottom - origin.top + 2;
      const y2 = end.bottom - origin.top + 2;
      wire.setAttribute("d", `M ${x1} ${y1} H 18 Q 12 ${y1} 12 ${y1 - 6} V ${y2 + 6} Q 12 ${y2} 18 ${y2} H ${x2}`);
      if (play) animate(wire, [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], 600);
      return;
    }

    card.style.maxWidth = Math.max(1, source.clientWidth - 20) + "px";
    card.style.left = source.scrollLeft + 10 + "px";
    card.style.top = Math.max(0, from.top - origin.top - card.offsetHeight - 8) + "px";
    if (!play) return;
    for (const field of ["name", "type", "text"]) {
      const start = docLine.querySelector(".doc-" + field).getBoundingClientRect();
      const dest = card.querySelector(".doc-" + field);
      const end = dest.getBoundingClientRect();
      animate(dest, [
        { transform: `translate(${start.left - end.left}px, ${start.top - end.top}px)`, opacity: .55 },
        { transform: "none", opacity: 1 }
      ], 520);
    }
  }

  function setScene(scene) {
    for (const animation of animations) animation.cancel();
    editor.dataset.scene = scene;
    controls.forEach(button => button.setAttribute("aria-pressed", String(scene === button.dataset.scene)));
    errors.hidden = scene !== "error";
    card.hidden = scene !== "docs";
    wire.removeAttribute("d");
    editor.querySelector(".scene-file").textContent = errors.hidden ? "greeting.ftl" : "switch.ftl";
    footer.setAttribute("href", errors.hidden ? normalLink : normalLink.replace("file=hero.ftl", "file=switch.ftl"));
    placeOverlay(true);
  }

  function tokenButton(token, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "token-action";
    button.append(...token.childNodes);
    token.append(button);
    button.addEventListener("click", action);
    return button;
  }

  const trace = tokenButton(call, () => {
    setScene("definition");
    declaration.focus({ preventScroll: true });
  });
  declaration.tabIndex = -1;
  const docs = tokenButton(docLine, () => setScene(card.hidden ? "docs" : ""));
  const explain = tokenButton(badBranch, () => {
    animate(errors.querySelector(".error-reason"), [{ outline: "2px solid currentColor" }, { outline: "2px solid transparent" }], 650);
    animate(errors.querySelector(".mixed-branch"), [{ backgroundColor: "#7f4539" }, { backgroundColor: "transparent" }], 650);
  });
  const edit = errors.querySelector(".edit-token");
  edit.addEventListener("click", () => {
    const fixed = errors.classList.toggle("fixed");
    keyword.textContent = fixed ? "on" : "case";
    explain.disabled = fixed;
    errors.querySelector(".error-reason").hidden = fixed;
    errors.querySelector(".error-cleared").hidden = !fixed;
    edit.querySelector(".before-edit").hidden = fixed;
    edit.querySelector(".after-edit").hidden = !fixed;
    animate(keyword, [{ backgroundColor: "#739d80" }, { backgroundColor: "transparent" }], 420);
  });

  controls.forEach(button => button.addEventListener("click", () => setScene(button.dataset.scene)));
  editor.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !editor.dataset.scene) return;
    controls.find(button => button.dataset.scene === editor.dataset.scene).focus();
    setScene("");
  });
  function labelTokens() {
    const ko = document.documentElement.lang === "ko";
    trace.setAttribute("aria-label", ko ? "greet 함수 정의 따라가기" : "Trace the definition of greet");
    docs.setAttribute("aria-label", ko ? "name 매개변수 문서 펼치기" : "Open documentation for name");
    explain.setAttribute("aria-label", ko ? "분기 오류의 원인 보기" : "Show the conflicting branches");
  }
  labelTokens();
  new MutationObserver(labelTokens).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if ("ResizeObserver" in window) new ResizeObserver(() => placeOverlay()).observe(source);
  source.addEventListener("scroll", () => placeOverlay(), { passive: true });
  editor.querySelector(".scene-controls").hidden = false;
})();
