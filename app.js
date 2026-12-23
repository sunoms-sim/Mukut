// Sample data from the design. Replace with real data when a backend exists.
const RAIL_TOP = [
  ["Search", "nav-search"], ["Quick Add", "nav-quick-add"], ["Home", "nav-home", { active: true }],
  ["SIM AI", "nav-ai"], ["Apps", "nav-apps"], ["Report", "nav-report"], ["Quick Access", "nav-quick-access"],
];
const RAIL_BOTTOM = [["Setting", "nav-settings"], ["Alerts", "nav-alerts", { badge: 2 }]];
const SIDE_HOME = [["Overview", "overview", true], ["Dashboard", "dashboard"], ["My approvals", "my-approvals"], ["My portal", "my-portal"]];
const SHORTCUTS = ["Requests for quote", "Purchase orders", "Vendors", "Sales orders", "Customers"];
const AS_OF = "As of 13/12/2026, 12:18 PM";
const KPIS = [
  { label: "Sales this month", value: "৳ 48.2L", delta: "▲ 12.4%", trend: "up", compared: "Compared to November 2026" },
  { label: "Cash & bank", value: "৳ 32.1L", delta: "▼ 3.1%", trend: "down", compared: "Compared to 9 Nov 2026" },
  { label: "Gross margin", value: "31.4%", delta: "▲ 1.2", trend: "up", compared: "Compared to November 2026" },
  { label: "Receivables", value: "৳ 18.6L", delta: "▲ 4.0%", trend: "up", compared: "Compared to November 2026" },
];
const CARDS = [
  { title: "Favorites reports", link: "All reports", kind: "reports", rows: [
    ["Profit & Loss"], ["Aged Receivables"], ["Sales by Customer"], ["Stock Valuation"], ["VAT Return"], ["Purchase Analysis by Vendor"]] },
  { title: "Needs action", link: "View all", kind: "actions", rows: [
    ["Bills to be paid", "payables", 7], ["Approvals waiting on you", "approvals", 4], ["Bank transactions to reconcile", "bank", 23],
    ["Invoices to be sent", "invoice", 5], ["Expense claims to review", "expense", 3]] },
  { title: "Recent", link: "View all", kind: "recent", rows: [
    ["PO-2026-0412 · Karim Steel Ltd", "purchase", "12 min ago"], ["INV-1187 · Rahman Traders", "invoice", "1 hr ago"],
    ["Sales by branch", "report", "Yesterday"], ["BL-0934 · Delta Cement", "payables", "Yesterday"],
    ["JV-0221 · Depreciation Nov 2026", "journal", "15 Dec 2026"]] },
];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const icon = (name) => `<img src="assets/${name}.svg" alt="" />`;

const railItem = ([label, img, { active, badge } = {}]) => `
  <button type="button" class="rail-item${active ? " active" : ""}" aria-label="${esc(label)}"${active ? ' aria-current="page"' : ""}>
    ${icon(img)}${badge ? `<span class="badge">${badge}</span>` : ""}<span class="tip">${esc(label)}</span>
  </button>`;
$("rail-top").innerHTML = RAIL_TOP.map(railItem).join("");
$("rail-bottom").innerHTML = RAIL_BOTTOM.map(railItem).join("");

$("side-home").innerHTML = SIDE_HOME.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}"${active ? ' aria-current="page"' : ""}>${icon(img)}<span>${esc(label)}</span></button>`).join("");
$("side-shortcuts").innerHTML = SHORTCUTS.map((label) => `
  <button type="button" class="side-item"><span>${esc(label)}</span></button>`).join("");

$("kpis").innerHTML = KPIS.map((k) => `
  <article class="kpi">
    <div class="kpi-head"><h3>${esc(k.label)}</h3><button type="button" aria-label="More options for ${esc(k.label)}">${icon("more-vertical")}</button></div>
    <p class="kpi-value">${esc(k.value)} <span class="${k.trend}">${esc(k.delta)}</span></p>
    <div class="spark">${icon("sparkline-" + k.trend)}</div>
    <p class="kpi-note">${AS_OF}<br />${esc(k.compared)}</p>
  </article>`).join("");

const row = (kind, [label, img, end]) => `
  <button type="button" class="row">
    ${icon(kind === "reports" ? "star" : img)}<span class="row-label">${esc(label)}</span>
    ${kind === "actions" ? `<span class="count">${end}</span>` : ""}
    ${kind === "recent" ? `<span class="when">${esc(end)}</span>` : icon("chevron-right")}
  </button>`;
$("cards").innerHTML = CARDS.map((c) => `
  <section class="card ${c.kind}">
    <div class="card-head"><h2>${esc(c.title)}</h2><button type="button" class="link"><span>${esc(c.link)}</span>${icon("arrow-right")}</button></div>
    <div class="rows">${c.rows.map((r) => row(c.kind, r)).join("")}</div>
  </section>`).join("");

function setSidebar(open) {
  document.body.classList.toggle("side-closed", !open);
  $("expand").hidden = open;
  $(open ? "collapse" : "expand").focus({ preventScroll: true });
}
$("collapse").addEventListener("click", () => setSidebar(false));
$("expand").addEventListener("click", () => setSidebar(true));

$("prompt").addEventListener("input", (e) => {
  $("send").disabled = !e.target.value.trim();
  $("chat-note").textContent = "";
});
$("chat").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("prompt").value.trim()) $("chat-note").textContent = "The assistant isn't connected yet. This is a design preview.";
});

// On phones the sidebar covers the page, so start with it closed.
if (window.matchMedia("(max-width: 760px)").matches) {
  document.body.classList.add("side-closed");
  $("expand").hidden = false;
}
