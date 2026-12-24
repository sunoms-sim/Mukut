// My approvals (#approvals), opened from the Home menu. Sample requests from the design. Approving works, but only until the page is refreshed.
// [number, title, type, requested by, submitted, status, step, steps, amount in taka]
const REQUESTS = [
  ["PO-2026-0452", "Packaging material · Meghna Traders", "Purchase order", "Rahim Uddin", "2026-12-11", "Pending", 2, 3, 485000],
  ["BILL-2026-1187", "Raw paper · Bashundhara Paper Mills", "Bill", "Fatema Begum", "2026-12-11", "Overdue", 1, 2, 1240500],
  ["EXP-2026-0318", "Travel to Chattogram plant", "Expense claim", "Tanvir Hasan", "2026-12-10", "Pending", 1, 2, 18750],
  ["PR-2026-0096", "Inks & chemicals restock", "Requisition", "Nusrat Jahan", "2026-12-10", "Pending", 1, 3, 230000],
  ["PO-2026-0449", "Spare parts · Gazipur line 2", "Purchase order", "Kamrul Islam", "2026-12-09", "Escalated", 3, 3, 762300],
  ["PAY-2026-0074", "Vendor payment · Akij Plastics", "Payment", "Mahmudul Hasan", "2026-12-08", "Overdue", 2, 2, 915000],
  ["CN-2026-0032", "Credit note · Shwapno Retail", "Credit note", "Ayesha Siddiqua", "2026-12-08", "Pending", 1, 2, 56400],
  ["JV-2026-0540", "Month-end accrual · November", "Journal", "Rafiqul Alam", "2026-12-07", "Pending", 2, 2, 320000],
  ["PO-2026-0441", "Label stickers · Dhaka HQ", "Purchase order", "Shamima Nasrin", "2026-12-07", "Pending", 1, 3, 64800],
  ["EXP-2026-0315", "Client dinner · Gulshan", "Expense claim", "Sabbir Ahmed", "2026-12-06", "Pending", 1, 2, 12400],
  // Not in the design, so the other tabs have something to show
  ["PO-2026-0438", "Corrugated cartons · Padma Packaging", "Purchase order", "Rahim Uddin", "2026-12-05", "Approved", 3, 3, 276500],
  ["BILL-2026-1179", "Electricity · Tongi plant", "Bill", "Fatema Begum", "2026-12-04", "Approved", 2, 2, 184200],
  ["EXP-2026-0309", "Forklift repair · Gazipur", "Expense claim", "Kamrul Islam", "2026-12-03", "Approved", 2, 2, 27600],
  ["PAY-2026-0069", "Vendor payment · Karim Steel", "Payment", "Mahmudul Hasan", "2026-12-02", "Approved", 2, 2, 640000],
  ["PR-2026-0091", "Office chairs · Dhaka HQ", "Requisition", "Nusrat Jahan", "2026-12-03", "Rejected", 1, 3, 148000],
  ["EXP-2026-0304", "Team outing · Cox's Bazar", "Expense claim", "Sabbir Ahmed", "2026-12-01", "Rejected", 1, 2, 96500],
].map(([no, title, type, by, date, status, step, steps, amount]) => ({ no, title, type, by, date, status, step, steps, amount }));
const PENDING_TOTAL = 24, REQUEST_PAGE = 10; // the design shows page 1 of 3; only its 10 requests exist
const REQUEST_DOT = { Pending: "#c97f0a", Overdue: "#d93b3b", Escalated: "#304858", Approved: "#1f9d55", Rejected: "#d93b3b" };
const REQUEST_COLUMNS = [["Request", "no"], ["Title", "title"], ["Type", "type"], ["Requested by", "by"], ["Submitted", "date"], ["Status", "status"], ["Approval", "step"], ["Amount", "amount"]];
const REQUEST_FILTERS = { Type: "type", "Requested by": "by", Submitted: "date" }, REQUEST_GROUPS = { Type: "type", "Requested by": "by", Status: "status" };
const REQUEST_TABS = { Pending: (r) => !isDone(r), Approved: (r) => r.status === "Approved", Rejected: (r) => r.status === "Rejected", All: () => true };
// Where the sample record card opens for each type
const REQUEST_PAGES = { "Purchase order": "purchase-orders", Bill: "bills", "Expense claim": "expense-claims", Requisition: "requests-for-quote", Payment: "bank-reconciliation", "Credit note": "invoices", Journal: "journal-entries" };
const isDone = (r) => r.status === "Approved" || r.status === "Rejected";
const requestDate = (d) => shortDate(d).replace(/^0/, "");
const requests = { tab: "Pending", filters: {}, find: "", group: "", sort: "date", up: false, page: 1, picked: new Set(), approved: 0 };

$("rq-tabs").innerHTML = Object.keys(REQUEST_TABS).map((t) => `<button type="button" role="tab" aria-controls="rq-page" data-rq-tab="${t}">${t}</button>`).join("");
$("rq-page").innerHTML = `<div class="po-bar" id="rq-bar"><div id="rq-filters"></div><div class="po-tools"><div id="rq-group"></div>
    <label class="po-find"><input id="rq-search" type="search" autocomplete="off" aria-label="Search requests" placeholder="Search" />${icon("search-line")}</label>
    <button type="button" class="po-cols" aria-label="Columns">${icon("columns")}</button></div></div>
  <div class="od-split" id="rq-split"><div class="po-box">
    <div class="po-scroll" id="rq-scroll"><table><colgroup>${"<col />".repeat(10)}</colgroup><thead id="rq-head"></thead><tbody id="rq-rows"></tbody></table></div>
    <div class="po-foot"><span id="rq-count" role="status"></span><span class="po-rows-per">Rows per page<label>10${icon("select-chevron-12")}<select aria-label="Rows per page"><option>10</option><option disabled>20</option><option disabled>50</option></select></label></span>
      <span class="po-pages"><span id="rq-of"></span><button type="button" id="rq-back" aria-label="Previous page">${icon("page-prev-off")}</button><button type="button" id="rq-next" aria-label="Next page">${icon("page-next")}</button></span></div>
  </div></div>`;

function drawRequestTools() {
  const inTab = REQUESTS.filter(REQUEST_TABS[requests.tab]);
  $("rq-filters").innerHTML = Object.entries(REQUEST_FILTERS).map(([label, key]) => {
    const choices = [...new Set(inTab.map((r) => r[key]))].sort();
    return menu(label, key === "date" ? choices.reverse().map(requestDate) : choices, requests.filters[label], `data-rq-filter="${label}"`, { Type: "All types", "Requested by": "Everyone", Submitted: "Any date" }[label]);
  }).join("") + `<button type="button" class="po-add">${icon("add-filter")}Add filter</button>`
    + (isNarrowed() ? '<button type="button" class="po-add" data-rq-clear>Clear</button>' : "");
  $("rq-group").innerHTML = menu("Group by", Object.keys(REQUEST_GROUPS), requests.group, "data-rq-group", "No grouping");
}
const isNarrowed = () => Boolean(Object.values(requests.filters).some(Boolean) || requests.find);
function visibleRequests() {
  const find = requests.find.trim().toLowerCase(), compare = (a, b) => (typeof a === "string" ? a.localeCompare(b) : a - b);
  const list = REQUESTS.filter((r) => REQUEST_TABS[requests.tab](r) && (!find || `${r.no} ${r.title} ${r.type} ${r.by} ${r.status}`.toLowerCase().includes(find))
    && Object.entries(requests.filters).every(([label, v]) => !v || (label === "Submitted" ? requestDate(r.date) : r[REQUEST_FILTERS[label]]) === v));
  list.sort((a, b) => compare(a[requests.sort], b[requests.sort]) * (requests.up ? 1 : -1));
  return requests.group ? list.sort((a, b) => compare(a[REQUEST_GROUPS[requests.group]], b[REQUEST_GROUPS[requests.group]])) : list;
}
function drawRequests() {
  const list = visibleRequests(), picked = list.filter((r) => requests.picked.has(r.no)).length, key = REQUEST_GROUPS[requests.group];
  requests.page = Math.max(1, Math.min(requests.page, Math.ceil(list.length / REQUEST_PAGE)));
  const shown = list.slice((requests.page - 1) * REQUEST_PAGE, requests.page * REQUEST_PAGE);
  for (const t of $("rq-tabs").children) {
    const on = t.dataset.rqTab === requests.tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
  }
  $("rq-head").innerHTML = `<tr><th scope="col">${tick(list.length && picked === list.length, "Select all requests", "data-rq-all")}</th>${REQUEST_COLUMNS.map(([name, at]) => {
    const on = at === requests.sort;
    return `<th scope="col"${on ? ` aria-sort="${requests.up ? "ascending" : "descending"}"` : ""}><button type="button" data-rq-sort="${at}">${name}${on ? icon("sort-down") : ""}</button></th>`;
  }).join("")}<th scope="col">Action</th></tr>`;
  let last = null;
  $("rq-rows").innerHTML = shown.map((r) => {
    const name = key && r[key], head = name && name !== last ? `<tr class="po-band"><th scope="colgroup" colspan="10">${esc(name)} <small>${list.filter((x) => x[key] === name).length}</small></th></tr>` : "";
    last = name;
    const action = isDone(r) ? `<button type="button" class="po-view" data-rq-view aria-label="View ${r.no}">View</button>` : `<button type="button" class="po-view" data-rq-approve aria-label="Approve ${r.no}">Approve</button>`;
    return `${head}<tr data-rq="${r.no}"${requests.picked.has(r.no) ? ' class="po-picked"' : ""}><td>${tick(requests.picked.has(r.no), `Select ${r.no}`, "data-rq-pick")}</td><th scope="row">${r.no}</th><td title="${esc(r.title)}">${esc(r.title)}</td><td>${r.type}</td><td>${esc(r.by)}</td><td>${requestDate(r.date)}</td><td><span class="po-status" style="--dot:${REQUEST_DOT[r.status]}">${r.status}</span></td><td>Step ${r.step} of ${r.steps}</td><td>${taka(r.amount)}</td><td><span class="po-do">${action}<button type="button" class="po-dots" aria-label="More actions for ${r.no}">${icon("more-vertical")}</button></span></td></tr>`;
  }).join("") || `<tr class="po-none"><td colspan="10">${isNarrowed() ? "No requests match these filters." : "Nothing here right now."}</td></tr>`;
  $("rq-head").querySelector(".po-tick").indeterminate = picked > 0 && picked < list.length;
  // The Pending tab counts the requests on its other pages too
  const total = requests.tab === "Pending" && !isNarrowed() ? PENDING_TOTAL - requests.approved : list.length, pages = Math.ceil(total / REQUEST_PAGE);
  const more = requests.page < pages, back = requests.page > 1;
  $("rq-count").textContent = `Showing ${shown.length} of ${total} request${total === 1 ? "" : "s"}${picked ? ` · ${picked} selected` : ""}`;
  $("rq-of").textContent = `Page ${requests.page} of ${Math.max(1, pages)}`;
  $("rq-next").disabled = !more;
  $("rq-next").querySelector("img").src = `assets/page-next${more ? "" : "-off"}.svg`;
  $("rq-back").disabled = !back;
  $("rq-back").classList.toggle("on", back);
}
function turnPage(by) { // the rest of the Pending list isn't in the sample, so there it stays on page 1
  requests.page += by;
  drawRequests();
  $("rq-scroll").scrollTop = 0;
}
$("rq-next").addEventListener("click", () => turnPage(1));
$("rq-back").addEventListener("click", () => turnPage(-1));
function drawApprovals() { drawRequestTools(); drawRequests(); }
function clearRequests() {
  Object.assign(requests, { filters: {}, find: "", group: "" });
  $("rq-search").value = "";
}
function openRequestTab(name) {
  requests.tab = name;
  requests.page = 1;
  requests.picked.clear();
  clearRequests();
  drawApprovals();
  $("rq-scroll").scrollTo(0, 0);
}

// Approve: the row fades, the request moves to the Approved tab, and the message offers a way back.
function approveRequest(r, row) {
  const before = { status: r.status, step: r.step }, next = row.nextElementSibling?.dataset.rq || row.previousElementSibling?.dataset.rq;
  if (row.classList.contains("rq-leaving")) return;
  row.classList.add("rq-leaving");
  Object.assign(r, { status: "Approved", step: r.steps });
  requests.approved++;
  requests.picked.delete(r.no);
  showToast("Request approved", `${r.no} · ${r.title}`, ["Undo", () => {
    Object.assign(r, before);
    requests.approved--;
    if (inApprovals) drawApprovals();
  }]);
  setTimeout(() => {
    const focused = $("rq-rows").contains(document.activeElement);
    drawApprovals();
    if (focused) $("rq-rows").querySelector(`[data-rq="${requests.tab === "All" ? r.no : next}"] .po-view`)?.focus({ preventScroll: true });
  }, 220);
}

$("rq-tabs").addEventListener("click", (e) => { const t = e.target.closest("[data-rq-tab]"); if (t) openRequestTab(t.dataset.rqTab); });
$("rq-tabs").addEventListener("keydown", (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], names = Object.keys(REQUEST_TABS);
  if (!step) return;
  e.preventDefault();
  openRequestTab(names[(names.indexOf(requests.tab) + step + names.length) % names.length]);
  $("rq-tabs").querySelector('[aria-selected="true"]').focus();
});
$("rq-bar").addEventListener("change", (e) => {
  const { rqFilter } = e.target.dataset;
  if (rqFilter) requests.filters[rqFilter] = e.target.value;
  else if ("rqGroup" in e.target.dataset) requests.group = e.target.value;
  else return;
  drawApprovals();
  $("rq-scroll").scrollTop = 0;
  $("rq-bar").querySelector(rqFilter ? `[data-rq-filter="${rqFilter}"]` : "[data-rq-group]").focus({ preventScroll: true });
});
$("rq-search").addEventListener("input", (e) => { requests.find = e.target.value; drawApprovals(); });
$("rq-page").addEventListener("click", (e) => {
  const sort = e.target.closest("[data-rq-sort]"), row = e.target.closest("[data-rq]");
  if (e.target.closest("[data-rq-clear]")) { clearRequests(); return drawApprovals(); }
  if (sort) {
    const at = sort.dataset.rqSort;
    requests.up = at === requests.sort ? !requests.up : !["date", "amount", "step"].includes(at); // names start A to Z, dates and numbers highest first
    requests.sort = at;
    drawRequests();
    return $("rq-head").querySelector(`[data-rq-sort="${at}"]`).focus({ preventScroll: true });
  }
  if (!row) return;
  const r = REQUESTS.find((x) => x.no === row.dataset.rq);
  if (e.target.closest("[data-rq-approve]")) approveRequest(r, row);
  else if (!e.target.closest(".po-dots, td:first-child")) goTo("Apps", `${REQUEST_PAGES[r.type]}/${ORDER_PAGE}`);
});
$("rq-page").addEventListener("change", (e) => {
  if (!e.target.matches(".po-tick")) return;
  const row = e.target.closest("[data-rq]");
  for (const no of row ? [row.dataset.rq] : visibleRequests().map((r) => r.no)) if (e.target.checked) requests.picked.add(no); else requests.picked.delete(no);
  drawRequests();
  (row ? $("rq-rows").querySelector(`[data-rq="${row.dataset.rq}"] .po-tick`) : $("rq-head").querySelector(".po-tick")).focus({ preventScroll: true });
});

let inApprovals = false;
function openApprovals(on) {
  if (on && !inApprovals) openRequestTab("Pending");
  inApprovals = on;
  document.body.classList.toggle("in-approvals", on);
  $("rq-page").hidden = $("rq-tabs").hidden = !on;
  if (!on) return;
  document.body.classList.add("view-apps"); // laid out like a list in Apps
  document.querySelector(".page-head .set-ai").hidden = $("po-more").hidden = false;
  $("page-primary").hidden = true;
  $("page-title").textContent = "My approvals";
  document.title = "My approvals · Mukut";
}
openApprovals(location.hash === "#approvals");
syncAppAi();
[...document.querySelectorAll(".card.actions .row")].find((b) => b.textContent.includes("Approvals")).addEventListener("click", () => goTo("Home", "approvals")); // "Approvals waiting on you" on Overview
