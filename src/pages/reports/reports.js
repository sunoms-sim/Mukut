// Report page, opened from the chart icon in the left rail. Report names from the design. Profit & loss (profit-loss.js) and Custom reports (custom-reports.js) can be opened.
const REPORT_NAV = [["Standard reports", "payables"], ["Custom reports", "report"], ["AI report builder", "set-ai"]];
const REPORT_PINNED = ["Profit & loss · Nov 2026", "Gross profit · Nov 2026"];
const REPORT_RECENT = [
  "Profit & loss · Sep 2026", "Revenue · Nov 2026", "Cost of goods sold · Nov 2026", "Gross profit · Oct 2026", "Operating expenses · Nov 2026",
  "Operating income · Nov 2026", "Interest expense · Nov 2026", "Taxes · Nov 2026", "Net income · Nov 2026",
];
const REPORTS = [
  ["Financial statements", "snapshot", ["Profit & Loss", "Balance Sheet", "Cash Flow Statement", "Trial Balance", "General Ledger"]],
  ["Payables", "rep-payables", ["Aged Payables", "Vendor Statement", "Purchase Analysis by Vendor", "Bill Register"]],
  ["Tax", "rep-tax", ["VAT Return", "VAT Summary", "Withholding Tax", "Tax Audit Trail"]],
  ["Receivables", "rep-receivables", ["Aged Receivables", "Customer Statement", "Sales by Customer", "Invoice Register"]],
  ["Inventory", "rep-inventory", ["Stock Valuation", "Stock Movement", "Low Stock Items", "Inventory Aging"]],
  ["Fixed assets", "rep-assets", ["Asset Register", "Depreciation Schedule", "Asset Disposals"]],
];

const reportLinks = (list) => list.map((label) => `<button type="button" class="side-item" data-report="${esc(label)}"><span class="row-label">${esc(label)}</span></button>`).join("");
$("rep-nav").innerHTML = REPORT_NAV.map(([label, img], i) => `
  <button type="button" class="side-item${i ? "" : " active"}" ${i ? `data-report="${esc(label)}"` : 'data-all-reports aria-current="page"'}>${sideIcon(img)}<span class="row-label">${esc(label)}</span></button>`).join("");
$("rep-pinned").innerHTML = reportLinks(REPORT_PINNED);
$("rep-recent").innerHTML = reportLinks(REPORT_RECENT);

// Shows the reports whose name, or group name, contains what was typed.
function drawReports() {
  const find = $("rep-search").value.trim().toLowerCase();
  const groups = REPORTS.map(([title, img, items]) => [title, img, title.toLowerCase().includes(find) ? items : items.filter((r) => r.toLowerCase().includes(find))]).filter(([, , items]) => items.length);
  $("rep-count").textContent = groups.reduce((n, [, , items]) => n + items.length, 0);
  $("rep-list").innerHTML = groups.map(([title, img, items]) => `<details open><summary><i>${icon(img)}</i>${esc(title)}<small>${items.length}</small>${icon("rep-chevron")}</summary>${items.map((name) => reportRow(standardReport(name))).join("")}</details>`).join("")
    || `<p class="rep-none">No reports match “${esc($("rep-search").value.trim())}”.</p>`;
  $("rep-list").scrollTop = 0;
  markReports();
}
// Drawn the first time in report-rows.js, which has the rows
$("rep-search").addEventListener("input", drawReports);

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-report], [data-all-reports]");
  if (!el) return;
  const name = el.dataset.report;
  if (PL_NAMES.includes(name)) return goTo("Report", "profit-loss");
  if (name === "AI report builder") return goTo("Report", "ai");
  if (name === "Custom reports") return goTo("Report", "custom");
  if (name) return; // no page for this report yet
  if (openedReport || route()[1]) return goTo("Report");
  $("rep-search").value = "";
  drawReports();
});
$("page-primary").addEventListener("click", () => { if (currentView !== "Report") return; if (openedReport) printProfitLoss(); else goTo("Report", "custom/new"); });
document.querySelector(".card.reports .link").addEventListener("click", () => goTo("Report")); // "All reports" on Overview
[...document.querySelectorAll(".card.reports .row")].find((b) => PL_NAMES.includes(b.textContent.trim())).addEventListener("click", () => goTo("Report", "profit-loss"));

// Switches between the list (#report) and the Profit & loss report (#report/profit-loss).
let openedReport = false;
function openReport(id) {
  if (window.markReports) markReports(); // a schedule can have changed in Scheduled tasks
  const custom = id === "custom", ai = id === "ai";
  if (id !== "profit-loss") reportActivity($("pl-page"), null);
  openedReport = id === "profit-loss";
  $("pl-page").hidden = $("pl-actions").hidden = $("crumb").hidden = !openedReport;
  document.body.classList.toggle("in-report", openedReport);
  $("rep-page").hidden = openedReport || custom || ai || currentView !== "Report";
  if (openedReport) {
    $("page-title").textContent = PL_TITLE;
    $("page-action").textContent = "Print";
    document.title = `${PL_TITLE} · Mukut`;
    plPaper.fit();
  }
  const mark = (b, on) => { b.classList.toggle("active", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); };
  const list = $("rep-nav").querySelector("[data-all-reports]");
  mark(list, !openedReport && !custom && !ai);
  const item = [...$("side").querySelectorAll("[data-report]")].find((b) => b.dataset.report === PL_TITLE); // wherever it is: pinned, recent, or deleted
  if (item) mark(item, openedReport);
  mark($("rep-nav").querySelector('[data-report="Custom reports"]'), custom);
  mark($("rep-nav").querySelector('[data-report="AI report builder"]'), ai);
  if (window.openAiBuilder && !ai) openAiBuilder(false);
  if (window.openCustom) openCustom(custom, route()[2]); // these load later and open themselves the first time
  if (window.openAiBuilder && ai) openAiBuilder(true);
}
{ const [page, sub] = route(); openReport(page === "#report" ? sub : ""); }
