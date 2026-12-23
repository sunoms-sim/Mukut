// Sample answers for the SIM AI demo. Nothing here is live: swap answerFor() for a real AI service later.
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
const shortEmail = {
  agent: "Sales agent", thinking: "Shortening the email…", secs: 1.2, used: "2 records", next: EMAIL_NEXT.slice(1),
  text: `Subject: Update on your order SO-2026-1184

Dear Mr. Karim,

We are sorry that your order SO-2026-1184 is 4 days late because of a raw-paper shortage. We will dispatch it on 16 Dec 2026 and cover the delivery charge.

Best regards,
Mahmudul Hasan · XYZ builder`,
};
const banglaEmail = {
  agent: "Sales agent", thinking: "Translating to Bangla…", secs: 1.9, used: "2 records", next: ["Make it shorter", "Send from my account"],
  text: `বিষয়: আপনার অর্ডার SO-2026-1184 সম্পর্কে আপডেট

প্রিয় জনাব করিম,

ধৈর্য ধরার জন্য আপনাকে ধন্যবাদ। আমাদের গাজীপুর প্ল্যান্টে কাঁচা কাগজের সংকটের কারণে আপনার অর্ডার SO-2026-1184 (১,২০০টি করোগেটেড কার্টন এবং ৩০০ রোল প্যাকিং টেপ) ৪ দিন দেরি হচ্ছে। আমরা ১৬ ডিসেম্বর ২০২৬ তারিখে এটি পাঠাব এবং ডেলিভারি চার্জ আমরাই বহন করব।

অসুবিধার জন্য আমরা দুঃখিত।

শুভেচ্ছান্তে,
মাহমুদুল হাসান · XYZ builder`,
};
const sendEmail = { agent: "Sales agent", thinking: "Checking your email account…", secs: 0.8, text: "This is a demo, so no email account is connected and nothing was sent. You can copy the draft above and send it yourself.", next: ["Make it shorter", "Translate to Bangla"] };
const q4Impact = {
  agent: "Finance agent", thinking: "Building the Q4 P&L scenario…", secs: 3.6, used: "59 records",
  text: `If all 17 late orders slip to January:

• Q4 revenue drops by ৳ 6.12 L.
• Q4 gross profit drops by about ৳ 1.92 L, at the current 31.4% gross margin.
• The sales aren't lost. They move into January, so Q1 2027 goes up by the same amount.

Shipping the largest order, SO-2026-1184, would protect about a quarter of the revenue at risk.`,
  next: ["Which orders are late this week?", "Draft a polite email to Meghna Traders about the delay."],
};
const lowStock = {
  agent: "Inventory agent", thinking: "Checking stock at Gazipur…", secs: 1.6, used: "12 records",
  text: "12 items at Gazipur are below their reorder level. These are the most urgent, with a suggested order quantity:",
  list: { title: "Low stock · Gazipur WH", count: 12, cols: ["Code", "Item", "In stock", "Reorder level", "Order qty"], showing: "Showing 5 of 12",
    rows: [["PKG-BX-512", "Corrugated box, 5-ply", "340", "1,000", "2,000"], ["PKG-TP-048", "Packing tape, 48 mm", "45", "150", "200"], ["PKG-SF-500", "Stretch film", "12", "40", "50"], ["PKG-LB-100", "Shipping labels", "800", "2,500", "5,000"], ["PKG-BW-030", "Bubble wrap", "6", "20", "30"]] },
  actions: ["Create reorder", "Edit quantities"], open: true, next: ["Which orders are late this week?"],
};
const meghnaQuote = {
  agent: "Sales agent", thinking: "Drafting the quotation…", secs: 1.7, used: "2 records",
  text: "Here's a draft quotation for Meghna Traders, based on their last order and contract prices. Review it before you send it.",
  record: { type: "Quotation", id: "Draft", status: "Draft", ...orderLines, fields: [["Customer", "Meghna Traders"], ["Based on", "SO-2026-1184"], ["Warehouse", "Gazipur WH"], ["Sales rep", "Rahim Uddin"]] },
  actions: ["Save quotation", "Edit"], next: ["Which orders are late this week?"],
};
const pendingPOs = {
  agent: "Purchase agent", thinking: "Checking purchase orders…", secs: 1.1, used: "3 records", text: "1 purchase order in the sample data is waiting for approval:",
  list: { title: "Waiting for approval", count: 1, cols: ["Order", "Vendor", "Created", "Status", "Amount"], dotted: true, showing: "Showing 1 of 1", total: "৳ 1,58,700", rows: [["PO-2026-0452", "Padma Packaging", "11 Nov 2026", "Pending", "৳ 1,58,700"]] },
  actions: ["Approve", "Review"], open: true, next: ["Show overdue bills"],
};
const overdueBills = {
  agent: "Finance agent", thinking: "Checking bills…", secs: 1.0, used: "2 records", text: "1 bill in the sample data is overdue:",
  list: { title: "Overdue bills", count: 1, cols: ["Bill", "Vendor", "Due", "Status", "Amount"], dotted: true, showing: "Showing 1 of 1", total: "৳ 86,200", rows: [["BILL-2026-0318", "Padma Packaging", "10 Nov 2026", "Overdue", "৳ 86,200"]] },
  actions: ["Pay bill", "Remind me"], open: true, next: ["Which POs are waiting for approval?"],
};
const padma = { agent: "Purchase agent", thinking: "Looking up Padma Packaging…", secs: 1.2, used: "5 records", text: "Padma Packaging has 3 open POs worth ৳ 2.4 L and 1 overdue bill.", next: ["Which POs are waiting for approval?", "Show overdue bills"] };
const notInDemo = {
  agent: "Demo", thinking: "Thinking…", secs: 0.9,
  text: "I'm a demo, so I can only answer a few sample questions for now. Try one of these:",
  next: ["Which orders are late this week?", "How does this affect December revenue?", "Low stock items in Gazipur", "Show overdue bills"],
};

// First match wins, so the more specific questions come first.
const ANSWERS = [
  [/^padma/i, padma],
  [/shorter|shorten/i, shortEmail], [/bangla|bengali|বাংলা/i, banglaEmail], [/send .*account|send (it|the email)/i, sendEmail],
  [/e-?mail/i, delayEmail], [/\bq4\b|p&l|profit|slip/i, q4Impact], [/quot(e|ation)/i, meghnaQuote],
  [/low stock|reorder|stock/i, lowStock], [/\bpos?\b|purchase order|approv/i, pendingPOs], [/\bbills?\b/i, overdueBills],
  [/biggest|largest|1184/i, biggestOrder], [/revenue|december/i, decemberRevenue], [/late|delay|orders?\b/i, lateOrders],
];
const answerFor = (question) => (ANSWERS.find(([re]) => re.test(question)) || [null, notInDemo])[1];

// The pinned chat from the design. The last question is answered live.
const DEMO_CHAT = [
  ["Which orders are late this week?", "9:02 AM", lateOrders], ["Open the biggest one.", "9:04 AM", biggestOrder],
  ["How does this affect December revenue?", "9:07 AM", decemberRevenue], ["Draft a polite email to Meghna Traders about the delay.", "9:10 AM", delayEmail],
  ["Now show the Q4 P&L impact if these orders slip to January.", "9:12 AM", q4Impact],
];
