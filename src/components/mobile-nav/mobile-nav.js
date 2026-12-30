// Phones: the bar at the top, the tabs at the bottom, and the menus and panels as sheets that slide up from them.
// The buttons press the same button of the Primary nav, which is there but not shown, so both work the same.
const mbTabs = document.querySelectorAll(".mb-tabs [data-mb]");
for (const b of document.querySelectorAll("[data-mb]")) b.addEventListener("click", () => {
  fromNav = true;
  if (VIEWS[b.dataset.mb]) openSheet(b.dataset.mb); else railButton(b.dataset.mb).click();
});

// A tab opens its menu over the page you are on; the page changes once something is chosen. A second tap closes it.
// The menu marks the open page, but only after one was chosen: at first, and in the menus of the other tabs, nothing is selected.
let sheetOf = null, chosen = Boolean(location.hash);
function pageChosen() { chosen = true; }
function openSheet(label) {
  if (openOverlay) showOverlay(null);
  if (label === sheetOf) return setSidebar(false, false);
  sheetOf = label;
  const here = chosen && label === menuView();
  for (const menu of document.querySelectorAll(".side > [data-view]")) { menu.hidden = menu.dataset.view !== label; menu.scrollTop = 0; }
  $("side").setAttribute("aria-label", label);
  $("side").classList.toggle("nothing-chosen", !here);
  $("side-title").textContent = { Setting: "Settings" }[label] ?? label;
  if (label === "Apps") {
    $("app-find").value = "";
    openApps.clear();
    if (here) openApps.add(APP_PAGES[shownPage].app);
    updateApps();
    $("app-list").scrollTop = 0;
  }
  setSidebar(true, false);
  drawPhoneBars();
}

// The open tab, the red dot on the bell and the names above the page title and in the menu. Called whenever another page or panel opens.
function drawPhoneBars() {
  const hasTab = (label) => [...mbTabs].some((b) => b.dataset.mb === label), menu = menuView(), own = hasTab(menu), shown = sheetOf ?? menu;
  const tab = openOverlay === "Your profile" || !hasTab(shown) ? "Your profile" : shown; // Settings and Integrations open from the profile
  for (const b of mbTabs) {
    const on = b.dataset.mb === tab, v = VIEWS[b.dataset.mb];
    b.classList.toggle("on", on);
    b.classList.toggle("open", on && openOverlay === "Your profile");
    if (b.dataset.mb === menu) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    if (v) b.querySelector("img").src = `assets/icons/${on ? v.activeIcon : v.icon}.svg`;
  }
  const title = { Setting: "Settings" }[menu] ?? menu, parent = window.parentPage?.(location.hash);
  $("mb-section").textContent = parent?.title ?? (menu === "Apps" ? APP_PAGES[shownPage]?.app ?? title : own ? title : "Profile");
  document.body.classList.toggle("mb-inside", Boolean(parent)); // a record, report or form: its ✕ goes back, so there is no menu on the title
  showBars();
  document.body.classList.toggle("view-home", currentView === "Home");
}

// The menu of the page, as a sheet
function shadePage(open) {
  const on = open && onPhone();
  showBars();
  if (!on && sheetOf) { sheetOf = null; drawPhoneBars(); }
  $("mb-shade").hidden = !on;
  $("mb-menu").setAttribute("aria-expanded", on);
  if (!openOverlay) document.querySelector(".page").inert = on;
}
$("mb-menu").addEventListener("click", () => openSheet(menuView()));
$("mb-shade").addEventListener("click", () => setSidebar(false, false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("mb-shade").hidden && !document.querySelector("dialog[open], .side-menu")) setSidebar(false, false); });
matchMedia("(max-width: 760px)").addEventListener("change", (e) => { showOverlay(null); setSidebar(!e.matches, false); showView(currentView); $("side").classList.remove("nothing-chosen"); drawReports(); }); // a tablet that is turned

// Pull a sheet down by its top to close it
for (const head of document.querySelectorAll(".side-head, .me-head, .al-head, .qa-head, .quick-head")) {
  const sheet = head.parentElement;
  let from = null;
  const end = (e) => {
    if (from === null) return;
    const down = e.clientY - from;
    from = null;
    sheet.style.transform = sheet.style.transition = "";
    if (down > 72 && e.type === "pointerup") sheet === $("side") ? setSidebar(false, false) : closeOverlay();
  };
  head.addEventListener("pointerdown", (e) => {
    if (!onPhone() || e.target.closest("button")) return;
    from = e.clientY;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  head.addEventListener("pointermove", (e) => { if (from !== null) sheet.style.transform = `translateY(${Math.max(0, e.clientY - from)}px)`; });
  head.addEventListener("pointerup", end);
  head.addEventListener("pointercancel", end);
}

// Scrolling down hides the bars at the top and the bottom, scrolling up brings them back. Only for a finger or the wheel, not when the page scrolls by itself.
const showBars = () => document.body.classList.remove("bars-away");
let touchedAt = 0, turnedAt = 0, scrolled = { el: null, top: 0, way: 0 };
for (const type of ["touchstart", "touchmove", "wheel"]) addEventListener(type, () => { touchedAt = Date.now(); }, { passive: true, capture: true });
document.addEventListener("scroll", (e) => {
  const el = e.target;
  if (!onPhone() || !(el instanceof Element) || !el.closest(".page") || el.matches("textarea")) return;
  const room = el.scrollHeight - el.clientHeight, top = Math.max(0, Math.min(room, el.scrollTop)), by = top - scrolled.top, now = Date.now(); // an iPhone bounces past the ends
  if (el !== scrolled.el || now - turnedAt < 350) { scrolled = { el, top, way: 0 }; return; } // the page is still taking the room of the bars
  scrolled = { el, top, way: Math.sign(by) === Math.sign(scrolled.way) ? scrolled.way + by : by };
  const away = document.body.classList.contains("bars-away");
  if (away ? top > 8 && scrolled.way > -12 : scrolled.way < 12 || top < 24 || room < 200 || now - touchedAt > 2500) return;
  document.body.classList.toggle("bars-away", !away);
  turnedAt = now;
}, { passive: true, capture: true });
for (const bar of document.querySelectorAll(".mb-top, .mb-tabs")) bar.addEventListener("focusin", showBars);

// The browser's own bars go away with the first tap where a page may ask for that (Android). An iPhone only does it for a page opened from the Home Screen.
if (matchMedia("(pointer: coarse)").matches && matchMedia("(display-mode: browser)").matches) addEventListener("click", () => {
  if (onPhone()) document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
}, { once: true });

// Cards to swipe through, with a dot for each
for (const row of [$("kpis"), $("insights")]) {
  row.insertAdjacentHTML("afterend", '<div class="mb-dots" aria-hidden="true"></div>');
  const dots = row.nextElementSibling;
  const paint = () => {
    const count = row.children.length, room = row.scrollWidth - row.clientWidth, at = room > 0 ? Math.round((row.scrollLeft / room) * (count - 1)) : 0;
    if (dots.children.length !== count) dots.innerHTML = "<i></i>".repeat(count);
    [...dots.children].forEach((dot, i) => dot.classList.toggle("on", i === at));
  };
  row.addEventListener("scroll", paint, { passive: true });
  new MutationObserver(paint).observe(row, { childList: true });
  paint();
}
drawPhoneBars();
