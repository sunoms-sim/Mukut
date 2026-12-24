// Apps page, opened from the grid icon in the left rail: every app in the sidebar, and one sample list shared by all pages.
// Sample data from the design. Changes to orders last until the page is refreshed. The table itself is in table.js.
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
// 232 older ones made from these, so there are 248 orders to page through, filter and add up
{
  const people = [...new Map(ORDERS.map((o) => [o[1], o[4]]))];
  for (let i = 0; i < 232; i++) {
    const roll = (i * 7919 + 13) % 97, [vendor, place] = people[(i * 5 + roll) % people.length], day = (back) => new Date(Date.UTC(2026, 9, 26) - back * 864e5).toISOString().slice(0, 10);
    const status = i < 30 && roll % 7 === 0 ? "Late" : i < 45 && roll % 5 === 0 ? "Partially received" : roll % 19 === 0 ? "Cancelled" : "Received";
    ORDERS.push([`PO-2026-${String(436 - i).padStart(4, "0")}`, vendor, day(i), day(i - 6 - (roll % 6)), place, status, { Late: 0, "Partially received": 20 + (roll % 4) * 20, Cancelled: null, Received: 100 }[status], 18000 + ((i * i * 37 + roll * 977 + i * 3571) % 5600) * 100]);
  }
}
const ORDER_DOT = { "Pending approval": "#c97f0a", Approved: "#304858", "Partially received": "#2f6feb", Late: "#d93b3b", Draft: "#c9cbcd", Received: "#1f9d55", Cancelled: "#c9cbcd" };
const NEWEST = { by: "Order date", up: false };

const taka = (n) => `৳ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const shortDate = (d) => { const [y, m, day] = d.split("-"); return `${day} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`; };

// Sidebar: the app of the current page is open, plus one more while browsing. Choosing a page there closes the older app.
// It is drawn once, so opening and closing can animate.
const pageSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const APP_PAGES = Object.fromEntries(APPS.flat().flatMap(([app, , pages]) => pages.map((name) => [pageSlug(name), { app, name }])));
const FIRST_PAGE = "chart-of-accounts";
const openApps = new Set();
$("app-list").innerHTML = APPS.map((apps) => `<div class="ap-group">${apps.map(([name, img, pages]) => `
  <div class="ap-app" data-app-box="${esc(name)}">
    <button type="button" class="side-item" data-app="${esc(name)}" aria-expanded="false"><i class="ap-icon" style="--icon:url(assets/${img}.svg)"></i><span class="row-label">${esc(name)}</span>${icon("chevron-right")}</button>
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

/* ---------- The list ---------- */
const orderGot = ([, , , , , status, got]) => `<span class="po-got"><i style="--got:${got ?? 0}%;--bar:var(${got === 100 ? "--success" : status === "Late" ? "--error" : "--brand"})"></i>${got === null ? "—" : `${got}%`}</span>`;
const orderList = makeTable($("po-page-view"), {
  id: "po", noun: "order", items: () => ORDERS, idOf: (o) => o[0], text: (o) => `${o[0]} ${o[1]} ${o[4]} ${o[5]}`, page: () => shownPage, sum: (o) => o[7], none: () => "No orders yet. Click Add to create one.",
  tickWidth: [39, 38], actionColumn: { w: [81, 84] }, filters: ["Status", "Vendor", "Warehouse"], groups: ["Status", "Vendor", "Warehouse"], sort: NEWEST, size: 16,
  columns: [
    column("PO no.", "text", (o) => o[0], { w: [111, 104] }),
    column("Vendor", "pick", (o) => o[1], { w: [190, 148], cls: "c-strong" }),
    column("Order date", "date", (o) => o[2], { show: (o) => shortDate(o[2]), w: [96, 94] }),
    column("Delivery", "date", (o) => o[3], { show: (o) => shortDate(o[3]), w: [126, 92] }),
    column("Warehouse", "pick", (o) => o[4], { w: [111, 110] }),
    column("Status", "pick", (o) => o[5], { show: (o) => `<span class="po-status" style="--dot:${ORDER_DOT[o[5]]}">${o[5]}</span>`, w: [139, 124] }),
    column("Received", "number", (o) => o[6], { show: orderGot, out: (o) => (o[6] === null ? "" : `${o[6]}%`), w: [111, 98] }),
    column("Total", "number", (o) => o[7], { show: (o) => taka(o[7]), w: [126, 104], cls: "c-amount" }),
  ],
  button: () => "View", open: (o) => openOrderRow(o[0]),
  more: (o) => [...(o[5] === "Pending approval" ? [["approve", "Approve"]] : []), ["edit", "Edit"], ["copy", "Duplicate"], ...(["Received", "Cancelled"].includes(o[5]) ? [] : [["cancel", "Cancel order"]]), ["delete", "Delete", "danger"]],
  act: (o, what) => (what === "edit" ? openOrderRow(o[0], true) : changeOrders([o], what)),
  bulk: (list) => [...(list.some((o) => o[5] === "Pending approval") ? [["approve", "Approve"]] : []), ["delete", "Delete", "danger"]],
  actAll: (list, what) => changeOrders(list, what),
});
// Changes one or many orders. The message can take it back.
function changeOrders(list, what) {
  const before = ORDERS.map((o) => [...o]), waiting = list.filter((o) => o[5] === "Pending approval"), one = list[0][0];
  let done = list, title;
  if (what === "approve") {
    done = waiting;
    for (const o of done) o[5] = "Approved";
    title = "approved";
  } else if (what === "cancel") {
    for (const o of done) { o[5] = "Cancelled"; o[6] = null; }
    title = "cancelled";
  } else if (what === "delete") {
    const gone = new Set(list);
    ORDERS.splice(0, ORDERS.length, ...ORDERS.filter((o) => !gone.has(o)));
    title = "deleted";
  } else { // a draft with the next number, on top of the list
    const no = `PO-2026-${String(Math.max(...ORDERS.map((o) => +o[0].slice(-4))) + 1).padStart(4, "0")}`, [, vendor, , due, place, , , total] = list[0], today = new Date().toLocaleDateString("en-CA");
    ORDERS.unshift([no, vendor, today, due > today ? due : today, place, "Draft", 0, total]);
    title = "duplicated";
  }
  orderList.draw();
  const skipped = list.length - done.length;
  showToast(done.length === 1 ? `Order ${title}` : `${plural(done.length, "order")} ${title}`, what === "copy" ? `${ORDERS[0][0]} is a draft copy of ${one}` : skipped ? `${skipped} not waiting for approval, so left as they were` : done.length === 1 ? `${done[0][0]} · ${done[0][1]}` : "Undo to put them back", ["Undo", () => { ORDERS.splice(0, ORDERS.length, ...before); orderList.draw(); }]);
}

// Other places that lead here
[...document.querySelectorAll("#side-shortcuts .side-item")].find((b) => b.textContent.trim() === "Purchase orders").addEventListener("click", () => goTo("Apps", "purchase-orders"));

{ const [page, sub] = location.hash.split("/"); openAppPage(page === "#apps" ? sub : ""); }
