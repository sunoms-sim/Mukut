// Home: Overview, with its Snapshot graphs and cards. Sample data from the design. open: where View details goes.
const AS_OF = "As of 13/12/2026, 12:18 PM";
const KPIS = [
  { label: "Sales this month", open: ["Apps", "sales-orders"], series: [31.5, 36.8, 34.2, 30.9, 37.4, 41.6, 39.2, 45.1, 42.9, 48.2], unit: "lakh", value: "৳ 48.2L", delta: "▲ 12.4%", trend: "up", compared: "Compared to November 2026" },
  { label: "Cash & bank", open: ["Apps", "bank-reconciliation"], series: [35.8, 38.4, 37.1, 33.9, 35.2, 36.9, 34.3, 31.6, 32.8, 32.1], unit: "lakh", value: "৳ 32.1L", delta: "▼ 3.1%", trend: "down", compared: "Compared to 9 Nov 2026" },
  { label: "Gross margin", open: ["Report", "gross-profit"], series: [28.9, 28.4, 29.6, 31.2, 30.8, 29.1, 28.7, 29.5, 30.2, 31.4], unit: "percent", value: "31.4%", delta: "▲ 1.2", trend: "up", compared: "Compared to November 2026" },
  { label: "Receivables", open: ["Apps", "invoices"], series: [20.4, 19.1, 16.2, 15.4, 16.8, 19.3, 18.7, 16.5, 17.9, 18.6], unit: "lakh", value: "৳ 18.6L", delta: "▲ 4.0%", trend: "up", compared: "Compared to November 2026" },
  // Not shown until they are turned on in Customize
  { off: true, label: "Payables", open: ["Apps", "bills"], series: [13.1, 14.6, 15.8, 14.9, 13.7, 14.2, 16.1, 16.8, 15.3, 14.9], unit: "lakh", value: "৳ 14.9L", delta: "▼ 2.6%", trend: "up", compared: "Compared to November 2026" },
  { off: true, label: "Expenses this month", open: ["Apps", "expense-claims"], series: [27.4, 28.9, 30.6, 29.8, 31.0, 33.0, 32.0, 35.0, 34.0, 35.6], unit: "lakh", value: "৳ 35.6L", delta: "▲ 4.7%", trend: "down", compared: "Compared to November 2026" },
  { off: true, label: "Inventory value", open: ["Apps", "stock-overview"], series: [168, 171, 176, 173, 169, 172, 178, 181, 179, 184], unit: "lakh", value: "৳ 1.84 Cr", delta: "▲ 2.8%", trend: "up", compared: "Compared to November 2026" },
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

// Draws what is turned on, in the chosen order. layout: { kpis, cards }, each a list of [name, on] (customize.js).
const FIRST_OVERVIEW = { kpis: KPIS.map((k) => [k.label, !k.off]), cards: CARDS.map((c) => [c.title, true]) };
function drawOverview(layout) {
  const pick = (list, all, name) => list.filter(([, on]) => on).map(([n]) => all.find((x) => x[name] === n));
  const kpis = pick(layout.kpis, KPIS, "label"), cards = pick(layout.cards, CARDS, "title");
  $("kpis").style.setProperty("--in-row", kpis.length < 5 ? Math.max(1, kpis.length) : kpis.length < 7 ? 3 : 4);
  $("kpis").innerHTML = kpis.map(kpiCard).join("");
  $("cards").classList.toggle("first-order", JSON.stringify(layout.cards) === JSON.stringify(FIRST_OVERVIEW.cards)); // phones start with Needs action
  $("cards").innerHTML = cards.map(overviewCard).join("");
  $("kpis").querySelectorAll(".spark").forEach((el, n) => readSpark(el, kpis[n]));
}

const kpiCard = (k, n) => `
  <article class="kpi">
    <div class="kpi-head"><h3>${esc(k.label)}</h3><button type="button" class="kpi-more" data-kpi="${esc(k.label)}" aria-haspopup="menu" aria-expanded="false" aria-label="More options for ${esc(k.label)}">${icon("more-vertical")}</button></div>
    <p class="kpi-value">${esc(k.value)} <span class="${k.trend}">${esc(k.delta)}</span></p>
    <div class="spark ${k.trend}" tabindex="0" role="group" aria-label="${esc(k.label)} by month. Use the left and right arrow keys to read values.">
      ${sparkline(k.series, "spark-" + n)}<i class="spark-line"></i><i class="spark-dot"></i><span class="spark-tip" role="status"></span>
    </div>
    <p class="kpi-note">${AS_OF}<br />${esc(k.compared)}</p>
  </article>`;

const row = (kind, [label, img, end]) => `
  <button type="button" class="row">
    ${icon(kind === "reports" ? "star" : img)}<span class="row-label">${esc(label)}</span>
    ${kind === "actions" ? `<span class="count">${end}</span>` : ""}
    ${kind === "recent" ? `<span class="when">${esc(end)}</span>` : icon("chevron-right")}
  </button>`;
const overviewCard = (c) => `
  <section class="card ${c.kind}">
    <div class="card-head"><h2>${esc(c.title)}</h2><button type="button" class="link"><span>${esc(c.link)}</span>${icon("arrow-right")}</button></div>
    <div class="rows">${c.rows.map((r) => row(c.kind, r)).join("")}</div>
  </section>`;

function readSpark(el, k) { // the value of the month under the pointer
  const ys = sparkY(k.series), last = MONTHS.length - 1;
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
}
drawOverview(FIRST_OVERVIEW);
