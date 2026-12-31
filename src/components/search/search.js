// Search pop-up. Sample records only: replace RECORDS with real data when a backend exists.
const DOT = { "Pending approval": "#c97f0a", Approved: "var(--ink)", Overdue: "#d93b3b", Sent: "var(--ink)" };
const RECORDS = [
  { group: "Vendors", icon: "result-vendor", title: "Padma Packaging Ltd.", meta: "V-00128 · Tejgaon, Dhaka", name: "Padma Packaging",
    insight: "Padma Packaging has 3 open POs worth ৳ 2.4 L and 1 overdue bill." },
  { group: "Vendors", icon: "result-vendor", title: "Karim Steel Ltd", meta: "V-00104 · Chattogram", name: "Karim Steel" },
  { group: "Vendors", icon: "result-vendor", title: "Delta Cement", meta: "V-00091 · Narayanganj", name: "Delta Cement" },
  { group: "Customers", icon: "result-vendor", title: "Rahman Traders", meta: "C-00217 · Mirpur, Dhaka" },
  { group: "Purchase orders", icon: "result-purchase", title: "PO-2026-0452 · Padma Packaging", meta: "Created 11 Nov · ৳ 1,58,700", status: "Pending approval" },
  { group: "Purchase orders", icon: "result-purchase", title: "PO-2026-0451 · Padma Packaging", meta: "Created 08 Nov · ৳ 62,400", status: "Approved" },
  { group: "Purchase orders", icon: "result-purchase", title: "PO-2026-0412 · Karim Steel Ltd", meta: "Created 02 Nov · ৳ 3,20,000", status: "Approved" },
  { group: "Bills", icon: "result-bill", title: "BILL-2026-0318 · Padma Packaging", meta: "Due 10 Nov · ৳ 86,200", status: "Overdue" },
  { group: "Bills", icon: "result-bill", title: "BL-0934 · Delta Cement", meta: "Due 28 Dec · ৳ 1,12,000", status: "Pending approval" },
  { group: "Invoices", icon: "result-bill", title: "INV-1187 · Rahman Traders", meta: "Due 05 Jan · ৳ 74,500", status: "Sent" },
  { group: "Products", icon: "result-product", title: "Corrugated box, 5-ply", meta: "PKG-BX-512 · supplied by Padma Packaging" },
  { group: "Reports", icon: "result-report", title: "Profit & Loss", meta: "Favorite report" },
  { group: "Reports", icon: "result-report", title: "Aged Receivables", meta: "Favorite report" },
  { group: "Reports", icon: "result-report", title: "Sales by Customer", meta: "Favorite report" },
  { group: "Reports", icon: "result-report", title: "Stock Valuation", meta: "Favorite report" },
  { group: "Reports", icon: "result-report", title: "VAT Return", meta: "Favorite report" },
  { group: "Reports", icon: "result-report", title: "Purchase Analysis by Vendor", meta: "Favorite report", byVendor: true },
];
// What a result opens, as [view, page]: orders and bills open the sample record card, vendors and products their list, reports the sample report.
const RESULT_PAGES = {
  Vendors: ["Apps", "vendors"], Customers: ["Apps", "customers"], Products: ["Apps", "stock-overview"], Reports: ["Report", "profit-loss"],
  "Purchase orders": ["Apps", "purchase-orders/po-00332"], Bills: ["Apps", "bills/po-00332"], Invoices: ["Apps", "invoices/po-00332"],
};
// Besides records, a search finds the lists in Apps and the chats in SIM AI by name.
const searchLists = () => APPS.flat().flatMap(([app, img, pages]) => pages.map((name) => ({ group: "Lists", icon: img, title: name, meta: app, open: ["Apps", pageSlug(name) === FIRST_PAGE ? "" : pageSlug(name)] })));
const searchChats = () => ["ai-pinned", "ai-recent"].flatMap((from) => [...$(from).querySelectorAll("[data-chat]")].map((b) => ({ group: "SIM AI chats", icon: "ai", title: b.textContent.trim(), meta: from === "ai-pinned" ? "Pinned chat" : "Recent chat", open: ["SIM AI", b.dataset.chat] })));
const TRY_ASKING = ["Which POs are waiting for approval?", "Show overdue bills", "Low stock items in Gazipur"];
const FILLER = new Set(["a", "all", "by", "for", "in", "month", "my", "of", "show", "the", "this"]);

// Recent searches, until the page is refreshed
let recent = ["PO-2026-0452", "Overdue bills this month", "Padma Packaging"];
const saveRecent = (list) => {
  recent = list.slice(0, 5);
};
const remember = (q) => q && saveRecent([q, ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase())]);

const box = $("search"), input = $("search-input"), body = $("search-body");
let selected = 0, shownResults = [];

const wordsOf = (q) => {
  const all = q.toLowerCase().split(/\s+/).filter(Boolean), useful = all.filter((w) => !FILLER.has(w));
  return useful.length ? useful : all;
};
const mark = (text, words) => {
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? `<b>${esc(part)}</b>` : esc(part))).join("");
};
const find = (words) => {
  const matches = (text) => words.every((w) => text.toLowerCase().includes(w));
  const vendor = words.join("").length > 2 && RECORDS.find((r) => r.name && matches(r.title));
  const isReport = (r) => r.group === "Reports";
  const all = [...RECORDS.filter((r) => !isReport(r)), ...searchLists(), ...RECORDS.filter(isReport), ...searchChats()];
  const results = all.flatMap((r) => {
    if (r.byVendor && vendor) return [{ ...r, meta: `Filtered to ${vendor.name}` }];
    return matches(`${r.title} ${r.meta} ${r.status || ""} ${r.group}`) ? [r] : [];
  });
  return { results, insight: vendor && vendor.insight };
};

function render() {
  const q = input.value.trim();
  body.removeAttribute("role");
  input.setAttribute("aria-expanded", "false");
  input.removeAttribute("aria-activedescendant");
  body.scrollTop = 0;

  if (!q) {
    body.innerHTML = (recent.length ? `<h2>Recent searches</h2>${recent.map((r, i) => `
      <div class="recent-row">
        <button type="button" class="again" data-again="${i}">${icon("history")}<span class="row-label">${esc(r)}</span></button>
        <button type="button" class="remove" data-remove="${i}" aria-label="Remove ${esc(r)}">${icon("remove")}</button>
      </div>`).join("")}` : "") + `<h2>Try asking</h2>
      <div class="chips">${TRY_ASKING.map((t) => `<button type="button" class="chip" data-ask="${esc(t)}">${icon("ai-small")}${esc(t)}</button>`).join("")}</div>`;
    return;
  }

  const words = wordsOf(q), { results, insight } = find(words);
  shownResults = results;
  if (!results.length) {
    body.innerHTML = `<div class="none"><i>${icon("search")}</i><strong>No results for “${esc(q)}”</strong>
      <span>Check the spelling, or let SIM AI look for it in another way.</span>
      <button type="button" class="ask" data-ask="${esc(q)}">Ask SIM AI instead →</button></div>`;
    return;
  }
  let group = "";
  body.innerHTML = (insight ? `<div class="answer"><span class="tile">${icon("ai")}</span><p>${esc(insight)}</p>
      <button type="button" class="ask" data-ask="${esc(q)}">Ask AI →</button></div>` : "") + results.map((r, i) => `
    ${r.group !== group ? `<h2>${esc(group = r.group)}</h2>` : ""}
    <div class="result" role="option" id="result-${i}">
      <span class="tile">${icon(r.icon)}</span>
      <span class="result-text"><span>${mark(r.title, words)}</span><span class="meta">${mark(r.meta, words)}</span></span>
      ${r.status ? `<span class="status"><i style="background:${DOT[r.status]}"></i>${esc(r.status)}</span>` : ""}
      <span class="kbd" aria-hidden="true">↵</span>
    </div>`).join("");
  body.setAttribute("role", "listbox");
  input.setAttribute("aria-expanded", "true");
  select(0, false);
}

// Draws with motion. Opening: the search box drops in, the list unrolls under it and its rows follow one by one. Typing: the pop-up glides to its new height, and only what is new comes in.
const EASE = "cubic-bezier(.22, 1, .36, 1)";
let sizing = null;
function drawSearch(opening) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, known = new Set(opening ? [] : [...body.children].map((el) => el.textContent));
  const from = opening ? box.firstElementChild.offsetHeight + 2 : box.offsetHeight;
  sizing?.cancel();
  render();
  if (calm) return;
  const to = box.offsetHeight;
  if (opening) box.animate([{ opacity: 0, transform: "translateY(-20px)" }, { opacity: 1, offset: .35 }, { opacity: 1, transform: "none" }], { duration: 380, easing: EASE });
  if (from !== to) {
    box.classList.toggle("sizing", body.scrollHeight <= body.clientHeight); // no scroll bar on the way
    sizing = box.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: opening ? 460 : 260, delay: opening ? 60 : 0, easing: EASE, fill: "backwards" });
    sizing.onfinish = sizing.oncancel = () => box.classList.remove("sizing");
  }
  [...body.children].filter((el) => !known.has(el.textContent)).slice(0, 14).forEach((el, i) => el.animate(
    [{ opacity: 0, transform: `translateY(${opening ? 12 : 6}px)`, filter: `blur(${opening ? 3 : 1}px)` }, { opacity: 1, transform: "none", filter: "blur(0)" }],
    { duration: opening ? 380 : 220, delay: opening ? 120 + 32 * i : 12 * i, easing: EASE, fill: "backwards" }));
}

function select(i, scroll = true) {
  const rows = [...body.querySelectorAll(".result")];
  if (!rows.length) return;
  selected = (i + rows.length) % rows.length;
  rows.forEach((r, n) => { r.classList.toggle("on", n === selected); r.setAttribute("aria-selected", n === selected); });
  input.setAttribute("aria-activedescendant", rows[selected].id);
  if (scroll) rows[selected].scrollIntoView({ block: "nearest" });
}

function openResult() {
  const result = shownResults[selected];
  remember(input.value.trim());
  goTo(...(result.open ?? RESULT_PAGES[result.group]));
}

// Hand a question over to SIM AI, in a new chat.
function ask(question) {
  leaveFirst(() => {
    goTo("SIM AI");
    sendMessage(question);
  });
}

addOverlay("Search", { el: box, icon: "nav-search", onOpen() { input.value = ""; drawSearch(true); input.focus({ preventScroll: true }); } });
input.addEventListener("input", () => drawSearch());
input.addEventListener("keydown", (e) => {
  if (e.isComposing) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], row = body.querySelector(".result.on");
  if (step && row) { e.preventDefault(); select(selected + step); }
  if (e.key === "Enter" && row) { e.preventDefault(); openResult(); }
});
body.addEventListener("pointermove", (e) => {
  const row = e.target.closest(".result");
  if (row && !row.classList.contains("on")) select([...body.querySelectorAll(".result")].indexOf(row), false);
});
body.addEventListener("click", (e) => {
  const el = e.target.closest("[data-again], [data-remove], [data-ask], .result");
  if (!el) return;
  if (el.dataset.ask) return ask(el.dataset.ask);
  if (el.dataset.remove) { saveRecent(recent.filter((_, i) => i !== +el.dataset.remove)); drawSearch(); }
  else if (el.dataset.again) { input.value = recent[+el.dataset.again]; drawSearch(); }
  else {
    select([...body.querySelectorAll(".result")].indexOf(el), false);
    return openResult();
  }
  input.focus();
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && currentView !== "Companies") { e.preventDefault(); showOverlay("Search"); }
});

syncView();
