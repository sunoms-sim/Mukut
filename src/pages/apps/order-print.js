// Print preview of the order as an A4 page. Print and Save as PDF both use the browser's print window.
document.body.insertAdjacentHTML("beforeend", `<dialog class="op" id="op" aria-labelledby="op-title">
  <header><div><h2 id="op-title">Print preview</h2><small id="op-about"></small></div>
    <span class="op-zoom"><button type="button" data-op-zoom="-10" aria-label="Zoom out">${icon("op-minus")}</button><b id="op-size" role="status"></b><button type="button" data-op-zoom="10" aria-label="Zoom in">${icon("op-plus")}</button></span>
    <button type="button" class="set-apply" data-op-print>${icon("op-print")}<span>Print</span></button><button type="button" class="od-convert" data-op-print>${icon("op-save")}<span>Save as PDF</span></button>
    <button type="button" class="set-close" data-op-close aria-label="Close print preview">${icon("close-red")}</button></header>
  <div class="op-canvas" id="op-canvas" tabindex="0"><div class="op-sheet" id="op-sheet"></div></div></dialog>`);

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function inWords(n) { // 158700 -> One Lakh Fifty-Eight Thousand Seven Hundred
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  const [size, name] = [[1e7, "Crore"], [1e5, "Lakh"], [1000, "Thousand"], [100, "Hundred"]].find(([s]) => n >= s);
  return `${inWords(Math.floor(n / size))} ${name} ${inWords(n % size)}`.trim();
}
const amountInWords = (total) => {
  const whole = Math.floor(total), paisa = Math.round((total - whole) * 100);
  return `Taka ${inWords(whole) || "Zero"}${paisa ? ` and ${inWords(paisa)} Paisa` : ""} only`;
};
const bare = (n) => taka(paisa(n)).replace("৳ ", "");

function sheetHtml(o) {
  const v = vendorCard(o.vendor).sections, get = (section, key) => v[section]?.[1].find(([k]) => k === key)?.[1].replace("—", "") ?? "", sum = orderSum(o);
  const pay = o.terms.startsWith("Net") ? `Payment within ${o.terms.slice(4)} days of receiving a correct invoice and goods.` : "Payment is due on receipt of a correct invoice and goods.";
  const pairs = (rows) => rows.map(([k, x]) => `<p><span>${k}</span><b>${esc(x)}</b></p>`).join("");
  return `<div class="op-top"><i>SIM</i><address><strong>SIM Industries Ltd.</strong>Plot 12, BSCIC Industrial Estate, Gazipur 1700<br />BIN 001234567-0101 · +880 2-9812345<br />procurement@simindustries.com</address>
      <div><h1>PURCHASE ORDER</h1>${pairs([["PO No.", o.no ?? ORDER_NAME], ["Date", shortDate(o.date)], ["Status", o.status ?? "Open"]])}</div></div>
    <div class="op-parties"><div><h4>Vendor</h4><strong>${esc(o.vendor)}</strong>${[get(1, "Full name") && `Attn: ${get(1, "Full name")}`, [get(2, "Street address"), `${get(2, "City")} ${get(2, "Postal code")}`.trim()].filter(Boolean).join(", "), [get(0, "Email"), get(0, "Phone")].filter(Boolean).join(" · ")].filter(Boolean).map((text) => `<p>${esc(text)}</p>`).join("")}</div>
      <div><h4>Ship to</h4><strong>SIM Industries Ltd.</strong><p>${esc(o.shipping)}</p></div>
      <div class="op-pairs"><h4>Order details</h4>${pairs([["Expected delivery", shortDate(o.delivery)], ["Payment terms", o.terms], ["Currency", "BDT"], ["Contract", "PC-2026-12"]])}</div></div>
    <table><thead><tr><th>#</th><th>Item &amp; description</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${o.lines.map((l, n) => {
      const i = ITEMS.find((x) => x.name === l.item);
      return `<tr><td>${n + 1}</td><td>${esc(l.item)}<small>${esc([i.code, i.spec].filter(Boolean).join(" · "))}</small></td><td>${qtyText(l)}</td><td>${bare(l.price)}</td><td>${bare(l.qty * l.price)}</td></tr>`;
    }).join("")}</tbody></table>
    <div class="op-sum"><div><h4>Amount in words</h4><p>${amountInWords(sum.total)}</p></div><div class="op-pairs">${pairs([["Subtotal", taka(sum.sub)], ...(sum.discount ? [["Discount", `− ${taka(sum.discount)}`]] : []), [vatLabel(o), taka(sum.vat)], ["Total", taka(sum.total)]])}</div></div>
    <div class="op-terms"><h4>Terms &amp; conditions</h4><ol><li>Deliver to the address above between 9 AM and 5 PM, Sunday–Thursday.</li><li>Quote this PO number on all invoices, delivery challans and packages.</li><li>Goods are subject to inspection; rejected items will be returned at the vendor’s cost.</li><li>${pay}</li></ol></div>
    <div class="op-signs"><p><b>Prepared by</b>Mustak Hossain · Procurement</p><p><b>Approved by</b>Karim Rahman · Finance Manager</p><p><b>Vendor acceptance</b>Signature &amp; date</p></div>
    <div class="op-end"><span>This is a system-generated purchase order · SIM Industries ERP</span><span id="op-pages"></span></div>`;
}
let printZoom = 100;
function setPrintZoom(percent) {
  printZoom = Math.min(200, Math.max(30, percent));
  $("op-sheet").style.zoom = printZoom / 100;
  $("op-size").textContent = `${printZoom}%`;
}
let printFrom = null; // the button of the row it was opened from
// An order of the list, to print: its own number, vendor, dates, status and total. The list has no items, so it gets two sample ones that add up to the total.
function printedRow([no, vendor, date, delivery, , status, , total]) {
  const sub = total / 1.15, at = +no.slice(-4), lines = [0.62, 0.38].map((part, i) => {
    const item = ITEMS[(at + i) % 4], qty = Math.max(1, Math.round((sub * part) / item.price));
    return { item: item.name, qty, price: (sub * part) / qty };
  });
  return { ...order, no, status, vendor, date, delivery, lines, discount: { value: 0, type: "%" }, vat: { value: 15, type: "%" }, setup: defaultSetup() };
}
function openPrint(o = order, from = null) {
  printFrom = from;
  $("op-sheet").innerHTML = sheetHtml(o);
  $("op").showModal();
  setPrintZoom(100);
  const pages = Math.ceil(($("op-sheet").offsetHeight - 2) / 1123);
  $("op-about").textContent = `${o.no ?? ORDER_NAME} · A4 portrait · ${pages} page${pages > 1 ? "s" : ""}`;
  $("op-pages").textContent = pages > 1 ? "" : "Page 1 of 1";
  setPrintZoom(Math.min(100, Math.floor(($("op-canvas").clientWidth - 24) / 794 * 10) * 10)); // fit narrow screens
  $("op-canvas").scrollTo(0, 0);
}
$("op").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (e.target === $("op") || (b && "opClose" in b.dataset)) $("op").close(); // the dimmed page counts as the dialog itself
  else if (b?.dataset.opZoom) setPrintZoom(printZoom + +b.dataset.opZoom);
  else if (b) window.print();
});
$("op").addEventListener("close", () => (printFrom ?? $("od-tools").querySelector('[data-od="print"]'))?.focus({ preventScroll: true, focusVisible: !printFrom }));

// All parts of the order page are loaded: open it if the address asks for it
{ const [page, , id] = route(); openOrder(page === "#apps" ? id : ""); }
