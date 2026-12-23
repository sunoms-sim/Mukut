// Quick Add panel: everything a person can create, grouped by area.
const QUICK_ADD = [
  ["Sales", ["Invoice", "Receive payment", "Quotation", "Sales order", "Credit note", "Sales receipt", "Recurring invoice", "Delivery note", "Refund receipt", "Customer"]],
  ["Purchase", ["Expense", "Bill", "Pay bills", "Purchase order", "Purchase request", "Vendor credit", "Goods receipt", "Vendor"]],
  ["People", ["Payroll run", "Attendance", "Leave request", "Timesheet", "Employee"]],
  ["Projects", ["Project", "Project estimate", "Task"]],
  ["Other", ["Journal entry", "Bank deposit", "Transfer", "Stock adjustment", "Stock transfer", "Fixed asset", "Product / service"]],
];

$("quick-body").innerHTML = QUICK_ADD.map(([title, items]) => `
  <section><h3>${esc(title)}</h3>${items.map((item) => `<button type="button" class="quick-link">${esc(item)}</button>`).join("")}</section>`).join("");

$("quick-body").addEventListener("click", (e) => {
  const link = e.target.closest(".quick-link");
  if (link) $("quick-note").textContent = `“${link.textContent}” doesn't have a form yet. This is a design preview.`;
});

addOverlay("Quick Add", {
  el: $("quick"), icon: "nav-quick-add", light: true,
  onOpen() {
    $("quick-note").textContent = "";
    $("quick-body").scrollTop = 0;
    $("quick").focus({ preventScroll: true });
  },
});
