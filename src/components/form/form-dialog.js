// A pop-up with a few fields: openForm({ title, button, fields, check, done, from, lead }).
// fields: [id, label, kind, { value, choices, need, note, placeholder }]; kind: text, email, password, area, select or date.
// check(values) may give back [id, what is wrong]; done(values) gets them when all is well; from: the button it goes back to.
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="fd" aria-labelledby="fd-title"></dialog>');
let formAsk = null; // what openForm got, with first: what it opened with
const formValues = () => Object.fromEntries(formAsk.fields.map(([id]) => [id, $(`fd-${id}`).value.trim()]));
function openForm(ask) {
  const field = ([id, label, kind, { value = "", choices = [], need, note = "", placeholder = "" } = {}]) => {
    const at = `id="fd-${id}" aria-describedby="fd-${id}-bad"`, words = `aria-label="${esc(label)}" placeholder="${esc(placeholder)}" autocomplete="off"`;
    const box = kind === "select" ? formSelect(at, esc(label), choices.map((c) => [c, c]), value || (need ? "" : choices[0]), need && !value ? "Select" : "")
      : kind === "date" ? `<label class="oe-box${value ? "" : " oe-empty"}"><span>${value ? shortDate(value) : "Select date"}</span>${icon("oe-date")}<input type="date" ${at} aria-label="${esc(label)}" value="${value}" min="${new Date().toLocaleDateString("en-CA")}" /></label>`
      : kind === "area" ? `<textarea class="oe-box" ${at} ${words} rows="4" maxlength="1000">${esc(value)}</textarea>` : `<input class="oe-box" type="${kind}" ${at} ${words} maxlength="120" value="${esc(value)}" />`;
    return editBox(`${esc(label)}${need ? " <i>*</i>" : ""}`, `${box}<small id="fd-${id}-bad" role="alert"></small>${note ? `<small class="fd-note">${esc(note)}</small>` : ""}`);
  };
  formAsk = ask;
  $("fd").innerHTML = `<form novalidate><header><h2 id="fd-title">${esc(ask.title)}</h2><button type="submit" class="set-apply">${esc(ask.button)}</button><button type="button" class="set-close" data-fd-close aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${ask.lead ? `<p class="fd-lead">${esc(ask.lead)}</p>` : ""}${ask.fields.map(field).join("")}</div></div></form>`;
  formAsk.first = JSON.stringify(formValues());
  checkForm();
  $("fd").showModal();
  const first = $("fd").querySelector(".ad-body input:not([type=date]), .ad-body textarea");
  if (first && matchMedia("(hover: hover)").matches) first.focus({ preventScroll: true });
}
function checkForm() { // the ones that are needed
  const values = formValues();
  $("fd").querySelector("[type=submit]").disabled = formAsk.fields.some(([id, , , more]) => more?.need && !values[id]);
}
function closeForm() {
  const { from } = formAsk;
  formAsk = null;
  $("fd").close();
  if (from?.isConnected) from.focus({ preventScroll: true, focusVisible: false });
}
function askToCloseForm() {
  if (JSON.stringify(formValues()) === formAsk.first) return closeForm();
  askFirst({ title: `Close “${formAsk.title}”?`, note: "This is not saved yet.", text: "If you close now, what you entered will be lost.", yes: "Close", no: "Keep editing" }, closeForm);
}
$("fd").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("fd").querySelector("[type=submit]").disabled) return;
  const { check, done, fields } = formAsk, values = formValues(), email = fields.find(([id, , kind]) => kind === "email" && values[id] && !isEmail(values[id]));
  const wrong = email ? [email[0], "Enter a full email, like name@company.com"] : check?.(values);
  if (wrong) { $(`fd-${wrong[0]}-bad`).textContent = wrong[1]; return $(`fd-${wrong[0]}`).focus(); }
  closeForm();
  done(values);
});
$("fd").addEventListener("input", (e) => { const bad = $(`${e.target.id}-bad`); if (bad) bad.textContent = ""; checkForm(); });
$("fd").addEventListener("change", (e) => {
  const box = e.target.closest("label.oe-box");
  if (!box) return;
  box.classList.toggle("oe-empty", !e.target.value);
  box.querySelector("span").textContent = !e.target.value ? "Select" : e.target.type === "date" ? shortDate(e.target.value) : e.target.selectedOptions[0].text;
  checkForm();
});
$("fd").addEventListener("click", (e) => { if (e.target === $("fd") || e.target.closest("[data-fd-close]")) askToCloseForm(); });
$("fd").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseForm(); });
$("fd").addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".fp")) { e.preventDefault(); e.stopPropagation(); askToCloseForm(); } });
addEventListener("popstate", () => { if (formAsk) closeForm(); });
