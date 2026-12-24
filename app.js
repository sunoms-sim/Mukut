// Sample data from the design. Replace with real data when a backend exists.
const RAIL_TOP = [
  ["Search", "nav-search"], ["Quick Add", "nav-quick-add"], ["Home", "nav-home", { active: true }],
  ["SIM AI", "nav-ai"], ["Apps", "nav-apps"], ["Report", "nav-report"], ["Quick Access", "nav-quick-access"],
];
const RAIL_BOTTOM = [["Setting", "nav-settings"], ["Alerts", "nav-alerts", { badge: 2 }]];
const SIDE_HOME = [["Overview", "overview", true], ["Dashboard", "dashboard"], ["My approvals", "my-approvals"]];
const SHORTCUTS = ["Requests for quote", "Purchase orders", "Vendors", "Sales orders", "Customers"];
const AS_OF = "As of 13/12/2026, 12:18 PM";
const KPIS = [
  { label: "Sales this month", series: [31.5, 36.8, 34.2, 30.9, 37.4, 41.6, 39.2, 45.1, 42.9, 48.2], unit: "lakh", value: "৳ 48.2L", delta: "▲ 12.4%", trend: "up", compared: "Compared to November 2026" },
  { label: "Cash & bank", series: [35.8, 38.4, 37.1, 33.9, 35.2, 36.9, 34.3, 31.6, 32.8, 32.1], unit: "lakh", value: "৳ 32.1L", delta: "▼ 3.1%", trend: "down", compared: "Compared to 9 Nov 2026" },
  { label: "Gross margin", series: [28.9, 28.4, 29.6, 31.2, 30.8, 29.1, 28.7, 29.5, 30.2, 31.4], unit: "percent", value: "31.4%", delta: "▲ 1.2", trend: "up", compared: "Compared to November 2026" },
  { label: "Receivables", series: [20.4, 19.1, 16.2, 15.4, 16.8, 19.3, 18.7, 16.5, 17.9, 18.6], unit: "lakh", value: "৳ 18.6L", delta: "▲ 4.0%", trend: "up", compared: "Compared to November 2026" },
];
// Months for the KPI series above. Each graph is drawn from its own series.
const MONTHS = ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => m + " 2026");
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
// Icon sizes are written out, so the page (and its skeleton) is laid out right before the pictures arrive. Icons not listed are 16 px.
const ICON_SIZES = {
  14: "add-filter ai-14 ai-avatar arrow-link en-arrow en-card finding helpful mark-read not-helpful op-minus op-plus os-check os-ok os-open os-star os-warn page-next page-next-off page-prev-off regenerate remove select-chevron",
  12: "ai-small en-lock od-info open-link select-chevron-12 sort-down",
  18: "chat-send close-18 toast-ok",
  20: "nav-ai nav-ai-active nav-alerts nav-alerts-active nav-apps nav-apps-active nav-home nav-home-default nav-quick-access nav-quick-access-active nav-quick-add nav-quick-add-active nav-report nav-report-active nav-search nav-search-active nav-settings nav-settings-active",
};
const iconSize = Object.fromEntries(Object.entries(ICON_SIZES).flatMap(([size, names]) => names.split(" ").map((name) => [name, size])));
const icon = (name) => `<img src="assets/${name}.svg" width="${iconSize[name] || 16}" height="${iconSize[name] || 16}" alt="" />`;
// An icon in the sidebar: grey, and in the brand color on hover and for the open page (styles.css)
const sideIcon = (name) => `<i class="ap-icon" style="--icon:url(assets/${name}.svg)"></i>`;

const railItem = ([label, img, { active, badge } = {}]) => `
  <button type="button" class="rail-item${active ? " active" : ""}" aria-label="${esc(label)}"${active ? ' aria-current="page"' : ""}>
    ${icon(img)}${badge ? `<span class="badge">${badge}</span>` : ""}
  </button>`;
$("rail-top").innerHTML = RAIL_TOP.map(railItem).join("");
$("rail-bottom").innerHTML = RAIL_BOTTOM.map(railItem).join("");

$("side-home").innerHTML = SIDE_HOME.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}"${active ? ' aria-current="page"' : ""}>${sideIcon(img)}<span>${esc(label)}</span></button>`).join("");
$("side-shortcuts").innerHTML = SHORTCUTS.map((label) => `
  <button type="button" class="side-item"><span>${esc(label)}</span></button>`).join("");

// How far down the graph each value sits (0 = top, 1 = bottom), leaving room for the fade below.
const sparkY = (series) => {
  const min = Math.min(...series), max = Math.max(...series);
  return series.map((v) => 0.14 + (1 - (v - min) / (max - min || 1)) * 0.5);
};
const sparkline = (series, id) => {
  const p = sparkY(series).map((y, i) => [(i / (series.length - 1)) * 300, y * 80]);
  const at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  const curve = p.slice(1).map((b, i) => { // smooth curve through every point
    const a = p[i], z = at(i - 1), c = at(i + 2), t = 1 / 6;
    return `C${[a[0] + (b[0] - z[0]) * t, a[1] + (b[1] - z[1]) * t, b[0] - (c[0] - a[0]) * t, b[1] - (c[1] - a[1]) * t, ...b].map((v) => v.toFixed(2)).join(" ")}`;
  }).join("");
  const d = `M${p[0].map((v) => v.toFixed(2)).join(" ")}${curve}`;
  return `<svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">
    <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="80" gradientUnits="userSpaceOnUse"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>
    <path d="${d}V80H0Z" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
};

$("kpis").innerHTML = KPIS.map((k, n) => `
  <article class="kpi">
    <div class="kpi-head"><h3>${esc(k.label)}</h3><button type="button" aria-label="More options for ${esc(k.label)}">${icon("more-vertical")}</button></div>
    <p class="kpi-value">${esc(k.value)} <span class="${k.trend}">${esc(k.delta)}</span></p>
    <div class="spark ${k.trend}" tabindex="0" role="group" aria-label="${esc(k.label)} by month. Use the left and right arrow keys to read values.">
      ${sparkline(k.series, "spark-" + n)}<i class="spark-line"></i><i class="spark-dot"></i><span class="spark-tip" role="status"></span>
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
  const k = KPIS[n], ys = sparkY(k.series), last = MONTHS.length - 1;
  const [line, dot, tip] = [".spark-line", ".spark-dot", ".spark-tip"].map((s) => el.querySelector(s));
  let at = last;
  const show = (i) => {
    at = Math.max(0, Math.min(last, i));
    const x = (at / last) * el.clientWidth, y = ys[at] * el.clientHeight;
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

function setSidebar(open, moveFocus = true) {
  document.body.classList.toggle("side-closed", !open);
  $("expand").hidden = open;
  if (moveFocus) $(open ? "collapse" : "expand").focus({ preventScroll: true });
}
$("collapse").addEventListener("click", () => setSidebar(false));
$("expand").addEventListener("click", () => setSidebar(true));

$("prompt").addEventListener("input", (e) => {
  $("send").disabled = !e.target.value.trim();
  $("chat-note").textContent = "";
});

// On phones the sidebar covers the page, so start with it closed.
if (window.matchMedia("(max-width: 760px)").matches) {
  document.body.classList.add("side-closed");
  $("expand").hidden = false;
}
