// Purchase order details, opened by the View buttons in the Apps table: #apps/<page>/po-00332.
// One sample order from the design, whichever row was opened. Nothing is saved.
const ORDER_PAGE = "po-00332", ORDER_NAME = "PO 00332";
const ORDER_FIELDS = [ // one line per row on the page; a cell holds one wide field or two narrow ones
  [[["PO date", "11 Nov 2026"]], [["Expected delivery", "20 Nov 2026"]]],
  [[["Street address", "125 Market Street"]], [["City", "San Francisco"], ["Postal code", "94105"]]],
  [[["Ship to", "Main warehouse"], ["Shipping method", "Standard delivery"]], [["Currency", "USD"], ["Payment terms", "Net 30"]]],
  [[["Description", "Monthly restock of office supplies, including printer paper, notebooks, pens, folders, and toner cartridges. Deliver to the main warehouse by 20 Nov 2026, packed by item type and labeled with the purchase order number."]], [["Category", "Office supplies"]]],
];
const RECURRENCE = [
  [[["Frequency", "Monthly · 11th of every month"]], [["Next run", "11 Dec 2026"]]],
  [[["Start date", "11 Nov 2026"]], [["Ends", "After 12 orders · 11 Oct 2027"]]],
  [[["Amount per order", "৳ 4,85,000.00"]], [["Approval", "Finance Manager · over ৳ 1,00,000"]]],
];
const ORDER_TERMS = [[
  [["Terms", "This purchase order covers the monthly restock of office supplies: printer paper, notebooks, pens, folders, and toner cartridges. Deliver all items listed on the purchase order to the main warehouse by 20 Nov 2026."]],
  [["Conditions", "Pack supplies by item type so warehouse staff can sort and check the delivery on arrival. Label each package with the purchase order number so staff can match it to the correct order without opening the package."]],
]];
const OD_DOT = { done: "#1f9d55", part: "#c97f0a", wait: "#c9cbcd" };
// Tables in the tabs. A status is [text, dot colour]; a number is a paid percentage. "sorted" is the column with the arrow.
const PAYMENT_SCHEDULE = { title: "Payment schedule", kind: "schedule", sorted: "Share", heads: ["Schedule ID", "Milestone", "Share", "Due date", "Method", "Status", "Paid", "Amount"], rows: [
  ["SCH-01", "Advance payment", "20%", "11 Nov 2026", "Bank transfer", ["Paid", OD_DOT.done], 100, "৳ 97,000.00"],
  ["SCH-02", "On dispatch", "30%", "18 Nov 2026", "Cheque / bKash", ["Partially paid", OD_DOT.part], 60, "৳ 1,45,500.00"],
  ["SCH-03", "On delivery", "30%", "20 Nov 2026", "Bank transfer", ["Upcoming", OD_DOT.wait], 0, "৳ 1,45,500.00"],
  ["SCH-04", "Final — after inspection", "20%", "20 Dec 2026", "Bank transfer", ["Scheduled", OD_DOT.wait], 0, "৳ 97,000.00"],
] };
const PAYMENTS_MADE = { title: "Payments made", kind: "runs", sorted: "Date", heads: ["Payment ID", "Reference", "Date", "Method", "Paid from", "Status", "Amount"], rows: [
  ["PAY-2026-0181", "BRAC Bank · TRX 88201", "11 Nov 2026", "Bank transfer", "City Bank ••4821", ["Cleared", OD_DOT.done], "৳ 97,000.00"],
  ["PAY-2026-0194", "Cheque #004512", "15 Nov 2026", "Cheque", "City Bank ••4821", ["Cleared", OD_DOT.done], "৳ 50,000.00"],
  ["PAY-2026-0203", "bKash · 8K2J91XQ", "18 Nov 2026", "Mobile banking", "bKash Merchant", ["Cleared", OD_DOT.done], "৳ 37,300.00"],
  ["PAY-2026-0211", "Cheque #004533", "19 Nov 2026", "Cheque", "City Bank ••4821", ["Pending clearance", OD_DOT.part], "৳ 58,200.00"],
] };
const RECURRING_ORDERS = { title: "Recurring orders", kind: "runs", sorted: "Order date", heads: ["Run", "Purchase order", "Order date", "Expected delivery", "Created by", "Status", "Amount"], rows: [
  ["RUN-01", "PO-2026-0452", "11 Nov 2026", "20 Nov 2026", "Mustak Hossain", ["Draft", OD_DOT.part], "৳ 4,85,000.00"],
  ["RUN-02", "Not created yet", "11 Dec 2026", "20 Dec 2026", "Auto", ["Scheduled", OD_DOT.wait], "৳ 4,85,000.00"],
  ["RUN-03", "Not created yet", "11 Jan 2027", "20 Jan 2027", "Auto", ["Scheduled", OD_DOT.wait], "৳ 4,85,000.00"],
  ["RUN-04", "Not created yet", "11 Feb 2027", "20 Feb 2027", "Auto", ["Scheduled", OD_DOT.wait], "৳ 4,85,000.00"],
] };

const fieldRows = (rows) => rows.map((cells) => `<dl class="od-row">${cells.map((fields) => `<div>${fields.map(([label, value]) => `<div class="od-field"><dt>${esc(label)}</dt><dd${label === "Description" ? ` class="od-clamp" title="${esc(value)}"` : ""}>${esc(value)}</dd></div>`).join("")}</div>`).join("")}</dl>`).join("");
const foldButton = (title) => `<button type="button" class="od-fold" aria-expanded="true" aria-label="${title}">${icon("od-fold")}</button>`;
function orderTable({ title, kind, sorted, heads, rows }) {
  const cell = (v, i) => {
    if (i === 0) return `<th scope="row">${v}</th>`;
    if (Array.isArray(v)) return `<td><span class="po-status" style="--dot:${v[1]}">${v[0]}</span></td>`;
    if (typeof v === "number") return `<td><span class="po-got"><i style="--got:${v}%;--bar:var(--brand)"></i>${v}%</span></td>`;
    return `<td${i === 1 || i === heads.length - 1 ? ' class="od-strong"' : ""}>${esc(v)}</td>`;
  };
  return `<section class="od-box"><div class="od-bar"><h3>${title}</h3>
      <div class="od-filters"><button type="button" class="od-drop">Status${icon("select-chevron")}</button><button type="button" class="od-drop">Vendor${icon("select-chevron")}</button><button type="button" class="po-add">${icon("add-filter")}More filter</button></div>
      <button type="button" class="od-tool" aria-label="Search ${title.toLowerCase()}">${icon("search")}</button><button type="button" class="od-tool" aria-label="Columns">${icon("columns")}</button>${foldButton(title)}</div>
    <div class="od-scroll"><table class="od-table od-${kind}"><thead><tr><th scope="col"><input type="checkbox" class="po-tick" data-od-all aria-label="Select all" /></th>${heads.map((h) => `<th scope="col"${h === sorted ? ' class="od-sorted"' : ""}>${h}${h === sorted ? icon("sort-down") : ""}</th>`).join("")}<th scope="col">Action</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td><input type="checkbox" class="po-tick" aria-label="Select ${r[0]}" /></td>${r.map(cell).join("")}<td><span class="po-do"><button type="button" class="po-view" aria-label="View ${r[0]}">View</button><button type="button" class="po-dots" aria-label="More actions for ${r[0]}">${icon("more-vertical")}</button></span></td></tr>`).join("")}</tbody></table></div></section>`;
}
// The figures are the design's own; its subtotal is not the sum of the one line shown.
const orderItems = () => `<div class="od-scroll"><table class="od-items"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead>
    <tbody><tr><td><button type="button">Corrugated box, 5-ply</button></td><td>2,000 pcs</td><td>৳ 42.50</td><td>৳ 85,000.00</td></tr></tbody></table></div>
  <div class="od-totals"><p>Subtotal<b>৳ 1,38,000.00</b></p><p>VAT (15%)<b>৳ 20,700.00</b></p><p class="od-total">Total<b>৳ 1,58,700.00</b></p><small>${icon("od-info")}Needs Finance Manager approval (over ৳ 1,00,000)</small></div>`;
const ORDER_TABS = [
  ["Item details", orderItems],
  ["Payment details", () => `<div class="od-pad">${orderTable(PAYMENT_SCHEDULE)}${orderTable(PAYMENTS_MADE)}</div>`],
  ["Recurring", () => `<div class="od-pad"><section class="od-box"><div class="od-bar"><h3>Recurrence details</h3>${foldButton("Recurrence details")}</div><div class="od-recurrence">${fieldRows(RECURRENCE)}</div></section>${orderTable(RECURRING_ORDERS)}</div>`],
  ["Terms & conditions", () => `<div class="od-pad">${fieldRows(ORDER_TERMS)}</div>`],
];
function showOrderTab(at) {
  $("od-tabs").querySelectorAll("button").forEach((b, i) => { b.setAttribute("aria-selected", i === at); b.tabIndex = i === at ? 0 : -1; });
  $("od-panel").setAttribute("aria-label", ORDER_TABS[at][0]);
  $("od-panel").innerHTML = ORDER_TABS[at][1]();
}

$("od-page").innerHTML = `
  <div class="od-tools">${[["Edit", "od-edit"], ["Print", "od-print"], ["Activity", "history"], ["More", "more-vertical"]].map(([label, img]) => `<button type="button">${icon(img)}${label}</button>`).join("")}
    <span class="od-open">Open</span><span>Received : 2</span><span>Billed : 0</span></div>
  <div class="od-card" id="od-card">
    <div class="od-bar"><h2>General Information</h2>${foldButton("General Information")}</div>
    <div class="od-info"><div class="od-vendor"><span>Vendor <i>*</i></span><p><b>P</b><button type="button">Padma Packaging Ltd.</button></p></div>${fieldRows(ORDER_FIELDS)}</div>
    <div class="od-tabs" id="od-tabs" role="tablist" aria-label="Order sections">${ORDER_TABS.map(([name]) => `<button type="button" role="tab" aria-controls="od-panel">${esc(name)}</button>`).join("")}</div>
    <div id="od-panel" role="tabpanel"></div>
  </div>`;

function foldOrderBox(button, open) {
  button.setAttribute("aria-expanded", open);
  button.closest(".od-bar").nextElementSibling.hidden = !open;
}
$("od-page").addEventListener("click", (e) => {
  const tab = e.target.closest("[role=tab]"), bar = e.target.closest(".od-bar"), button = e.target.closest("button");
  if (tab) return showOrderTab([...$("od-tabs").children].indexOf(tab));
  if (!bar || (button && !button.matches(".od-fold"))) return; // the whole bar folds its box, except its own buttons
  const fold = bar.querySelector(".od-fold");
  foldOrderBox(fold, fold.getAttribute("aria-expanded") !== "true");
});
$("od-tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], tabs = [...$("od-tabs").children];
  if (!step) return;
  const at = (tabs.indexOf(e.target) + step + tabs.length) % tabs.length;
  showOrderTab(at);
  tabs[at].focus();
});
$("od-page").addEventListener("change", (e) => {
  const [all, ...ticks] = e.target.closest("table").querySelectorAll(".po-tick");
  if (e.target === all) ticks.forEach((t) => { t.checked = all.checked; });
  const on = ticks.filter((t) => t.checked).length;
  all.checked = on === ticks.length;
  all.indeterminate = on > 0 && on < ticks.length;
});

// Opens over the list, which keeps its filters, ticks and scroll position for when the order is closed.
let orderOpen = false, orderFrom = null; // orderFrom: the row that was opened and where the list was
function openOrder(id) {
  const was = orderOpen;
  orderOpen = currentView === "Apps" && id === ORDER_PAGE;
  document.body.classList.toggle("in-order", orderOpen);
  $("od-page").hidden = $("od-crumb").hidden = $("od-actions").hidden = !orderOpen;
  if (orderOpen) {
    $("od-back").textContent = $("page-title").textContent; // the page it was opened from
    $("page-title").textContent = ORDER_NAME;
    document.title = `${ORDER_NAME} · Mukut`;
    for (const el of ["po-page-view", "po-view", "po-more", "page-primary"]) $(el).hidden = true;
    if (was) return;
    foldOrderBox($("od-card").querySelector(".od-fold"), true);
    showOrderTab(0);
    $("od-card").scrollTo(0, 0);
  } else if (was && orderFrom?.page === shownPage && currentView === "Apps") {
    $("po-scroll").scrollTo(orderFrom.left, orderFrom.top);
    $("po-rows").querySelector(`[data-po="${orderFrom.no}"] .po-view`)?.focus({ preventScroll: true });
  }
  if (!orderOpen) orderFrom = null;
}
$("po-rows").addEventListener("click", (e) => {
  const row = e.target.closest("[data-po]");
  if (!row || e.target.closest("td:first-child, .po-dots")) return;
  orderFrom = { no: row.dataset.po, page: shownPage, top: $("po-scroll").scrollTop, left: $("po-scroll").scrollLeft };
  goTo("Apps", `${shownPage}/${ORDER_PAGE}`);
});
const closeOrder = () => goTo("Apps", shownPage === FIRST_PAGE ? "" : shownPage);
$("od-back").addEventListener("click", closeOrder);
$("od-close").addEventListener("click", closeOrder);

{ const [page, , id] = location.hash.split("/"); openOrder(page === "#apps" ? id : ""); }
