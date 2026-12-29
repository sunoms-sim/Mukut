// Edit mode of the order: Save keeps the changes until the site is reloaded, Discard drops them.
let orderDraft = null;
const plainNumber = (text) => Number(String(text).replace(/[^\d.]/g, "")) || 0;

const editBox = (label, content, more = "") => `<div class="oe-field ${more}"><span>${label}</span>${content}</div>`;
const editSelect = (key, choices, value, lead = "", none = "", more = "") => `<label class="oe-box${value ? "" : " oe-empty"}">${lead}<span>${esc(value || none)}</span>${icon("oe-chevron")}<select data-oe="${key}"${more} aria-label="${key === "terms" ? "Payment Terms" : key[0].toUpperCase() + key.slice(1)}">${none ? `<option value="">${none}</option>` : ""}${choices.map((c) => `<option${c === value ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
// A dropdown of [value, text] for the other tabs. attr: how its form knows it
const formSelect = (attr, label, choices, value, none = "") => `<label class="oe-box${value ? "" : " oe-empty"}"><span>${esc(choices.find(([v]) => v === value)?.[1] ?? none)}</span>${icon("oe-chevron")}<select ${attr} aria-label="${label}">${none ? `<option value="">${none}</option>` : ""}${choices.map(([v, text]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;
const dateBox = (key, label, value) => `<label class="oe-box${value ? "" : " oe-empty"}"><span>${value ? shortDate(value) : "Select date"}</span>${icon("oe-date")}<input type="date" data-oe="${key}" value="${value}"${inEntry ? "" : " required"} aria-label="${label}" /></label>`;
const editDate = (key, label, value) => editBox(label, dateBox(key, label, value));
const editText = (key, label, value) => editBox(label, `<textarea class="oe-box" data-oe="${key}" rows="3" aria-label="${label}" placeholder="Enter ${label.toLowerCase()}">${esc(value)}</textarea>`);
// The same fields as on the details page, in the same places. Used for a new order and for editing one.
const editInfo = (o) => {
  const none = (text) => (inEntry ? text : ""); // a saved order always has a value
  return `<div class="oe-row">${editBox("Vendor <i>*</i>", editSelect("vendor", [...VENDORS].sort(), o.vendor, o.vendor ? `<b>${esc(o.vendor[0])}</b>` : icon("search-line"), none("Select record"), ' data-search data-avatar data-add="vendor"'))}</div>
  <div class="od-rest"><div><div class="oe-row">${editDate("date", "PO date", o.date)}${editDate("delivery", "Expected delivery", o.delivery)}</div>
    <div class="oe-row">${editBox("Payment Terms", editSelect("terms", ORDER_CHOICES.terms, o.terms, "", none("Select terms")))}${editBox("Category", editSelect("category", ORDER_CHOICES.category, o.category, "", none("Select category")))}</div>
    <div class="oe-row">${editText("billing", "Billing Address", o.billing)}${editText("shipping", "Delivery Address", o.shipping)}</div></div></div>`;
};

const itemNote = (i) => [i.spec, i.code].filter(Boolean).join(" · ");
// Columns the item table can show. Which ones, and in what order, is set in the Customization panel.
const lineInput = (key, label, at, value, hint, text = false) => `<input class="oe-box" data-oe-line="${key}"${text ? "" : ' inputmode="decimal"'} autocomplete="off" aria-label="${label} ${at + 1}" placeholder="${hint}" value="${esc(value)}" />`;
const LINE_COLUMNS = {
  no: { name: "No.", width: 56, cell: (l, i, at) => `<span class="oe-plain">${at + 1}</span>` },
  category: { name: "Category", width: 120, cell: (l, i) => `<span class="oe-plain">${i ? "Packaging" : "—"}</span>` },
  item: { name: "Item", locked: true, width: 300, cell: (l, i, at) => `<label class="oe-box${i ? "" : " oe-empty"}"><span>${esc(i ? i.name : "Select item")}</span>${icon("oe-chevron")}<select data-oe-line="item" data-search data-add="item" aria-label="Item ${at + 1}">${i ? "" : '<option value="" selected>Select item</option>'}${ITEMS.map((x) => `<option${x === i ? " selected" : ""} data-note="${esc(itemNote(x))}" data-end="${taka(x.price)}">${esc(x.name)}</option>`).join("")}</select></label>${i ? `<small>${esc(itemNote(i) || "New item")}</small>` : ""}` },
  qty: { name: "Quantity", head: "Qty", width: 146, right: true, cell: (l, i, at) => lineInput("qty", "Quantity", at, l.qty ? qtyText(l) : "", "Qty") + (i ? `<small>On hand: ${i.onHand}</small>` : "") },
  unit: { name: "Unit", width: 72, cell: (l, i) => `<span class="oe-plain">${i ? i.unit : "—"}</span>` },
  price: { name: "Rate", head: "Unit price", width: 156, right: true, cell: (l, i, at) => lineInput("price", "Unit price", at, l.price ? taka(l.price) : "", "0.00") + (i ? `<small>${i.last ? `Last PO ${taka(i.last)}` : "No earlier PO"}</small>` : "") },
  tax: { name: "Tax", head: "VAT %", width: 96, right: true, cell: (l, i, at) => lineInput("tax", "VAT", at, l.tax || "", "0") },
  disc: { name: "Discount", width: 116, right: true, cell: (l, i, at) => lineInput("disc", "Discount", at, l.disc || "", "0") },
  amount: { name: "Amount", locked: true, width: 166, right: true, cell: (l) => `<span class="oe-plain${l.qty * l.price ? " full" : ""}" data-oe-amount>${taka(l.qty * l.price)}</span>` },
  desc: { name: "Description", width: 236, cell: (l, i, at) => lineInput("desc", "Description", at, l.desc || "", "Description", true) },
};
const editItems = (o) => {
  const columns = o.setup.columns.filter((c) => c.on).map(({ key }) => [key, LINE_COLUMNS[key]]);
  const head = ([key, c]) => (key === "disc" ? `Discount ${o.discount.type}` : c.head ?? c.name);
  return `<div class="od-scroll"><table class="od-items oe-items" style="min-width:${columns.reduce((n, [, c]) => n + c.width, 88)}px"><thead><tr><th><span class="sr">Move</span></th>${columns.map(([key, c]) => `<th scope="col"${c.right ? ' class="right"' : ""}${key === "item" ? "" : ` style="width:${c.width}px"`}>${head([key, c])}</th>`).join("")}<th><span class="sr">Remove</span></th></tr></thead>
    <tbody>${o.lines.map((l, at) => {
      const i = ITEMS.find((x) => x.name === l.item);
      return `<tr data-line="${at}"><td><button type="button" class="oe-grip" aria-label="Move line ${at + 1}: use the up and down arrow keys">${icon("oe-grip")}</button></td>${columns.map(([, c]) => `<td${c.right ? ' class="right"' : ""}>${c.cell(l, i, at)}</td>`).join("")}<td><button type="button" data-oe-remove aria-label="Remove ${esc(l.item || `line ${at + 1}`)}"${o.lines.length === 1 ? " disabled" : ""}>${icon("oe-trash")}</button></td></tr>`;
    }).join("")}</tbody></table></div>
    <div class="oe-add"><button type="button" data-oe-add>${icon("add-filter")}Add Line</button></div><div id="od-totals">${editTotals(o)}</div>`;
};
// Totals with a discount and VAT that can be a percentage or an amount
const editTotals = (o) => {
  const sum = orderSum(o), money = (n) => (n ? taka(n) : "৳ 0"), line = { discount: o.setup.discountOn === "line", vat: o.setup.vatOn === "line" };
  const row = (key, label, text, tone = "") => `<p${tone}><span>${label}</span>${line[key] ? "" : `<input class="oe-box" data-oe-sum="${key}" inputmode="decimal" autocomplete="off" aria-label="${label}" value="${o[key].value}" /><i role="radiogroup" aria-label="${label} type">${["%", "৳"].map((t) => `<button type="button" role="radio" data-oe-type="${key}" data-value="${t}" aria-checked="${t === o[key].type}">${t}</button>`).join("")}</i>`}<b data-sum="${key}">${text}</b></p>`;
  return `<div class="od-totals oe-sums"><p><span>Subtotal</span><b data-sum="sub">${money(sum.sub)}</b></p>${row("discount", "Discount", `− ${money(sum.discount)}`, ' class="less"')}${row("vat", o.setup.prices === "inclusive" ? "VAT incl." : "VAT", money(sum.vat))}<p class="od-total">Total<b data-sum="total">${money(sum.total)}</b></p>${!inEntry && sum.total > 100000 ? `<small>${icon("od-info")}Needs Finance Manager approval (over ৳ 1,00,000)</small>` : ""}</div>`;
};
// While typing only the figures change, so the cursor stays where it is
function refreshTotals() {
  const next = document.createElement("div");
  next.innerHTML = editTotals(orderDraft);
  for (const b of $("od-totals").querySelectorAll("[data-sum]")) b.textContent = next.querySelector(`[data-sum="${b.dataset.sum}"]`).textContent;
  const note = $("od-totals").querySelector("small"), now = next.querySelector("small");
  if (note && !now) note.remove(); else if (!note && now) $("od-totals").firstElementChild.append(now);
}

const BLANK_LINE = { item: "", qty: 0, price: 0 };
function editOrder(on) {
  orderDraft = on ? structuredClone(order) : null;
  document.body.classList.toggle("edit-order", on);
  openCustomize(false);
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
  else if (act === "save") { saveOrder(); if (orderDraft) return; } // not saved: stay on the empty item
  else if (act === "print") return openPrint();
  else if (act === "more") return orderMore(e.target.closest("button"), e.detail === 0);
  else return;
  $("od-tools").querySelector("button").focus({ preventScroll: true });
});
$("od-page").addEventListener("change", (e) => {
  const { oe, oeLine } = e.target.dataset, value = e.target.value;
  if (oe) {
    if (value || inEntry) orderDraft[oe] = value; // on a saved order a cleared date keeps the old one
    if (inEntry) {
      if (oe === "vendor" && value) {
        if (orderPanel) openOrderPanel({ kind: "vendor", name: value });
      } else if (oe === "vendor") openOrderPanel(null);
    }
    if (e.target.matches("select, [type=date]")) {
      drawOrderInfo();
      $("od-info").querySelector(`[data-oe="${oe}"]`).focus({ preventScroll: true });
      markPanelButtons();
    }
  } else if (oeLine === "item") {
    const at = +e.target.closest("tr").dataset.line, line = orderDraft.lines[at], filled = !line.item;
    Object.assign(line, { item: value, price: ITEMS.find((x) => x.name === value).price, qty: line.qty || 1 });
    const added = filled && orderDraft.lines.every((l) => l.item); // the last empty line was used, so the next one is ready
    if (added) orderDraft.lines.push({ ...BLANK_LINE });
    showOrderTab(orderTab);
    const next = $("od-panel").querySelector(`[data-line="${at}"] [data-oe-line="qty"]`) ?? $("od-panel").querySelector(`[data-line="${at}"] [data-oe-line]`);
    next.focus({ preventScroll: true });
    if (added) $("od-panel").querySelector("[data-oe-add]").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
});
$("od-page").addEventListener("input", (e) => {
  const { oe, oeLine } = e.target.dataset;
  if (oe && !e.target.matches("select, [type=date]")) orderDraft[oe] = e.target.value;
  const { oeSum } = e.target.dataset;
  if (oeSum) {
    const n = plainNumber(e.target.value);
    orderDraft[oeSum].value = orderDraft[oeSum].type === "%" ? Math.min(100, n) : n;
    return refreshTotals();
  }
  if (oeLine === "desc") orderDraft.lines[+e.target.closest("tr").dataset.line].desc = e.target.value;
  if (!["qty", "price", "tax", "disc"].includes(oeLine)) return;
  const row = e.target.closest("tr"), line = orderDraft.lines[+row.dataset.line], n = plainNumber(e.target.value);
  line[oeLine] = oeLine === "qty" ? Math.floor(n) : oeLine === "tax" || (oeLine === "disc" && orderDraft.discount.type === "%") ? Math.min(100, n) : Math.round(n * 100) / 100;
  const amount = row.querySelector("[data-oe-amount]");
  amount.textContent = taka(line.qty * line.price);
  amount.classList.toggle("full", line.qty * line.price > 0);
  refreshTotals();
});
// Quantity and price show a plain number while typing, and "2,000 pcs" or "৳ 42.50" after
for (const type of ["focusin", "focusout"]) $("od-page").addEventListener(type, (e) => {
  const key = e.target.dataset.oeLine, { oeSum } = e.target.dataset;
  if (oeSum && orderDraft) { // shows what is counted, such as 100 for 250 %
    if (type === "focusin") e.target.select(); else e.target.value = orderDraft[oeSum].value;
  }
  if (key !== "qty" && key !== "price") return;
  const line = orderDraft?.lines[+e.target.closest("tr").dataset.line];
  if (!line) return;
  e.target.value = !line[key] ? "" : type === "focusin" ? line[key] : key === "qty" ? qtyText(line) : taka(line.price);
  if (type === "focusin") e.target.select();
});
$("od-page").addEventListener("click", (e) => {
  const kind = e.target.closest("[data-oe-type]");
  if (kind) {
    const { oeType, value } = kind.dataset;
    if (orderDraft[oeType].type !== value) orderDraft[oeType] = { value: 0, type: value }; // 5 % and ৳ 5 are not the same
    $("od-totals").innerHTML = editTotals(orderDraft);
    return $("od-totals").querySelector(`[data-oe-type="${oeType}"][data-value="${value}"]`).focus({ preventScroll: true });
  }
  const remove = e.target.closest("[data-oe-remove]");
  if (remove) orderDraft.lines.splice(+remove.closest("tr").dataset.line, 1);
  else if (e.target.closest("[data-oe-add]")) orderDraft.lines.push({ ...BLANK_LINE });
  else return;
  showOrderTab(orderTab);
  const rows = $("od-panel").querySelectorAll('[data-oe-line="item"]');
  rows[rows.length - 1].focus({ preventScroll: Boolean(remove) });
});
