// Scheduled tasks and Prompt library: the sample data and what each page is made of. They are drawn in pages/sim-ai/records.js,
// with the same list, details and form as the pages in Apps. Changes last until the page is refreshed.
const AGENTS = ["Sales agent", "Purchase agent", "Inventory agent", "Finance agent"];
const ME = "Mustak Hossain";

/* ---------- Scheduled tasks ---------- */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const REPEATS = ["Every day", "Working days (Sun–Thu)", ...DAYS.map((d) => `Every ${d}`), "First day of the month"];
const DELIVERY = ["In the app", "In the app and by email", "By email"], ON_FAIL = ["Try again after 15 minutes", "Tell me right away", "Skip until the next run"];
const TASK = { by: ME, on: true, deliver: "In the app", people: ME, onFail: ON_FAIL[0], runs: 0, failed: 0 };
// results: a short line for each earlier run, newest first; answer: what the last run said
const tasks = [
  { id: "TASK-0008", name: "Late orders summary", about: "List late sales orders and the amount at risk.", agent: "Sales agent", repeat: "Working days (Sun–Thu)", time: "09:00", runs: 42, failed: 1, deliver: DELIVERY[1], people: "Mustak Hossain, Rahim Uddin",
    results: ["17 orders late · ৳ 6,12,400", "15 orders late · ৳ 5,48,000", "15 orders late · ৳ 5,31,500"], answer: ["17 sales orders are late. Together they are worth ৳ 6,12,400 across 9 customers.", "Meghna Traders has the largest one: SO-2026-1184, 4 days late.", "Shipping 11 of them by 24 Dec keeps December within 1% of plan."] },
  { id: "TASK-0007", name: "Low stock check", about: "Find items below their reorder level at Gazipur.", agent: "Inventory agent", repeat: "Every day", time: "08:30", runs: 58, by: "Kamrul Islam", people: "Kamrul Islam",
    results: ["12 items below reorder level", "11 items below reorder level", "9 items below reorder level"], answer: ["12 items are below their reorder level in Gazipur.", "The most urgent is Stretch film, 500 mm: 85 rolls left, about 4 days of use.", "A reorder for all 12 items would cost about ৳ 2,40,000."] },
  { id: "TASK-0006", name: "Overdue bills reminder", about: "List bills past their due date and suggest which to pay first.", agent: "Finance agent", repeat: "Every Sunday", time: "10:00", runs: 11, by: "Fatema Begum", deliver: DELIVERY[1], people: "Fatema Begum",
    results: ["4 bills overdue · ৳ 2,18,600", "3 bills overdue · ৳ 1,32,400", "3 bills overdue · ৳ 1,29,000"], answer: ["4 bills are past their due date, worth ৳ 2,18,600.", "Pay BILL-2026-0318 from Padma Packaging first: ৳ 86,200, due 10 Nov."] },
  { id: "TASK-0005", name: "Supplier delivery follow-up", about: "Draft follow-ups for purchase orders due this week.", agent: "Purchase agent", repeat: "Every Wednesday", time: "11:00", on: false, runs: 9, results: ["3 drafts ready to send", "5 drafts ready to send", "2 drafts ready to send"], answer: ["3 purchase orders are due this week. A follow-up for each vendor is ready to send."] },
  { id: "TASK-0004", name: "Monthly revenue report", about: "Compare revenue with plan by branch.", agent: "Finance agent", repeat: "First day of the month", time: "09:30", runs: 5, deliver: DELIVERY[2], people: "Management team",
    results: ["৳ 6.10 Cr · 2% above plan", "৳ 5.94 Cr · on plan", "৳ 5.71 Cr · 3% below plan"], answer: ["Revenue last month was ৳ 6.10 Cr, 2% above plan.", "Dhaka HQ led with ৳ 1.32 Cr. Sylhet was 8% below its plan."] },
  { id: "TASK-0003", name: "Daily cash position", about: "Show the balance of every bank account and the payments due today.", agent: "Finance agent", repeat: "Working days (Sun–Thu)", time: "08:00", runs: 63, failed: 4, by: "Fatema Begum", people: "Fatema Begum", broken: true,
    results: ["City Bank did not answer", "৳ 32.1L in 4 accounts", "৳ 31.6L in 4 accounts"], answer: ["This run did not finish: City Bank did not answer.", "SIM AI tries again at the next run. Your other accounts are not affected."] },
  { id: "TASK-0002", name: "Quotation follow-ups", about: "Draft a reminder for customers who haven't replied to a quotation in 5 days.", agent: "Sales agent", repeat: "Every Monday", time: "10:30", runs: 7, by: "Rahim Uddin", people: "Rahim Uddin",
    results: ["6 reminders drafted", "4 reminders drafted", "8 reminders drafted"], answer: ["6 quotations have had no reply for 5 days or more. A reminder for each one is ready to send."] },
  { id: "TASK-0001", name: "Pending approvals digest", about: "Tell me what is waiting for my approval, oldest first.", agent: "Purchase agent", repeat: "Every day", time: "17:00", runs: 71, on: false,
    results: ["24 requests waiting", "21 requests waiting", "22 requests waiting"], answer: ["24 requests are waiting for your approval. 2 of them are overdue."] },
].map((t) => ({ ...TASK, ...t }));

const clock12 = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
// The nearest times a task runs: the next ones, or with step -1 the last ones
function runTimes({ repeat, time }, count, step) {
  const [h, m] = time.split(":").map(Number), now = new Date(), found = [];
  for (let i = 0; Math.abs(i) <= 400 && found.length < count; i += step) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m), day = d.getDay();
    const due = repeat === "Every day" || (repeat.startsWith("Working") && day < 5) || repeat === `Every ${DAYS[day]}` || (repeat.startsWith("First") && d.getDate() === 1);
    if (due && (step > 0 ? d > now : d <= now)) found.push(d);
  }
  return found;
}
const dayOf = (d, year = true) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year && { year: "numeric" }) });
const timeOf = (d) => clock12(`${d.getHours()}:${d.getMinutes()}`);
function whenText(d) {
  const today = new Date(), days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  return `${{ "-1": "Yesterday", 0: "Today", 1: "Tomorrow" }[days] ?? dayOf(d, d.getFullYear() !== today.getFullYear())}, ${timeOf(d)}`;
}
const nextRun = (t) => (t.on ? runTimes(t, 1, 1)[0] : null);
const stateOf = (t) => (t.on ? "Active" : "Paused");
const lastState = (t) => (!t.runs ? "Not run yet" : t.broken ? "Failed" : "Completed");
const RUN_DOT = { Active: "#1f9d55", Paused: "var(--edge)", Completed: "#1f9d55", Failed: "#d93b3b", "Not run yet": "var(--edge)" };
const pill = (text) => `<span class="po-status" style="--dot:${RUN_DOT[text]}">${text}</span>`;
// The last five runs, newest first. Runs started by hand come before the planned ones.
const runsOf = (t) => [...(t.byHand ?? []), ...runTimes(t, Math.min(5, t.runs - (t.byHand?.length ?? 0)), -1).map((at, i) => ({ at, result: t.results[i % t.results.length], ok: !(i === 0 && t.broken) }))].slice(0, 6);

/* ---------- Prompt library ---------- */
const PROMPT_GROUPS = ["Sales", "Purchase", "Inventory", "Finance"];
const prompts = [
  ["Sales", "Late orders this week", "Which orders are late this week, and how much are they worth?", ME, 48],
  ["Sales", "Follow up on a quotation", "Draft a friendly follow-up to a customer who hasn't replied to our quotation.", "Rahim Uddin", 31],
  ["Sales", "Top customers this month", "Who are my top 10 customers this month, and how do they compare with last month?", ME, 22],
  ["Purchase", "Approvals waiting", "Which POs are waiting for approval?", ME, 64],
  ["Purchase", "Compare supplier quotes", "Compare the supplier quotes for this item by price, lead time and past delivery.", "Kamrul Islam", 37],
  ["Purchase", "Chase a late delivery", "Write a polite message to a vendor asking for a new delivery date.", "Kamrul Islam", 19],
  ["Inventory", "Low stock by warehouse", "Show low stock items in Gazipur and suggest order quantities.", "Kamrul Islam", 52],
  ["Inventory", "Slow-moving items", "Which items haven't sold in the last 90 days, and what are they worth?", "Nusrat Jahan", 14],
  ["Inventory", "Plan a stock count", "Make a stock count plan for the Gazipur warehouse for next week.", "Nusrat Jahan", 8],
  ["Finance", "Overdue bills", "Show overdue bills and suggest which to pay first.", "Fatema Begum", 41],
  ["Finance", "Cash flow for 30 days", "Forecast cash in and cash out for the next 30 days.", "Fatema Begum", 27],
  ["Finance", "VAT return checklist", "Give me a checklist for this month's VAT return.", "Fatema Begum", 11],
].map(([group, name, about, by, used], i) => ({ id: `PRM-${String(i + 1).padStart(3, "0")}`, group, name, about, by, used }));

/* ---------- What each page is made of ---------- */
// tickWidth to groups: the list, as table.js wants it
// lead and facts: the details view; form: rows of fields [key, label, kind, choices or hint]
const byName = (key) => (x) => x[key];
const AI_PAGES = {
  scheduled: {
    title: "Scheduled tasks", action: "New task", noun: "task", items: tasks, start: () => ({ ...TASK, name: "", about: "", agent: "", repeat: "", time: "09:00", results: ["Answer ready"], answer: ["This task has not run yet."] }),
    tickWidth: [38.5, 38.5], actionColumn: { w: [107, 107] }, sort: { by: "Task ID", up: false },
    columns: [
      column("Task ID", "text", byName("id"), { w: [96.5, 96.5] }),
      column("Task", "text", byName("name"), { w: [208, 208], cls: "c-strong" }),
      column("Agent", "pick", byName("agent"), { w: [119.5, 119.5] }),
      column("Repeats", "pick", byName("repeat"), { w: [166.5, 166.5] }),
      column("Next run", "date", (t) => +(nextRun(t) ?? 8e15), { day: (t) => nextRun(t)?.toLocaleDateString("en-CA") ?? null, show: (t) => (nextRun(t) ? whenText(nextRun(t)) : "—"), out: (t) => (nextRun(t) ? `${dayOf(nextRun(t))} ${timeOf(nextRun(t))}` : ""), w: [140.5, 151.5] }),
      column("Last run", "pick", lastState, { show: (t) => pill(lastState(t)), w: [104, 104] }),
      column("Status", "pick", stateOf, { show: (t) => pill(stateOf(t)), w: [78, 78] }),
    ],
    filters: ["Agent", "Repeats", "Status"], groups: ["Agent", "Status", "Last run"],
    button: "View", more: (t) => [["pause", t.on ? "Pause" : "Resume"], ["edit", "Edit"], ["delete", "Delete", "danger"]],
    lead: "Task", facts: (t) => [[["Agent", t.agent], ["Created by", t.by]], [["Repeats", t.repeat], ["Time", clock12(t.time)]], [["Next run", nextRun(t) ? whenText(nextRun(t)) : "Paused"], ["Last run", runsOf(t)[0] ? whenText(runsOf(t)[0].at) : "Not run yet"]], [["What SIM AI does", t.about]]],
    form: [[["name", "Task name", "text", "Enter task name"]], [["agent", "Agent", "select", AGENTS], ["repeat", "Repeats", "select", REPEATS]], [["time", "Time", "time"], ["people", "Send the answer to", "text", "Enter names"]], [["about", "What should SIM AI do?", "area", "Enter what SIM AI should do"]]],
    tabs: ["Run history", "Last result", "Notifications"], formTabs: ["Start from a prompt", "Notifications"],
    badges: (t) => `<span class="od-open${t.on ? "" : " off"}">${stateOf(t)}</span><span>Runs : ${t.runs}</span><span>Failed : ${t.failed}</span>`,
    actions: (t) => [["run", "Run now", true], ["pause", t.on ? "Pause" : "Resume"]], save: 'Schedule<span class="en-long"> task</span>', saved: ["Task scheduled", (t) => (t.name ? `${t.name} · ${t.repeat}, ${clock12(t.time)}` : "SIM AI will run it on time.")],
  },
  prompts: {
    title: "Prompt library", action: "New prompt", noun: "prompt", items: prompts, start: () => ({ name: "", about: "", group: "", by: ME, used: 0 }),
    tickWidth: [38.5, 38.5], actionColumn: { w: [100, 100] }, sort: { by: "Prompt ID", up: true },
    columns: [
      column("Prompt ID", "text", byName("id"), { w: [86, 86] }),
      column("Title", "text", byName("name"), { w: [197.5, 197.5], cls: "c-strong" }),
      column("Group", "pick", byName("group"), { w: [93.5, 93.5] }),
      column("Prompt", "text", byName("about"), { w: [353.5, 353.5], cls: "c-long" }),
      column("Created by", "pick", byName("by"), { w: [125, 125] }),
      column("Used", "number", byName("used"), { show: (p) => (p.used === 1 ? "1 time" : `${p.used} times`), w: [73, 73] }),
    ],
    filters: ["Group", "Created by"], groups: ["Group", "Created by"],
    button: "Use", more: () => [["open", "View"], ["edit", "Edit"], ["delete", "Delete", "danger"]],
    lead: "Prompt", facts: (p) => [[["Group", p.group], ["Created by", p.by]], [["Prompt", p.about]]],
    form: [[["name", "Title", "text", "Enter title"], ["group", "Group", "select", PROMPT_GROUPS]], [["about", "Prompt", "area", "Enter what to ask SIM AI"]]],
    tabs: [], formTabs: [], badges: (p) => `<span>Used : ${p.used}</span>`,
    actions: () => [["use", "Use prompt", true]], save: "Save prompt", saved: ["Prompt saved", (p) => p.name || "You can find it in the Prompt library."],
  },
};
/* ---------- Import: what the files can hold ---------- */
const nextRecordId = (list, head, width) => `${head}-${String(Math.max(0, ...list.map((x) => +x.id.split("-")[1])) + 1).padStart(width, "0")}`;
AI_PAGES.scheduled.importing = {
  fields: [
    ["Task", "text", { need: true, aka: ["Task name", "Name"] }],
    ["What it does", "text", { need: true, aka: ["Instructions", "Description"] }],
    ["Agent", "pick", { need: true, choices: AGENTS }],
    ["Repeats", "pick", { need: true, aka: ["Repeat", "Schedule"], choices: REPEATS }],
    ["Time", "text", { aka: ["Run at"], check: /^([01]?\d|2[0-3]):[0-5]\d$/, hint: "Use a time like 09:30" }],
  ],
  make: (v, list) => ({ ...AI_PAGES.scheduled.start(), id: nextRecordId(list, "TASK", 4), name: v.Task, about: v["What it does"], agent: v.Agent, repeat: v.Repeats, time: (v.Time ?? "09:00").padStart(5, "0") }),
  sample: [
    ["Task Name", "Description", "Agent", "Schedule", "Run At", "Notes"],
    ["Weekly sales summary", "Compare this week's sales with last week by branch.", "Sales agent", "Every Thursday", "17:00", "For the team meeting"],
    ["Expiring stock check", "List items that expire in the next 30 days.", "Inventory agent", "Every Monday", "08:30", ""],
    ["Vendor price changes", "Show vendors who raised a price this month.", "Purchase agent", "Monthly", "10:00", ""],
    ["Bank balance check", "Show the balance of every bank account.", "Finance agent", "Every day", "9 AM", ""],
  ],
};
AI_PAGES.prompts.importing = {
  fields: [
    ["Title", "text", { need: true, aka: ["Prompt title", "Name"] }],
    ["Group", "pick", { need: true, aka: ["Department", "Category"], choices: PROMPT_GROUPS }],
    ["Prompt", "text", { need: true, aka: ["Prompt text", "Question"] }],
    ["Created by", "text", { aka: ["Author", "Owner"] }],
  ],
  make: (v, list) => ({ ...AI_PAGES.prompts.start(), id: nextRecordId(list, "PRM", 3), name: v.Title, group: v.Group, about: v.Prompt, by: v["Created by"] ?? ME }),
  sample: [
    ["Prompt Title", "Department", "Prompt Text", "Author", "Tags"],
    ["Best selling items", "Sales", "What are our 10 best selling items this month?", "Rahim Uddin", "monthly"],
    ["Late vendors", "Purchase", "Which vendors delivered late more than twice this quarter?", "Kamrul Islam", "vendors"],
    ["Stock value by warehouse", "Warehouse", "Show the stock value of each warehouse.", "Nusrat Jahan", "stock"],
    ["Unpaid invoices", "Finance", "List unpaid invoices older than 30 days, largest first.", "Fatema Begum", "weekly"],
  ],
};
for (const [key, page] of Object.entries(AI_PAGES)) page.onAction = () => goTo("SIM AI", `${key}/new`);
