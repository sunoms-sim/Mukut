// Report page, opened from the chart icon in the left rail. Report names from the design. Profit & loss and Gross profit (profit-loss.js) and Custom reports (custom-reports.js) can be opened.
const REPORT_NAV = [["Standard reports", "payables"], ["Custom reports", "report"], ["AI report builder", "set-ai"]];
const REPORT_FAVORITES = ["Profit & Loss", "Gross Profit"];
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
$("rep-favorites").innerHTML = reportLinks(REPORT_FAVORITES);

// Shows the reports whose name, or group name, contains what was typed.
function drawReports() {
  const find = $("rep-search").value.trim().toLowerCase();
  const groups = REPORTS.map(([title, img, items]) => [title, img, title.toLowerCase().includes(find) ? items : items.filter((r) => r.toLowerCase().includes(find))]).filter(([, , items]) => items.length);
  if (!find) $("rep-search").placeholder = onPhone() ? `Search ${groups.reduce((n, [, , items]) => n + items.length, 0)} reports` : "Search reports";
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
  if (statementOf(name)) return goTo("Report", statementOf(name));
  if (name === "AI report builder") return goTo("Report", "ai");
  if (name === "Custom reports") return goTo("Report", "custom");
  if (name) return; // no page for this report yet
  if (currentView !== "Report" || openedReport || route()[1]) return goTo("Report");
  $("rep-search").value = "";
  drawReports();
});
$("pl-close").addEventListener("click", () => closePage());
$("page-primary").addEventListener("click", () => { if (currentView !== "Report") return; if (openedReport) printStatement(); else goTo("Report", "custom/new"); });
$("cards").addEventListener("click", (e) => { // the reports card on Overview, which Customize can draw again
  const b = e.target.closest(".card.reports button");
  if (b?.matches(".link")) goTo("Report");
  else if (b && PL_NAMES.includes(b.textContent.trim())) goTo("Report", "profit-loss");
});

// Switches between the list (#report) and the reports that open (#report/profit-loss, #report/gross-profit).
let openedReport = false;
function openReport(id) {
  if (window.markReports) markReports(); // a schedule can have changed in Scheduled tasks
  const custom = id === "custom", ai = id === "ai";
  if (!STATEMENTS[id]) reportActivity($("pl-page"), null);
  openedReport = Boolean(STATEMENTS[id]);
  $("pl-page").hidden = $("pl-actions").hidden = !openedReport;
  document.body.classList.toggle("in-report", openedReport);
  $("rep-page").hidden = openedReport || custom || ai || currentView !== "Report";
  if (openedReport) {
    $("page-title").textContent = STATEMENTS[id].title;
    $("page-action").textContent = "Print";
    document.title = `${STATEMENTS[id].title} · Mukut`;
    openStatement(id);
  }
  const mark = (b, on) => { b.classList.toggle("active", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); };
  const list = $("rep-nav").querySelector("[data-all-reports]");
  mark(list, !openedReport && !custom && !ai);
  for (const b of $("rep-favorites").querySelectorAll("[data-report]")) mark(b, openedReport && statementOf(b.dataset.report) === id);
  mark($("rep-nav").querySelector('[data-report="Custom reports"]'), custom);
  mark($("rep-nav").querySelector('[data-report="AI report builder"]'), ai);
  if (window.openAiBuilder && !ai) openAiBuilder(false);
  if (window.openCustom) openCustom(custom, route()[2]); // these load later and open themselves the first time
  if (window.openAiBuilder && ai) openAiBuilder(true);
}
{ const [page, sub] = route(); openReport(page === "#report" ? sub : ""); }
