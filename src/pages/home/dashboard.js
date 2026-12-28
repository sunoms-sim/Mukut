// Dashboard page (#dashboard), opened from the Home menu. Sample figures from the design, in lakh taka unless a chart says otherwise.
const DASH_COLOURS = { blue: "#257de0", orange: "#f47230", green: "#00b894", yellow: "#f2a600", pink: "#ee7fac", grey: "#7b7f83" };
const DASH_H = 212; // height of every drawing
const YEAR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const dashPen = document.createElement("canvas").getContext("2d");
const dashWidth = (text) => { dashPen.font = "500 12px Lato, sans-serif"; return dashPen.measureText(text).width; };
const dashText = (x, y, text, { at = "middle", tone = "", size = "" } = {}) => `<text x="${x}" y="${y}" text-anchor="${at}" class="${tone} ${size}">${esc(text)}</text>`;
const dashTip = (title, ...rows) => `data-tip="${esc([title, ...rows].join("|"))}"`;
// A see-through box with a solid edge: top for columns, right for bars
const dashBox = (x, y, w, h, colour, tip, edge = "top", { fill = .8, line = 2 } = {}) => `<g class="dash-mark" ${tip}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colour}" fill-opacity="${fill}"/><rect ${edge === "top" ? `x="${x}" y="${y}" width="${w}" height="${Math.min(line, h)}"` : `x="${x + w - Math.min(line, w)}" y="${y}" width="${Math.min(line, w)}" height="${h}"`} fill="${colour}"/></g>`;
const dashGrid = (x0, x1, ticks, y, unit = "L") => ticks.map((t) => `<rect x="${x0}" y="${Math.round(y(t))}" width="${x1 - x0}" height="1" fill="#e8eaed"/>${dashText(x0 - 9, y(t) + 4, t ? t + unit : "0", { at: "end" })}`).join("");
// Names under columns. When they don't fit side by side, every other one moves a line down.
const dashNames = (names, x, slot) => {
  const tight = names.some((n) => dashWidth(n) > slot - 2);
  return names.map((n, i) => dashText(x(i), tight && i % 2 ? 224 : 211, n)).join("");
};
const dashArc = (cx, cy, r, inner, from, to) => { // angles in turns, clockwise from the top
  const at = (radius, a) => `${(cx + radius * Math.sin(a * 2 * Math.PI)).toFixed(2)} ${(cy - radius * Math.cos(a * 2 * Math.PI)).toFixed(2)}`, big = to - from > .5 ? 1 : 0;
  return `M${at(r, from)}A${r} ${r} 0 ${big} 1 ${at(r, to)}L${at(inner, to)}A${inner} ${inner} 0 ${big} 0 ${at(inner, from)}Z`;
};

function drawYears({ years }, w) {
  const x0 = 37, x1 = w - 43, y = (v) => 191 - (v / 60) * 182, x = (i) => x0 + (i / 11) * (x1 - x0), step = (x1 - x0) / 11;
  const series = Object.entries(years).map(([year, { values, colour }]) => {
    const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
    return { year, values, colour, area: `<linearGradient id="dash-${year}" x1="0" y1="${y(Math.max(...values))}" x2="0" y2="191" gradientUnits="userSpaceOnUse"><stop stop-color="${colour}" stop-opacity=".16"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient><path d="${line}V191H${x0}Z" fill="url(#dash-${year})"/>`,
      line: `<path d="${line}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round"/>`,
      end: `<circle cx="${x(11)}" cy="${y(values[11])}" r="5" fill="${colour}" stroke="#fff" stroke-width="2"/>${dashText(x1 + 9, y(values[11]) + 3, year, { at: "start", tone: "strong" })}` };
  });
  const shown = step > 28 ? [0, 2, 4, 6, 8, 10, 11] : [0, 2, 4, 6, 8, 11];
  return dashGrid(x0 + 3, x1, [0, 20, 40, 60], y) + shown.map((i) => dashText(x(i), 211, YEAR[i])).join("")
    + series.map((s) => s.area + s.line).join("") + series.map((s) => s.end).join("")
    + YEAR.map((m, i) => `<g class="dash-month" ${dashTip(m, ...[...series].reverse().map((s) => `${s.year}: ৳ ${s.values[i]}L`))}><rect x="${x(i) - step / 2}" y="0" width="${step}" height="191" fill="transparent"/><rect x="${x(i) - .5}" y="9" width="1" height="182" fill="#c9cbcd"/>${series.map((s) => `<circle cx="${x(i)}" cy="${y(s.values[i])}" r="5" fill="${s.colour}" stroke="#fff" stroke-width="2"/>`).join("")}</g>`).join("");
}
function drawColumns({ data }, w) {
  const x0 = 36, x1 = w - 2, slot = (x1 - x0) / data.length, bar = slot * .45, y = (v) => 191 - (v / 150) * 170, x = (i) => x0 + slot * (i + .5);
  return dashGrid(x0, x1, [0, 50, 100, 150], y) + data.map(([name, v], i) => dashBox(x(i) - bar / 2, y(v), bar, 191 - y(v), DASH_COLOURS.blue, dashTip(name, `৳ ${v}L`)) + dashText(x(i), y(v) - 6, `${v}L`, { tone: "strong" })).join("") + dashNames(data.map(([n]) => n), x, slot);
}
function drawGroups({ data, keys }, w) {
  const x0 = 40, x1 = w - 2, slot = (x1 - x0) / data.length, bar = slot * .28, gap = slot * .045, y = (v) => 191 - (v / 60) * 170, x = (i) => x0 + slot * (i + .5);
  return dashGrid(x0, x1, [0, 20, 40, 60], y) + data.map(([month, ...pair], i) => pair.map((v, k) => dashBox(x(i) + (k ? gap / 2 : -bar - gap / 2), y(v), bar, 191 - y(v), keys[k][1], dashTip(month, `${keys[k][0]}: ৳ ${v}L`))).join("")).join("") + dashNames(data.map(([m]) => m), x, slot);
}
function drawDonut({ data, centre }, w) {
  const r = Math.min(96, w * .22), cx = r + 4, cy = 107, left = cx + r + Math.min(40, w * .09);
  let turn = 0;
  return data.map(([name, v, colour]) => `<path class="dash-mark" ${dashTip(name, `${v}%`)} d="${dashArc(cx, cy, r, r * .6, turn, turn += v / 100)}" fill="${colour}" fill-opacity=".9" stroke="#fff" stroke-width="2"/>`).join("")
    + dashText(cx, cy + (r < 62 ? 6 : 1), centre[0], { tone: "strong", size: r > 80 ? "large" : "medium" }) + (r < 62 ? "" : dashText(cx, cy + 19, centre[1]))
    + data.map(([name, v, colour], i) => `<rect x="${left}" y="${57 + i * 30}" width="10" height="10" rx="1" fill="${colour}"/>${dashText(left + 18, 66 + i * 30, name, { at: "start", tone: "mid" })}${dashText(w - 2, 66 + i * 30, `${v}%`, { at: "end", tone: "strong" })}`).join("");
}
function drawGauge({ share, note }, w) {
  const r = Math.min(150, w / 2 - 14), cx = w / 2, cy = 187;
  return `<path d="${dashArc(cx, cy, r, r * .84, -.25, .25)}" fill="#e8eaed"/><path class="dash-mark" ${dashTip("Budget used", `${share}%`)} d="${dashArc(cx, cy, r, r * .84, -.25, -.25 + share / 200)}" fill="${DASH_COLOURS.blue}" fill-opacity=".9"/>`
    + dashText(cx, 150, `${share}%`, { tone: "strong", size: "huge" }) + dashText(cx, 171, note, { tone: "mid" }) + dashText(cx - r * .92, 203, "0") + dashText(cx + r * .92, 203, "100%");
}
function drawSteps({ data }, w) {
  const x0 = 8, x1 = w - 2, slot = (x1 - x0) / data.length, bar = slot * .53, y = (v) => 191 - v * 2.255, x = (i) => x0 + slot * (i + .5);
  let level = 0;
  return `<rect x="${x0}" y="191" width="${x1 - x0}" height="1" fill="#c9cbcd"/>` + data.map(([name, v, total], i) => {
    const before = total ? 0 : level, after = total ? v : level + v, top = y(Math.max(before, after)), label = total ? v.toFixed(1) : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
    level = after;
    return dashBox(x(i) - bar / 2, top, bar, Math.abs(y(before) - y(after)), total ? DASH_COLOURS.grey : v > 0 ? DASH_COLOURS.blue : DASH_COLOURS.orange, dashTip(name, `৳ ${label}L`)) + dashText(x(i), top - 6, label, { tone: "strong" })
      + (i < data.length - 1 ? `<rect x="${x(i) + bar / 2}" y="${Math.round(y(level))}" width="${slot - bar}" height="1" fill="#c9cbcd"/>` : "");
  }).join("") + dashNames(data.map(([n]) => n), x, slot);
}
function drawBars({ data }, w) {
  const most = Math.max(...data.map(([, v]) => v));
  return data.map(([name, v], i) => {
    const wide = (v / most) * (w - 47), top = i * 43;
    return dashText(0, top + 12, name, { at: "start", tone: "mid" }) + dashBox(0, top + 21, wide, 15, DASH_COLOURS.blue, dashTip(name, `৳ ${v}L`), "right") + dashText(wide + 8, top + 33, `${v}L`, { at: "start", tone: "strong" });
  }).join("");
}
function shorten(text, room) {
  let short = text;
  while (dashWidth(short) > room && text.length > 3) short = `${(text = text.slice(0, -1)).trimEnd()}…`;
  return short;
}
function drawTiles({ data, total }, w) {
  const share = (...names) => data.filter(([n]) => names.includes(n)).reduce((sum, [, v]) => sum + v, 0), gap = 3, [first, second, third, fourth, fifth] = data.map(([n]) => n);
  const a = (w - 4 - gap) * share(first) / 100, right = w - 4 - gap - a, top = (185 - gap) * share(second) / (100 - share(first)), low = 185 - gap - top;
  const b = (right - gap) * share(third) / share(third, fourth, fifth), last = right - gap - b, c = (low - gap) * share(fourth) / share(fourth, fifth);
  const spots = [[0, 0, a, 185], [a + gap, 0, right, top], [a + gap, top + gap, b, low], [a + b + 2 * gap, top + gap, last, c], [a + b + 2 * gap, top + c + 2 * gap, last, low - gap - c]];
  return data.map(([name, v, colour], i) => {
    const [x, y, wide, high] = spots[i], short = shorten(name, wide - 16);
    return dashBox(x, y, wide, high, colour, dashTip(name, `${v}%`), "top", { fill: .2, line: 3 }) + dashText(x + 9, y + 23, short, { at: "start", tone: "strong" }) + dashText(x + 9, y + 39, `${v}%`, { at: "start", tone: "mid" });
  }).join("") + dashText(0, 208, total, { at: "start", tone: "mid" });
}
function drawAges({ data, keys }, w) {
  const x0 = 80, sums = data.map(([, ...v]) => v.reduce((a, b) => a + b, 0)), scale = (w - x0 - 40) / Math.max(...sums);
  return data.map(([name, ...values], i) => {
    let x = x0;
    return dashText(0, i * 41 + 19, name, { at: "start", tone: "mid" }) + values.map((v, k) => {
      const box = dashBox(x, i * 41 + 2, Math.max(2, v * scale - 3), 26, keys[k][1], dashTip(name, `${keys[k][0]}: ৳ ${v.toFixed(1)}L`), "right", { fill: .28 });
      x += v * scale;
      return box;
    }).join("") + dashText(x + 6, i * 41 + 19, `${sums[i].toFixed(1)}L`, { at: "start", tone: "strong" });
  }).join("");
}

const { blue, orange, green, yellow, pink, grey } = DASH_COLOURS;
// open: where View details goes
const DASHBOARD = [
  ["Category 1", [
    { title: "Revenue by month", open: ["Report", "profit-loss"], note: "As of 10/12/2026 · December is month to date", draw: drawYears, legend: [["2026", blue], ["2025", orange]],
      years: { 2025: { colour: orange, values: [30, 31, 35, 34, 37, 40, 38, 41, 40, 44, 43, 45] }, 2026: { colour: blue, values: [34, 36, 41, 39, 44, 46, 42, 46, 44, 51, 49, 38] } } },
    { title: "Revenue by branch", open: ["Apps", "invoices"], note: "As of 10/12/2026", draw: drawColumns, data: [["Dhaka HQ", 132], ["Gazipur", 78], ["Chattogram", 50], ["Narayanganj", 31], ["Sylhet", 24]] },
    { title: "Sales by channel", open: ["Apps", "sales-orders"], note: "As of 10/12/2026", draw: drawDonut, centre: ["৳ 48.2L", "this month"], data: [["Direct sales", 46, blue], ["Distributors", 28, orange], ["Online store", 16, green], ["Retail POS", 10, yellow]] },
  ]],
  ["Category 2", [
    { title: "Income and expenses by month", open: ["Report", "profit-loss"], note: "As of 10/12/2026 · *December is month to date", draw: drawGroups, legend: [["Income", blue], ["Expenses", orange]], keys: [["Income", blue], ["Expenses", orange]],
      data: [["Jul", 42, 31], ["Aug", 46, 33], ["Sep", 44, 32], ["Oct", 51, 35], ["Nov", 49, 34], ["Dec*", 31, 22]] },
    { title: "Budget used · FY to date", open: ["Apps", "financial-statements"], note: "As of 10/12/2026", draw: drawGauge, share: 72, about: "৳ 3.6 Cr of ৳ 5.0 Cr budget" },
    { title: "Cash movement · November", open: ["Apps", "bank-reconciliation"], note: "As of 30/11/2026 · ৳ lakh", draw: drawSteps, legend: [["In", blue], ["Out", orange], ["Balance", grey]],
      data: [["Opening", 28.4, true], ["Collections", 41.2], ["Suppliers", -22.6], ["Payroll", -9.8], ["Taxes", -3.1], ["Other", -1.9], ["Closing", 32.2, true]] },
  ]],
  ["Category 3", [
    { title: "Top products by revenue", open: ["Apps", "sales-orders"], note: "As of 10/12/2026", draw: drawBars, data: [["Corrugated carton 5-ply", 42], ["Kraft paper roll", 31], ["Poly bag 50 µ", 22], ["Label stickers", 15], ["Packing tape", 9]] },
    { title: "Inventory value by category", open: ["Apps", "stock-overview"], note: "As of 10/12/2026", draw: drawTiles, total: "Total ৳ 1.84 Cr", data: [["Packaging", 42, blue], ["Raw paper", 26, orange], ["Inks & chemicals", 14, green], ["Spare parts", 10, yellow], ["Other", 8, pink]] },
    { title: "Receivables by age", open: ["Apps", "invoices"], note: "As of 10/12/2026", draw: drawAges, keys: [["Current", "#84b9f3"], ["1–30 days", "#338ced"], ["31–60 days", "#1b64be"], ["60+ days", "#0e3d7e"]], keysBelow: true,
      data: [["Dhaka HQ", 5.2, 1.8, .8, .4], ["Gazipur", 2.9, 1.2, .6, .4], ["Chattogram", 2.2, .9, .5, .4], ["Sylhet", .8, .4, .2, .1]] },
  ]],
];

const dashKeys = (keys) => keys.map(([name, colour]) => `<span><i style="background:${colour}"></i>${esc(name)}</span>`).join("");
const dashCard = (c, s, i) => `<article class="dash-card"><div class="dash-head"><h3>${esc(c.title)}</h3>${c.legend ? `<div class="dash-keys">${dashKeys(c.legend)}</div>` : ""}<button type="button" class="dash-more" data-dash="${s}-${i}" aria-haspopup="menu" aria-expanded="false" aria-label="More options for ${esc(c.title)}">${icon("more-vertical")}</button></div>
    <div class="dash-plot" data-chart="${s}-${i}"></div><p>${esc(c.note)}</p></article>`;
$("dash-page").innerHTML = `<div class="po-bar"><div>${["Filter 1", "Filter 2", "Filter 3"].map((f) => `<button type="button" class="po-drop">${f}${icon("select-chevron")}</button>`).join("")}<button type="button" class="po-add">${icon("add-filter")}Add filter</button></div>
  <button type="button" class="po-cols" aria-label="Columns">${icon("columns")}</button></div>`
  + DASHBOARD.map(([name], s) => `<section class="dash-group"><h2><button type="button" aria-expanded="true" aria-controls="dash-${s}">${name}${icon("od-fold")}</button></h2>
  <div class="dash-fold" id="dash-${s}"><div class="dash-row"></div></div></section>`).join("")
  + '<p class="dash-none" id="dash-none" hidden>No charts to show. Turn them on in Customize.</p><div class="dash-tip" id="dash-tip" hidden></div>';

// Read out for screen readers instead of the drawing
const dashSummary = (c) => c.years ? Object.entries(c.years).map(([y, { values }]) => `${y}: ${values.map((v, i) => `${YEAR[i]} ${v}`).join(", ")}`).join(". ") : c.share ? `${c.share}%, ${c.about}` : c.data.map((d) => d.filter((v) => typeof v === "number" || !/^#/.test(v)).filter((v) => v !== true).join(" ")).join(", ");
// Each chart is drawn at the exact width of its card
function drawCharts() {
  for (const plot of $("dash-page").querySelectorAll(".dash-plot")) {
    const w = plot.clientWidth, [s, i] = plot.dataset.chart.split("-"), c = DASHBOARD[s][1][i];
    if (!w || +plot.dataset.w === w) continue;
    plot.dataset.w = w;
    const high = c.keysBelow ? 172 : DASH_H;
    plot.innerHTML = `<svg width="${w}" height="${high}" role="img" aria-label="${esc(`${c.title}. ${dashSummary(c)}`)}">${c.draw(c.about ? { ...c, note: c.about } : c, w)}</svg>${c.keysBelow ? `<div class="dash-keys">${dashKeys(c.keys)}</div>` : ""}`;
  }
}
// Puts in the charts that are turned on, in the chosen order. layout: one list of [title, on] for each group (customize.js).
const FIRST_DASHBOARD = DASHBOARD.map(([, charts]) => charts.map((c) => [c.title, true]));
function drawDashboard(layout) {
  const groups = [...$("dash-page").querySelectorAll(".dash-group")];
  groups.forEach((group, s) => {
    const charts = DASHBOARD[s][1], shown = layout[s].filter(([, on]) => on).map(([title]) => charts.findIndex((c) => c.title === title)), row = group.querySelector(".dash-row");
    group.hidden = !shown.length;
    row.style.setProperty("--in-row", shown.length || 1);
    row.innerHTML = shown.map((i) => dashCard(charts[i], s, i)).join("");
  });
  $("dash-none").hidden = groups.some((group) => !group.hidden);
  drawCharts();
}
drawDashboard(FIRST_DASHBOARD);
document.fonts.ready.then(() => { // names are measured, so draw again once the real font is there
  $("dash-page").querySelectorAll(".dash-plot").forEach((plot) => { delete plot.dataset.w; });
  drawCharts();
});
new ResizeObserver(drawCharts).observe($("dash-page"));

$("dash-page").addEventListener("click", (e) => {
  const button = e.target.closest("[aria-controls]");
  if (button) button.setAttribute("aria-expanded", button.getAttribute("aria-expanded") !== "true");
});

// The numbers behind whatever the pointer is on
const dashNote = $("dash-tip");
const pointChart = (e) => {
  const mark = e.target.closest("[data-tip]");
  dashNote.hidden = !mark;
  if (!mark) return;
  const [title, ...rows] = mark.dataset.tip.split("|");
  dashNote.innerHTML = `${esc(title)}${rows.map((r) => `<b>${esc(r)}</b>`).join("")}`;
  dashNote.style.left = `${Math.min(innerWidth - dashNote.offsetWidth - 8, e.clientX + 12)}px`;
  dashNote.style.top = `${Math.max(8, e.clientY - dashNote.offsetHeight - 10)}px`;
};
$("dash-page").addEventListener("pointermove", pointChart);
$("dash-page").addEventListener("pointerdown", pointChart);
$("dash-page").addEventListener("pointerleave", () => { dashNote.hidden = true; });
document.querySelector(".body").addEventListener("scroll", () => { dashNote.hidden = true; }, { passive: true });

// Overview, Dashboard and My approvals share the Home view; the address says which one is open.
const HOME_PAGES = ["", "#dashboard", "#approvals"];
function openDashboard(page) {
  const on = page === "#dashboard", at = inHome() ? -1 : Math.max(0, HOME_PAGES.indexOf(page)); // -1: a shortcut is open
  document.body.classList.toggle("in-dash", on);
  $("dash-page").hidden = !on;
  dashNote.hidden = true;
  [...$("side-home").children].forEach((item, i) => {
    item.classList.toggle("active", i === at);
    if (i === at) item.setAttribute("aria-current", "page"); else item.removeAttribute("aria-current");
  });
  if (at > 0) for (const el of [$("chat-start"), $("cards"), document.querySelector(".snapshot")]) el.hidden = true;
  if (!on) return;
  $("page-title").textContent = "Dashboard";
  document.title = "Dashboard · Mukut";
  document.querySelector(".body").scrollTop = 0;
  drawCharts();
}
[...$("side-home").children].forEach((item, i) => item.addEventListener("click", () => {
  goTo("Home", HOME_PAGES[i].slice(1));
  if (window.matchMedia("(max-width: 760px)").matches) setSidebar(false, false);
}));
openDashboard(route()[0]);
