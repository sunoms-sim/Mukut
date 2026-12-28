// The standard reports that open: Profit & loss, and Gross profit, which is its first half. Base figures from the design, in ৳ crore: [account, Q3 2026, Q2 2026, Q1 2026, budget].
// Totals, change, variance and share are worked out from these.
const PL_TITLE = "Profit & loss · Nov 2026";
const PL_NAMES = ["Profit & Loss", PL_TITLE]; // names that open this report from the list, the sidebar and Overview
const PL = {
  revenue: [["Product sales", 16.9, 15.7, 14.8, 16.5], ["Service revenue", 0.95, 0.82, 0.74, 0.9], ["Other income", 0.75, 0.67, 0.61, 0.6]],
  cost: [["Materials", 7.45, 6.98, 6.62, 7.2], ["Direct labour", 2.06, 1.92, 1.85, 2], ["Freight & logistics", 0.88, 0.8, 0.76, 0.85], ["Packaging", 0.27, 0.25, 0.23, 0.25]],
  expenses: [["Salaries & benefits", 1.86, 1.8, 1.74, 1.85], ["Rent & utilities", 0.62, 0.6, 0.6, 0.62], ["Marketing", 0.48, 0.42, 0.38, 0.4], ["Depreciation", 0.4, 0.4, 0.39, 0.4], ["IT & software", 0.14, 0.13, 0.12, 0.15], ["Admin & other", 0.24, 0.23, 0.22, 0.25]],
  finance: ["Finance cost", 0.32, 0.3, 0.29, 0.33],
  tax: ["Income tax", 1.04, 0.92, 0.81, 1.02],
};
const sumRows = (name, rows) => [name, ...[1, 2, 3, 4].map((i) => rows.reduce((n, r) => n + r[i], 0))];
const lessRow = (name, a, b) => [name, ...[1, 2, 3, 4].map((i) => a[i] - b[i])];
const plRevenue = sumRows("Total revenue", PL.revenue), plCost = sumRows("Total cost of goods sold", PL.cost), plGross = lessRow("Gross profit", plRevenue, plCost);
const plExpenses = sumRows("Total operating expenses", PL.expenses), plOperating = lessRow("Operating profit", plGross, plExpenses);
const plBeforeTax = lessRow("Profit before tax", plOperating, PL.finance), plNet = lessRow("Net profit", plBeforeTax, PL.tax);
const plLines = (rows) => rows.map((r) => ["line", r]);
const PL_ROWS = [
  ["section", ["Revenue"]], ...plLines(PL.revenue), ["total", plRevenue],
  ["section", ["Cost of goods sold"]], ...plLines(PL.cost), ["total", plCost], ["key", plGross],
  ["section", ["Operating expenses"]], ...plLines(PL.expenses), ["total", plExpenses], ["key", plOperating],
  ["line", PL.finance], ["total", plBeforeTax], ["line", PL.tax], ["net", plNet],
];
const plMargin = ["Gross margin", ...[1, 2, 3, 4].map((i) => (plGross[i] / plRevenue[i]) * 100)]; // in %
// address → { title, names (that open it from the lists, the side menu and Overview), file (for the export), rows, chart (its bars) }
const STATEMENTS = {
  "profit-loss": { title: PL_TITLE, names: PL_NAMES, file: "Profit and loss Q3 2026", rows: PL_ROWS, chart: [["Revenue", plRevenue], ["Gross profit", plGross], ["Operating profit", plOperating], ["Net profit", plNet]] },
  "gross-profit": { title: "Gross profit · Nov 2026", names: ["Gross profit · Nov 2026"], file: "Gross profit Q3 2026", chart: [["Revenue", plRevenue], ["Cost of goods sold", plCost], ["Gross profit", plGross]],
    rows: [["section", ["Revenue"]], ...plLines(PL.revenue), ["total", plRevenue], ["section", ["Cost of goods sold"]], ...plLines(PL.cost), ["total", plCost], ["net", plGross], ["margin", plMargin]] },
};
const statementOf = (name) => Object.keys(STATEMENTS).find((id) => STATEMENTS[id].names.includes(name));
let statementId = "profit-loss"; // the one that is open, or was last
// Filters: only the first choice has figures, so the others can't be picked. Compare also has Q1, because its column is in the table.
const PL_FILTERS = [
  ["Period", ["Q3 2026 (Jul – Sep)", "Q2 2026 (Apr – Jun)", "Q1 2026 (Jan – Mar)"], 1],
  ["Compare", ["Q2 2026", "Q1 2026"], 2],
  ["Branch", ["All branches", "Dhaka", "Gazipur", "Chattogram"], 1],
];
let plChart = false; // the chart above the table
let plCompare = 0; // 0 = Q2 2026, 1 = Q1 2026

const round = (n, d) => Number(n.toFixed(d)) + 0; // no "-0"
const signed = (n, text) => (n > 0 ? "+" : n < 0 ? "−" : "") + text;
function plFigures([, now, previous, prior, budget]) {
  const base = [previous, prior][plCompare];
  return { now, previous, prior, budget, change: round(((now - base) / base) * 100, 1), variance: round(now - budget, 2), share: round((now / plRevenue[1]) * 100, 1) };
}
const marginFigures = ([, now, previous, prior, budget]) => ({ now, previous, prior, budget, change: round(now - [previous, prior][plCompare], 1), variance: round(now - budget, 1) }); // the differences are in points
const plHeads = () => ["Account", "Q3 2026", "Q2 2026", "Q1 2026", "Change", "Budget", "vs Budget", "% of revenue"];

const PL_PAPER = { paper: "A4", turn: "Portrait", margins: { Top: 12, Right: 10, Bottom: 12, Left: 10 } };
const plPaper = paperView($("pl-page").firstElementChild, "Report", '<div class="pl-bar" id="pl-bar"></div>');
reportLogs["profit-loss"] = [["Yesterday", [["event", "os-check", "Fatema Begum closed the books for November", "4:35 PM"], ["note", "FB", "Fatema Begum", "4:40 PM", "Freight is a little above budget. The rest looks fine, @Mustak Hossain."]]], ["Today", [["event", "os-star", "SIM AI updated the figures", "10:42 AM"]]]];
reportLogs["gross-profit"] = [["Yesterday", [["event", "os-check", "Fatema Begum closed the books for November", "4:35 PM"]]], ["Today", [["event", "os-star", "SIM AI updated the figures", "10:42 AM"], ["note", "RU", "Rahim Uddin", "11:15 AM", "Margin is up again. Materials are still the biggest cost."]]]];

function plSheet() {
  const money = (n) => `৳ ${n.toFixed(2)} Cr`, compared = PL_FILTERS[1][1][plCompare];
  const { title, rows, chart: bars } = STATEMENTS[statementId];
  let section = ""; // the one the next lines are in, up to its total
  const line = ([kind, row]) => {
    if (kind === "section") { section = row[0]; return `<tr class="pl-section"><th scope="colgroup" colspan="8">${foldName(section, section)}</th></tr>`; }
    if (kind !== "line") section = "";
    if (kind === "margin") {
      const f = marginFigures(row), percent = (n) => `${n.toFixed(1)}%`, points = (n) => signed(n, `${Math.abs(n).toFixed(1)} pts`);
      return `<tr class="rb-group"><th scope="row">${esc(row[0])}</th><td>${percent(f.now)}</td><td>${percent(f.previous)}</td><td>${percent(f.prior)}</td><td>${points(f.change)}</td><td>${percent(f.budget)}</td><td${f.variance < 0 ? ' class="pl-minus"' : ""}>${points(f.variance)}</td><td></td></tr>`;
    }
    const f = plFigures(row);
    return `<tr class="${{ total: "rb-group", key: "rb-group pl-key", net: "rb-total" }[kind] ?? "pl-line"}"${section ? ` data-in="${esc(section)}"` : ""}><th scope="row">${esc(row[0])}</th><td>${money(f.now)}</td><td>${money(f.previous)}</td><td>${money(f.prior)}</td><td>${signed(f.change, `${Math.abs(f.change).toFixed(1)}%`)}</td><td>${money(f.budget)}</td><td${f.variance < 0 ? ' class="pl-minus"' : ""}>${signed(f.variance, `৳ ${Math.abs(f.variance).toFixed(2)}`)}</td><td>${f.share.toFixed(1)}%</td></tr>`;
  };
  const chart = plChart && paperChart("Key figures", bars.map(([name, row]) => [name, row[1], row[2 + plCompare]]), { text: money, short: money, compared: true });
  return `${paperTop()}<h1>${esc(title)}</h1><p class="rb-facts">01 Jul 2026 – 30 Sep 2026 · Accrual basis · Compared with ${compared}</p>${chart || ""}
    <table class="rb-table pl-table"><thead><tr>${plHeads().map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(line).join("")}</tbody></table>`;
}
function drawStatement() {
  $("pl-bar").innerHTML = PL_FILTERS.map(([label, choices, ready], i) => {
    const at = label === "Compare" ? plCompare : 0;
    return `<label class="pl-filter"><span>${label}:</span>${esc(choices[at])}${icon("rep-chevron")}<select aria-label="${label}" data-filter="${i}">${choices.map((c, n) => `<option${n === at ? " selected" : ""}${n >= ready ? " disabled" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
  }).join("") + `<div class="pl-basis" role="radiogroup" aria-label="Accounting basis"><button type="button" role="radio" aria-checked="true">Accrual</button><button type="button" role="radio" aria-checked="false">Cash</button></div><span class="pl-chart"><span id="pl-chart-name">Show chart</span><button type="button" class="switch" id="pl-chart" role="switch" aria-checked="${plChart}" aria-labelledby="pl-chart-name"></button></span>`;
  plPaper.show(plSheet(), PL_PAPER);
}
drawStatement();

$("pl-bar").addEventListener("change", (e) => {
  const [label] = PL_FILTERS[+e.target.dataset.filter];
  if (label === "Compare") plCompare = e.target.selectedIndex;
  drawStatement();
  $("pl-bar").querySelector(`[aria-label="${label}"]`).focus({ preventScroll: true });
});
$("pl-bar").addEventListener("click", (e) => {
  if (!e.target.closest(".pl-chart")) return;
  plChart = !plChart;
  $("pl-chart").setAttribute("aria-checked", plChart);
  plPaper.show(plSheet(), PL_PAPER);
});
function openStatement(id) { // called by openReport
  if (id !== statementId) reportActivity($("pl-page"), null);
  statementId = id;
  drawStatement();
  plPaper.fit();
}
function printStatement() {
  logReport(statementId, "printed this report");
  plPaper.show(plSheet(), PL_PAPER); // with the time of printing
  printPaper(plPaper, PL_PAPER);
}
$("pl-more").addEventListener("click", (e) => openPageMenu($("pl-more"), { export: exportReport, email: () => openMail($("pl-more"), statementId, STATEMENTS[statementId].title), activity: () => reportActivity($("pl-page"), statementId) }, e.detail === 0));

// Downloads the table as a file that opens in Excel or Google Sheets.
function exportReport() {
  const heads = plHeads().map((h) => (/^(Q\d|Budget|vs)/.test(h) ? `${h} (Tk crore)` : h === "Change" ? `Change vs ${PL_FILTERS[1][1][plCompare]} (%)` : h));
  const lines = STATEMENTS[statementId].rows.map(([kind, row]) => {
    if (kind === "section") return [row[0].toUpperCase()];
    if (kind === "margin") { const f = marginFigures(row); return [`${row[0]} (%, differences in points)`, ...[f.now, f.previous, f.prior, f.change, f.budget, f.variance].map((n) => n.toFixed(1)), ""]; }
    const f = plFigures(row);
    return [row[0], f.now.toFixed(2), f.previous.toFixed(2), f.prior.toFixed(2), f.change.toFixed(1), f.budget.toFixed(2), f.variance.toFixed(2), f.share.toFixed(1)];
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + [heads, ...lines].map((l) => l.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\r\n")], { type: "text/csv" }));
  link.download = `${STATEMENTS[statementId].file}.csv`;
  logReport(statementId, "exported this report");
  showToast("Report exported", link.download);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
