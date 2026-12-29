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

// The apps in the panel, in order. The star beside an app in the Apps sidebar adds or removes it, and the pencil in the panel's header changes them. Kept in this browser.
const QUICK_KEY = "mukut-quick-access";
let quickApps = ["Sales", "Inventory"], quickDraft = null; // quickDraft: the list while it is being edited
try {
  const saved = JSON.parse(localStorage.getItem(QUICK_KEY));
  if (Array.isArray(saved)) quickApps = saved.filter((name) => typeof name === "string");
} catch { /* nothing saved, or not allowed: use the first ones */ }
// Apps without shortcuts of their own show their pages
const quickSection = (name) => QUICK_ACCESS.find(([app]) => app === name) ?? APPS.flat().filter(([app]) => app === name).map(([app, img, pages]) => [app, img, pages.map((p) => [p, pageSlug(p)])])[0];

// An app while editing: drag it, or take it off
const quickRow = ([title, img]) => `<li><button type="button" class="qa-grip" aria-label="Move ${esc(title)}: use the up and down arrow keys">${icon("oe-grip")}${icon(img)}<span>${esc(title)}</span></button><button type="button" class="qa-off" data-off="${esc(title)}" aria-label="Remove ${esc(title)}" title="Remove">${icon("close")}</button></li>`;
function drawQuickAdd() { // the list with the apps that are not in the panel yet
  const free = APPS.flat().map(([app]) => app).filter((app) => !quickDraft.includes(app));
  $("access-add").innerHTML = free.length ? imSelect("Add an app", "", free, "", "Select an app to add") : "";
}
function drawQuickAccess() {
  const label = quickDraft ? "Save" : "Edit";
  $("access-edit").innerHTML = `${icon(quickDraft ? "save" : "od-edit")}<span class="od-tip" aria-hidden="true">${label}</span>`;
  $("access-edit").setAttribute("aria-label", `${label} Quick Access`);
  $("access-edit").classList.toggle("on", Boolean(quickDraft));
  if (quickDraft) {
    $("access-body").innerHTML = `<p class="qa-hint">Drag to reorder.</p><ul class="qa-edit">${quickDraft.map(quickSection).filter(Boolean).map(quickRow).join("")}</ul><div class="qa-add" id="access-add"></div>`;
    drawQuickAdd();
    return;
  }
  $("access-body").innerHTML = quickApps.map(quickSection).filter(Boolean).map(([title, img, items]) => `
    <section data-quick="${esc(title)}"><h3>${icon(img)}${esc(title)}</h3>${items.map(([item, page]) => `
      <div class="qa-item"><button type="button" class="qa-open" data-go="${page}">${esc(item)}</button><button type="button" class="qa-new" data-go="${page}/new" aria-label="New ${esc(item.toLowerCase())}">${icon("qa-plus")}</button></div>`).join("")}</section>`).join("")
    || '<p class="qa-none">Nothing here yet. Click the pencil above to add an app.</p>';
}

// Adding puts the app at the top. Both ways can be undone from the message.
function setQuickApps(list) {
  quickApps = list;
  try { localStorage.setItem(QUICK_KEY, JSON.stringify(list)); } catch { /* then it lasts until the page is refreshed */ }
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
  const { go, off } = e.target.closest("button")?.dataset ?? {};
  if (off) {
    const at = quickDraft.indexOf(off);
    quickDraft.splice(at, 1);
    glide($("access-body"), () => glide(e.target.closest("ul"), () => e.target.closest("li").remove()));
    drawQuickAdd(); // the app can be chosen again
    const left = $("access-body").querySelectorAll(".qa-off");
    (left[Math.min(at, left.length - 1)] ?? $("access-edit")).focus({ preventScroll: true, focusVisible: e.detail === 0 });
  } else if (go) goTo("Apps", go);
});

$("access-body").addEventListener("change", (e) => {
  const { value } = e.target, list = $("access-body").querySelector(".qa-edit");
  if (!value) return;
  quickDraft.push(value);
  glide($("access-body"), () => { list.insertAdjacentHTML("beforeend", quickRow(quickSection(value))); });
  list.lastElementChild.classList.add("fresh");
  drawQuickAdd();
  $("access-add").querySelector("select")?.focus({ preventScroll: true, focusVisible: false });
  $("access-body").scrollTo({ top: $("access-body").scrollHeight, behavior: "smooth" });
});
sortable($("access-body"), "li", ".qa-grip", (from, to) => { moveIn(quickDraft, from, to); drawQuickAccess(); });
$("access-edit").addEventListener("click", () => {
  const list = quickDraft;
  quickDraft = list ? null : [...quickApps];
  if (list && list.join() !== quickApps.join()) {
    setQuickApps(list);
    showToast("Quick Access saved", list.join(", ") || "It is empty now");
  } else drawQuickAccess();
  $("access-body").scrollTop = 0;
});

addOverlay("Quick Access", {
  el: $("access"), icon: "nav-quick-access", light: true,
  onOpen() {
    drawQuickAccess(); // here, because the apps it can show load later
    $("access-body").scrollTop = 0;
    $("access").focus({ preventScroll: true });
  },
  onClose() { // closed while editing: nothing changes, but it can still be saved
    const list = quickDraft;
    if (!list) return;
    quickDraft = null;
    drawQuickAccess();
    if (list.join() !== quickApps.join()) showToast("Changes not saved", "Quick Access is as it was", ["Save", () => setQuickApps(list)]);
  },
});
