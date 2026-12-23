// Edit mode of the order: Save keeps the changes until the site is reloaded, Discard drops them.
let orderDraft = null;
const plainNumber = (text) => Number(String(text).replace(/[^\d.]/g, "")) || 0;

const editBox = (label, content, more = "") => `<div class="oe-field ${more}"><span>${label}</span>${content}</div>`;
const editSelect = (key, choices, value, lead = "") => `<label class="oe-box">${lead}<span>${esc(value)}</span>${icon("oe-chevron")}<select data-oe="${key}" aria-label="${key[0].toUpperCase() + key.slice(1)}">${choices.map((c) => `<option${c === value ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
const editDate = (key, label, value) => editBox(label, `<label class="oe-box"><span>${shortDate(value)}</span>${icon("oe-date")}<input type="date" data-oe="${key}" value="${value}" aria-label="${label}" required /></label>`);
const editText = (key, label, value) => editBox(label, `<textarea class="oe-box" data-oe="${key}" rows="3" aria-label="${label}">${esc(value)}</textarea>`);
const editInfo = (o) => `<div class="oe-vendor">${editBox("Vendor <i>*</i>", editSelect("vendor", VENDORS, o.vendor, `<b>${esc(o.vendor[0])}</b>`))}</div>
  <div class="od-rest"><div class="oe-rest"><div class="oe-row">${editDate("date", "PO date", o.date)}${editDate("delivery", "Expected delivery", o.delivery)}</div>
    <div class="oe-row">${editBox("Payment Terms", editSelect("terms", ORDER_CHOICES.terms, o.terms))}${editBox("Category", editSelect("category", ORDER_CHOICES.category, o.category))}</div>
    <div class="oe-row">${editText("billing", "Billing Address", o.billing)}${editText("shipping", "Delivery Address", o.shipping)}</div></div></div>`;

const editLine = (line, at, lines) => {
  const i = ITEMS.find((x) => x.name === line.item), name = i ? i.name : "Select item";
  return `<tr data-line="${at}"><td><span class="oe-grip">${icon("oe-grip")}</span><label class="oe-box${i ? "" : " empty"}"><span>${esc(name)}</span>${icon("oe-chevron")}<select data-oe-line="item" aria-label="Item ${at + 1}">${i ? "" : '<option value="" selected>Select item</option>'}${ITEMS.map((x) => `<option${x === i ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label><small>${i ? `${esc(i.spec)} · ${i.code}` : "&nbsp;"}</small></td>
    <td><input class="oe-box" data-oe-line="qty" inputmode="numeric" autocomplete="off" aria-label="Quantity ${at + 1}" placeholder="Qty" value="${line.qty ? qtyText(line) : ""}" /><small>${i ? `On hand: ${i.onHand}` : "&nbsp;"}</small></td>
    <td><input class="oe-box" data-oe-line="price" inputmode="decimal" autocomplete="off" aria-label="Unit price ${at + 1}" placeholder="0.00" value="${line.price ? taka(line.price) : ""}" /><small>${i ? `Last PO ${taka(i.last)}` : "&nbsp;"}</small></td>
    <td><span data-oe-amount>${taka(line.qty * line.price)}</span></td><td><button type="button" data-oe-remove aria-label="Remove ${esc(name)}"${lines.length === 1 ? " disabled" : ""}>${icon("oe-trash")}</button></td></tr>`;
};
const editItems = (o) => `<div class="od-scroll"><table class="od-items oe-items"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th><th><span class="sr">Remove</span></th></tr></thead><tbody>${o.lines.map(editLine).join("")}</tbody></table></div>
  <div class="oe-add"><button type="button" data-oe-add>${icon("add-filter")}Add Line</button></div><div id="od-totals">${orderTotals(o)}</div>`;

function editOrder(on) {
  orderDraft = on ? structuredClone(order) : null;
  document.body.classList.toggle("edit-order", on);
  if (on) {
    openOrderPanel(null);
    if (aiPanel.shown()) setAppAi(false);
    foldOrderBox($("od-card").querySelector(".od-fold"), true);
  }
  drawOrder();
}
function saveOrder() {
  const lines = orderDraft.lines.filter((l) => l.item && l.qty > 0);
  if (!lines.length) { // an order needs at least one item
    if (orderTab) showOrderTab(0);
    return $("od-panel").querySelector('[data-oe-line="item"]').focus();
  }
  const next = { ...orderDraft, lines }, changed = JSON.stringify(next) !== JSON.stringify(order);
  order = next;
  if (changed) logActivity(["event", "os-check", "Mustak Hossain updated this record", clock()]);
  editOrder(false);
}
$("od-tools").addEventListener("click", (e) => {
  const act = e.target.closest("[data-od]")?.dataset.od;
  if (act === "edit") editOrder(true);
  else if (act === "discard") editOrder(false);
  else if (act === "save") saveOrder();
  else if (act === "print") return openPrint();
  else return;
  $("od-tools").querySelector("button").focus({ preventScroll: true });
});
$("od-page").addEventListener("change", (e) => {
  const { oe, oeLine } = e.target.dataset, value = e.target.value;
  if (oe) {
    if (value) orderDraft[oe] = value; // a cleared date keeps the old one
    if (e.target.tagName !== "TEXTAREA") {
      drawOrderInfo();
      $("od-info").querySelector(`[data-oe="${oe}"]`).focus({ preventScroll: true });
    }
  } else if (oeLine === "item") {
    const at = +e.target.closest("tr").dataset.line, line = orderDraft.lines[at];
    Object.assign(line, { item: value, price: ITEMS.find((x) => x.name === value).price, qty: line.qty || 1 });
    showOrderTab(orderTab);
    $("od-panel").querySelector(`[data-line="${at}"] [data-oe-line="qty"]`).focus({ preventScroll: true });
  }
});
$("od-page").addEventListener("input", (e) => {
  const { oe, oeLine } = e.target.dataset;
  if (oe && e.target.tagName === "TEXTAREA") orderDraft[oe] = e.target.value;
  if (oeLine !== "qty" && oeLine !== "price") return;
  const row = e.target.closest("tr"), line = orderDraft.lines[+row.dataset.line], n = plainNumber(e.target.value);
  line[oeLine] = oeLine === "qty" ? Math.floor(n) : Math.round(n * 100) / 100;
  row.querySelector("[data-oe-amount]").textContent = taka(line.qty * line.price);
  $("od-totals").innerHTML = orderTotals(orderDraft);
});
// Quantity and price show a plain number while typing, and "2,000 pcs" or "৳ 42.50" after
for (const type of ["focusin", "focusout"]) $("od-page").addEventListener(type, (e) => {
  const key = e.target.dataset.oeLine;
  if (key !== "qty" && key !== "price") return;
  const line = orderDraft?.lines[+e.target.closest("tr").dataset.line];
  if (!line) return;
  e.target.value = !line[key] ? "" : type === "focusin" ? line[key] : key === "qty" ? qtyText(line) : taka(line.price);
  if (type === "focusin") e.target.select();
});
$("od-page").addEventListener("click", (e) => {
  const date = e.target.closest('input[type="date"]'), remove = e.target.closest("[data-oe-remove]");
  if (date) { try { date.showPicker(); } catch { /* typing the date still works */ } }
  else if (remove) orderDraft.lines.splice(+remove.closest("tr").dataset.line, 1);
  else if (e.target.closest("[data-oe-add]")) orderDraft.lines.push({ item: "", qty: 0, price: 0 });
  else return;
  if (date) return;
  showOrderTab(orderTab);
  const rows = $("od-panel").querySelectorAll('[data-oe-line="item"]');
  rows[rows.length - 1].focus({ preventScroll: Boolean(remove) });
});
