// The Recurring tab of a new purchase order: how often it repeats, from when and until when
const blankRecurring = () => ({ on: false, type: "Monthly", every: 1, start: "", end: "", endDate: "", count: 12, auto: true, mail: false, cc: [] });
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
    <div class="oe-row">${editBox("Recurrence type <i>*</i>", select("type", "Recurrence type", same(Object.keys(RECUR_TYPES)), r.type))}
      ${editBox("Recurrence interval <i>*</i>", select("every", "Recurrence interval", Array.from({ length: most }, (_, i) => [i + 1, everyText(i + 1, unit)]), r.every))}</div>
    <div class="oe-row">${editBox("Start date <i>*</i>", date("start", "Start date", r.start, "required"))}
      ${editBox("End by", select("end", "End by", same(RECUR_ENDS), r.end, "Select"))}
      ${r.end === RECUR_ENDS[1] ? editBox("End date", date("endDate", "End date", r.endDate, `min="${r.start}"`), "re-end") : ""}
      ${r.end === RECUR_ENDS[2] ? editBox("Number of orders", `<input class="oe-box" data-re="count" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Number of orders" placeholder="12" value="${r.count || ""}" />`, "re-end") : ""}</div>
    ${flip("auto", "Auto-generate PO")}${flip("mail", "Send email notification")}
    ${r.mail ? editBox("CC", `<div class="oe-box re-cc"><div><input type="text" inputmode="email" id="re-cc" maxlength="500" autocomplete="off" spellcheck="false" aria-label="CC: add an email address" aria-describedby="re-cc-note" /></div></div><small id="re-cc-note" role="status"></small>`) : ""}` : ""}</div></div>`;
}
// The CC addresses are small tags in the box, with the next one typed after them
function drawCc() {
  const { cc } = orderDraft.recurring, box = $("re-cc").parentElement, wrong = cc.filter((a) => badAddress([a]));
  box.querySelectorAll("span").forEach((tag) => tag.remove());
  $("re-cc").insertAdjacentHTML("beforebegin", cc.map((a, i) => `<span${wrong.includes(a) ? ' class="bad"' : ""}>${esc(a)}<button type="button" data-re-cc="${i}" aria-label="Remove ${esc(a)}">${icon("close")}</button></span>`).join(""));
  $("re-cc").placeholder = cc.length ? "" : "Enter email addresses";
  $("re-cc-note").textContent = wrong.length ? `${wrong[0]} is not a full email address.` : "Press Enter after each address.";
  $("re-cc-note").classList.toggle("bad", wrong.length > 0);
}
function addCc() { // one address, or many pasted at once
  const { cc } = orderDraft.recurring;
  for (const a of addresses($("re-cc").value)) if (!cc.some((x) => x.toLowerCase() === a.toLowerCase())) cc.push(a);
  $("re-cc").value = "";
  drawCc();
}
function removeCc(at) {
  orderDraft.recurring.cc.splice(at, 1);
  drawCc();
  $("re-cc").focus({ preventScroll: true });
}
function setRecurring(key, value) {
  const r = orderDraft.recurring;
  r[key] = value;
  if (key === "on" && value && !r.start) r.start = orderDraft.date || new Date().toLocaleDateString("en-CA"); // from the PO date, or today
  if (key === "type") r.every = 1; // 30 days is not 30 weeks
  if (r.endDate && r.endDate < r.start) r.endDate = "";
  showOrderTab(orderTab);
  const next = key === "mail" && value ? $("re-cc") : $("od-panel").querySelector(`[data-re="${key}"]`);
  next.focus({ preventScroll: true });
  if (next.id === "re-cc") next.closest(".oe-field").scrollIntoView({ block: "nearest", behavior: "smooth" });
}
$("od-panel").addEventListener("click", (e) => {
  const flip = e.target.closest(".switch[data-re]");
  if (flip) return setRecurring(flip.dataset.re, flip.getAttribute("aria-checked") !== "true");
  const remove = e.target.closest("[data-re-cc]");
  if (remove) removeCc(+remove.dataset.reCc);
  else if (e.target.closest(".re-cc")) $("re-cc").focus({ preventScroll: true });
});
$("od-panel").addEventListener("keydown", (e) => {
  if (e.target.id !== "re-cc" || e.isComposing) return;
  if (["Enter", ",", ";", " "].includes(e.key)) { e.preventDefault(); addCc(); }
  else if (e.key === "Backspace" && !e.target.value && orderDraft.recurring.cc.length) removeCc(orderDraft.recurring.cc.length - 1);
});
$("od-panel").addEventListener("focusout", (e) => { if (e.target.id === "re-cc" && e.target.value.trim() && orderDraft) addCc(); });
$("od-panel").addEventListener("change", (e) => {
  const { re } = e.target.dataset;
  if (re && re !== "count") setRecurring(re, re === "every" ? +e.target.value : e.target.value);
});
$("od-panel").addEventListener("input", (e) => {
  if (e.target.id === "re-cc" && /[,;\s]/.test(e.target.value.trim())) return addCc(); // pasted
  if (e.target.dataset.re !== "count") return;
  e.target.value = e.target.value.replace(/\D/g, "");
  orderDraft.recurring.count = +e.target.value;
});
