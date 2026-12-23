// Quick Access panel: shortcuts to each area's lists. The name opens the list, the plus starts a new one.
// [shortcut, its page in Apps]. Where Apps has no page of that name, it is the closest one.
const QUICK_ACCESS = [
  ["Sales", "qa-sales", [["Quotation", "quotations"], ["Sales order", "sales-orders"], ["Invoice", "invoices"], ["Customer", "customers"]]],
  ["Purchase", "purchase", [["Purchase request", "requests-for-quote"], ["Purchase order", "purchase-orders"], ["Bill", "bills"], ["Vendor", "vendors"]]],
  ["Accounting", "journal", [["Journal entry", "journal-entries"], ["Payment", "bank-reconciliation"], ["Receipt", "bank-reconciliation"], ["Bank transfer", "bank-reconciliation"]]],
  ["Expenses", "expense", [["Expense claim", "expense-claims"], ["Advance request", "advances"]]],
  ["Inventory", "qa-inventory", [["Product", "stock-overview"], ["Stock transfer", "transfers"], ["Stock adjustment", "adjustments"]]],
  ["Manufacturing", "qa-manufacturing", [["Work order", "work-orders"], ["Bill of materials", "bill-of-materials"]]],
];

$("access-body").innerHTML = QUICK_ACCESS.map(([title, img, items]) => `
  <section><h3>${icon(img)}${esc(title)}</h3>${items.map(([item, page]) => `
    <div class="qa-item"><button type="button" class="qa-open" data-go="${page}">${esc(item)}</button><button type="button" class="qa-new" data-go="${page}/new" aria-label="New ${esc(item.toLowerCase())}">${icon("qa-plus")}</button></div>`).join("")}</section>`).join("");

$("access-body").addEventListener("click", (e) => {
  const button = e.target.closest("[data-go]");
  if (button) goTo("Apps", button.dataset.go);
});

addOverlay("Quick Access", {
  el: $("access"), icon: "nav-quick-access", light: true,
  onOpen() {
    $("access-body").scrollTop = 0;
    $("access").focus({ preventScroll: true });
  },
});
