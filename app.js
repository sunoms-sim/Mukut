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
  { label: "Sales this month", series: [29.6, 34.1, 32.7, 37.6, 35.4, 40.7, 38.9, 44.7, 42.9, 48.2], unit: "lakh", value: "৳ 48.2L", delta: "▲ 12.4%", trend: "up", compared: "Compared to November 2026" },
  { label: "Cash & bank", series: [27.2, 28.4, 28.0, 29.3, 28.7, 30.1, 29.6, 31.2, 30.7, 32.1], unit: "lakh", value: "৳ 32.1L", delta: "▼ 3.1%", trend: "down", compared: "Compared to 9 Nov 2026" },
  { label: "Gross margin", series: [27.2, 28.2, 27.9, 29.0, 28.5, 29.7, 29.3, 30.6, 30.2, 31.4], unit: "percent", value: "31.4%", delta: "▲ 1.2", trend: "up", compared: "Compared to November 2026" },
  { label: "Receivables", series: [16.1, 16.7, 16.6, 17.2, 16.9, 17.6, 17.4, 18.1, 17.9, 18.6], unit: "lakh", value: "৳ 18.6L", delta: "▲ 4.0%", trend: "up", compared: "Compared to November 2026" },
];
// Sample monthly values for the graphs. SPARK_Y is how far down the drawn curve sits at each month (0 = top).
const MONTHS = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => m + " 2026");
const SPARK_Y = [0.6444, 0.5333, 0.5667, 0.4444, 0.5, 0.3667, 0.4111, 0.2667, 0.3111, 0.1778];
const format = (k, i) => (k.unit === "percent" ? `${k.series[i].toFixed(1)}%` : `৳ ${k.series[i].toFixed(1)}L`);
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
    <div class="spark ${k.trend}" tabindex="0" role="group" aria-label="${esc(k.label)} by month. Use the left and right arrow keys to read values.">
      ${icon("sparkline-" + k.trend)}<i class="spark-line"></i><i class="spark-dot"></i><span class="spark-tip" role="status"></span>
    </div>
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

document.querySelectorAll(".spark").forEach((el, n) => {
  const k = KPIS[n], last = MONTHS.length - 1;
  const [line, dot, tip] = [".spark-line", ".spark-dot", ".spark-tip"].map((s) => el.querySelector(s));
  let at = last;
  const show = (i) => {
    at = Math.max(0, Math.min(last, i));
    const x = (at / last) * el.clientWidth, y = SPARK_Y[at] * el.clientHeight;
    tip.innerHTML = `${MONTHS[at]} <b>${format(k, at)}</b>`;
    line.style.left = dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    tip.style.top = `${y + 10}px`;
    tip.style.left = `${Math.max(0, Math.min(el.clientWidth - tip.offsetWidth, x - tip.offsetWidth / 2))}px`;
    el.classList.add("on");
  };
  const hide = () => el.classList.remove("on");
  const track = (e) => {
    const r = el.getBoundingClientRect();
    show(Math.round(((e.clientX - r.left) / r.width) * last));
  };
  el.addEventListener("pointermove", track);
  el.addEventListener("pointerdown", track);
  el.addEventListener("pointerleave", hide);
  el.addEventListener("focus", () => el.matches(":focus-visible") && show(last));
  el.addEventListener("blur", hide);
  el.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); show(at + step); }
  });
});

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
