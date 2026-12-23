// SIM AI demo content. Nothing here is live.
// Every question a person asks gets this message. Swap demoReply for a real AI service later.
const DEMO_MESSAGE = "This is a demonstration environment designed to showcase the system's interface, features, and overall functionality. Please note that it is not connected to any live APIs, external services, or third-party platforms. All displayed information, records, transactions, and interactions are for demonstration purposes only and may be simulated or preconfigured. Any actions performed within this demo will not trigger real-world operations, update external systems, or affect actual business data.";
const demoReply = { agent: "Demo", thinking: "Thinking…", secs: 0.9, text: DEMO_MESSAGE };

// Ready-made answers used in the sample chats below
const lateOrders = {
  agent: "Sales agent", thinking: "Checking sales orders…", secs: 1.8, used: "17 records",
  text: "17 sales orders are past their delivery date this week. Here are the largest:",
  list: {
    title: "Late sales orders · this week", count: 17, cols: ["Order", "Customer", "Due", "Delay", "Amount"], dotted: true, showing: "Showing 5 of 17", total: "৳ 6,12,400",
    rows: [
      ["SO-2026-1184", "Meghna Traders", "9 Dec 2026", "4 days", "৳ 1,58,700"], ["SO-2026-1171", "Shwapno Retail", "10 Dec 2026", "3 days", "৳ 98,250"],
      ["SO-2026-1165", "Akij Plastics", "8 Dec 2026", "5 days", "৳ 86,400"], ["SO-2026-1179", "Bengal Foods Ltd.", "11 Dec 2026", "2 days", "৳ 64,800"],
      ["SO-2026-1158", "Pran-RFL Group", "7 Dec 2026", "6 days", "৳ 52,300"], ["SO-2026-1190", "Square Toiletries", "12 Dec 2026", "1 day", "৳ 41,600"],
      ["SO-2026-1162", "ACI Logistics", "9 Dec 2026", "4 days", "৳ 38,900"], ["SO-2026-1187", "Rahimafrooz", "11 Dec 2026", "2 days", "৳ 31,450"],
    ],
  },
  actions: ["Notify customers", "Reschedule"], open: true,
  next: ["Open the biggest one.", "How does this affect December revenue?"],
};
const orderLines = { items: [["Corrugated carton, 5-ply", "1,200 pcs", "৳ 1,02,000"], ["Packing tape, 48 mm", "300 rolls", "৳ 36,000"]], subtotal: "৳ 1,38,000", vat: "৳ 20,700", total: "৳ 1,58,700" };
const biggestOrder = {
  agent: "Sales agent", thinking: "Opening SO-2026-1184…", secs: 0.9, used: "1 record",
  text: "SO-2026-1184 for Meghna Traders is the largest late order — 4 days past due.",
  record: { type: "Sales order", id: "SO-2026-1184", status: "Late · 4 days", ...orderLines,
    fields: [["Customer", "Meghna Traders"], ["Order date", "2 Dec 2026"], ["Due date", "9 Dec 2026"], ["Warehouse", "Gazipur WH"], ["Sales rep", "Rahim Uddin"]] },
  actions: ["Reschedule", "Notify customer"], open: true,
  next: ["Draft a polite email to Meghna Traders about the delay.", "How does this affect December revenue?"],
};
const decemberRevenue = {
  agent: "Finance agent", thinking: "Forecasting December revenue…", secs: 3.1, used: "42 records",
  text: "If nothing ships, December revenue lands 3.1% under plan. Most of it is still recoverable.",
  report: {
    title: "December revenue at risk", period: "1–31 Dec 2026 · forecast", total: "৳ 6.42 Cr",
    metrics: [["Forecast revenue", "৳ 6.42 Cr", "Plan ৳ 6.62 Cr", "up"], ["At risk (late orders)", "৳ 6.12 L", "17 orders", "up"], ["Gap to plan", "−3.1%", "if nothing ships", "down"]],
    chart: { title: "Revenue by branch", max: 150, ticks: [0, 50, 100, 150], bars: [["Dhaka HQ", 132], ["Gazipur", 78], ["Chattogram", 50], ["Narayanganj", 31], ["Sylhet", 24]] },
    findings: ["Dhaka HQ carries 58% of the at-risk value.", "Shipping 11 orders by 24 Dec keeps December within 1% of plan."],
  },
  actions: ["Export", "Schedule weekly"], open: true,
  next: ["Draft a polite email to Meghna Traders about the delay.", "Now show the Q4 P&L impact if these orders slip to January."],
};
const EMAIL_NEXT = ["Make it shorter", "Translate to Bangla", "Send from my account"];
const delayEmail = {
  agent: "Sales agent", thinking: "Writing the email…", secs: 2.2, used: "2 records", next: EMAIL_NEXT, keepNext: true,
  text: `Subject: Update on your order SO-2026-1184

Dear Mr. Karim,

Thank you for your patience. Your order SO-2026-1184 (1,200 corrugated cartons and 300 rolls of packing tape) is running 4 days late because of a raw-paper shortage at our Gazipur plant. We will dispatch it on 16 Dec 2026 and cover the delivery charge.

We are sorry for the inconvenience.

Best regards,
Mahmudul Hasan · XYZ builder`,
};
const q4Impact = {
  agent: "Finance agent", thinking: "Building the Q4 P&L scenario…", secs: 3.6, used: "59 records",
  text: `If all 17 late orders slip to January:

• Q4 revenue drops by ৳ 6.12 L.
• Q4 gross profit drops by about ৳ 1.92 L, at the current 31.4% gross margin.
• The sales aren't lost. They move into January, so Q1 2027 goes up by the same amount.

Shipping the largest order, SO-2026-1184, would protect about a quarter of the revenue at risk.`,
  next: ["Which orders are late this week?", "Draft a polite email to Meghna Traders about the delay."],
};
const supplierQuotes = {
  agent: "Purchase agent", secs: 1.6, used: "3 records", text: "I compared the 3 quotes for 2,000 corrugated boxes (5-ply):",
  list: { title: "Supplier quotes · PKG-BX-512", count: 3, cols: ["Vendor no.", "Vendor", "Unit price", "Lead time", "Total"], showing: "Showing 3 of 3",
    rows: [["V-00156", "Buriganga Packaging", "৳ 60.00", "10 days", "৳ 1,20,000"], ["V-00128", "Padma Packaging Ltd.", "৳ 62.00", "7 days", "৳ 1,24,000"], ["V-00142", "Jamuna Cartons", "৳ 64.50", "5 days", "৳ 1,29,000"]] },
  actions: ["Create purchase order", "Ask for new quotes"], open: true,
};
const quoteAdvice = {
  agent: "Purchase agent", secs: 1.3, used: "4 records",
  text: `I'd choose Padma Packaging.

• Buriganga is the cheapest at ৳ 1,20,000, but takes 10 days.
• Padma costs ৳ 4,000 more and arrives 3 days sooner.
• Jamuna is the fastest, but costs ৳ 9,000 more than Buriganga.

This item is already below its reorder level at Gazipur, so the shorter wait is worth the small difference.`,
};
const checkIns = {
  agent: "Purchase agent", secs: 1.4, used: "3 records", text: "Here are 3 suggested check-ins for next week. Nothing has been sent yet.",
  list: { title: "Supplier check-ins", count: 3, cols: ["Vendor no.", "Vendor", "Date", "Time", "Topic"], showing: "Showing 3 of 3",
    rows: [["V-00128", "Padma Packaging Ltd.", "14 Dec 2026", "11:00 AM", "Open POs"], ["V-00104", "Karim Steel Ltd", "15 Dec 2026", "3:00 PM", "Delivery"], ["V-00091", "Delta Cement", "16 Dec 2026", "10:30 AM", "Pricing"]] },
  actions: ["Send invites", "Change times"],
};
const padmaAgenda = {
  agent: "Purchase agent", secs: 1.1, used: "5 records",
  text: `Suggested agenda for Padma Packaging:

1. Open orders: 3 POs worth ৳ 2.4 L. Ask for a delivery date for each.
2. Overdue bill: BILL-2026-0318 for ৳ 86,200 was due on 10 Nov. Agree on a payment date.
3. Lead time: ask if 7 days can come down to 5 for repeat orders.`,
};
const shippingCosts = {
  agent: "Finance agent", secs: 2.7, used: "200 records", text: "December shipping is estimated at ৳ 1.84 L, about 8% more than November.",
  report: {
    title: "Shipping cost estimate", period: "1–31 Dec 2026 · estimate", total: "৳ 1.84 L",
    metrics: [["Estimated cost", "৳ 1.84 L", "Nov ৳ 1.70 L", "down"], ["Cost per order", "৳ 920", "200 orders", "up"], ["Change", "+8.2%", "vs November", "down"]],
    chart: { title: "Shipping cost by branch", unit: "K", max: 75, ticks: [0, 25, 50, 75], bars: [["Dhaka HQ", 72], ["Gazipur", 48], ["Chattogram", 36], ["Narayanganj", 16], ["Sylhet", 12]] },
    findings: ["Dhaka HQ makes up 39% of the cost.", "Gazipur and Narayanganj cost ৳ 64K together. Shared trips could lower this."],
  },
  actions: ["Export", "Schedule weekly"], open: true,
};
const labelChanges = {
  agent: "Inventory agent", secs: 1.5, used: "2 records",
  text: `These parts of the corrugated box label (PKG-LB-100) need updating:

• Product name: change to "Corrugated box, 5-ply".
• Item code: show PKG-BX-512 under the barcode.
• Address: use the Gazipur warehouse address.
• Handling icons: add "Keep dry" and "This side up".`,
};
const labelBrief = {
  agent: "Inventory agent", secs: 1.2, used: "2 records",
  text: `Subject: Label update for PKG-BX-512

Hello,

Please update our corrugated box label. We need the new product name (Corrugated box, 5-ply), the item code under the barcode, the Gazipur warehouse address, and the "Keep dry" and "This side up" icons.

Could you send the first version by 17 Dec 2026?

Thank you,
Mahmudul Hasan · XYZ builder`,
};
const newDates = {
  agent: "Sales agent", secs: 1.7, used: "5 records", text: "Here are proposed delivery dates for the 5 largest late orders. Please confirm them before we tell customers.",
  list: { title: "Proposed delivery dates", count: 5, cols: ["Order", "Customer", "Was due", "New date", "Amount"], showing: "Showing 5 of 5", total: "৳ 4,60,450",
    rows: [["SO-2026-1184", "Meghna Traders", "9 Dec 2026", "16 Dec 2026", "৳ 1,58,700"], ["SO-2026-1171", "Shwapno Retail", "10 Dec 2026", "15 Dec 2026", "৳ 98,250"], ["SO-2026-1165", "Akij Plastics", "8 Dec 2026", "16 Dec 2026", "৳ 86,400"], ["SO-2026-1179", "Bengal Foods Ltd.", "11 Dec 2026", "17 Dec 2026", "৳ 64,800"], ["SO-2026-1158", "Pran-RFL Group", "7 Dec 2026", "15 Dec 2026", "৳ 52,300"]] },
  actions: ["Confirm dates", "Notify customers"], open: true,
};
const vatChecklist = {
  agent: "Finance agent", secs: 1.8, used: "1 report",
  text: `Checklist for the November 2026 VAT return:

1. Match sales invoices with the sales register.
2. Match purchase bills with the purchase register.
3. Collect VAT deduction certificates from customers.
4. Check credit notes and debit notes.
5. Pay any VAT due and keep the challan.
6. Submit the return (Mushak 9.1) by 15 Dec 2026.

Ask your accountant to check the figures before you submit.`,
};

// Sample chats in the side menu: title, day, then [question, time, answer].
// In the first one, from the design, the last question is answered while you watch.
const SAMPLE_CHATS = {
  reorder: ["Reorder packaging materials", "Today · 13 Dec 2026", [
    ["Which orders are late this week?", "9:02 AM", lateOrders], ["Open the biggest one.", "9:04 AM", biggestOrder],
    ["How does this affect December revenue?", "9:07 AM", decemberRevenue], ["Draft a polite email to Meghna Traders about the delay.", "9:10 AM", delayEmail],
    ["Now show the Q4 P&L impact if these orders slip to January.", "9:12 AM", q4Impact]]],
  quotes: ["Compare supplier quotes", "12 Dec 2026", [["Compare the supplier quotes for corrugated boxes.", "4:15 PM", supplierQuotes], ["Which one should I choose?", "4:18 PM", quoteAdvice]]],
  "check-in": ["Schedule supplier check-in", "12 Dec 2026", [["Plan check-ins with our main suppliers next week.", "2:40 PM", checkIns], ["What should I discuss with Padma Packaging?", "2:43 PM", padmaAgenda]]],
  shipping: ["Review shipping cost estimates", "11 Dec 2026", [["Review our shipping cost estimates for December.", "11:20 AM", shippingCosts]]],
  label: ["Update product label artwork", "10 Dec 2026", [["What needs to change on the corrugated box label?", "3:05 PM", labelChanges], ["Write a short brief for the designer.", "3:08 PM", labelBrief]]],
  delivery: ["Confirm delivery dates", "13 Dec 2026", [["Suggest new delivery dates for the largest late orders.", "9:30 AM", newDates]]],
  vat: ["VAT return checklist", "9 Dec 2026", [["Give me a checklist for the November VAT return.", "10:10 AM", vatChecklist]]],
};
