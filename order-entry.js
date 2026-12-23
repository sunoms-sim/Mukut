// New purchase order (#apps/<page>/new) and the Customization panel for its lines.
const blankEntry = () => ({ vendor: "", date: "", delivery: "", terms: "", category: "", billing: "", shipping: "", termsText: "", conditions: "", lines: [{ item: "", qty: 0, price: 0 }], discount: { value: 0, type: "%" }, vat: { value: 15, type: "%" }, setup: defaultSetup() });

const entryInfo = (o) => (o.vendor ? `<button type="button" class="en-vendor${$("od-info").querySelector(".en-vendor")?.dataset.name === o.vendor ? "" : " fresh"}" data-os="vendor" data-name="${esc(o.vendor)}" aria-label="Show ${esc(o.vendor)} details"><span>${icon("en-card")}Vendor${icon("en-arrow")}</span>${esc(o.vendor)}</button>` : "") + editInfo(o);
const entryTabs = {
  "Payment details": () => '<p class="od-empty">No payment schedule yet.</p>',
  Recurring: () => '<p class="od-empty">This order doesn’t repeat.</p>',
  "Terms & conditions": () => `<div class="od-pad"><div class="oe-row">${editText("termsText", "Terms", orderDraft.termsText)}${editText("conditions", "Conditions", orderDraft.conditions)}</div></div>`,
};

// It's a demo: nothing is created. Both buttons go back to the list and say what would have happened.
function finishEntry(title, message) {
  history.replaceState(null, "", `#apps${shownPage === FIRST_PAGE ? "" : `/${shownPage}`}`); // Back shouldn't return to the finished form
  syncView();
  showToast(title, message, ["View", () => goTo("Apps", `${shownPage}/${ORDER_PAGE}`)]);
}
$("en-send").addEventListener("click", () => finishEntry("Sent for approval", "The Finance Manager will review your purchase order."));
$("en-draft").addEventListener("click", () => finishEntry("Saved as draft", "You can finish this purchase order later."));
$("en-close").addEventListener("click", closeOrder);
$("page-primary").addEventListener("click", () => { if (currentView === "Apps") goTo("Apps", `${shownPage}/new`); });
[...document.querySelectorAll(".quick-link")].find((b) => b.textContent === "Purchase order").addEventListener("click", () => goTo("Apps", "purchase-orders/new"));
$("access-body").querySelector('[data-new="Purchase order"]').addEventListener("click", () => goTo("Apps", "purchase-orders/new"));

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

// Dragging by the dots, for columns here and for the order's lines. done(from, to) gets the old and new place.
function sortable(root, item, grip, done) {
  root.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest(grip), row = handle?.closest(item);
    if (!row || e.button) return;
    e.preventDefault();
    const list = row.parentElement, from = [...list.children].indexOf(row);
    row.classList.add("dragging");
    const move = (ev) => {
      const over = [...list.children].find((r) => r !== row && ev.clientY >= r.getBoundingClientRect().top && ev.clientY < r.getBoundingClientRect().bottom);
      if (!over) return;
      const box = over.getBoundingClientRect(), after = ev.clientY > box.top + box.height / 2;
      if (after && row.nextElementSibling !== over.nextElementSibling) over.after(row);
      else if (!after && row.previousElementSibling !== over.previousElementSibling) over.before(row);
    };
    const end = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      row.classList.remove("dragging");
      const to = [...list.children].indexOf(row);
      if (to !== from) done(from, to);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  });
  root.addEventListener("keydown", (e) => {
    const handle = e.target.closest(grip), step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!handle || !step) return;
    e.preventDefault();
    const row = handle.closest(item), list = row.parentElement, from = [...list.children].indexOf(row), to = from + step;
    if (to < 0 || to >= list.children.length) return;
    done(from, to);
    root.querySelectorAll(grip)[to]?.focus({ preventScroll: true });
  });
}
const moveIn = (list, from, to) => list.splice(to, 0, list.splice(from, 1)[0]);
sortable($("cz-body"), "li", ".cz-grip", (from, to) => { moveIn(setupDraft.setup.columns, from, to); drawSetup(); });
sortable($("od-panel"), "tr", ".oe-grip", (from, to) => { moveIn(orderDraft.lines, from, to); showOrderTab(orderTab); });
