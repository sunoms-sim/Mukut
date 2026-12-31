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
  // Not in the design, so every status has something to show
  ["PO-2026-0438", "Corrugated cartons · Padma Packaging", "Purchase order", "Rahim Uddin", "2026-12-05", "Approved", 3, 3, 276500],
  ["BILL-2026-1179", "Electricity · Tongi plant", "Bill", "Fatema Begum", "2026-12-04", "Approved", 2, 2, 184200],
  ["EXP-2026-0309", "Forklift repair · Gazipur", "Expense claim", "Kamrul Islam", "2026-12-03", "Approved", 2, 2, 27600],
  ["PAY-2026-0069", "Vendor payment · Karim Steel", "Payment", "Mahmudul Hasan", "2026-12-02", "Approved", 2, 2, 640000],
  ["PR-2026-0091", "Office chairs · Dhaka HQ", "Requisition", "Nusrat Jahan", "2026-12-03", "Rejected", 1, 3, 148000],
  ["EXP-2026-0304", "Team outing · Cox's Bazar", "Expense claim", "Sabbir Ahmed", "2026-12-01", "Rejected", 1, 2, 96500],
  // 14 older ones waiting, so all 24 open requests are here
  ...["Ink cartridges · Dhaka HQ", "Courier charges · Tongi plant", "Safety shoes · Gazipur", "Pallets · Chattogram WH", "Generator service · Tongi plant", "Printer paper · Dhaka HQ", "Site visit · Khulna"].flatMap((title, i) => [0, 7].map((more) => [title, i + more])).sort((a, b) => a[1] - b[1]).map(([title, i]) => {
    const [head, type, steps] = [["PO", "Purchase order", 3], ["EXP", "Expense claim", 2], ["PR", "Requisition", 3], ["BILL", "Bill", 2]][i % 4];
    return [`${head}-2026-${String({ PO: 432, EXP: 301, PR: 88, BILL: 1165 }[head] - i).padStart(4, "0")}`, i > 6 ? title.replace("·", "refill ·") : title, type, ["Rahim Uddin", "Nusrat Jahan", "Kamrul Islam", "Fatema Begum", "Sabbir Ahmed"][i % 5], `2026-11-${30 - i}`, "Pending", 1 + (i % 2), steps, 8600 + ((i * 7333) % 240) * 1000];
  }),
].map(([no, title, type, by, date, status, step, steps, amount]) => ({ no, title, type, by, date, status, step, steps, amount }));
const REQUEST_DOT = { Pending: "#c97f0a", Overdue: "#d93b3b", Escalated: "var(--ink)", Approved: "#1f9d55", Rejected: "#d93b3b" };
// Where the sample record card opens for each type
const REQUEST_PAGES = { "Purchase order": "purchase-orders", Bill: "bills", "Expense claim": "expense-claims", Requisition: "requests-for-quote", Payment: "bank-reconciliation", "Credit note": "invoices", Journal: "journal-entries" };
const isDone = (r) => r.status === "Approved" || r.status === "Rejected";
const requestDate = (d) => shortDate(d).replace(/^0/, "");
const requestStatus = (r) => `<span class="po-status" style="--dot:${REQUEST_DOT[r.status]}">${r.status}</span>`;
const REQUEST_STEPS = { "Purchase order": 3, Requisition: 3 }; // people who approve; 2 for the others
const REQUEST_IMPORT = {
  sort: { by: "Submitted", up: false },
  fields: [
    ["Request", "text", { need: true, unique: true, aka: ["Request no", "Request number", "Number"], check: /^[a-z][a-z0-9 -]*\d{4}$/i, hint: "Write it like EXP-2026-0320" }],
    ["Title", "text", { need: true, aka: ["Subject", "Description"] }],
    ["Type", "pick", { need: true, aka: ["Request type"], choices: Object.keys(REQUEST_PAGES) }],
    ["Requested by", "text", { need: true, aka: ["Requester", "Employee"] }],
    ["Submitted", "date", { need: true, aka: ["Date", "Submitted on", "Request date"] }],
    ["Status", "pick", { choices: Object.keys(REQUEST_DOT), dot: REQUEST_DOT }],
    ["Amount", "number", { need: true, money: true, aka: ["Total", "Total amount"] }],
  ],
  make: (v) => {
    const steps = REQUEST_STEPS[v.Type] ?? 2, status = v.Status ?? "Pending";
    return { no: v.Request, title: v.Title, type: v.Type, by: v["Requested by"], date: v.Submitted, status, step: status === "Approved" ? steps : 1, steps, amount: v.Amount };
  },
  sample: [
    ["Request Number", "Description", "Request Type", "Employee", "Request Date", "Amount", "Department"],
    ["EXP-2026-0322", "Sales visit · Sylhet", "Expense claim", "Tanvir Hasan", "14/12/2026", "22,400.00", "Sales"],
    ["PR-2026-0099", "Safety gloves · Tongi plant", "Requisition", "Kamrul Islam", "14/12/2026", "38,500.00", "Production"],
    ["EXP-2026-0321", "Courier charges · Dhaka HQ", "Travel", "Sabbir Ahmed", "13/12/2026", "6,850.00", "Admin"],
    ["BILL-2026-1190", "Internet service · Dhaka HQ", "Bill", "Fatema Begum", "13/12/2026", "45,000.00", "IT"],
    ["PR-2026-0098", "Printer toner · Gazipur", "Requisition", "Nusrat Jahan", "12/12/2026", "Not sure", "Admin"],
    ["PO-2026-0453", "Shrink film · Gazipur line 1", "Purchase order", "Rahim Uddin", "12/12/2026", "1,96,000.00", "Purchase"],
  ],
};
const requestList = makeTable($("rq-page"), {
  id: "rq", noun: "request", items: () => REQUESTS, idOf: (r) => r.no, text: (r) => `${r.no} ${r.title} ${r.type} ${r.by} ${r.status}`, page: () => "my-approvals", sum: (r) => r.amount, none: () => "Nothing here right now.",
  tickWidth: [43, 38.5], actionColumn: { w: [125, 125] }, filters: ["Type", "Requested by", "Status"], groups: ["Type", "Requested by", "Status"], sort: { by: "Submitted", up: false },
  columns: [
    column("Request", "text", (r) => r.no, { w: [121, 119.5] }),
    column("Title", "text", (r) => r.title, { w: [209, 207], cls: "c-strong" }),
    column("Type", "pick", (r) => r.type, { w: [106, 104] }),
    column("Requested by", "pick", (r) => r.by, { w: [137, 116.5] }),
    column("Submitted", "date", (r) => r.date, { show: (r) => requestDate(r.date), w: [121, 92.5] }),
    column("Status", "pick", (r) => r.status, { show: requestStatus, w: [153, 89.5] }),
    column("Approval", "pick", (r) => `Step ${r.step} of ${r.steps}`, { w: [121, 71], cls: "c-small" }),
    column("Amount", "number", (r) => r.amount, { show: (r) => taka(r.amount), w: [137, 103], cls: "c-amount" }),
  ],
  importing: REQUEST_IMPORT, button: (r) => (isDone(r) ? "View" : "Approve"), press: (r, row) => (isDone(r) ? openRequest(r) : decideRequests([r], "Approved", row)), open: (r) => openRequest(r),
  more: (r) => [["view", "View"], ...(isDone(r) ? [] : [["Approved", "Approve"], ["Rejected", "Reject", "danger"]])],
  act: (r, what, row) => (what === "view" ? openRequest(r) : decideRequests([r], what, row)),
  bulk: (list) => (list.every(isDone) ? [] : [["Approved", "Approve"], ["Rejected", "Reject", "danger"]]),
  actAll: (list, what) => decideRequests(list.filter((r) => !isDone(r)), what),
});
const openRequest = (r) => goTo("Apps", `${REQUEST_PAGES[r.type]}/${ORDER_PAGE}`);
// Approve or reject: the rows show the new status, and the message offers a way back.
function decideRequests(list, status, row) {
  const before = list.map((r) => ({ status: r.status, step: r.step })), next = row?.nextElementSibling?.dataset.id || row?.previousElementSibling?.dataset.id, word = status.toLowerCase();
  for (const r of list) Object.assign(r, { status, step: status === "Approved" ? r.steps : r.step });
  showToast(list.length === 1 ? `Request ${word}` : `${plural(list.length, "request")} ${word}`, list.length === 1 ? `${list[0].no} · ${list[0].title}` : taka(list.reduce((sum, r) => sum + r.amount, 0)), ["Undo", () => {
    list.forEach((r, i) => Object.assign(r, before[i]));
    requestList.draw();
  }]);
  const focused = row?.contains(document.activeElement);
  requestList.draw();
  if (focused) (requestList.rows.querySelector(`[data-id="${list[0].no}"] .po-view`) ?? requestList.rows.querySelector(`[data-id="${next}"] .po-view`))?.focus({ preventScroll: true });
}

let inApprovals = false;
function openApprovals(on) {
  if (on && !inApprovals) requestList.reset();
  inApprovals = on;
  document.body.classList.toggle("in-approvals", on);
  $("rq-page").hidden = !on;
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
