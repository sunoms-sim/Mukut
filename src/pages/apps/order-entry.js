// New purchase order (#apps/<page>/new) and the Customization panel for its lines.
const blankEntry = () => ({ vendor: "", date: "", delivery: "", terms: "", category: "", billing: "", shipping: "", termsText: "", conditions: "", files: [], notes: "", payments: [blankPayment()], recurring: blankRecurring(), lines: [{ item: "", qty: 0, price: 0 }], discount: { value: 0, type: "%" }, vat: { value: 15, type: "%" }, setup: defaultSetup() });

// Receive and Convert to Bill on the details page open the form under GRN or Bills, filled with everything the order shows.
const carriedEntry = () => structuredClone({ ...blankEntry(), termsText: ORDER_TERMS[0][0][0][1], conditions: ORDER_TERMS[0][1][0][1],
  payments: [{ method: "Bank", from: "City Bank", account: "1402554821", routing: "2252617" }], // the bank transfers in PAYMENT_SCHEDULE
  recurring: { ...blankRecurring(), on: true, start: "2026-11-11", end: RECUR_ENDS[2] }, // as in RECURRENCE
  ...order });
let carrying = false, entryStart = null; // entryStart: what the form opened with, to see if anything was changed
function startEntry() {
  entryStart = carrying ? carriedEntry() : blankEntry();
  return structuredClone(entryStart);
}
$("od-actions").addEventListener("click", (e) => {
  const page = e.target.closest("[data-carry]")?.dataset.carry;
  if (!page) return;
  leaveFirst(() => { // unsaved changes to the order are asked about first
    carrying = true;
    goTo("Apps", `${page}/new`, false); // in the Apps menu, also when the order was opened from a shortcut in Home
    carrying = false;
  });
});

const entryInfo = (o) => (o.vendor ? `<button type="button" class="en-vendor${$("od-info").querySelector(".en-vendor")?.dataset.name === o.vendor ? "" : " fresh"}" data-os="vendor" data-name="${esc(o.vendor)}" aria-label="Show ${esc(o.vendor)} details"><span>${icon("en-card")}Vendor${icon("en-arrow")}</span>${esc(o.vendor)}</button>` : "") + editInfo(o);
const entryTabs = {
  "Payment details": paymentTab,
  Recurring: recurringTab,
  "Terms & conditions": () => `<div class="od-pad"><div class="oe-row">${editText("termsText", "Terms", orderDraft.termsText)}${editText("conditions", "Conditions", orderDraft.conditions)}</div></div>`,
};

// It's a demo: nothing is created. Both buttons go back to the list and say what would have happened.
const entryName = () => ({ "purchase-orders": "your purchase order", grn: "your GRN", bills: "your bill" }[shownPage] ?? "it"); // every page opens this same form
function finishEntry(title, message) {
  history.replaceState(null, "", addressOf("Apps", shownPage === FIRST_PAGE ? "" : shownPage, inHome())); // Back shouldn't return to the finished form
  syncView();
  showToast(title, message, ["View", () => goTo("Apps", `${shownPage}/${ORDER_PAGE}`)]);
}
$("en-send").addEventListener("click", () => finishEntry("Sent for approval", `The Finance Manager will review ${entryName()}.`));
$("en-draft").addEventListener("click", () => finishEntry("Saved as draft", `You can finish ${entryName()} later.`));
$("en-close").addEventListener("click", () => closePage());
$("page-primary").addEventListener("click", () => { if (currentView === "Apps") goTo("Apps", `${shownPage}/new`); });

/* ---------- Customization ---------- */
$("od-split").insertAdjacentHTML("beforeend", `<aside class="cz" id="cz" aria-label="Customization"><div class="os-title"><h2>Customization</h2><button type="button" class="os-close" data-cz-close aria-label="Close customization">${icon("close")}</button></div>
  <div class="cz-body" id="cz-body"></div><div class="cz-foot"><button type="button" class="od-convert" data-cz-close>Cancel</button><button type="button" class="set-apply" id="cz-apply">Apply</button></div></aside>`);
let setupDraft = null; // { setup, type } while the panel is open
const seg = (key, label, choices, value) => `<div class="cz-row"><span id="cz-${key}">${label}</span><div class="cz-seg" role="radiogroup" aria-labelledby="cz-${key}">${choices.map(([v, name]) => `<button type="button" role="radio" data-cz="${key}" data-value="${v}" aria-checked="${v === value}">${name}</button>`).join("")}</div></div>`;
function drawSetup() {
  const { setup: s, type } = setupDraft, on = [["line", "Each line"], ["total", "On total"]];
  $("cz-body").innerHTML = `<h3>VAT</h3>${seg("vatOn", "Apply on", on, s.vatOn)}${seg("prices", "Prices are", [["exclusive", "Exclusive"], ["inclusive", "Inclusive"]], s.prices)}
    <h3>Discount</h3>${seg("discountOn", "Apply on", on, s.discountOn)}${seg("type", "Type", [["%", "%"], ["৳", "৳"]], type)}
    <h3>Columns<button type="button" data-cz-reset>Reset</button></h3><p>Drag to reorder. Locked columns are always shown.</p>
    <ul id="cz-columns">${s.columns.map(({ key, on: shown }) => {
      const c = LINE_COLUMNS[key];
      return `<li data-key="${key}"><button type="button" class="cz-grip" aria-label="Move ${c.name}: use the up and down arrow keys">${icon("oe-grip")}</button><span>${c.name}</span>${c.locked ? icon("en-lock") : ""}<button type="button" class="switch" role="switch" data-cz-column="${key}" aria-checked="${shown}" aria-label="Show ${c.name}"${c.locked ? " disabled" : ""}></button></li>`;
    }).join("")}</ul>`;
  $("cz-apply").disabled = JSON.stringify(setupDraft) === JSON.stringify({ setup: orderDraft.setup, type: orderDraft.discount.type });
}
function openCustomize(on) {
  window.closeAdd?.(); // one panel at a time (add-record.js)
  if (on) {
    openOrderPanel(null);
    if (aiPanel.shown()) setAppAi(false);
    setupDraft = { setup: structuredClone(orderDraft.setup), type: orderDraft.discount.type };
    drawSetup();
    $("cz-body").scrollTop = 0;
  }
  $("od-split").classList.toggle("cz-open", on);
  $("od-gear").setAttribute("aria-expanded", on);
}
const showColumn = (key, on) => { setupDraft.setup.columns.find((c) => c.key === key).on = on; };
// VAT and discount per line need their column, and the other way round
function setApplyOn(key, value) {
  setupDraft.setup[key] = value;
  showColumn(key === "vatOn" ? "tax" : "disc", value === "line");
}
$("od-gear").addEventListener("click", () => openCustomize($("od-gear").getAttribute("aria-expanded") !== "true"));
$("cz").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { cz, value, czColumn } = b.dataset;
  if ("czClose" in b.dataset) { openCustomize(false); return $("od-gear").focus({ preventScroll: true }); }
  if (b.id === "cz-apply") return applySetup();
  if (cz === "type") setupDraft.type = value;
  else if (cz === "prices") setupDraft.setup.prices = value;
  else if (cz) setApplyOn(cz, value);
  else if (czColumn === "tax" || czColumn === "disc") setApplyOn(czColumn === "tax" ? "vatOn" : "discountOn", b.getAttribute("aria-checked") === "true" ? "total" : "line");
  else if (czColumn) showColumn(czColumn, b.getAttribute("aria-checked") !== "true");
  else if ("czReset" in b.dataset) {
    const { columns, vatOn, discountOn } = defaultSetup();
    Object.assign(setupDraft.setup, { columns, vatOn, discountOn });
  } else return;
  drawSetup();
  $("cz").querySelector(cz ? `[data-cz="${cz}"][data-value="${value}"]` : czColumn ? `[data-cz-column="${czColumn}"]` : "[data-cz-reset]").focus({ preventScroll: true });
});
function applySetup() {
  const { setup, type } = setupDraft, o = orderDraft, was = o.setup;
  if (type !== o.discount.type) { // 5 % and ৳ 5 are not the same discount
    o.discount.value = 0;
    o.lines.forEach((l) => { l.disc = 0; });
  }
  o.lines.forEach((l) => { // start each line from the rate used on the total
    if (setup.vatOn === "line" && was.vatOn !== "line") l.tax = o.vat.type === "%" ? o.vat.value : 0;
    if (setup.discountOn === "line" && was.discountOn !== "line") l.disc = type === "%" ? o.discount.value : 0;
  });
  o.setup = structuredClone(setup);
  o.discount.type = type;
  openCustomize(false);
  showOrderTab(0);
  $("od-gear").focus({ preventScroll: true });
}

sortable($("cz-body"), "li", ".cz-grip", (from, to) => { moveIn(setupDraft.setup.columns, from, to); drawSetup(); });
sortable($("od-panel"), "tr", ".oe-grip", (from, to) => { moveIn(orderDraft.lines, from, to); showOrderTab(orderTab); });
