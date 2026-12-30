// Secondary nav in Apps: every app and its pages, with a search box and the Quick Access stars.
const APPS = [
  [["Accounting", "journal", ["Chart of accounts", "Journal entries", "Bank reconciliation", "Financial statements"]], ["Expenses", "expense", ["Expense claims", "Reimbursements", "Advances", "Expense categories"]],
    ["Tax", "app-tax", ["VAT returns", "Withholding tax", "Tax rates", "Challans"]], ["Fixed assets", "rep-assets", ["Asset register", "Depreciation", "Asset transfers", "Disposals"]]],
  [["Purchase", "purchase", ["Requests for quote", "Purchase orders", "GRN", "Vendors", "Bills"]], ["Sales", "qa-sales", ["Quotations", "Sales orders", "Invoices", "Customers"]],
    ["Inventory", "qa-inventory", ["Stock overview", "Transfers", "Adjustments", "Warehouses"]], ["Manufacturing", "qa-manufacturing", ["Work orders", "Bill of materials", "Production plans", "Quality checks"]]],
  [["Employees", "set-hr", ["Directory", "Departments", "Onboarding", "Documents"]], ["Payroll", "app-payroll", ["Pay runs", "Salary structures", "Payslips", "Loans & advances"]],
    ["Attendance", "history", ["Timesheets", "Leave requests", "Shifts", "Holidays"]], ["Recruitment", "set-users", ["Job openings", "Candidates", "Interviews", "Offers"]]],
  [["Projects", "app-projects", ["All projects", "Milestones", "Project budgets", "Resources"]], ["Tasks", "app-tasks", ["My tasks", "Team board", "Recurring", "Completed"]]],
];

// Sidebar: the app of the current page is open, plus one more while browsing. Choosing a page there closes the older app.
// It is drawn once, so opening and closing can animate.
const pageSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const APP_PAGES = Object.fromEntries(APPS.flat().flatMap(([app, , pages]) => pages.map((name) => [pageSlug(name), { app, name }])));
const FIRST_PAGE = "chart-of-accounts";
const openApps = new Set();
$("app-list").innerHTML = APPS.map((apps) => `<div class="ap-group">${apps.map(([name, img, pages]) => `
  <div class="ap-app" data-app-box="${esc(name)}">
    <button type="button" class="side-item" data-app="${esc(name)}" aria-expanded="false">${sideIcon(img)}<span class="row-label">${esc(name)}</span>${icon("chevron-right")}</button>
    <button type="button" class="ap-star" data-star="${esc(name)}"></button>
    <div class="ap-pages"><div>${pages.map((p) => `<button type="button" class="side-item" data-app-page="${pageSlug(p)}"><span class="row-label">${esc(p)}</span></button>`).join("")}</div></div>
  </div>`).join("")}</div>`).join("") + '<p class="ap-none" id="app-none" role="status" hidden></p>';

// A filled star: the app is in Quick Access
function paintStars() {
  for (const button of document.querySelectorAll("[data-star]")) {
    const on = quickApps.includes(button.dataset.star), what = on ? "Remove from Quick Access" : "Add to Quick Access";
    button.innerHTML = icon(on ? "star" : "star-line");
    button.title = what;
    button.setAttribute("aria-label", `${button.dataset.star}: ${what}`);
  }
}
paintStars();

// Applies the search box and the open apps to the list. While searching, apps with a matching page open by themselves.
function updateApps() {
  const find = $("app-find").value.trim().toLowerCase();
  for (const box of document.querySelectorAll("[data-app-box]")) {
    const name = box.dataset.appBox, whole = name.toLowerCase().includes(find), pages = [...box.querySelectorAll("[data-app-page]")];
    for (const p of pages) p.hidden = !whole && !p.textContent.toLowerCase().includes(find);
    const hits = pages.some((p) => !p.hidden), open = openApps.has(name) || (!whole && hits);
    box.hidden = !hits;
    box.classList.toggle("open", open);
    box.querySelector("[data-app]").setAttribute("aria-expanded", open);
  }
  for (const group of document.querySelectorAll(".ap-group")) group.hidden = !group.querySelector("[data-app-box]:not([hidden])");
  $("app-none").hidden = Boolean(document.querySelector("[data-app-box]:not([hidden])"));
  $("app-none").textContent = $("app-none").hidden ? "" : `No app or page matches “${$("app-find").value.trim()}”.`;
}
function openOnly(app) {
  openApps.clear();
  openApps.add(app);
  updateApps();
}
$("app-find").addEventListener("input", updateApps);
$("app-list").addEventListener("click", (e) => {
  const { star, app, appPage } = e.target.closest("button")?.dataset ?? {};
  if (star) toggleQuickApp(star);
  else if (app) {
    if (!openApps.delete(app)) {
      openApps.add(app);
      if (openApps.size > 2) openApps.delete([...openApps].find((a) => a !== APP_PAGES[shownPage]?.app));
    }
    updateApps();
  } else if (appPage) {
    if (window.matchMedia("(max-width: 760px)").matches) setSidebar(false, false); // it covers the page on phones
    openOnly(APP_PAGES[appPage].app);
    goTo("Apps", appPage === FIRST_PAGE ? "" : appPage);
  }
});

// Every page shows the same sample table for now: only the title changes, after a short loading state.
let shownPage = "", loadTimer = 0;
function openAppPage(slug) {
  if (currentView !== "Apps") { shownPage = ""; clearTimeout(loadTimer); return; }
  const id = APP_PAGES[slug] ? slug : FIRST_PAGE, { app, name } = APP_PAGES[id], before = shownPage;
  $("page-title").textContent = id === "purchase-orders" ? "Purchase Order" : name; // as in the design
  document.title = `${$("page-title").textContent} · Mukut`;
  for (const p of document.querySelectorAll("[data-app-page]")) {
    const on = p.dataset.appPage === id;
    p.classList.toggle("active", on);
    if (on) p.setAttribute("aria-current", "page"); else p.removeAttribute("aria-current");
  }
  if (id === before) return;
  shownPage = id;
  openOnly(app);
  setTimeout(() => document.querySelector("[data-app-page].active").scrollIntoView({ block: "nearest" }), 300); // once the older app has folded
  orderList.reset(NEWEST);
  if (before) orderList.load();
}
