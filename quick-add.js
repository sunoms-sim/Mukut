// Quick Add panel: everything a person can create, grouped by area.
// [name, the page in Apps whose entry form it opens]. Where Apps has no page of that name, it is the closest one.
const QUICK_ADD = [
  ["Sales", [["Invoice", "invoices"], ["Receive payment", "invoices"], ["Quotation", "quotations"], ["Sales order", "sales-orders"], ["Credit note", "invoices"], ["Sales receipt", "invoices"], ["Recurring invoice", "invoices"], ["Delivery note", "sales-orders"], ["Refund receipt", "invoices"], ["Customer", "customers"]]],
  ["Purchase", [["Expense", "expense-claims"], ["Bill", "bills"], ["Pay bills", "bills"], ["Purchase order", "purchase-orders"], ["Purchase request", "requests-for-quote"], ["Vendor credit", "bills"], ["Goods receipt", "purchase-orders"], ["Vendor", "vendors"]]],
  ["People", [["Payroll run", "pay-runs"], ["Attendance", "timesheets"], ["Leave request", "leave-requests"], ["Timesheet", "timesheets"], ["Employee", "directory"]]],
  ["Projects", [["Project", "all-projects"], ["Project estimate", "project-budgets"], ["Task", "my-tasks"]]],
  ["Other", [["Journal entry", "journal-entries"], ["Bank deposit", "bank-reconciliation"], ["Transfer", "bank-reconciliation"], ["Stock adjustment", "adjustments"], ["Stock transfer", "transfers"], ["Fixed asset", "asset-register"], ["Product / service", "stock-overview"]]],
];

$("quick-body").innerHTML = QUICK_ADD.map(([title, items]) => `
  <section><h3>${esc(title)}</h3>${items.map(([item, page]) => `<button type="button" class="quick-link" data-go="${page}/new">${esc(item)}</button>`).join("")}</section>`).join("");
$("quick-body").addEventListener("click", (e) => {
  const button = e.target.closest("[data-go]");
  if (button) goTo("Apps", button.dataset.go);
});

addOverlay("Quick Add", {
  el: $("quick"), icon: "nav-quick-add", light: true,
  onOpen() {
    $("quick-body").scrollTop = 0;
    $("quick").focus({ preventScroll: true });
  },
});
