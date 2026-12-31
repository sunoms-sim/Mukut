// Purchase order details, opened by the View buttons in the Apps table: #apps/<page>/po-00332.
// One sample order from the design, whichever row was opened. Editing is in order-edit.js, the side panels in order-panels.js, printing in order-print.js.
const ORDER_PAGE = "po-00332", ORDER_NAME = "PO 00332";
let orderOpen = false, inEntry = false; // inEntry: the open order is one being entered (order-entry.js)
const ORDER_ADDRESS = "10 North Lake Avenue\nUS, Atlanta\nUS-GA 31772";
const VENDORS = [...new Set(ORDERS.map((o) => o[1]))].sort();
const ORDER_CHOICES = { terms: ["Due on Receipt", "Net 15", "Net 30", "Net 45", "Net 60"], category: ["Office supplies", "Packaging", "Raw materials", "Equipment", "Services"] };
const ITEMS = [ // price: this order's; last: the previous order's; buy, sell, stock, reserved and reorder: shown in the item panel
  { name: "Corrugated box, 5-ply", unit: "pcs", spec: "18×12×10 in", code: "PKG-BX-512", sku: "CODE-0001", material: "Corrugated board", onHand: 50, price: 42.5, last: 38, buy: 35, sell: 45, stock: 2500, reserved: 700, reorder: 500 },
  { name: "Packing tape, 48 mm", unit: "rolls", spec: "Clear, 100 m", code: "PKG-TP-048", sku: "CODE-0002", material: "BOPP film", onHand: 320, price: 53, last: 51, buy: 50, sell: 60, stock: 320, reserved: 120, reorder: 200 },
  { name: "Stretch film, 500 mm", unit: "rolls", spec: "23 micron, 300 m", code: "PKG-SF-500", sku: "CODE-0003", material: "LLDPE film", onHand: 85, price: 640, last: 615, buy: 610, sell: 720, stock: 85, reserved: 25, reorder: 40 },
  { name: "Shipping label, 4×6 in", unit: "pcs", spec: "Thermal, white", code: "PKG-LB-406", sku: "CODE-0004", material: "Thermal paper", onHand: 6000, price: 1.2, last: 1.15, buy: 1.1, sell: 1.6, stock: 6000, reserved: 1500, reorder: 2000 },
];
const orderFields = (o) => [ // one line per row on the page, two fields side by side
  [[["PO date", shortDate(o.date)]], [["Expected delivery", shortDate(o.delivery)]]],
  [[["Payment Terms", o.terms]], [["Category", o.category]]],
  [[["Billing Address", o.billing]], [["Delivery Address", o.shipping]]],
];
const qtyText = ({ item, qty }) => `${qty.toLocaleString("en-IN")} ${ITEMS.find((i) => i.name === item)?.unit ?? ""}`.trim().replace(/^1 rolls$/, "1 roll");
const defaultSetup = () => ({ vatOn: "total", prices: "exclusive", discountOn: "total", columns: ["no", "category", "item", "qty", "unit", "price", "tax", "disc", "amount", "desc"].map((key) => ({ key, on: ["item", "qty", "price", "amount"].includes(key) })) });
// The order as it is saved. The second line is the one on the design's print page; with it the lines add up to the subtotal.
let order = { vendor: "Padma Packaging Ltd.", date: "2026-11-11", delivery: "2026-11-20", terms: "Due on Receipt", category: "Office supplies", billing: ORDER_ADDRESS, shipping: ORDER_ADDRESS,
  lines: [{ item: "Corrugated box, 5-ply", qty: 2000, price: 42.5 }, { item: "Packing tape, 48 mm", qty: 1000, price: 53 }], discount: { value: 0, type: "%" }, vat: { value: 15, type: "%" }, setup: defaultSetup() };
const paisa = (n) => Math.round(n * 100 + 1e-6) / 100;
// Discount comes off first, then VAT is added (prices exclusive) or worked out from the price (inclusive)
function orderSum({ lines, discount, vat, setup }) {
  const amounts = lines.map((l) => l.qty * l.price), sub = paisa(amounts.reduce((n, a) => n + a, 0));
  const less = (amount, value) => Math.min(amount, discount.type === "%" ? (amount * value) / 100 : value);
  const each = lines.map((l, i) => (setup.discountOn === "line" ? less(amounts[i], l.disc || 0) : sub ? (amounts[i] / sub) * less(sub, discount.value) : 0));
  const off = paisa(each.reduce((n, a) => n + a, 0)), base = sub - off, inclusive = setup.prices === "inclusive";
  const tax = (amount, rate) => (inclusive ? amount - amount / (1 + rate / 100) : (amount * rate) / 100);
  const due = paisa(setup.vatOn === "line" ? lines.reduce((n, l, i) => n + tax(amounts[i] - each[i], l.tax || 0), 0) : vat.type === "%" ? tax(base, vat.value) : inclusive ? Math.min(base, vat.value) : vat.value);
  return { sub, discount: off, vat: due, total: paisa(base + (inclusive ? 0 : due)) };
}
const vatLabel = (o) => `VAT${o.setup.vatOn === "total" && o.vat.type === "%" ? ` (${o.vat.value}%)` : ""}${o.setup.prices === "inclusive" ? " included" : ""}`;
const RECURRENCE = [
  [[["Frequency", "Monthly · 11th of every month"]], [["Next run", "11 Dec 2026"]]],
  [[["Start date", "11 Nov 2026"]], [["Ends", "After 12 orders · 11 Oct 2027"]]],
  [[["Amount per order", "৳ 4,85,000.00"]], [["Approval", "Finance Manager · over ৳ 1,00,000"]]],
];
const ORDER_TERMS = [[
  [["Terms", "This purchase order covers the monthly restock of office supplies: printer paper, notebooks, pens, folders, and toner cartridges. Deliver all items listed on the purchase order to the main warehouse by 20 Nov 2026."]],
  [["Conditions", "Pack supplies by item type so warehouse staff can sort and check the delivery on arrival. Label each package with the purchase order number so staff can match it to the correct order without opening the package."]],
]];
const OD_DOT = { done: "#1f9d55", part: "#c97f0a", wait: "var(--edge)" };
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

const fieldRows = (rows) => rows.map((cells) => `<dl class="od-row">${cells.map((fields) => `<div>${fields.map(([label, value]) => `<div class="od-field"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</div>`).join("")}</dl>`).join("");
const foldButton = (title) => `<button type="button" class="od-fold" aria-expanded="true" aria-label="${title}">${icon("od-fold")}</button>`;
// alone: the only section of its tab, so it needs no header and no space around it; the tab already names it
function orderTable({ title, kind, sorted, heads, rows, alone }) {
  const cell = (v, i) => {
    if (i === 0) return `<th scope="row">${v}</th>`;
    if (Array.isArray(v)) return `<td><span class="po-status" style="--dot:${v[1]}">${v[0]}</span></td>`;
    if (typeof v === "number") return `<td><span class="po-got"><i style="--got:${v}%;--bar:var(--brand)"></i>${v}%</span></td>`;
    return `<td${i === 1 || i === heads.length - 1 ? ' class="od-strong"' : ""}>${esc(v)}</td>`;
  };
  const table = `<div class="od-scroll"><table class="od-table od-${kind}"><thead><tr><th scope="col"><input type="checkbox" class="po-tick" data-od-all aria-label="Select all" /></th>${heads.map((h) => `<th scope="col"${h === sorted ? ' class="od-sorted"' : ""}>${h}${h === sorted ? icon("sort-down") : ""}</th>`).join("")}<th scope="col">Action</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td><input type="checkbox" class="po-tick" aria-label="Select ${r[0]}" /></td>${r.map(cell).join("")}<td><span class="po-do"><button type="button" class="po-view" aria-label="View ${r[0]}">View</button><button type="button" class="po-dots" aria-label="More actions for ${r[0]}">${icon("more-vertical")}</button></span></td></tr>`).join("")}</tbody></table></div>`;
  return alone ? table : `<section class="od-box"><div class="od-bar"><h3>${title}</h3>
      <div class="od-filters">${["Status", "Vendor"].map((f) => `<button type="button" class="od-drop">${f}${icon("select-chevron")}</button>`).join("")}<button type="button" class="po-add">${icon("add-filter")}More filter</button></div>
      <button type="button" class="od-tool" aria-label="Search ${title.toLowerCase()}">${icon("search")}</button><button type="button" class="od-tool" aria-label="Columns">${icon("columns")}</button>${foldButton(title)}</div>${table}</section>`;
}
const orderTotals = (o) => {
  const { sub, discount, vat, total } = orderSum(o);
  return `<div class="od-totals"><p>Subtotal<b>${taka(sub)}</b></p>${discount ? `<p class="less">Discount<b>− ${taka(discount)}</b></p>` : ""}<p>${vatLabel(o)}<b>${taka(vat)}</b></p><p class="od-total">Total<b>${taka(total)}</b></p>${total > 100000 ? `<small>${icon("od-info")}Needs Finance Manager approval (over ৳ 1,00,000)</small>` : ""}</div>`;
};
const orderItems = () => (orderDraft ? editItems(orderDraft) : `<div class="od-scroll"><table class="od-items"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead>
    <tbody>${order.lines.map((l) => `<tr><td><button type="button" data-os="item" data-name="${esc(l.item)}">${esc(l.item)}</button></td><td>${qtyText(l)}</td><td>${taka(l.price)}</td><td>${taka(l.qty * l.price)}</td></tr>`).join("")}</tbody></table></div>${orderTotals(order)}`);
const ORDER_TABS = [
  ["Item details", orderItems],
  ["Payment details", () => `<div class="od-pad">${orderTable(PAYMENT_SCHEDULE)}${orderTable(PAYMENTS_MADE)}</div>`],
  ["Recurring", () => `<div class="od-pad"><section class="od-box"><div class="od-bar"><h3>Recurrence details</h3>${foldButton("Recurrence details")}</div><div class="od-recurrence">${fieldRows(RECURRENCE)}</div></section>${orderTable(RECURRING_ORDERS)}</div>`],
  ["Terms & conditions", () => `<div class="od-pad">${fieldRows(ORDER_TERMS)}</div>`],
  ["Attached", () => attachedTab()], // order-attached.js
];
let orderTab = 0;
function showOrderTab(at) {
  orderTab = at;
  $("od-tabs").querySelectorAll("button").forEach((b, i) => { b.setAttribute("aria-selected", i === at); b.tabIndex = i === at ? 0 : -1; });
  $("od-panel").setAttribute("aria-label", ORDER_TABS[at][0]);
  $("od-panel").innerHTML = (inEntry && entryTabs[ORDER_TABS[at][0]] || ORDER_TABS[at][1])();
  if ($("re-cc")) drawEmails("re-cc", orderDraft.recurring.cc); // order-recurring.js
  markPanelButtons();
}
const toolButton = (act, label, img, more = "") => `<button type="button" data-od="${act}"${more}>${icon(img)}${label}</button>`;
function drawOrderInfo() {
  $("od-info").innerHTML = inEntry ? entryInfo(orderDraft) : orderDraft ? editInfo(orderDraft) : `<div class="od-vendor"><span>Vendor <i>*</i></span><p><b>${esc(order.vendor[0])}</b><button type="button" data-os="vendor" data-name="${esc(order.vendor)}">${esc(order.vendor)}</button></p></div><div class="od-rest"><div>${fieldRows(orderFields(order))}</div></div>`;
}
function drawOrder() {
  $("od-tools").innerHTML = orderDraft ? `<button type="button" class="od-convert oe-save" data-od="save" ${keyOf("S")}>Save${keyTip("S")}</button><button type="button" class="od-convert oe-drop" data-od="discard" ${keyOf("D")}>Discard${keyTip("D")}</button>`
    : `${toolButton("edit", `Edit${keyTip("E")}`, "od-edit", ` ${keyOf("E")}`)}${toolButton("print", "Print", "od-print")}${toolButton("activity", "Activity", "history", ' data-os="activity"')}${toolButton("more", "More", "more-vertical", ' aria-haspopup="menu" aria-expanded="false"')}<span class="od-open">Open</span><span>Received : 2</span><span>Billed : 0</span>`;
  $("od-tools").hidden = inEntry;
  $("od-gear").hidden = !orderDraft;
  drawOrderInfo();
  showOrderTab(orderTab);
}

$("od-page").innerHTML = `
  <div class="od-tools" id="od-tools"></div>
  <div class="od-split" id="od-split"><div class="od-card" id="od-card">
    <div class="od-bar"><h2>General Information</h2>${foldButton("General Information")}</div>
    <div class="od-info" id="od-info"></div>
    <div class="oe-tabs"><div class="od-tabs" id="od-tabs" role="tablist" aria-label="Order sections">${ORDER_TABS.map(([name]) => `<button type="button" role="tab" aria-controls="od-panel">${esc(name)}</button>`).join("")}</div><button type="button" id="od-gear" aria-label="Item settings" hidden>${icon("oe-gear")}</button></div>
    <div id="od-panel" role="tabpanel"></div>
  </div></div>`;

function foldOrderBox(button, open) {
  button.setAttribute("aria-expanded", open);
  const box = button.closest(".od-bar").nextElementSibling;
  if (box.matches(".od-info")) box.classList.toggle("od-short", !open); // General Information still shows the vendor
  else box.hidden = !open;
}
$("od-page").addEventListener("click", (e) => {
  const tab = e.target.closest("#od-tabs [role=tab]"), bar = e.target.closest(".od-bar"), button = e.target.closest("button");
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
  if (!e.target.matches(".po-tick")) return;
  const [all, ...ticks] = e.target.closest("table").querySelectorAll(".po-tick");
  if (e.target === all) ticks.forEach((t) => { t.checked = all.checked; });
  const on = ticks.filter((t) => t.checked).length;
  all.checked = on === ticks.length;
  all.indeterminate = on > 0 && on < ticks.length;
});

// Opens over the list, which keeps its filters, ticks and scroll position for when the order is closed.
let orderAt = "", orderFrom = null; // orderAt: "po-00332", "new", or "" for the list
function openOrder(id) {
  const was = orderAt;
  orderAt = currentView === "Apps" && (id === ORDER_PAGE || id === "new") ? id : "";
  orderOpen = Boolean(orderAt);
  inEntry = orderOpen && orderAt !== ORDER_PAGE;
  document.body.classList.toggle("in-order", orderOpen);
  document.body.classList.toggle("in-entry", inEntry);
  $("od-page").hidden = !orderOpen;
  $("od-actions").hidden = !orderOpen || inEntry;
  $("en-actions").hidden = !inEntry;
  if (orderOpen) {
    const name = inEntry ? "Entry" : ORDER_NAME;
    $("page-title").textContent = name;
    document.title = `${name} · Mukut`;
    for (const el of ["po-page-view", "po-view", "po-more", "page-primary"]) $(el).hidden = true;
  } else if (was && orderFrom?.page === shownPage && currentView === "Apps") {
    orderList.scroll.scrollTo(orderFrom.left, orderFrom.top);
    orderList.rows.querySelector(`[data-id="${orderFrom.no}"] .po-view`)?.focus({ preventScroll: true });
  }
  if (was !== orderAt) { // start clean
    openOrderPanel(null);
    openCustomize(false);
    if ($("op").open) $("op").close();
    orderDraft = inEntry ? startEntry() : null;
    document.body.classList.toggle("edit-order", inEntry);
    foldOrderBox($("od-card").querySelector(".od-fold"), true);
    orderTab = 0;
    drawOrder();
    $("od-card").scrollTo(0, 0);
  }
  if (!orderOpen) orderFrom = null;
  syncAppAi();
}
function openOrderRow(no, edit) { // from a row of the list
  orderFrom = { no, page: shownPage, top: orderList.scroll.scrollTop, left: orderList.scroll.scrollLeft };
  goTo("Apps", `${shownPage}/${ORDER_PAGE}`);
  if (edit) editOrder(true);
}
// Send, Clone and Delete under More. The page always shows the sample order; in the list it is the row that was opened, or the first one, which has the same figures.
function orderMore(button, byKey) {
  popMenu(button, "More actions", [...(onPhone() ? [["bill", "Convert to Bill"]] : []), ["send", "Send"], ["copy", "Clone"], ["delete", "Delete", "danger"]], (what) => {
    if (what === "bill") return document.querySelector('#od-actions [data-carry="bills"]').click(); // no room for the button on phones
    const row = ORDERS.find((o) => o[0] === (orderFrom?.no ?? "PO-2026-0452")), shown = [ORDER_NAME, order.vendor, order.date, order.delivery, row?.[4] ?? "Gazipur WH", "", 0, orderSum(order).total];
    button.focus({ preventScroll: true, focusVisible: false }); // where a pop-up goes back to
    if (what === "send") sendOrder(shown, button, (to) => logActivity(["event", "os-check", `Mustak Hossain sent this order to ${to.join(", ")}`, clock()]));
    else if (what === "copy") changeOrders([shown], "copy");
    else askDelete(ORDER_NAME, `${order.vendor} · ${taka(shown[7])}`, () => { closeOrder(); changeOrders([row], "delete", [shown]); });
  }, byKey, "at-start");
}
const closeOrder = () => goTo("Apps", shownPage === FIRST_PAGE ? "" : shownPage);
$("od-close").addEventListener("click", () => closePage());
