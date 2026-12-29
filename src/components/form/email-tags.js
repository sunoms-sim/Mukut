// A field for email addresses: each one is a small tag in the box, with the next one typed after them.
// Put emailBox(id, label) in a form, then drawEmails(id, list) fills it. The list itself is changed, and the field sends an "emails" event.
const emailBox = (id, label, hint = "Enter email addresses") => `<div class="oe-box em-box"><div><input type="text" inputmode="email" id="${id}" data-hint="${hint}" maxlength="500" autocomplete="off" spellcheck="false" aria-label="${label}: add an email address" aria-describedby="${id}-note" /></div></div><small class="em-note" id="${id}-note" role="status"></small>`;
const sameEmail = (list, a) => list.some((x) => x.toLowerCase() === a.toLowerCase());
function drawEmails(id, list) {
  const input = $(id), wrong = badAddress(list), note = $(`${id}-note`);
  input.emails = list;
  input.parentElement.querySelectorAll("span").forEach((tag) => tag.remove());
  input.insertAdjacentHTML("beforebegin", list.map((a, i) => `<span${badAddress([a]) ? ' class="bad"' : ""}>${esc(a)}<button type="button" data-em="${i}" aria-label="Remove ${esc(a)}">${icon("close")}</button></span>`).join(""));
  input.placeholder = list.length ? "" : input.dataset.hint;
  note.textContent = wrong ? `${wrong} is not a full email address.` : "Press Enter after each address.";
  note.classList.toggle("bad", Boolean(wrong));
}
function emailsChanged(input) {
  drawEmails(input.id, input.emails);
  input.dispatchEvent(new Event("emails", { bubbles: true }));
}
function addEmails(input) { // one address, or many pasted at once
  for (const a of addresses(input.value)) if (!sameEmail(input.emails, a)) input.emails.push(a);
  input.value = "";
  emailsChanged(input);
}
function removeEmail(input, at) {
  input.emails.splice(at, 1);
  emailsChanged(input);
  input.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const box = e.target.closest(".em-box"), remove = e.target.closest("[data-em]");
  if (remove) removeEmail(box.querySelector("input"), +remove.dataset.em);
  else box?.querySelector("input").focus({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  const input = e.target;
  if (!input.emails || e.isComposing) return;
  if (["Enter", ",", ";", " "].includes(e.key)) { e.preventDefault(); addEmails(input); }
  else if (e.key === "Backspace" && !input.value && input.emails.length) removeEmail(input, input.emails.length - 1);
});
document.addEventListener("focusout", ({ target: input }) => { if (input.emails && input.value.trim() && $(input.id) === input) addEmails(input); });
document.addEventListener("input", ({ target: input }) => { if (input.emails && /[,;\s]/.test(input.value.trim())) addEmails(input); }); // pasted
