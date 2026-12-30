// Small dropdown menu. One is open at a time.
let sideMenu = null;
function closeSideMenu(focus) {
  if (!sideMenu) return;
  const { el, button } = sideMenu;
  sideMenu = null;
  el.remove();
  button.setAttribute("aria-expanded", "false");
  button.parentElement.classList.remove("on");
  if (focus) button.focus({ preventScroll: true });
}
// A small menu under a button. items: [action, label, class]; pick gets the chosen action. Also used by the lists in pages/sim-ai/records.js.
function popMenu(button, label, items, pick, byKey, look = "") {
  const again = sideMenu?.button === button;
  closeSideMenu();
  if (again) return;
  const el = document.createElement("div");
  el.className = `side-menu ${look}`;
  el.setAttribute("role", "menu");
  el.setAttribute("aria-label", label);
  el.innerHTML = items.map(([what, text, tone = ""]) => `<button type="button" role="menuitem" class="${tone}" data-do="${what}">${text}</button>`).join("");
  document.body.append(el);
  const r = button.getBoundingClientRect(), below = r.bottom + 4 + el.offsetHeight < innerHeight - 8;
  el.style.left = `${/cb-menu|at-start/.test(look) ? r.left : Math.max(8, r.right - el.offsetWidth)}px`; // ends where the button ends, so it stays inside; the chat box and the order's More are on the left
  el.style.top = `${below ? r.bottom + 4 : r.top - 4 - el.offsetHeight}px`;
  button.setAttribute("aria-expanded", "true");
  button.parentElement.classList.add("on");
  sideMenu = { el, button, top: r.top };
  if (byKey) el.firstElementChild.focus();
  el.addEventListener("click", (e) => {
    const what = e.target.closest("[data-do]")?.dataset.do;
    if (!what) return;
    closeSideMenu();
    pick(what);
  });
}

document.addEventListener("pointerdown", (e) => { if (sideMenu && !e.target.closest(".side-menu") && !sideMenu.button.contains(e.target)) closeSideMenu(); }, true);
document.addEventListener("keydown", (e) => {
  if (!sideMenu) return;
  const items = [...sideMenu.el.children], step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeSideMenu(true); }
  else if (e.key === "Tab") closeSideMenu(true);
  else if (step) {
    e.preventDefault();
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  }
}, true);
document.addEventListener("scroll", () => { // only when its button moves away from it
  if (sideMenu && Math.abs(sideMenu.button.getBoundingClientRect().top - sideMenu.top) > 1) closeSideMenu();
}, true);
addEventListener("resize", () => closeSideMenu());
addEventListener("popstate", () => closeSideMenu());
