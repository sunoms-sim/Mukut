// Quick Access panel: shortcuts to each area's lists. The name opens the list, the plus starts a new one.
const QUICK_ACCESS = [
  ["Sales", "qa-sales", ["Quotation", "Sales order", "Invoice", "Customer"]],
  ["Purchase", "purchase", ["Purchase request", "Purchase order", "Bill", "Vendor"]],
  ["Accounting", "journal", ["Journal entry", "Payment", "Receipt", "Bank transfer"]],
  ["Expenses", "expense", ["Expense claim", "Advance request"]],
  ["Inventory", "qa-inventory", ["Product", "Stock transfer", "Stock adjustment"]],
  ["Manufacturing", "qa-manufacturing", ["Work order", "Bill of materials"]],
];

$("access-body").innerHTML = QUICK_ACCESS.map(([title, img, items]) => `
  <section><h3>${icon(img)}${esc(title)}</h3>${items.map((item) => `
    <div class="qa-item"><button type="button" class="qa-open" data-open="${esc(item)}">${esc(item)}</button><button type="button" class="qa-new" data-new="${esc(item)}" aria-label="New ${esc(item.toLowerCase())}">${icon("qa-plus")}</button></div>`).join("")}</section>`).join("");

$("access-body").addEventListener("click", (e) => {
  const el = e.target.closest("[data-open], [data-new]");
  if (!el) return;
  $("access-note").textContent = el.dataset.new
    ? `“New ${el.dataset.new.toLowerCase()}” doesn't have a form yet. This is a design preview.`
    : `“${el.dataset.open}” doesn't have a page yet. This is a design preview.`;
});

addOverlay("Quick Access", {
  el: $("access"), icon: "nav-quick-access", light: true,
  onOpen() {
    $("access-note").textContent = "";
    $("access-body").scrollTop = 0;
    $("access").focus({ preventScroll: true });
  },
});
