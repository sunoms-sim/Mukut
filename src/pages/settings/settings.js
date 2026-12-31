// Settings page, opened from the gear in the left rail. A visual demo: nothing here is saved.
const SETTINGS_NAV = [
  ["General Settings", "set-general"], ["Organization Settings", "qa-manufacturing"], ["User & Access Management", "set-users"],
  ["Security & System", "set-security"], ["Integrations & API", "set-integrations"], ["Workflow & Automation", "set-workflow"],
  ["Report Setting", "report"], ["AI setting", "set-ai"], ["Sales setting", "qa-sales"], ["Purchase setting", "purchase"],
  ["Inventory setting", "qa-inventory"], ["HR setting", "set-hr"],
];
const BRAND_COLOURS = [["Slate", "#304858"], ["Blue", "#2563eb"], ["Teal", "#0d9488"], ["Green", "#16a34a"], ["Purple", "#7c3aed"]];
// Each row: [label, kind, value, what the (i) beside it says]. In a "select", the first choice (or the one with a *) is the one in the design; the others are samples.
const SETTINGS = [
  ["Company logo & branding", [
    ["Company logo", "logo", "", "Shown in the menu and on your documents. Use a square PNG or SVG of at least 224 × 224 px."], ["Brand name", "input", "XYZ Builders"], ["Name on documents", "input", "XYZ Builders Limited"],
    ["Brand colour", "colour", "", "The colour of titles and lines on invoices, POs and reports. The app itself keeps its own colours."], ["Show logo on invoices, POs and reports", "switch", true, "Turn this off if you print on paper that already has your letterhead."]]],
  ["Company registration details", [
    ["Legal name", "input", "XYZ Builders Limited"], ["Company type", "select", ["Private limited company", "Public limited company", "Partnership", "Sole proprietorship"]],
    ["Date of incorporation", "input", "14 Mar 2019"], ["RJSC registration no.", "input", "C-148273/2019"], ["Trade licence no.", "input", "TRAD/DNCC/045812/2019", "The number on the licence from your city corporation or municipality. Update it when you renew the licence."],
    ["TIN", "input", "1234 5678 9012"], ["BIN (VAT)", "input", "000123456-0101"], ["Registered address", "input", "House 42, Road 11, Banani, Dhaka 1213"]]],
  ["Fiscal year", [
    ["Fiscal year starts", "select", ["1 July", "1 January", "1 April"]], ["Current fiscal year", "locked", "FY 2026–27 · 01 Jul 2026 – 30 Jun 2027"], ["First fiscal year", "input", "FY 2019–20"]]],
  ["Base currency", [
    ["Base currency", "locked", "BDT · Bangladeshi Taka (৳)", "Your books and reports are kept in this currency. It can’t be changed after the first transaction."], ["Currency symbol", "input", "৳"], ["Symbol position", "select", ["Before amount · ৳ 1,250", "After amount · 1,250 ৳"]]]],
  ["Multi-currency", [
    ["Use multiple currencies", "switch", true, "Lets you buy and sell in other currencies. Every amount is also saved in your base currency."], ["Exchange rate source", "select", ["Bangladesh Bank · daily at 10:00 AM", "Enter rates manually"]],
    ["Exchange gain/loss account", "select", ["7210 · Exchange gain or loss", "7220 · Realised exchange gain or loss", "7230 · Unrealised exchange gain or loss"]], ["USD · US Dollar", "switch", true, "When it is on, you can choose US Dollar on orders, invoices and payments. Turning it off does not change older records."], ["EUR · Euro", "switch", true, "When it is on, you can choose Euro on orders, invoices and payments. Turning it off does not change older records."],
    ["INR · Indian Rupee", "switch", true, "When it is on, you can choose Indian Rupee on orders, invoices and payments. Turning it off does not change older records."], ["CNY · Chinese Yuan", "switch", true, "When it is on, you can choose Chinese Yuan on orders, invoices and payments. Turning it off does not change older records."], ["Add a currency", "button", "Add currency", "Add another currency that you buy or sell in. Its rate comes from the exchange rate source above."]]],
  ["Date & time format", [
    ["Date format", "select", ["DD MMM YYYY · 11 Nov 2026", "DD/MM/YYYY · 11/11/2026", "YYYY-MM-DD · 2026-11-11"]], ["Time format", "select", ["12-hour · 02:40 PM", "24-hour · 14:40"]],
    ["Week starts on", "select", ["Saturday", "Sunday", "Monday"]]]],
  ["Number format", [
    ["Digit grouping", "select", ["Lakh · 12,34,567.00", "Million · 1,234,567.00"]], ["Decimal places", "select", ["2 · amounts, 3 · quantities", "2 · amounts, 2 · quantities"]],
    ["Negative numbers", "select", ["(1,250.00)", "-1,250.00"]]]],
  ["Language & localization", [
    ["Default language", "select", ["English", "বাংলা (Bangla)"]], ["Also available", "select", ["বাংলা (Bangla)", "English"]],
    ["Document language", "select", ["English + বাংলা on invoices", "English only", "বাংলা only"]], ["Amount in words", "locked", "Taka Four Lakh Eighty-Five Thousand Two Hundred Only", "An example of how totals are written on invoices. It follows the document language and the digit grouping."]]],
  ["Time zone", [
    ["Company time zone", "select", ["Asia/Dhaka · UTC+06:00", "Asia/Kolkata · UTC+05:30", "Asia/Dubai · UTC+04:00"]], ["Business hours", "input", "9:00 AM – 6:00 PM"], ["Daily jobs run at", "input", "11:30 PM", "Backups, exchange rates and scheduled reports start at this time, in your company’s time zone. Choose a time outside business hours."]]],
  ["Regional settings", [
    ["Country", "select", ["Bangladesh", "India", "United Arab Emirates", "United Kingdom", "United States"]], ["Weekend", "select", ["Friday & Saturday", "Friday", "Saturday & Sunday"]], ["Holiday calendar", "select", ["Bangladesh public holidays 2026", "Bangladesh bank holidays 2026", "No holiday calendar"]],
    ["Tax regime", "select", ["VAT & SD Act 2012", "No VAT"]], ["Standard VAT rate", "input", "15%"], ["Address format", "select", ["House, Road, Area, City Postcode", "Area, City Postcode, Country"]]]],
];

// now: what was chosen before, if anything
const settingControl = (label, kind, value, now) => {
  const name = `aria-label="${esc(label)}"`;
  if (kind === "input" || kind === "locked") return `<input type="text" autocomplete="off" ${name} value="${esc(now ?? value)}"${kind === "locked" ? " disabled" : ""} />`;
  if (kind === "select") {
    const choices = value.map((v) => v.replace("*", "")), on = now ?? (value.find((v) => v[0] === "*") ?? value[0]).replace("*", "");
    return `<label class="oe-box"><span>${esc(on)}</span>${icon("oe-chevron")}<select ${name}>${choices.map((v) => `<option${v === on ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
  }
  if (kind === "switch") return `<button type="button" class="switch" role="switch" aria-checked="${now ?? value}" ${name}></button>`;
  if (kind === "button") return `<button type="button" class="set-btn">${esc(value)}</button>`;
  if (kind === "photo") return '<div class="set-btns"><button type="button" class="set-btn" aria-label="Replace photo">Replace</button><button type="button" class="set-btn plain" aria-label="Remove photo">Remove</button></div>';
  if (kind === "logo") return '<div class="set-btns"><button type="button" class="set-btn" aria-label="Replace company logo">Replace</button><button type="button" class="set-btn plain" aria-label="Remove company logo">Remove</button></div>';
  if (kind === "pinned") return `<button type="button" class="oe-box" id="set-pinned" ${name}><span></span>${icon("oe-chevron")}</button>`;
  if (kind === "theme") return `<div class="set-themes" role="radiogroup" ${name}>${["Minimal", "Classic", "Cool"].map((t) => `<button type="button" role="radio" aria-checked="${t === (now ?? "Classic")}" data-value="${t}"><span class="set-look ${t.toLowerCase()}" aria-hidden="true"><i></i><i></i><i></i></span><span>${t}</span></button>`).join("")}</div>`;
  if (kind === "words") { // two lines: a name and what it means, or "Aa" in that size and the percentage
    const first = value.find(([, more]) => more === 14) ?? value[0];
    return `<div class="set-seg words" role="radiogroup" ${name}>${value.map(([v, more]) => `<button type="button" role="radio" aria-checked="${v === (now ?? first[0])}" data-value="${v}">${more > 0 ? `<b aria-hidden="true" style="font-size:${more}px">Aa</b>${v}` : `<b>${v}</b>${more}`}</button>`).join("")}</div>`;
  }
  return `<div class="set-seg" role="radiogroup" ${name}>${BRAND_COLOURS.map(([c, hex]) => `<button type="button" role="radio" aria-checked="${c === (now ?? "Slate")}" data-value="${c}" style="--dot:${hex}"><i></i>${c}</button>`).join("")}</div>`;
};
// The sections of a settings page. One without a title has no header.
const settingBoxes = (sections, chosen = {}) => sections.map(([title, rows]) => {
  const list = rows.map(([label, kind, value, info]) => `
      <div class="set-row" data-set="${esc(label)}">${kind === "logo" ? `<img class="set-logo" src="${company.large ?? company.logo}" width="56" height="56" alt="" />` : kind === "photo" ? `<img class="set-logo round" src="${myPhoto}" width="56" height="56" alt="" />` : ""}<span class="set-label${kind === "locked" ? " off" : ""}">${esc(label)}${info ? infoTip(label, info) : ""}</span>${settingControl(label, kind, typeof value === "string" ? value.replace("XYZ Builders", company.full) : value, chosen[label])}</div>`).join("");
  return title ? `<details class="set-box" open><summary>${esc(title)}${icon("chevron-down")}</summary>${list}</details>` : `<div class="set-box">${list}</div>`;
}).join("");
function drawSettings() {
  $("settings-page").innerHTML = `<h2>General Settings</h2><p>Changes apply to everyone in ${esc(company.full)}. Last updated 12 Dec 2026 by Mahmudul Hasan.</p>${settingBoxes(SETTINGS)}`;
}
drawSettings();

$("set-nav").innerHTML = SETTINGS_NAV.map(([label, img], i) => `
  <button type="button" class="side-item${i ? "" : " active"}"${i ? "" : ' aria-current="page"'}>${sideIcon(img)}<span class="row-label">${esc(label)}</span></button>`).join("");
$("set-nav").addEventListener("click", (e) => {
  const item = e.target.closest(".side-item");
  if (!item) return;
  if (item.hasAttribute("aria-current")) document.querySelector(".body").scrollTop = 0;
});

for (const page of document.querySelectorAll(".set")) page.addEventListener("click", (e) => { // Personalization and Accessibility have the same rows
  const el = e.target.closest('[role="switch"], [role="radio"]');
  if (!el) return;
  if (el.getAttribute("role") === "switch") el.setAttribute("aria-checked", el.getAttribute("aria-checked") !== "true");
  else for (const b of el.parentElement.children) b.setAttribute("aria-checked", b === el);
});

for (const page of document.querySelectorAll(".set")) page.addEventListener("change", (e) => { if (e.target.matches("select")) e.target.parentElement.querySelector("span").textContent = e.target.value; });

// As in the design, both buttons go back to Overview. Closing also puts the sample values back.
$("set-apply").addEventListener("click", () => goTo("Home"));
$("set-close").addEventListener("click", () => { drawSettings(); goTo("Home"); });
