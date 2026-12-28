// The ⋮ on a report's row, in Standard reports and Custom reports: add it to Favorites in the side menu, or send it by email on a schedule.
// A report here is { id, name } for a custom one, or { key, name } for a standard one.
const MY_EMAIL = "mustak@xyzbuilders.com";
const standardReport = (name) => ({ key: PL_NAMES.includes(name) ? PL_TITLE : name, name });
const reportKey = (r) => r.id ?? r.key;

/* ---------- Favorites: a line under Favorites in the side menu ---------- */
const favoriteItemOf = (r) => [...document.querySelectorAll("#rep-favorites .side-item")].find((b) => (r.id ? b.dataset.customReport === r.id : b.dataset.report === r.key));
const favoriteRowOf = (r) => favoriteItemOf(r)?.closest(".side-row");
const isFavorite = (r) => Boolean(favoriteItemOf(r));
function favoriteReport(r) {
  if (isFavorite(r)) return deleteRow(favoriteRowOf(r));
  $("rep-favorites").insertAdjacentHTML("afterbegin", `<button type="button" class="side-item" ${r.id ? `data-custom-report="${r.id}"` : `data-report="${esc(r.key)}"`}><span class="row-label">${esc(r.name)}</span></button>`);
  unfold($("rep-favorites"));
  setTimeout(() => growRow(favoriteRowOf(r))); // it gets its ⋮ button first
  markReports();
  showToast("Added to Favorites", r.name);
}

/* ---------- Scheduled: a task in SIM AI > Scheduled tasks. It is changed, paused or deleted there too. ---------- */
const scheduleOf = (r) => tasks.find((t) => t.report === reportKey(r));
const taskName = (name) => `Send ${name}`, whenSent = (t) => `${t.repeat}, ${clock12(t.time)}`;
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc sch" id="sr" aria-labelledby="sr-title"><header><h2 id="sr-title"></h2><button type="button" class="os-close" data-sr-close aria-label="Close">${icon("close")}</button></header>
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
    <p class="sr-next" role="status">${icon("clock")}<span id="sr-next"></span></p>`;
  $("sr-title").textContent = task ? "Edit schedule" : "Create a schedule";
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
function unschedule(r) {
  const back = removeSchedule(r);
  if (r.id) logReport(r.id, "removed the schedule");
  showToast("Schedule removed", r.name, ["Undo", back]);
}
$("sr-remove").addEventListener("click", () => { $("sr").close(); unschedule(scheduling.report); });
$("sr").addEventListener("click", (e) => { if (e.target === $("sr") || e.target.closest("[data-sr-close]")) $("sr").close(); });
function schedulesChanged() { aiLists.scheduled.draw(); markReports(); }

/* ---------- The rows ---------- */
const reportRow = (r, extra = "") => `<div class="cr-row" ${r.id ? `data-id="${r.id}"` : `data-name="${esc(r.name)}"`}><button type="button" class="rep-item"${r.id ? "" : ` data-report="${esc(r.name)}"`}><span class="row-label">${esc(r.name)}<span class="cr-marks"></span></span>${extra}</button><button type="button" class="cr-dots" aria-label="More for ${esc(r.name)}" aria-haspopup="menu" aria-expanded="false">${icon("more-vertical")}</button></div>`;
const sideReport = ({ dataset: d }) => (d.customReport ? customReports.find((r) => r.id === d.customReport) : standardReport(d.report)); // of a line under Favorites
const reportOf = (row) => (row.dataset.id ? customReports.find((r) => r.id === row.dataset.id) : standardReport(row.dataset.name));
function markReports() { // the small icons after the names: favorite, scheduled
  const clockMark = (t) => (t ? `<i title="${t.on ? "Sent by email" : "Schedule paused"}: ${esc(whenSent(t))}" class="${t.on ? "" : "off"}">${icon("clock")}</i>` : "");
  for (const item of document.querySelectorAll("#rep-favorites .side-item")) {
    const r = sideReport(item);
    item.querySelector(".cr-marks")?.remove();
    if (r && scheduleOf(r)) item.insertAdjacentHTML("beforeend", `<span class="cr-marks">${clockMark(scheduleOf(r))}</span>`);
  }
  for (const row of document.querySelectorAll(".rep .cr-row")) {
    const r = reportOf(row), t = r && scheduleOf(r);
    row.querySelector(".cr-marks").innerHTML = r ? (isFavorite(r) ? `<i title="In Favorites">${icon("star")}</i>` : "") + clockMark(t) : "";
  }
}
const scheduleOptions = (r) => (scheduleOf(r) ? [["schedule", "Edit schedule"], ["unschedule", "Remove schedule"]] : [["schedule", "Create a schedule"]]); // also in the ⋮ menu of Favorites
const REPORT_ACTIONS = { favorite: favoriteReport, schedule: openSchedule, unschedule };
function openReportMenu(dots, r, more, byKey) { // more: { action: [label, function, class] } after Favorites and Schedule
  popMenu(dots, `Options for ${r.name}`, [["favorite", favoriteLabel(isFavorite(r))], ...scheduleOptions(r), ...Object.entries(more).map(([what, [label, , tone]]) => [what, label, tone])], (what) => (more[what]?.[1] ?? REPORT_ACTIONS[what])(r), byKey, "wide");
}
$("rep-list").addEventListener("click", (e) => { const dots = e.target.closest(".cr-dots"); if (dots) openReportMenu(dots, reportOf(dots.parentElement), {}, e.detail === 0); });
drawReports();
