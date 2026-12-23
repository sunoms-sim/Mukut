// The Scheduled tasks and Prompt library pages. Changes last until the page is refreshed.
const pageForm = (title, fields, save) => `<form class="panel fade"><div class="panel-head">${esc(title)}</div><div class="form">${fields}
  <div class="msg-actions wide"><button type="submit" class="main">${esc(save)}</button><button type="button" data-cancel>Cancel</button></div></div></form>`;
const options = (list) => list.map((o) => `<option>${esc(o)}</option>`).join("");
const AGENTS = ["Sales agent", "Purchase agent", "Inventory agent", "Finance agent"];

/* ---------- Scheduled tasks ---------- */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const REPEATS = ["Every day", "Working days (Sun–Thu)", ...DAYS.map((d) => `Every ${d}`), "First day of the month"];
let tasks = [
  { name: "Late orders summary", about: "List late sales orders and the amount at risk", agent: "Sales agent", repeat: "Working days (Sun–Thu)", time: "09:00", on: true },
  { name: "Low stock check", about: "Find items below their reorder level at Gazipur", agent: "Inventory agent", repeat: "Every day", time: "08:30", on: true },
  { name: "Overdue bills reminder", about: "List bills past their due date", agent: "Finance agent", repeat: "Every Sunday", time: "10:00", on: true },
  { name: "Supplier delivery follow-up", about: "Draft follow-ups for purchase orders due this week", agent: "Purchase agent", repeat: "Every Wednesday", time: "11:00", on: false },
  { name: "Monthly revenue report", about: "Compare revenue with plan by branch", agent: "Finance agent", repeat: "First day of the month", time: "09:30", on: true },
];
const clock12 = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
function nextRun({ repeat, time }) {
  const [h, m] = time.split(":").map(Number), now = new Date();
  for (let i = 0; i <= 31; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m), day = d.getDay();
    const due = repeat === "Every day" || (repeat.startsWith("Working") && day < 5) || repeat === `Every ${DAYS[day]}` || (repeat.startsWith("First") && d.getDate() === 1);
    if (due && d > now) return `${i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${clock12(time)}`;
  }
  return "—";
}
const scheduledEl = $("ai-scheduled");
scheduledEl.innerHTML = `<p class="intro">SIM AI can repeat a question for you and have the answer ready on time.</p><div class="slot"></div><div class="list"></div>`;
function drawTasks() {
  const on = tasks.filter((t) => t.on).length;
  scheduledEl.querySelector(".list").innerHTML = tasks.length ? `<div class="panel"><div class="panel-head">Your tasks<span class="count">${tasks.length}</span></div>
    <div class="table tasks"><div><div class="task cols"><span>Task</span><span>Agent</span><span>Repeats</span><span>Next run</span><span class="controls">On / off</span></div>
    ${tasks.map((t, i) => `<div class="task${t.on ? "" : " off"}"><div>${esc(t.name)}<small>${esc(t.about)}</small></div><span>${esc(t.agent)}</span><span>${esc(t.repeat)}<small>${clock12(t.time)}</small></span><span>${t.on ? esc(nextRun(t)) : "Paused"}</span>
      <span class="controls"><button type="button" class="switch" role="switch" aria-checked="${t.on}" aria-label="${esc(t.name)}" data-toggle="${i}"></button><button type="button" class="tool" data-delete="${i}" aria-label="Delete ${esc(t.name)}">${icon("remove")}</button></span></div>`).join("")}
    </div></div><div class="panel-foot"><small>${on} on · ${tasks.length - on} paused</small></div></div>` : `<p class="empty">No scheduled tasks. Click New task to add one.</p>`;
}
drawTasks();
scheduledEl.addEventListener("click", (e) => {
  const el = e.target.closest("[data-toggle], [data-delete], [data-cancel]");
  if (!el) return;
  if (el.dataset.toggle) {
    tasks[+el.dataset.toggle].on = !tasks[+el.dataset.toggle].on;
    drawTasks();
    scheduledEl.querySelector(`[data-toggle="${el.dataset.toggle}"]`).focus();
  } else if (el.dataset.delete) { tasks.splice(+el.dataset.delete, 1); drawTasks(); }
  else scheduledEl.querySelector(".slot").innerHTML = "";
});
scheduledEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  tasks.unshift({ name: f.name.trim(), about: f.about.trim(), agent: f.agent, repeat: f.repeat, time: f.time, on: true });
  scheduledEl.querySelector(".slot").innerHTML = "";
  drawTasks();
});
function newTask() {
  scheduledEl.querySelector(".slot").innerHTML = pageForm("New task", `
    <label>Task name<input name="name" required maxlength="60" pattern=".*\\S.*" /></label>
    <label>Agent<select name="agent">${options(AGENTS)}</select></label>
    <label>Repeats<select name="repeat">${options(REPEATS)}</select></label>
    <label>Time<input name="time" type="time" value="09:00" required /></label>
    <label class="wide">What should SIM AI do?<textarea name="about" required maxlength="200"></textarea></label>`, "Save task");
  scrollPageUp(scheduledEl);
}

/* ---------- Prompt library ---------- */
const PROMPT_ICONS = { Sales: "result-bill", Purchase: "result-purchase", Inventory: "result-product", Finance: "result-report" };
const prompts = [
  ["Sales", "Late orders this week", "Which orders are late this week, and how much are they worth?"],
  ["Sales", "Follow up on a quotation", "Draft a friendly follow-up to a customer who hasn't replied to our quotation."],
  ["Sales", "Top customers this month", "Who are my top 10 customers this month, and how do they compare with last month?"],
  ["Purchase", "Approvals waiting", "Which POs are waiting for approval?"],
  ["Purchase", "Compare supplier quotes", "Compare the supplier quotes for this item by price, lead time and past delivery."],
  ["Purchase", "Chase a late delivery", "Write a polite message to a vendor asking for a new delivery date."],
  ["Inventory", "Low stock by warehouse", "Show low stock items in Gazipur and suggest order quantities."],
  ["Inventory", "Slow-moving items", "Which items haven't sold in the last 90 days, and what are they worth?"],
  ["Inventory", "Plan a stock count", "Make a stock count plan for the Gazipur warehouse for next week."],
  ["Finance", "Overdue bills", "Show overdue bills and suggest which to pay first."],
  ["Finance", "Cash flow for 30 days", "Forecast cash in and cash out for the next 30 days."],
  ["Finance", "VAT return checklist", "Give me a checklist for this month's VAT return."],
];
let promptFilter = "All";
const promptsEl = $("ai-prompts");
promptsEl.innerHTML = `<div class="filters"><input class="find" type="search" placeholder="Find a prompt" aria-label="Find a prompt" />
  ${["All", ...Object.keys(PROMPT_ICONS)].map((c) => `<button type="button" class="chip" data-filter="${c}" aria-pressed="${c === "All"}">${c}</button>`).join("")}</div><div class="slot"></div><div class="prompts"></div>`;
function drawPrompts() {
  const find = promptsEl.querySelector(".find").value.trim().toLowerCase();
  const shown = prompts.map((p, i) => [p, i]).filter(([p]) => (promptFilter === "All" || p[0] === promptFilter) && `${p[1]} ${p[2]}`.toLowerCase().includes(find));
  const grid = promptsEl.querySelector(".prompts");
  grid.innerHTML = shown.map(([[group, title, text], i]) => `<button type="button" class="insight" data-use="${i}">
    <span class="insight-from"><i>${icon(PROMPT_ICONS[group])}</i>${group}</span>
    <span class="insight-text"><strong>${esc(title)}</strong><span>${esc(text)}</span></span>
    <span class="insight-action">Use prompt${icon("arrow-link")}</span></button>`).join("") || `<p class="empty" style="grid-column:1/-1">No prompts match. Try another word or group.</p>`;
}
drawPrompts();
promptsEl.addEventListener("input", (e) => { if (e.target.matches(".find")) drawPrompts(); });
promptsEl.addEventListener("click", (e) => {
  const el = e.target.closest("[data-use], [data-filter], [data-cancel]");
  if (!el) return;
  if (el.dataset.use) { goTo("SIM AI"); setPrompt(prompts[+el.dataset.use][2]); }
  else if (el.dataset.filter) {
    promptFilter = el.dataset.filter;
    promptsEl.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
    drawPrompts();
  } else promptsEl.querySelector(".slot").innerHTML = "";
});
promptsEl.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  prompts.unshift([f.group, f.title.trim(), f.text.trim()]);
  promptsEl.querySelector(".slot").innerHTML = "";
  promptsEl.querySelector(".find").value = "";
  promptsEl.querySelector('[data-filter="All"]').click();
});
function newPrompt() {
  promptsEl.querySelector(".slot").innerHTML = pageForm("New prompt", `
    <label>Title<input name="title" required maxlength="60" pattern=".*\\S.*" /></label>
    <label>Group<select name="group">${options(Object.keys(PROMPT_ICONS))}</select></label>
    <label class="wide">Prompt<textarea name="text" required maxlength="400"></textarea></label>`, "Save prompt");
  scrollPageUp(promptsEl);
}
function scrollPageUp(el) {
  document.querySelector(".body").scrollTop = 0;
  el.querySelector("form input").focus();
}

const AI_PAGES = {
  scheduled: { title: "Scheduled tasks", action: "New task", el: scheduledEl, onAction: newTask },
  prompts: { title: "Prompt library", action: "New prompt", el: promptsEl, onAction: newPrompt },
};
