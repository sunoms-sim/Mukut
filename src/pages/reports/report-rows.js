// The ⋮ on a report's row, in Standard reports and Custom reports: pin it to the side menu, or send it by email on a schedule.
// A report here is { id, name } for a custom one, or { key, name } for a standard one.
const MY_EMAIL = "mustak@xyzbuilders.com";
const standardReport = (name) => ({ key: PL_NAMES.includes(name) ? PL_TITLE : name, name });
const reportKey = (r) => r.id ?? r.key;

/* ---------- Pinned: a line under Pinned in the side menu ---------- */
const sideItemOf = (r) => [...document.querySelectorAll("#rep-pinned .side-item, #rep-recent .side-item")].find((b) => (r.id ? b.dataset.customReport === r.id : b.dataset.report === r.key));
const pinRowOf = (r) => sideItemOf(r)?.closest(".side-row");
const isPinned = (r) => Boolean(sideItemOf(r)?.closest("#rep-pinned"));
function pinReport(r) { // unpinned, here or in the side menu, it moves to Recent
  const row = pinRowOf(r), on = !isPinned(r);
  if (row) pinRow(row);
  else {
    $("rep-pinned").insertAdjacentHTML("afterbegin", `<button type="button" class="side-item" ${r.id ? `data-custom-report="${r.id}"` : `data-report="${esc(r.key)}"`}><span class="row-label">${esc(r.name)}</span></button>`);
    unfold($("rep-pinned"));
    setTimeout(() => growRow(pinRowOf(r))); // it gets its ⋮ button first
    markReports();
  }
  showToast(on ? "Report pinned" : "Report unpinned", r.name);
}

/* ---------- Scheduled: a task in SIM AI > Scheduled tasks. It is changed, paused or deleted there too. ---------- */
const scheduleOf = (r) => tasks.find((t) => t.report === reportKey(r));
const taskName = (name) => `Send ${name}`, whenSent = (t) => `${t.repeat}, ${clock12(t.time)}`;
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc sch" id="sr" aria-labelledby="sr-title"><header><h2 id="sr-title">Schedule report</h2><button type="button" class="os-close" data-sr-close aria-label="Close">${icon("close")}</button></header>
  <form class="pg-body" id="sr-form" novalidate></form>
  <footer class="cz-foot"><button type="button" class="sr-remove" id="sr-remove">Remove schedule</button><button type="button" class="od-convert" data-sr-close>Cancel</button><button type="submit" class="set-apply" form="sr-form" id="sr-save"></button></footer></dialog>`);
let scheduling = null; // { report, task (null for a new one), draft: { repeat, time, people, format } }
function openSchedule(r) {
  const task = scheduleOf(r) ?? null;
  scheduling = { report: r, task, draft: { repeat: task?.repeat ?? REPEATS[0], time: task?.time ?? "09:00", people: task?.people ?? MY_EMAIL, format: task?.format ?? "PDF" } };
  const { draft } = scheduling;
  $("sr-form").innerHTML = `<p class="sr-about"><strong>${esc(r.name)}</strong>SIM AI sends it by email at the time you choose.</p>
    <div class="sr-two"><div class="oe-field"><span>Repeats</span>${imSelect("Repeats", 'id="sr-repeat"', REPEATS, draft.repeat)}</div><label class="oe-field"><span>Time</span><input class="oe-box" type="time" id="sr-time" value="${draft.time}" required /></label></div>
    <label class="oe-field"><span>Send to</span><input class="oe-box" id="sr-to" type="text" inputmode="email" autocomplete="off" placeholder="name@company.com" value="${esc(draft.people)}" /><small id="sr-note"></small></label>
    <div class="oe-field"><span>Attach as</span><div class="cz-seg" id="sr-kind" role="radiogroup" aria-label="Attach as">${["PDF", "Excel"].map((k) => `<button type="button" role="radio" aria-checked="${k === draft.format}">${k}</button>`).join("")}</div></div>
    <p class="sr-next" role="status">${icon("ai-scheduled")}<span id="sr-next"></span></p>`;
  $("sr-remove").hidden = !task;
  $("sr-save").textContent = task ? "Save changes" : "Schedule";
  checkSchedule();
  $("sr").showModal();
  $("sr-repeat").focus();
}
function checkSchedule(left) { // left: the address box was left, so a mistake can be pointed out
  const { draft } = scheduling, list = addresses(draft.people), wrong = badAddress(list);
  $("sr-save").disabled = !draft.time || !list.length || Boolean(wrong);
  if (!wrong || left) { $("sr-note").textContent = wrong ? `Check this address: ${wrong}` : "Use a comma between addresses"; $("sr-note").classList.toggle("bad", Boolean(wrong)); }
  $("sr-next").textContent = draft.time ? `${scheduling.task ? "Next" : "First"} email: ${whenText(runTimes(draft, 1, 1)[0])}` : "Choose a time";
}
$("sr-form").addEventListener("input", (e) => {
  const { draft } = scheduling, el = e.target;
  if (el.id === "sr-repeat") { draft.repeat = el.value; el.parentElement.querySelector("span").textContent = el.value; }
  else if (el.id === "sr-time") draft.time = el.value;
  else if (el.id === "sr-to") draft.people = el.value;
  checkSchedule();
});
$("sr-form").addEventListener("change", (e) => { if (e.target.id === "sr-to") checkSchedule(true); });
$("sr-form").addEventListener("click", (e) => {
  if (!e.target.closest("#sr-kind") || !e.target.matches("button")) return;
  scheduling.draft.format = e.target.textContent;
  for (const b of $("sr-kind").children) b.setAttribute("aria-checked", b === e.target);
});
$("sr-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("sr-save").disabled) return checkSchedule(true);
  const { report: r, task, draft } = scheduling, people = addresses(draft.people).join(", ");
  const about = `Send the ${r.name} report by email as ${draft.format === "PDF" ? "a PDF" : "an Excel file"}.`;
  let t = task;
  if (t) Object.assign(t, draft, { people, about, on: true });
  else tasks.unshift(t = { ...AI_PAGES.scheduled.start(), ...draft, people, about, id: nextRecordId(tasks, "TASK", 4), name: taskName(r.name).slice(0, 80), report: reportKey(r), agent: { Sales: "Sales agent", "Purchase orders": "Purchase agent", Stock: "Inventory agent" }[r.source] ?? "Finance agent", deliver: "By email", results: ["Report sent by email"] });
  $("sr").close();
  schedulesChanged();
  if (r.id) logReport(r.id, `${task ? "changed the schedule" : "scheduled this report"}: ${whenSent(t)}`);
  showToast(task ? "Schedule changed" : "Report scheduled", `${whenSent(t)} · ${people}`, ["View", () => goTo("SIM AI", recordPath("scheduled", t))]);
});
function removeSchedule(r) { // gives a function that puts it back
  const at = tasks.indexOf(scheduleOf(r));
  if (at < 0) return () => {};
  const [t] = tasks.splice(at, 1);
  schedulesChanged();
  return () => { tasks.splice(at, 0, t); schedulesChanged(); };
}
$("sr-remove").addEventListener("click", () => {
  const { report: r } = scheduling, back = removeSchedule(r);
  $("sr").close();
  if (r.id) logReport(r.id, "removed the schedule");
  showToast("Schedule removed", r.name, ["Undo", back]);
});
$("sr").addEventListener("click", (e) => { if (e.target === $("sr") || e.target.closest("[data-sr-close]")) $("sr").close(); });
function schedulesChanged() { aiLists.scheduled.draw(); markReports(); }

/* ---------- The rows ---------- */
const reportRow = (r, extra = "") => `<div class="cr-row" ${r.id ? `data-id="${r.id}"` : `data-name="${esc(r.name)}"`}><button type="button" class="rep-item"${r.id ? "" : ` data-report="${esc(r.name)}"`}><span class="row-label">${esc(r.name)}<span class="cr-marks"></span></span>${extra}${icon("chevron-right")}</button><button type="button" class="cr-dots" aria-label="More for ${esc(r.name)}" aria-haspopup="menu" aria-expanded="false">${icon("more-vertical")}</button></div>`;
const reportOf = (row) => (row.dataset.id ? customReports.find((r) => r.id === row.dataset.id) : standardReport(row.dataset.name));
function markReports() { // the small icons after the names: pinned, scheduled
  for (const row of document.querySelectorAll(".rep .cr-row")) {
    const r = reportOf(row), t = r && scheduleOf(r);
    row.querySelector(".cr-marks").innerHTML = r ? (isPinned(r) ? `<i title="Pinned">${icon("cz-pin")}</i>` : "") + (t ? `<i title="${t.on ? "Sent by email" : "Schedule paused"}: ${esc(whenSent(t))}" class="${t.on ? "" : "off"}">${icon("ai-scheduled")}</i>` : "") : "";
  }
}
const REPORT_ACTIONS = { pin: pinReport, schedule: openSchedule };
function openReportMenu(dots, r, more, byKey) { // more: { action: [label, function, class] } after Pin
  popMenu(dots, `Options for ${r.name}`, [["pin", isPinned(r) ? "Unpin" : "Pin"], ["schedule", "Schedule"], ...Object.entries(more).map(([what, [label, , tone]]) => [what, label, tone])], (what) => (more[what]?.[1] ?? REPORT_ACTIONS[what])(r), byKey);
}
$("rep-list").addEventListener("click", (e) => { const dots = e.target.closest(".cr-dots"); if (dots) openReportMenu(dots, reportOf(dots.parentElement), {}, e.detail === 0); });
drawReports();
