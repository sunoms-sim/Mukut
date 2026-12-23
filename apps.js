// Apps page, opened from the grid icon in the left rail: every app in the sidebar, and one sample list shared by all pages.
// Sample data from the design. Nothing is saved.
const APPS = [
  [["Accounting", "journal", ["Chart of accounts", "Journal entries", "Bank reconciliation", "Financial statements"]], ["Expenses", "expense", ["Expense claims", "Reimbursements", "Advances", "Expense categories"]],
    ["Tax", "app-tax", ["VAT returns", "Withholding tax", "Tax rates", "Challans"]], ["Fixed assets", "rep-assets", ["Asset register", "Depreciation", "Asset transfers", "Disposals"]]],
  [["Purchase", "purchase", ["Requests for quote", "Purchase orders", "Vendors", "Bills"]], ["Sales", "qa-sales", ["Quotations", "Sales orders", "Invoices", "Customers"]],
    ["Inventory", "qa-inventory", ["Stock overview", "Transfers", "Adjustments", "Warehouses"]], ["Manufacturing", "qa-manufacturing", ["Work orders", "Bill of materials", "Production plans", "Quality checks"]]],
  [["Employees", "set-hr", ["Directory", "Departments", "Onboarding", "Documents"]], ["Payroll", "app-payroll", ["Pay runs", "Salary structures", "Payslips", "Loans & advances"]],
    ["Attendance", "history", ["Timesheets", "Leave requests", "Shifts", "Holidays"]], ["Recruitment", "set-users", ["Job openings", "Candidates", "Interviews", "Offers"]]],
  [["Projects", "app-projects", ["All projects", "Milestones", "Project budgets", "Resources"]], ["Tasks", "app-tasks", ["My tasks", "Team board", "Recurring", "Completed"]]],
];
// [number, vendor, order date, delivery date, warehouse, status, received %, total in taka]
const ORDERS = [
  ["PO-2026-0452", "Padma Packaging Ltd.", "2026-11-11", "2026-11-20", "Gazipur WH", "Pending approval", 0, 158700],
  ["PO-2026-0451", "Dhaka Steel Ltd.", "2026-11-10", "2026-11-18", "Tongi Plant", "Approved", 0, 421450],
  ["PO-2026-0450", "Karnaphuli Paper Mills", "2026-11-09", "2026-11-16", "Chattogram WH", "Partially received", 40, 286000],
  ["PO-2026-0449", "Meghna Logistics", "2026-11-08", "2026-11-12", "Gazipur WH", "Late", 0, 62400],
  ["PO-2026-0448", "Bengal Plastics Ltd.", "2026-11-07", "2026-11-14", "Tongi Plant", "Draft", 0, 98250],
  ["PO-2026-0447", "Rupsha Chemicals", "2026-11-06", "2026-11-15", "Gazipur WH", "Received", 100, 312800],
  ["PO-2026-0446", "Jamuna Electricals", "2026-11-05", "2026-11-13", "Chattogram WH", "Partially received", 75, 174500],
  ["PO-2026-0445", "Padma Packaging Ltd.", "2026-11-04", "2026-11-11", "Gazipur WH", "Received", 100, 85000],
  ["PO-2026-0444", "Teesta Textiles", "2026-11-03", "2026-11-10", "Tongi Plant", "Late", 20, 205300],
  ["PO-2026-0443", "Surma Hardware", "2026-11-02", "2026-11-09", "Gazipur WH", "Received", 100, 46900],
  ["PO-2026-0442", "Dhaka Steel Ltd.", "2026-11-01", "2026-11-12", "Tongi Plant", "Partially received", 50, 564000],
  ["PO-2026-0441", "Karnaphuli Paper Mills", "2026-10-31", "2026-11-08", "Chattogram WH", "Late", 0, 132600],
  ["PO-2026-0440", "Buriganga Polymers", "2026-10-30", "2026-11-06", "Gazipur WH", "Received", 100, 248750],
  ["PO-2026-0439", "Meghna Logistics", "2026-10-29", "2026-11-04", "Tongi Plant", "Cancelled", null, 38000],
  ["PO-2026-0438", "Bengal Plastics Ltd.", "2026-10-28", "2026-11-05", "Gazipur WH", "Received", 100, 116400],
  ["PO-2026-0437", "Rupsha Chemicals", "2026-10-27", "2026-11-03", "Chattogram WH", "Received", 100, 72300],
];
let freshOrder = null; // { no, until }: a row to point out just after it was saved
const ORDER_MORE = 232, PAGE_SIZE = 16; // 248 orders in all; the design shows page 1 of 16; only its 16 orders exist
const ORDER_DOT = { "Pending approval": "#c97f0a", Approved: "#304858", "Partially received": "#2f6feb", Late: "#d93b3b", Draft: "#c9cbcd", Received: "#1f9d55", Cancelled: "#c9cbcd" };
// Column heading -> its place in an order
const ORDER_COLUMNS = [["PO no.", 0], ["Vendor", 1], ["Order date", 2], ["Delivery", 3], ["Warehouse", 4], ["Status", 5], ["Received", 6], ["Total", 7]];
const FILTERABLE = { Status: 5, Vendor: 1, Warehouse: 4 };
const orders = { filters: {}, find: "", group: "", sort: 2, up: false, picked: new Set() };

const taka = (n) => `৳ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const shortDate = (d) => {
  if (!d) return "—";
  const [y, m, day] = d.split("-"); return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`; };

// Sidebar: the app of the current page is open, plus one more while browsing. Choosing a page there closes the older app.
// It is drawn once, so opening and closing can animate.
const pageSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const APP_PAGES = Object.fromEntries(APPS.flat().flatMap(([app, , pages]) => pages.map((name) => [pageSlug(name), { app, name }])));
const FIRST_PAGE = "chart-of-accounts";
const openApps = new Set(), starred = new Set();
$("app-list").innerHTML = APPS.map((apps) => `<div class="ap-group">${apps.map(([name, img, pages]) => `
  <div class="ap-app" data-app-box="${esc(name)}">
    <button type="button" class="side-item" data-app="${esc(name)}" aria-expanded="false"><i class="ap-icon" style="--icon:url(assets/${img}.svg)"></i><span class="row-label">${esc(name)}</span>${icon("chevron-right")}</button>
    <button type="button" class="ap-star" data-star="${esc(name)}" aria-pressed="false" aria-label="Favorite ${esc(name)}">${icon("star-line")}</button>
    <div class="ap-pages"><div>${pages.map((p) => `<button type="button" class="side-item" data-app-page="${pageSlug(p)}"><span class="row-label">${esc(p)}</span></button>`).join("")}</div></div>
  </div>`).join("")}</div>`).join("") + '<p class="ap-none" id="app-none" role="status" hidden></p>';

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
  if (star) {
    const on = !starred.delete(star), button = e.target.closest("button");
    if (on) starred.add(star);
    button.setAttribute("aria-pressed", on);
    button.querySelector("img").src = `assets/${on ? "star" : "star-line"}.svg`;
  } else if (app) {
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
  resetOrders();
  if (before) showSkeleton();
}
function showSkeleton() {
  $("po-scroll").setAttribute("aria-busy", "true");
  const bar = (w) => `<i class="po-bone" style="width:${w}px"></i>`;
  $("po-rows").innerHTML = Array.from({ length: PAGE_SIZE }, (_, i) => `<tr class="po-loading" aria-hidden="true">${[16, 88, 96 + ((i * 37) % 48), 72, 72, 64 + ((i * 23) % 28), 72 + ((i * 29) % 32), 72, 76, 64].map((w) => `<td>${bar(w)}</td>`).join("")}</tr>`).join("");
  loadTimer = setTimeout(() => { drawOrders(); $("po-rows").classList.add("po-ready"); }, 700);
}

// Toolbar: real menus laid over the designed buttons
function menu(label, choices, value, attr, all) {
  return `<label class="po-drop${value ? " on" : ""}"><span>${esc(value ? `${label}: ${value}` : label)}</span>${icon("select-chevron")}<select aria-label="${label}" ${attr}><option value="">${all}</option>${choices.map((c) => `<option${c === value ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
}
function drawOrderTools() {
  $("po-filters").innerHTML = Object.entries(FILTERABLE).map(([label, at]) => menu(label, [...new Set(ORDERS.map((o) => o[at]))].sort(), orders.filters[label], `data-po-filter="${label}"`, label === "Status" ? "All statuses" : `All ${label.toLowerCase()}s`)).join("")
    + `<button type="button" class="po-add">${icon("add-filter")}Add filter</button>`
    + (Object.values(orders.filters).some(Boolean) || orders.find ? '<button type="button" class="po-add" data-po-clear>Clear</button>' : "");
  $("po-group").innerHTML = menu("Group by", Object.keys(FILTERABLE), orders.group, "data-po-group", "No grouping");
}

const narrowed = () => Boolean(orders.find.trim() || Object.values(orders.filters).some(Boolean));
const visibleOrders = () => {
  const find = orders.find.trim().toLowerCase();
  const list = ORDERS.filter((o) => Object.entries(orders.filters).every(([label, v]) => !v || o[FILTERABLE[label]] === v) && (!find || `${o[0]} ${o[1]} ${o[4]} ${o[5]}`.toLowerCase().includes(find)));
  const compare = (a, b) => (typeof a === "string" ? a.localeCompare(b) : (a ?? -1) - (b ?? -1));
  list.sort((a, b) => compare(a[orders.sort], b[orders.sort]) * (orders.up ? 1 : -1));
  if (orders.group) list.sort((a, b) => compare(a[FILTERABLE[orders.group]], b[FILTERABLE[orders.group]]));
  return narrowed() ? list : list.slice(0, PAGE_SIZE);
};
const tick = (on, label, attr) => `<input type="checkbox" class="po-tick" aria-label="${esc(label)}" ${attr}${on ? " checked" : ""} />`;

function drawOrders() {
  clearTimeout(loadTimer);
  $("po-scroll").removeAttribute("aria-busy");
  $("po-rows").classList.remove("po-ready");
  const list = visibleOrders(), all = !narrowed(), count = ORDERS.length + ORDER_MORE, picked = list.filter((o) => orders.picked.has(o[0])).length;
  $("po-head").innerHTML = `<tr><th scope="col">${tick(list.length && picked === list.length, "Select all orders", "data-po-all")}</th>${ORDER_COLUMNS.map(([name, at]) => {
    const on = at === orders.sort;
    return `<th scope="col"${on ? ` aria-sort="${orders.up ? "ascending" : "descending"}"` : ""}><button type="button" data-po-sort="${at}">${name}${on ? icon("sort-down") : ""}</button></th>`;
  }).join("")}<th scope="col">Action</th></tr>`;
  let last = null;
  $("po-rows").innerHTML = list.map((o) => {
    const [no, vendor, ordered, due, place, status, got, total] = o, name = orders.group && o[FILTERABLE[orders.group]];
    const head = name && name !== last ? `<tr class="po-band"><th scope="colgroup" colspan="10">${esc(name)} <small>${list.filter((x) => x[FILTERABLE[orders.group]] === name).length}</small></th></tr>` : "";
    last = name;
    return `${head}<tr class="${orders.picked.has(no) ? "po-picked" : ""}${freshOrder?.no === no && Date.now() < freshOrder.until ? " po-fresh" : ""}" data-po="${no}"><td>${tick(orders.picked.has(no), `Select ${no}`, "data-po-pick")}</td><th scope="row">${no}</th><td>${esc(vendor)}</td><td>${shortDate(ordered)}</td><td>${shortDate(due)}</td><td>${esc(place)}</td><td><span class="po-status" style="--dot:${ORDER_DOT[status]}">${status}</span></td><td><span class="po-got"><i style="--got:${got ?? 0}%;--bar:var(${got === 100 ? "--success" : status === "Late" ? "--error" : "--brand"})"></i>${got === null ? "—" : `${got}%`}</span></td><td>${taka(total)}</td><td><span class="po-do"><button type="button" class="po-view" aria-label="View ${no}">View</button><button type="button" class="po-dots" aria-label="More actions for ${no}">${icon("more-vertical")}</button></span></td></tr>`;
  }).join("") || '<tr class="po-none"><td colspan="10">No orders match these filters.</td></tr>';
  document.querySelector("[data-po-all]").indeterminate = picked > 0 && picked < list.length;
  $("po-count").textContent = (all ? `Showing 1–${list.length} of ${count} orders` : `Showing ${list.length} of the ${ORDERS.length} sample orders`) + (picked ? ` · ${picked} selected` : "");
  $("po-page").textContent = all ? `Page 1 of ${Math.ceil(count / PAGE_SIZE)}` : "Page 1 of 1";
  $("po-next").disabled = !all;
  $("po-next").querySelector("img").src = `assets/page-next${all ? "" : "-off"}.svg`;
}
function drawAllOrders() { drawOrderTools(); drawOrders(); }
function resetOrders() {
  Object.assign(orders, { filters: {}, find: "", group: "", sort: 2, up: false });
  orders.picked.clear();
  $("po-search").value = "";
  drawAllOrders();
  $("po-scroll").scrollTo(0, 0);
}
drawAllOrders();

$("po-bar").addEventListener("change", (e) => {
  const { poFilter } = e.target.dataset;
  if (poFilter) orders.filters[poFilter] = e.target.value;
  else if ("poGroup" in e.target.dataset) orders.group = e.target.value;
  else return;
  drawAllOrders();
  $("po-scroll").scrollTop = 0;
  $("po-bar").querySelector(poFilter ? `[data-po-filter="${poFilter}"]` : "[data-po-group]").focus({ preventScroll: true });
});
$("po-search").addEventListener("input", (e) => { orders.find = e.target.value; drawAllOrders(); $("po-scroll").scrollTop = 0; });
$("po-page-view").addEventListener("click", (e) => {
  const sort = e.target.closest("[data-po-sort]");
  if (e.target.closest("[data-po-clear]")) return resetOrders();
  if (sort) {
    const at = +sort.dataset.poSort;
    orders.up = at === orders.sort ? !orders.up : at === 1 || at === 4 || at === 5; // names start A to Z, dates and numbers highest first
    orders.sort = at;
    drawOrders();
    $("po-head").querySelector(`[data-po-sort="${at}"]`).focus({ preventScroll: true });
  }
});
$("po-page-view").addEventListener("change", (e) => {
  if (!e.target.matches(".po-tick")) return;
  const row = e.target.closest("[data-po]"), numbers = row ? [row.dataset.po] : visibleOrders().map((o) => o[0]);
  for (const no of numbers) if (e.target.checked) orders.picked.add(no); else orders.picked.delete(no);
  drawOrders();
  (row ? $("po-rows").querySelector(`[data-po="${row.dataset.po}"] .po-tick`) : $("po-head").querySelector(".po-tick")).focus({ preventScroll: true });
});

// Other places that lead here
[...document.querySelectorAll("#side-shortcuts .side-item")].find((b) => b.textContent.trim() === "Purchase orders").addEventListener("click", () => goTo("Apps", "purchase-orders"));
$("access-body").querySelector('[data-open="Purchase order"]').addEventListener("click", () => goTo("Apps", "purchase-orders"));

{ const [page, sub] = location.hash.split("/"); openAppPage(page === "#apps" ? sub : ""); }
