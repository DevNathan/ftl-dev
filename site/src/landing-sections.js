(() => {
  const route = document.querySelector(".file-route");
  const trace = route.querySelector(".trace-import");
  function followImport() {
    route.classList.remove("traced");
    void route.offsetWidth;
    route.classList.add("traced");
  }
  trace.hidden = false;
  trace.addEventListener("click", followImport);

  const range = document.querySelector("#syntax-reveal");
  const display = document.querySelector(".syntax-display");
  const plain = display.querySelector("pre").cloneNode(true);
  plain.classList.add("plain-code");
  plain.removeAttribute("tabindex");
  plain.setAttribute("aria-hidden", "true");
  display.append(plain);
  display.classList.add("with-divider");
  range.hidden = false;
  range.labels[0].hidden = false;

  let frame;
  let touched = false;
  function setCoverage(value) {
    range.value = String(value);
    display.style.setProperty("--coverage", range.value + "%");
  }
  function takeControl() {
    touched = true;
    cancelAnimationFrame(frame);
  }
  range.addEventListener("focus", takeControl);
  range.addEventListener("pointerdown", takeControl);
  range.addEventListener("input", () => {
    takeControl();
    setCoverage(range.value);
  });
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  function sweep() {
    if (touched || !motion.matches) return;
    const start = performance.now();
    function step(now) {
      if (!motion.matches) { setCoverage(62); return; }
      const progress = Math.min((now - start) / 1150, 1);
      setCoverage(Math.round(62 * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target === display) sweep();
        else if (!route.classList.contains("traced")) followImport();
      }
    }, { threshold: .4 });
    observer.observe(route);
    observer.observe(display);
  }
})();
