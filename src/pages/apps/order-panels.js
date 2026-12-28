// Panels beside an order: the vendor, an item, or the order's activity. One is open at a time, instead of SIM AI.
$("od-split").insertAdjacentHTML("beforeend", '<aside class="oa" id="os" aria-label="Details"></aside>');

const vendorCard = (name, plain) => {
  if (newVendors[name] && !plain) return newVendorCard(name);
  const site = `${name.split(" ")[0].toLowerCase()}.example`, padma = name === "Padma Packaging Ltd.";
  return { type: "Vendor", name, initials: name.split(" ").slice(0, 2).map((w) => w[0]).join(""), page: "vendors",
    stats: [["os-warn", "Outstanding payables", padma ? "৳ 86,200.00" : "৳ 0.00"], ["os-ok", "Unused credits", "৳ 0.00"]],
    sections: [
      ["Contact details", [["Vendor ID", padma ? "VEN-00128" : `VEN-00${140 + VENDORS.indexOf(name)}`], ["Email", `info@${site}`, "link"], ["Phone", "+880 2 5500 1234"], ["Website", `www.${site}`, "link"], ["Tax ID", "123456789012"], ["Payment terms", "Net 30 days", "good"]]],
      ["Contact person", [["Full name", "Rafiq Ahmed"], ["Designation", "Sales Manager"], ["Mobile", "+880 1700 000000"], ["Email", `rafiq@${site}`, "link"], ["Department", "Sales & Accounts"]]],
      ["Address", [["Street address", "24 Tejgaon Industrial Area"], ["City", "Dhaka"], ["Postal code", "1208"], ["Country", "Bangladesh"]]],
    ],
    activity: [["Yesterday", [["event", "os-check", `${ORDER_NAME} was created`, "2:05 PM"]]], ["Today", [["event", "os-check", "Mia Chen updated the contact person", "9:40 AM"]]]] };
};
// One that was just added has only what was typed
const newVendorCard = (name) => {
  const x = newVendors[name], or = (v) => v || "—", id = `VEN-00${140 + VENDORS.indexOf(name)}`;
  return { ...vendorCard(name, true), stats: [["os-warn", "Outstanding payables", "৳ 0.00"], ["os-ok", "Unused credits", "৳ 0.00"]],
    sections: [["Contact details", [["Vendor ID", id], ["Email", or(x.email), x.email ? "link" : ""], ["Phone", or(x.phone)], ["Company", or(x.company)]]], ["Contact person", [["Full name", or(`${x.first} ${x.last}`.trim())]]]],
    activity: [["Today", [["event", "os-check", "Mustak Hossain added this vendor", x.time]]]] };
};
const itemCard = (name) => {
  const i = ITEMS.find((x) => x.name === name), n = (v) => `${v.toLocaleString("en-IN")} ${i.unit}`;
  return { type: "Item", name, initials: name[0], page: "stock-overview",
    stats: [["os-warn", "Stock on hand", n(i.stock)], ["os-ok", "Available stock", n(i.stock - i.reserved)]],
    sections: [
      ["Item details", [["SKU", i.sku], ["Category", "Packaging"], ["Item type", "Inventory item"], ["Unit", i.unit], ["Material", i.material], ["Status", "Active", "good"]]],
      ["Pricing & tax", [["Purchase price", taka(i.buy)], ["Sales price", taka(i.sell)], ["VAT rate", "15%"], ["Currency", "BDT", "link"], ["Valuation", "FIFO"]]],
      ["Inventory", [["Warehouse", "Main warehouse"], ["Reorder point", n(i.reorder)], ["Reserved stock", n(i.reserved)], ["Available stock", n(i.stock - i.reserved)]]],
    ],
    activity: [["Yesterday", [["event", "os-check", `Added to ${ORDER_NAME}`, "2:05 PM"]]], ["Today", [["event", "os-star", "SIM AI checked the stock level", "9:02 AM"]]]] };
};
// Activity entries: ["event", icon, text, time] or ["note", initials, name, time, text]
const orderActivity = [
  ["Yesterday", [["event", "os-check", "Mia Chen created this record", "2:05 PM"], ["note", "MC", "Mia Chen", "4:20 PM", "Ready for review, @Alex Kim."]]],
  ["Today", [["event", "os-star", "SIM AI detected a budget change", "9:02 AM"], ["note", "AK", "Alex Kim", "9:30 AM", "Budget confirmed with @Mia Chen."], ["event", "os-check", "Alex Kim updated the status to Approved", "10:15 AM"], ["note", "MC", "Mia Chen", "10:42 AM", "Thanks, @Alex Kim! I’ll share the approved record with the team."]]],
];
const logActivity = (entry) => orderActivity.at(-1)[1].push(entry);

const timeline = (days) => days.map(([day, entries]) => `<h3>${day}</h3><ol class="os-time">${entries.map(([kind, mark, text, time, note]) => `
  <li><i class="${mark === "os-check" ? "" : "blue"}">${kind === "event" ? icon(mark) : mark}</i><div><p><span${kind === "note" ? ' class="os-who"' : ""}>${esc(text)}</span><time>${time}</time></p>${note ? `<blockquote>${esc(note)}</blockquote>` : ""}</div></li>`).join("")}</ol>`).join("");
const closeButton = (label) => `<button type="button" class="os-close" data-os-close aria-label="Close ${label}">${icon("close")}</button>`;
function cardHtml(c, tab) {
  const body = tab ? `<div class="os-log">${timeline(c.activity)}</div>` : `<div class="os-stats">${c.stats.map(([img, label, value]) => `<div><small>${icon(img)}${label}</small><strong>${esc(value)}</strong></div>`).join("")}</div>
    ${c.sections.map(([title, rows]) => `<details open><summary>${title}${icon("os-chevron")}</summary><dl>${rows.map(([k, v, tone]) => `<div><dt>${k}</dt><dd${tone ? ` class="${tone}"` : ""}>${esc(v)}</dd></div>`).join("")}</dl></details>`).join("")}`;
  return `<div class="os-head"><b>${c.initials}</b><div><small>${c.type}</small><a href="${VIEWS.Apps.hash}/${c.page}" target="_blank" rel="noopener" title="Open ${c.type.toLowerCase()} page in a new tab"><span>${esc(c.name)}</span>${icon("os-open")}</a></div>${closeButton(c.type.toLowerCase())}</div>
    <div class="od-tabs" role="tablist" aria-label="${c.type}">${["Details", "Activity"].map((t, i) => `<button type="button" role="tab" data-os-tab="${i}" aria-selected="${i === tab}">${t}</button>`).join("")}</div>
    <div class="os-body" role="tabpanel">${body}</div>`;
}
const activityHtml = () => `<div class="os-title"><h2>Activity</h2>${closeButton("activity")}</div>
  <div class="os-body os-log" id="os-log">${timeline(orderActivity)}</div>
  <form class="os-write" id="os-write"><textarea id="os-comment" rows="2" aria-label="Write a comment" placeholder="Write a comment… type @ to mention"></textarea>
    <div><button type="button" aria-label="Attach a file">${icon("os-attach")}</button><button type="button" data-os-mention aria-label="Mention someone">${icon("os-mention")}</button><button type="submit" class="od-convert">Post</button></div></form>`;

let orderPanel = null; // { kind: "vendor" | "item" | "activity", name }
function openOrderPanel(next, tab = 0) {
  if (next) {
    $("os").innerHTML = next.kind === "activity" ? activityHtml() : cardHtml(next.kind === "vendor" ? vendorCard(next.name) : itemCard(next.name), tab);
    $("os").setAttribute("aria-label", next.kind === "activity" ? "Activity" : next.name);
    if (aiPanel.shown()) setAppAi(false);
    openCustomize(false);
  }
  orderPanel = next;
  $("od-split").classList.toggle("os-open", Boolean(next));
  markPanelButtons();
  if (next?.kind === "activity") $("os-log").scrollTop = $("os-log").scrollHeight;
}
// The button that opened the panel looks pressed
function markPanelButtons() {
  $("od-page").querySelectorAll("[data-os]").forEach((b) => b.setAttribute("aria-expanded", b.dataset.os === orderPanel?.kind && (b.dataset.name ?? "") === (orderPanel.name ?? "")));
}
$("od-page").addEventListener("click", (e) => {
  const b = e.target.closest("[data-os], [data-os-close], [data-os-tab], [data-os-mention]");
  if (!b) return;
  const { os, name, osTab } = b.dataset;
  if (os) openOrderPanel(b.getAttribute("aria-expanded") === "true" ? null : { kind: os, name });
  else if (osTab) { openOrderPanel(orderPanel, +osTab); $("os").querySelector(`[data-os-tab="${osTab}"]`).focus({ preventScroll: true }); }
  else if ("osMention" in b.dataset) {
    $("os-comment").setRangeText("@", $("os-comment").selectionStart, $("os-comment").selectionEnd, "end");
    $("os-comment").focus();
  } else {
    const from = [...$("od-page").querySelectorAll('[data-os][aria-expanded="true"]')][0];
    openOrderPanel(null);
    from?.focus({ preventScroll: true });
  }
});
$("od-page").addEventListener("submit", (e) => {
  if (e.target.id !== "os-write") return;
  e.preventDefault();
  const text = $("os-comment").value.trim();
  if (!text) return $("os-comment").focus();
  logActivity(["note", "MH", "Mustak Hossain", clock(), text]);
  openOrderPanel(orderPanel);
  $("os-comment").focus();
});
