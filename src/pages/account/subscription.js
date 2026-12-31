// Subscription (#subscription): the plan of the open organization, what it uses, how it is paid and its invoices. A demo: changes last until the page is refreshed.
const PLAN_PRICES = { Starter: 7500, Business: 18500 }; // a month; paid yearly it is 10% less
const planWhole = (n) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;
const freshPlan = () => ({ name: "Business", yearly: true, ends: false, card: "Visa •••• 4417", backup: "bKash Merchant · 01711-xxx-482", renew: "On", contact: "Fatema Begum · Finance", email: "billing@xyzbuilders.com.bd", address: "House 42, Road 11, Banani, Dhaka 1213" });
const plans = {}; // one per organization
const planNow = () => (plans[company.id] ??= { ...freshPlan(), ...(/trial/.test(company.plan) && { trial: true, card: "Not added yet", backup: "", contact: "Mustak Hossain", email: "mustak@xyzbuilders.com", address: "Not added yet" }) });
const PLAN_USE = [["Users", 38, 50, "", "seats", "12 seats left"], ["Companies & branches", 3, 5, "", "", "Dhaka HQ, Gazipur, Chattogram"], ["Storage", 62, 100, " GB", "", "Mostly attachments and scans"], ["AI credits · December", 8640, 10000, "", "", "Resets 01 Jan 2027"]];
const TRIAL_USE = [["Users", 4, 10, "", "seats", "6 seats left"], ["Companies & branches", 2, 5, "", "", "3 left"], ["Storage", 1, 100, " GB", "", "Mostly attachments"], ["AI credits · December", 320, 1000, "", "", "Resets 01 Jan 2027"]];
const INVOICES = [ // number, what for, date, period, status, amount with VAT
  ["INV-SIM-2607", "Business plan · yearly", "01 Jul 2026", "Jul 2026 – Jun 2027", "Paid", 229770], ["INV-SIM-2611", "HR & Payroll add-on", "01 Nov 2026", "Nov 2026 – Jun 2027", "Paid", 27600],
  ["INV-SIM-2612", "AI credits top-up · 5,000", "18 Dec 2026", "One-time", "Due 18 Dec", 2875], ["INV-SIM-2507", "Business plan · yearly", "01 Jul 2025", "Jul 2025 – Jun 2026", "Paid", 207000],
  ["INV-SIM-2412", "Starter → Business upgrade", "12 Dec 2024", "Dec 2024 – Jun 2025", "Paid", 84525],
];
const planPill = (text, dot) => `<span class="po-status" style="--dot:${dot}">${esc(text)}</span>`;
function drawPlan() {
  const p = planNow(), month = PLAN_PRICES[p.name] * (p.yearly ? .9 : 1), facts = (list) => `<dl>${list.filter(([, v]) => v).map(([k, v, tone]) => `<div><dt>${k}</dt><dd${tone ? ` class="${tone}"` : ""}>${esc(v)}</dd></div>`).join("")}</dl>`;
  const bills = p.trial ? [] : INVOICES, paid = p.trial && p.card !== "Not added yet";
  $("ps-page").innerHTML = `<h2>Subscription</h2><p>Your plan, usage and billing for ${esc(company.full)}. Only owners and billing admins can make changes.</p>
    <section class="sb-plan"><div><h3>${p.name} plan${p.trial ? planPill("Trial", "#c97f0a") : p.ends ? planPill("Ends soon", "#d93b3b") : planPill("Active", "#1f9d55")}${planPill(p.yearly ? "Yearly · save 10%" : "Monthly", "var(--ink)")}</h3>
      <p class="sb-price"><b>${planWhole(p.yearly ? month * 12 : month)}</b> / ${p.yearly ? `year · ${planWhole(month)} a month` : "month"}</p>
      <p>${p.trial ? `Free until 18 Jan 2027 · ${paid ? "The plan starts after that" : "Add a payment method to keep your plan"}` : p.ends ? "Ends on 01 Jul 2027 · You can use everything until then" : `Renews on ${p.yearly ? "01 Jul 2027" : "31 Jan 2027"} · Auto-renew ${p.renew.toLowerCase()} · VAT 15% added at checkout`}</p></div>
      <div class="sb-do">${p.ends ? '<button type="button" class="set-apply" data-sb="resume">Keep my plan</button>' : `<button type="button" class="set-apply" data-sb="up">Upgrade to Enterprise</button><button type="button" class="od-convert" data-sb="change">Change plan</button><button type="button" class="set-btn plain" data-sb="cancel">Cancel plan</button>`}</div></section>
    <section class="sb-use" aria-label="Usage">${(p.trial ? TRIAL_USE : PLAN_USE).map(([what, used, most, unit, noun, note]) => `<div class="${used / most > .8 ? "high" : ""}"><span>${what}</span><p><b>${used.toLocaleString("en-IN")}${unit}</b> of ${most.toLocaleString("en-IN")}${unit}${noun && ` ${noun}`}</p><i role="meter" aria-label="${esc(what)}" aria-valuemin="0" aria-valuemax="${most}" aria-valuenow="${used}"><i style="width:${used / most * 100}%"></i></i><small>${esc(note)}</small></div>`).join("")}</section>
    <div class="ig-about sb-pay"><section><h3>Payment method</h3>${facts([["Pay with", p.card], ["Backup", p.backup], ["Auto-renew", p.renew, p.renew === "On" ? "good" : "off"]])}<button type="button" class="od-convert" data-sb="pay">Change payment method</button></section>
      <section><h3>Billing contact</h3>${facts([["Billed to", company.name === "XYZ builder" ? "XYZ Builders Limited" : company.full], ["Contact", p.contact], ["Email", p.email], ["Address", p.address]])}<button type="button" class="od-convert" data-sb="contact">Edit billing details</button></section></div>
    <div class="ac-head"><h3>Invoices</h3>${bills.length ? `<button type="button" class="od-convert" data-sb="all">${icon("op-save")}Download all</button>` : ""}</div>
    ${bills.length ? `<div class="ac-table"><table><thead><tr>${["Invoice", "Description", "Date", "Period", "Status", "Amount", "Action"].map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${bills.map(([no, what, date, period, status, sum]) => `<tr><th scope="row">${no}</th><td><b>${esc(what)}</b></td><td>${date}</td><td>${period}</td><td>${planPill(status, status === "Paid" ? "#1f9d55" : "#c97f0a")}</td><td><b>${planWhole(sum)}</b></td><td><button type="button" class="po-view" data-sb-pdf="${no}" aria-label="Open ${no} as PDF">PDF</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="ac-none">No invoices yet. The first one comes when your trial ends.</p>'}`;
}
// The invoice as a real PDF, in the same preview as attached files
function invoicePage([no, what, date, period, status, sum]) {
  const net = sum / 1.15, money = (n) => `৳ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return [[48, 70, 22, "Mukut", 1], [430, 70, 16, "INVOICE", 1], [430, 90, 10, no], [430, 105, 10, date], ["line", 48, 130, 547], [48, 160, 10, "Billed to", 1], [48, 177, 11, "XYZ Builders Limited"], [48, 193, 10, "House 42, Road 11, Banani, Dhaka 1213"], [48, 209, 10, "BIN 000123456-0101"],
    [430, 160, 10, "Status", 1], [430, 177, 11, status], ["line", 48, 245, 547], [48, 265, 10, "Description", 1], [300, 265, 10, "Period", 1], [450, 265, 10, "Amount", 1], ["line", 48, 277, 547], [48, 300, 11, what], [300, 300, 11, period], [450, 300, 11, money(net)], ["line", 48, 320, 547],
    [330, 345, 11, "Subtotal"], [450, 345, 11, money(net)], [330, 365, 11, "VAT 15%"], [450, 365, 11, money(sum - net)], [330, 390, 12, "Total", 1], [450, 390, 12, money(sum), 1], [48, 780, 9, "Sample invoice from the Mukut demo. Not a tax document."]];
}
const invoiceFile = (list, name) => ({ name, file: new File([simplePdf(list.map(invoicePage))], name, { type: "application/pdf" }) });

$("ps-page").addEventListener("click", (e) => {
  const b = e.target.closest("[data-sb], [data-sb-pdf]");
  if (!b) return;
  const p = planNow(), { sb, sbPdf } = b.dataset, set = (more, title, text) => {
    const was = { ...p };
    Object.assign(p, more);
    drawPlan();
    showToast(title, text, ["Undo", () => { Object.assign(p, was); if (ownPage === "Subscription") drawPlan(); }]);
  };
  if (sbPdf) return openFile(invoiceFile([INVOICES.find(([no]) => no === sbPdf)], `${sbPdf}.pdf`), b);
  if (sb === "all") { saveAttached(invoiceFile(INVOICES, "Mukut invoices.pdf")); return showToast("Invoices downloaded", `${INVOICES.length} invoices in one PDF`); }
  if (sb === "resume") return set({ ends: false }, "Your plan goes on", "It renews on 01 Jul 2027");
  if (sb === "cancel") return askFirst({ title: "Cancel your plan?", note: `${p.name} plan · ${company.full}`, text: p.trial ? "The trial ends now and nobody can add records any more. You can still view and export them." : "You can use everything until 01 Jul 2027. After that, records can be viewed and exported, but not changed.", yes: "Cancel plan", no: "Keep my plan", danger: true }, () => set({ ends: true }, "Plan cancelled", "You can use it until 01 Jul 2027"));
  if (sb === "change") {
    const price = ([name, n]) => `${name} · ${planWhole(n)} a month`, choices = Object.entries(PLAN_PRICES).map(price);
    return openForm({ title: "Change plan", button: "Change plan", from: b, fields: [["plan", "Plan", "select", { choices, value: price([p.name, PLAN_PRICES[p.name]]) }], ["pay", "Pay", "select", { choices: ["Yearly · save 10%", "Monthly"], value: p.yearly ? "Yearly · save 10%" : "Monthly", note: "The new plan starts with your next bill." }]],
      done: ({ plan, pay }) => { const name = plan.split(" ")[0], yearly = pay[0] === "Y"; if (name !== p.name || yearly !== p.yearly) set({ name, yearly }, "Plan changed", `${name} · ${yearly ? "yearly" : "monthly"}`); } });
  }
  if (sb === "up") return openForm({ title: "Upgrade to Enterprise", button: "Send", from: b, lead: "Unlimited users and branches, single sign-on and your own support contact. Tell us what you need and we send you a price.", fields: [["users", "How many users?", "select", { choices: ["51–100", "101–250", "More than 250"] }], ["why", "What do you need?", "area", { placeholder: "For example: single sign-on for 80 people" }]],
    done: ({ users, why }) => { addTicket({ subject: "Upgrade to Enterprise", topic: "Subscription", text: `${users} users. ${why}`.trim() }); showToast("Request sent", "We reply within 4 working hours", ["View", () => goTo("Help Center")]); } });
  if (sb === "pay") return openForm({ title: "Change payment method", button: "Save", from: b, fields: [["card", "Pay with", "select", { choices: ["Visa •••• 4417", "bKash Merchant · 01711-xxx-482", "Bank transfer"], value: p.trial && !/•|bKash|Bank/.test(p.card) ? "" : p.card }], ["backup", "Backup", "select", { choices: ["No backup", "bKash Merchant · 01711-xxx-482", "Bank transfer"], value: p.backup || "No backup", note: "Used when the first one does not work." }], ["renew", "Auto-renew", "select", { choices: ["On", "Off"], value: p.renew }]],
    check: ({ card, backup }) => card === backup && ["backup", "Choose another one than above"], done: ({ card, backup, renew }) => set({ card, renew, backup: backup === "No backup" ? "" : backup }, "Payment method saved", card) });
  openForm({ title: "Edit billing details", button: "Save", from: b, fields: [["contact", "Contact", "text", { value: p.contact, need: true }], ["email", "Email", "email", { value: p.email, need: true, note: "Invoices are sent here." }], ["address", "Address", "area", { value: p.address }]], done: (values) => set(values, "Billing details saved", values.email) });
});
