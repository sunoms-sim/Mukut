// Quick Access panel: shortcuts to each area's lists. The name opens the list, the plus starts a new one.
// [shortcut, its page in Apps]. Where Apps has no page of that name, it is the closest one.
// These are the apps with shortcuts of their own; which apps show is up to quickApps below.
const QUICK_ACCESS = [
  ["Sales", "qa-sales", [["Quotation", "quotations"], ["Sales order", "sales-orders"], ["Invoice", "invoices"], ["Customer", "customers"]]],
  ["Purchase", "purchase", [["Purchase request", "requests-for-quote"], ["Purchase order", "purchase-orders"], ["Bill", "bills"], ["Vendor", "vendors"]]],
  ["Accounting", "journal", [["Journal entry", "journal-entries"], ["Payment", "bank-reconciliation"], ["Receipt", "bank-reconciliation"], ["Bank transfer", "bank-reconciliation"]]],
  ["Expenses", "expense", [["Expense claim", "expense-claims"], ["Advance request", "advances"]]],
  ["Inventory", "qa-inventory", [["Product", "stock-overview"], ["Stock transfer", "transfers"], ["Stock adjustment", "adjustments"]]],
  ["Manufacturing", "qa-manufacturing", [["Work order", "work-orders"], ["Bill of materials", "bill-of-materials"]]],
];

// The apps in the panel, in order. The star beside an app in the Apps sidebar adds or removes it, until the page is refreshed.
let quickApps = ["Sales", "Inventory"];
// Apps without shortcuts of their own show their pages
const quickSection = (name) => QUICK_ACCESS.find(([app]) => app === name) ?? APPS.flat().filter(([app]) => app === name).map(([app, img, pages]) => [app, img, pages.map((p) => [p, pageSlug(p)])])[0];

function drawQuickAccess() {
  $("access-body").innerHTML = quickApps.map(quickSection).map(([title, img, items]) => `
    <section data-quick="${esc(title)}"><h3>${icon(img)}${esc(title)}<button type="button" class="qa-star" data-unstar="${esc(title)}" aria-label="Remove ${esc(title)} from Quick Access" title="Remove from Quick Access">${icon("star")}</button></h3>${items.map(([item, page]) => `
      <div class="qa-item"><button type="button" class="qa-open" data-go="${page}">${esc(item)}</button><button type="button" class="qa-new" data-go="${page}/new" aria-label="New ${esc(item.toLowerCase())}">${icon("qa-plus")}</button></div>`).join("")}</section>`).join("")
    || '<p class="qa-none">Nothing here yet. In Apps, open an app and click its star to add it.</p>';
}
drawQuickAccess();

// Adding puts the app at the top. Both ways can be undone from the message.
function setQuickApps(list) {
  quickApps = list;
  drawQuickAccess();
  paintStars();
}
function toggleQuickApp(name) {
  const before = quickApps, add = !before.includes(name);
  setQuickApps(add ? [name, ...before] : before.filter((app) => app !== name));
  if (add) {
    const star = railButton("Quick Access");
    star.classList.remove("bump");
    star.offsetWidth; // so the little bounce plays again
    star.classList.add("bump");
  }
  showToast(add ? "Added to Quick Access" : "Removed from Quick Access", name, add ? ["View", () => { if (openOverlay !== "Quick Access") showOverlay("Quick Access"); }] : ["Undo", () => setQuickApps(before)]);
}

$("access-body").addEventListener("click", (e) => {
  const { go, unstar } = e.target.closest("button")?.dataset ?? {};
  if (go) goTo("Apps", go);
  else if (unstar) {
    toggleQuickApp(unstar);
    $("access").focus({ preventScroll: true });
  }
});

addOverlay("Quick Access", {
  el: $("access"), icon: "nav-quick-access", light: true,
  onOpen() {
    $("access-body").scrollTop = 0;
    $("access").focus({ preventScroll: true });
  },
});
