// The Recurring tab of a new purchase order: how often it repeats, from when and until when
const blankRecurring = () => ({ on: false, type: "Monthly", every: 1, start: "", end: "", endDate: "", count: 12, auto: true, mail: false });
const RECUR_TYPES = { Daily: ["day", 30], Weekly: ["week", 12], Monthly: ["month", 12], Yearly: ["year", 5] }; // what is counted, and the longest interval
const RECUR_ENDS = ["Never", "On a date", "After a number of orders"];
const everyText = (n, unit) => (n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`);

function recurringTab() {
  const r = orderDraft.recurring, [unit, most] = RECUR_TYPES[r.type];
  const select = (key, label, choices, value, none = "") => `<label class="oe-box${value ? "" : " oe-empty"}"><span>${esc(choices.find(([v]) => v === value)?.[1] ?? none)}</span>${icon("oe-chevron")}<select data-re="${key}" aria-label="${label}">${none ? `<option value="">${none}</option>` : ""}${choices.map(([v, text]) => `<option value="${v}"${v === value ? " selected" : ""}>${text}</option>`).join("")}</select></label>`;
  const same = (list) => list.map((x) => [x, x]);
  const date = (key, label, value, more) => `<label class="oe-box${value ? "" : " oe-empty"}"><span>${value ? shortDate(value) : "Select date"}</span>${icon("oe-date")}<input type="date" data-re="${key}" value="${value}" ${more} aria-label="${label}" /></label>`;
  const flip = (key, label) => `<div class="re-flip"><span id="re-${key}">${label}</span><button type="button" class="switch" role="switch" data-re="${key}" aria-checked="${r[key]}" aria-labelledby="re-${key}"></button></div>`;
  return `<div class="od-pad"><div class="re-form">${flip("on", "Recurring order")}${r.on ? `
    ${editBox("Recurrence type <i>*</i>", select("type", "Recurrence type", same(Object.keys(RECUR_TYPES)), r.type))}
    ${editBox("Recurrence interval <i>*</i>", select("every", "Recurrence interval", Array.from({ length: most }, (_, i) => [i + 1, everyText(i + 1, unit)]), r.every))}
    ${editBox("Start date <i>*</i>", date("start", "Start date", r.start, "required"))}
    ${editBox("End by", select("end", "End by", same(RECUR_ENDS), r.end, "Select"))}
    ${r.end === RECUR_ENDS[1] ? editBox("End date", date("endDate", "End date", r.endDate, `min="${r.start}"`)) : ""}
    ${r.end === RECUR_ENDS[2] ? editBox("Number of orders", `<input class="oe-box" data-re="count" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Number of orders" placeholder="12" value="${r.count || ""}" />`) : ""}
    ${flip("auto", "Auto-generate PO")}${flip("mail", "Send email notification")}` : ""}</div></div>`;
}
function setRecurring(key, value) {
  const r = orderDraft.recurring;
  r[key] = value;
  if (key === "on" && value && !r.start) r.start = orderDraft.date || new Date().toLocaleDateString("en-CA"); // from the PO date, or today
  if (key === "type") r.every = 1; // 30 days is not 30 weeks
  if (r.endDate && r.endDate < r.start) r.endDate = "";
  showOrderTab(orderTab);
  $("od-panel").querySelector(`[data-re="${key}"]`).focus({ preventScroll: true });
}
$("od-panel").addEventListener("click", (e) => {
  const flip = e.target.closest(".switch[data-re]");
  if (flip) setRecurring(flip.dataset.re, flip.getAttribute("aria-checked") !== "true");
});
$("od-panel").addEventListener("change", (e) => {
  const { re } = e.target.dataset;
  if (re && re !== "count") setRecurring(re, re === "every" ? +e.target.value : e.target.value);
});
$("od-panel").addEventListener("input", (e) => {
  if (e.target.dataset.re !== "count") return;
  e.target.value = e.target.value.replace(/\D/g, "");
  orderDraft.recurring.count = +e.target.value;
});
