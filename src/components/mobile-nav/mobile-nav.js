// Phones: the bar at the top, the tabs at the bottom, and the menus and panels as sheets that slide up from them.
// The buttons press the same button of the Primary nav, which is there but not shown, so both work the same.
const mbTabs = document.querySelectorAll(".mb-tabs [data-mb]");
for (const b of document.querySelectorAll("[data-mb]")) b.addEventListener("click", () => {
  fromNav = true;
  railButton(b.dataset.mb).click();
});

// The open tab, the red dot on the bell and the names above the page title and in the menu. Called whenever another page or panel opens.
function drawPhoneBars() {
  const menu = menuView(), own = document.querySelector(`.mb-tabs [data-mb="${menu}"]`), tab = openOverlay === "Your profile" || !own ? "Your profile" : menu; // Settings and Integrations open from the profile
  for (const b of mbTabs) {
    const on = b.dataset.mb === tab, v = VIEWS[b.dataset.mb];
    b.classList.toggle("on", on);
    b.classList.toggle("open", on && openOverlay === "Your profile");
    if (b.dataset.mb === menu) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    if (v) b.querySelector("img").src = `assets/icons/${on ? v.activeIcon : v.icon}.svg`;
  }
  const title = { Setting: "Settings" }[menu] ?? menu, parent = window.parentPage?.(location.hash);
  $("side-title").textContent = title;
  $("mb-section").textContent = parent?.title ?? (menu === "Apps" ? APP_PAGES[shownPage]?.app ?? title : own ? title : "Profile");
  document.body.classList.toggle("mb-inside", Boolean(parent)); // a record, report or form: its ✕ goes back, so there is no menu on the title
  document.body.classList.toggle("view-home", currentView === "Home");
}

// The menu of the page, as a sheet
function shadePage(open) {
  const on = open && onPhone();
  $("mb-shade").hidden = !on;
  $("mb-menu").setAttribute("aria-expanded", on);
  if (!openOverlay) document.querySelector(".page").inert = on;
}
$("mb-menu").addEventListener("click", () => setSidebar(true));
$("mb-shade").addEventListener("click", () => setSidebar(false, false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("mb-shade").hidden && !document.querySelector("dialog[open], .side-menu")) setSidebar(false, false); });
matchMedia("(max-width: 760px)").addEventListener("change", (e) => { setSidebar(!e.matches, false); showOverlay(null); drawReports(); }); // a tablet that is turned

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
