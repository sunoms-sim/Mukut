// The (i) beside a label. Its text shows on hover and with the keyboard, and stays after a click or a tap until the next one.
const infoTip = (label, text) => `<button type="button" class="info-tip" data-tip="${esc(text)}" aria-label="About ${esc(label)}" aria-describedby="in-tip">${icon("info")}</button>`;
document.body.insertAdjacentHTML("beforeend", '<div class="in-tip" id="in-tip" role="tooltip"></div>');
(() => {
  const tip = $("in-tip"), iconAt = (e) => e.target.closest?.(".info-tip");
  let of = null, kept = false, timer = 0;
  function show(button) {
    clearTimeout(timer);
    if (of !== button) kept = false;
    of = button;
    tip.textContent = button.dataset.tip;
    const r = button.getBoundingClientRect(), middle = r.left + r.width / 2, edge = 8, w = tip.offsetWidth, h = tip.offsetHeight;
    const left = Math.max(edge, Math.min(middle - w / 2, innerWidth - edge - w)), below = r.top - h - 10 < edge;
    tip.style.left = `${left}px`;
    tip.style.top = `${below ? r.bottom + 10 : r.top - h - 10}px`;
    tip.style.setProperty("--at", `${middle - left}px`); // the arrow points at the icon
    tip.classList.toggle("below", below);
    tip.classList.add("on");
  }
  function hide() {
    clearTimeout(timer);
    of = null;
    kept = false;
    tip.classList.remove("on");
  }
  document.addEventListener("pointerover", (e) => {
    const button = iconAt(e);
    if (!button || e.pointerType !== "mouse" || button === of) return;
    clearTimeout(timer);
    timer = setTimeout(() => show(button), 160);
  });
  document.addEventListener("pointerout", (e) => {
    if (!iconAt(e) || iconAt(e).contains(e.relatedTarget) || kept) return;
    clearTimeout(timer);
    timer = setTimeout(hide, 90);
  });
  document.addEventListener("focusin", (e) => { if (iconAt(e)?.matches(":focus-visible")) show(iconAt(e)); });
  document.addEventListener("focusout", (e) => { if (iconAt(e)) hide(); });
  document.addEventListener("click", (e) => {
    const button = iconAt(e);
    if (!button || (kept && of === button)) return hide();
    show(button);
    kept = true;
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  document.addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
  addEventListener("popstate", hide);
})();
