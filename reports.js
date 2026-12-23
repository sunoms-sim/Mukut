// Report page, opened from the chart icon in the left rail. Report names from the design; the reports themselves aren't built yet.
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
  <button type="button" class="side-item${i ? "" : " active"}" ${i ? `data-report="${esc(label)}"` : 'data-all-reports aria-current="page"'}>${icon(img)}<span class="row-label">${esc(label)}</span></button>`).join("");
$("rep-pinned").innerHTML = reportLinks(REPORT_PINNED);
$("rep-recent").innerHTML = reportLinks(REPORT_RECENT);

// Shows the reports whose name, or group name, contains what was typed.
function drawReports() {
  const find = $("rep-search").value.trim().toLowerCase();
  const groups = REPORTS.map(([title, img, items]) => [title, img, title.toLowerCase().includes(find) ? items : items.filter((r) => r.toLowerCase().includes(find))]).filter(([, , items]) => items.length);
  $("rep-count").textContent = groups.reduce((n, [, , items]) => n + items.length, 0);
  $("rep-list").innerHTML = groups.map(([title, img, items]) => `<details open><summary><i>${icon(img)}</i>${esc(title)}<small>${items.length}</small>${icon("rep-chevron")}</summary>${items.map((r) => `
    <button type="button" class="rep-item" data-report="${esc(r)}"><span class="row-label">${esc(r)}</span>${icon("chevron-right")}</button>`).join("")}</details>`).join("")
    || `<p class="rep-none">No reports match “${esc($("rep-search").value.trim())}”.</p>`;
  $("rep-list").scrollTop = 0;
  $("rep-note").textContent = "";
}
drawReports();
$("rep-search").addEventListener("input", drawReports);

const reportNote = (name) => { $("rep-note").textContent = `“${name}” doesn't have a page yet. This is a design preview.`; };
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-report], [data-all-reports]");
  if (!el) return;
  const name = el.dataset.report;
  if (PL_NAMES.includes(name)) return goTo("Report", "profit-loss");
  if (name && openedReport) return plNote(`“${name}” doesn't have a page yet. This is a design preview.`);
  if (name) return reportNote(name);
  if (openedReport) return goTo("Report");
  $("rep-search").value = "";
  drawReports();
});
$("page-primary").addEventListener("click", () => { if (currentView === "Report") { if (openedReport) exportReport(); else reportNote("Custom report"); } });
document.querySelector(".card.reports .link").addEventListener("click", () => goTo("Report")); // "All reports" on Overview
[...document.querySelectorAll(".card.reports .row")].find((b) => PL_NAMES.includes(b.textContent.trim())).addEventListener("click", () => goTo("Report", "profit-loss"));

// Switches between the list (#report) and the Profit & loss report (#report/profit-loss).
let openedReport = false;
function openReport(id) {
  openedReport = id === "profit-loss";
  $("pl-page").hidden = $("pl-actions").hidden = $("crumb").hidden = !openedReport;
  document.body.classList.toggle("in-report", openedReport);
  $("rep-page").hidden = openedReport || currentView !== "Report";
  if (openedReport) {
    $("page-title").textContent = PL_TITLE;
    $("page-action").textContent = "Export";
    document.title = `${PL_TITLE} · Mukut`;
    plNote("");
    $("pl-box").scrollTo(0, 0);
  }
  const mark = (b, on) => { b.classList.toggle("active", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); };
  const list = $("rep-nav").querySelector("[data-all-reports]");
  mark(list, !openedReport);
  list.querySelector("img").src = `assets/${openedReport ? "payables" : "rep-payables"}.svg`;
  mark($("rep-pinned").firstElementChild, openedReport);
}
{ const [page, sub] = location.hash.split("/"); openReport(page === "#report" ? sub : ""); }
