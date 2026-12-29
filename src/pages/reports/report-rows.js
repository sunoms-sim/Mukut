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
// The pop-up looks and works like Add vendor (pages/apps/add-record.js)
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="sr" aria-labelledby="sr-title"></dialog>');
let scheduling = null; // { report, task (null for a new one), draft: { repeat, time, people (a list), format }, first: what it opened with }
const scheduleDrafts = {}; // report -> what Draft kept, for the next time it is opened
function openSchedule(r) {
  const task = scheduleOf(r) ?? null, from = task ? { ...task, people: addresses(task.people) } : scheduleDrafts[reportKey(r)] ?? {};
  const draft = { repeat: from.repeat ?? REPEATS[0], time: from.time ?? "09:00", people: [...(from.people ?? [MY_EMAIL])], format: from.format ?? "PDF" };
  scheduling = { report: r, task, draft, first: JSON.stringify(draft) };
  $("sr").innerHTML = `<form id="sr-form" novalidate><header><h2 id="sr-title">${task ? "Edit schedule" : "Create a schedule"}</h2><button type="submit" class="set-apply" id="sr-save">${icon("ad-save")}Save</button>
      ${task ? '<button type="button" class="od-convert sr-remove" id="sr-remove" aria-label="Remove schedule">Remove</button>' : '<button type="button" class="od-convert" id="sr-draft">Draft</button>'}<button type="button" class="set-close" data-sr-close aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div><p class="sr-about"><strong>${esc(r.name)}</strong>SIM AI sends it by email at the time you choose.</p>
      <div class="sr-two">${editBox("Repeats <i>*</i>", imSelect("Repeats", 'id="sr-repeat"', REPEATS, draft.repeat))}
        ${editBox("Time <i>*</i>", `<input class="oe-box" type="time" id="sr-time" value="${draft.time}" required aria-label="Time" />`)}</div>
      ${editBox("Send to <i>*</i>", emailBox("sr-to", "Send to"))}
      ${editBox("Attach as", `<div class="cz-seg" id="sr-kind" role="radiogroup" aria-label="Attach as">${["PDF", "Excel"].map((k) => `<button type="button" role="radio" aria-checked="${k === draft.format}">${k}</button>`).join("")}</div>`)}
      <p class="sr-next" role="status">${icon("clock")}<span id="sr-next"></span></p></div></div></form>`;
  drawEmails("sr-to", draft.people);
  checkSchedule();
  $("sr").showModal();
  $("sr-repeat").focus({ preventScroll: true });
}
const sendTo = () => [...scheduling.draft.people, ...addresses($("sr-to").value)]; // with the one still being typed
const scheduleFilled = () => Boolean(scheduling) && JSON.stringify({ ...scheduling.draft, people: sendTo() }) !== scheduling.first;
function checkSchedule() { // Save waits for a time and good addresses
  const { task, draft } = scheduling, list = sendTo();
  $("sr-save").disabled = !draft.time || !list.length || Boolean(badAddress(list));
  if ($("sr-draft")) $("sr-draft").disabled = !scheduleFilled();
  $("sr-next").textContent = draft.time ? `${task ? "Next" : "First"} email: ${whenText(runTimes(draft, 1, 1)[0])}` : "Choose a time";
}
function closeSchedule() {
  scheduling = null;
  $("sr").close();
}
function askToCloseSchedule() {
  if (!scheduleFilled()) return closeSchedule(); // nothing to lose
  const { task } = scheduling;
  askFirst({ title: `Close “${task ? "Edit" : "Create a"} schedule”?`, note: task ? "Your changes are not saved yet." : "This schedule is not saved yet.", text: task ? "If you close now, your changes will be lost. The report is still sent as before." : "If you close now, what you entered for this schedule will be lost.",
    yes: "Close", no: "Keep editing" }, closeSchedule);
}
function draftSchedule() {
  const { report: r, draft } = scheduling;
  scheduleDrafts[reportKey(r)] = { ...draft, people: sendTo() };
  closeSchedule();
  showToast("Schedule saved as draft", "Choose “Create a schedule” to finish it.");
}
function saveSchedule() {
  const { report: r, task, draft } = scheduling, people = sendTo().join(", ");
  const about = `Send the ${r.name} report by email as ${draft.format === "PDF" ? "a PDF" : "an Excel file"}.`;
  let t = task;
  if (t) Object.assign(t, draft, { people, about, on: true });
  else tasks.unshift(t = { ...AI_PAGES.scheduled.start(), ...draft, people, about, id: nextRecordId(tasks, "TASK", 4), name: taskName(r.name).slice(0, 80), report: reportKey(r), agent: { Sales: "Sales agent", "Purchase orders": "Purchase agent", Stock: "Inventory agent" }[r.source] ?? "Finance agent", deliver: "By email", results: ["Report sent by email"] });
  delete scheduleDrafts[reportKey(r)];
  closeSchedule();
  schedulesChanged();
  if (r.id) logReport(r.id, `${task ? "changed the schedule" : "scheduled this report"}: ${whenSent(t)}`);
  showToast(task ? "Schedule changed" : "Report scheduled", `${whenSent(t)} · ${people}`, ["View", () => goTo("SIM AI", recordPath("scheduled", t))]);
}
$("sr").addEventListener("input", ({ target: el }) => {
  const { draft } = scheduling;
  if (el.id === "sr-repeat") { draft.repeat = el.value; el.parentElement.querySelector("span").textContent = el.value; }
  else if (el.id === "sr-time") draft.time = el.value;
  checkSchedule();
});
$("sr").addEventListener("emails", () => { if (scheduling) checkSchedule(); });
$("sr").addEventListener("submit", (e) => { e.preventDefault(); if (!$("sr-save").disabled) saveSchedule(); });
$("sr").addEventListener("click", (e) => {
  if (e.target === $("sr") || e.target.closest("[data-sr-close]")) askToCloseSchedule(); // the dimmed page counts as the dialog itself
  else if (e.target.closest("#sr-draft")) draftSchedule();
  else if (e.target.closest("#sr-remove")) { const { report } = scheduling; closeSchedule(); unschedule(report); }
  else if (e.target.matches("#sr-kind button")) {
    scheduling.draft.format = e.target.textContent;
    for (const b of $("sr-kind").children) b.setAttribute("aria-checked", b === e.target);
    checkSchedule();
  }
});
$("sr").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseSchedule(); });
$("sr").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); askToCloseSchedule(); } });
$("sr").addEventListener("close", () => { scheduling = null; }); // however the browser closed it
addEventListener("hashchange", () => { if (scheduling && !$("cf").open) closeSchedule(); }); // the browser's Back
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
