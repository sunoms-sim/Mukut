// Add new vendor / Add new item: the panel beside an order, opened from the search list of a field (components/form/picker.js).
// What is added is chosen in the order at once. It's a demo: it lasts until the site is reloaded.
const newVendors = {}; // name -> what was typed, for the vendor panel (order-panels.js)
const ADD_FORMS = {
  vendor: { title: "Add vendor", exists: (name) => VENDORS.some((v) => v.toLowerCase() === name.toLowerCase()),
    fields: [["name", "Vendor name <i>*</i>", "Enter name"], ["email", "Email", "Enter email", "email"], ["first", "First name", "Enter first name"], ["last", "Last name", "Enter last name"], ["phone", "Phone number", "Enter phone number", "tel"], ["company", "Company", "Enter company name"]],
    save(x) { VENDORS.push(x.name); newVendors[x.name] = { ...x, time: clock() }; } },
  item: { title: "Add item", exists: (name) => ITEMS.some((i) => i.name.toLowerCase() === name.toLowerCase()),
    fields: [["name", "Item name <i>*</i>", "Enter name"], ["spec", "Size or type", "For example: 18×12×10 in"], ["code", "Item code", "Enter code"], ["unit", "Unit", ["pcs", "rolls", "boxes", "kg", "sets"]], ["price", "Unit price", "0.00", "decimal"]],
    save(x) {
      const price = plainNumber(x.price);
      ITEMS.push({ name: x.name, unit: x.unit, spec: x.spec, code: x.code, sku: `CODE-${String(ITEMS.length + 1).padStart(4, "0")}`, material: "—", onHand: 0, price, last: 0, buy: price, sell: 0, stock: 0, reserved: 0, reorder: 0 });
    } },
};
$("od-split").insertAdjacentHTML("beforeend", '<div class="ad-scrim" id="ad-scrim"></div><aside class="ad" id="ad" role="dialog" aria-labelledby="ad-title"></aside>');

let adding = null; // { kind, at }: at is the line of the order, for an item
const addValues = () => Object.fromEntries([...$("ad").querySelectorAll("[data-ad]")].map((el) => [el.dataset.ad, el.value.trim()]));
const addTarget = ({ kind, at }) => (kind === "vendor" ? $("od-info").querySelector('[data-oe="vendor"]') : $("od-panel").querySelector(`[data-line="${at}"] [data-oe-line="item"]`));
function checkAdd() { // says what is wrong, and Save waits for a good name
  const { name, email = "" } = addValues(), { exists } = ADD_FORMS[adding.kind];
  const wrong = { name: name && exists(name) ? `This ${adding.kind} already exists.` : "", email: email && !/^\S+@\S+\.\S+$/.test(email) ? "Enter a full email address." : "" };
  for (const note of $("ad").querySelectorAll("[data-ad-wrong]")) note.textContent = note.dataset.adWrong === "email" && document.activeElement?.dataset.ad === "email" ? "" : wrong[note.dataset.adWrong]; // not while the address is being typed
  $("ad-save").disabled = !name || Boolean(wrong.name || wrong.email);
}
// Nothing can be done with the order itself until the panel is closed
function pauseOrder(on) {
  for (const b of document.querySelectorAll("#en-send, #en-draft, #od-actions :is(.set-apply, .od-convert), #od-tools button, .page-head .set-ai")) b.disabled = on;
}
function askToClose(leave) { // leave: the whole order is being closed, with the button in the page header
  const { kind } = adding;
  askFirst({ title: leave ? "Close without saving?" : `Close “${ADD_FORMS[kind].title}”?`, note: leave ? `The new ${kind} and this order are not saved.` : `The new ${kind} is not saved yet.`,
    text: leave ? "If you close now, everything you entered on this page will be lost." : `If you close now, what you entered for the new ${kind} will be lost. Your order stays as it is.`,
    yes: "Close", no: "Keep editing" }, () => { closeAdd(!leave); if (leave) closeOrder(); });
}
function openAdd(kind, field, typed) {
  const { title, fields } = ADD_FORMS[kind];
  openOrderPanel(null);
  openCustomize(false);
  if (aiPanel.shown()) setAppAi(false);
  adding = { kind, at: field.closest("tr")?.dataset.line };
  const box = ([key, label, hint, type = "text"]) => (Array.isArray(hint) ? imSelect(label, `data-ad="${key}"`, hint, hint[0])
    : `<input class="oe-box" data-ad="${key}" ${type === "decimal" ? 'inputmode="decimal"' : `type="${type}"`} maxlength="80" autocomplete="off" placeholder="${hint}" value="${key === "name" ? esc(typed) : ""}" aria-label="${label.replace(/ <.*/, "")}" />`);
  $("ad").innerHTML = `<div class="os-title"><h2 id="ad-title">${title}</h2><button type="button" class="os-close" data-ad-close aria-label="Close">${icon("close")}</button></div>
    <form id="ad-form" novalidate><div class="ad-body">${fields.map((f) => editBox(f[1], box(f) + (["name", "email"].includes(f[0]) ? `<small data-ad-wrong="${f[0]}" role="status"></small>` : ""))).join("")}</div>
    <div class="cz-foot"><button type="button" class="od-convert" data-ad-close>Cancel</button><button type="submit" class="set-apply" id="ad-save">Save</button></div></form>`;
  checkAdd();
  $("od-split").classList.add("ad-open");
  $("od-card").inert = true;
  pauseOrder(true);
  $("ad").querySelector("input").focus({ preventScroll: true });
}
function closeAdd(focus) {
  if (!adding) return;
  const was = adding;
  adding = null;
  $("od-split").classList.remove("ad-open");
  $("od-card").inert = false;
  pauseOrder(false);
  if (focus) addTarget(was)?.focus({ preventScroll: true });
}
function saveAdd() {
  const was = adding, x = addValues();
  ADD_FORMS[was.kind].save(x);
  closeAdd();
  if (was.kind === "vendor") drawOrderInfo(); else showOrderTab(orderTab); // its list has the new one now
  const field = addTarget(was);
  field.value = x.name;
  field.dispatchEvent(new Event("change", { bubbles: true }));
  showToast(was.kind === "vendor" ? "Vendor added" : "Item added", `${x.name} is selected in this order.`);
}
$("od-page").addEventListener("fp-add", (e) => openAdd(e.target.dataset.add, e.target, e.detail));
$("ad").addEventListener("input", checkAdd);
for (const type of ["focusin", "focusout"]) $("ad").addEventListener(type, () => { if (adding) setTimeout(() => adding && checkAdd()); });
$("ad").addEventListener("change", (e) => { if (e.target.matches("select")) e.target.closest(".oe-box").querySelector("span").textContent = e.target.value; });
$("ad").addEventListener("submit", (e) => { e.preventDefault(); if (!$("ad-save").disabled) saveAdd(); });
$("ad").addEventListener("click", (e) => { if (e.target.closest("[data-ad-close]")) askToClose(); });
$("ad").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); askToClose(); } });
document.querySelector(".page-head").addEventListener("click", (e) => { // before the buttons' own work
  if (!adding || !e.target.closest("#en-close, #od-close, #od-back")) return;
  e.stopPropagation();
  askToClose(true);
}, true);
