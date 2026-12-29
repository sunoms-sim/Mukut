// Add new vendor / Add new item: a pop-up over the order, opened from the search list of a field (components/form/picker.js).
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
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="ad" aria-labelledby="ad-title"></dialog>');

let adding = null; // { kind, at, first }: at is the line of the order, for an item; first is what the form opened with
const addDrafts = {}; // kind -> what Draft kept, for the next time it is opened
const addValues = () => Object.fromEntries([...$("ad").querySelectorAll("[data-ad]")].map((el) => [el.dataset.ad, el.value.trim()]));
const addTarget = ({ kind, at }) => (kind === "vendor" ? $("od-info").querySelector('[data-oe="vendor"]') : $("od-panel").querySelector(`[data-line="${at}"] [data-oe-line="item"]`));
function checkAdd() { // says what is wrong, and Save waits for a good name
  const { name, email = "" } = addValues(), { exists } = ADD_FORMS[adding.kind];
  const wrong = { name: name && exists(name) ? `This ${adding.kind} already exists.` : "", email: email && !/^\S+@\S+\.\S+$/.test(email) ? "Enter a full email address." : "" };
  for (const note of $("ad").querySelectorAll("[data-ad-wrong]")) note.textContent = note.dataset.adWrong === "email" && document.activeElement?.dataset.ad === "email" ? "" : wrong[note.dataset.adWrong]; // not while the address is being typed
  $("ad-save").disabled = !name || Boolean(wrong.name || wrong.email);
  $("ad-draft").disabled = !Object.entries(addValues()).some(([key, value]) => value && key !== "unit"); // the unit always has one
}
const addFilled = () => Boolean(adding) && JSON.stringify(addValues()) !== adding.first;
function askToClose() {
  if (!addFilled()) return closeAdd(true); // nothing to lose
  const { kind } = adding;
  askFirst({ title: `Close “${ADD_FORMS[kind].title}”?`, note: `The new ${kind} is not saved yet.`, text: `If you close now, what you entered for the new ${kind} will be lost. Your order stays as it is.`,
    yes: "Close", no: "Keep editing" }, () => closeAdd(true));
}
function openAdd(kind, field, typed) {
  const { title, fields } = ADD_FORMS[kind], kept = typed && typed !== addDrafts[kind]?.name ? {} : addDrafts[kind] ?? {}; // another name starts a new one
  adding = { kind, at: field.closest("tr")?.dataset.line };
  const box = ([key, label, hint, type = "text"]) => (Array.isArray(hint) ? imSelect(label, `data-ad="${key}"`, hint, kept[key] ?? hint[0])
    : `<input class="oe-box" data-ad="${key}" ${type === "decimal" ? 'inputmode="decimal"' : `type="${type}"`} maxlength="80" autocomplete="off" placeholder="${hint}" value="${esc(kept[key] ?? "")}" aria-label="${label.replace(/ <.*/, "")}" />`);
  $("ad").innerHTML = `<form id="ad-form" novalidate><header><h2 id="ad-title">${title}</h2><button type="submit" class="set-apply" id="ad-save">${icon("ad-save")}Save</button>
      <button type="button" class="od-convert" id="ad-draft">Draft</button><button type="button" class="set-close" data-ad-close aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${fields.map((f) => editBox(f[1], box(f) + (["name", "email"].includes(f[0]) ? `<small data-ad-wrong="${f[0]}" role="status"></small>` : ""))).join("")}</div></div></form>`;
  adding.first = JSON.stringify(addValues());
  const name = $("ad").querySelector("input");
  if (typed) name.value = typed;
  checkAdd();
  $("ad").showModal();
  name.focus({ preventScroll: true });
}
function closeAdd(focus) {
  if (!adding) return;
  const was = adding;
  adding = null;
  $("ad").close();
  if (focus) addTarget(was)?.focus({ preventScroll: true });
}
function draftAdd() {
  const { kind } = adding;
  addDrafts[kind] = addValues();
  closeAdd(true);
  showToast(`${kind === "vendor" ? "Vendor" : "Item"} saved as draft`, `Choose “Add new ${kind}” to finish it.`);
}
function saveAdd() {
  const was = adding, x = addValues();
  ADD_FORMS[was.kind].save(x);
  if (JSON.stringify(addDrafts[was.kind]) === was.first) delete addDrafts[was.kind]; // it was the draft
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
$("ad").addEventListener("click", (e) => {
  if (e.target.closest("#ad-draft")) draftAdd();
  else if (e.target === $("ad") || e.target.closest("[data-ad-close]")) askToClose(); // the dimmed page counts as the dialog itself
});
$("ad").addEventListener("cancel", (e) => { e.preventDefault(); askToClose(); });
$("ad").addEventListener("close", () => closeAdd()); // however the browser closed it
$("ad").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); askToClose(); } });
