// Send by email: an order from its row's ⋮ menu, or a report from More. A demo: nothing is sent. The pop-up is the one of Add vendor.
// openSend({ title, to, subject, text, pdf (the attached file's name; without it PDF or Excel can be chosen), plain (true: nothing attached), from (the button it goes back to), sent(addresses, kind, { subject, text }) })
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="os-send" aria-labelledby="os-send-title"></dialog>');
let sending = null; // what openSend got, with to as the list in the box and first: what it opened with
const sendKind = () => $("os-kind")?.querySelector('[aria-checked="true"]').textContent ?? "PDF";
const sendText = () => JSON.stringify([...sending.to, $("os-to").value.trim(), $("os-subject").value, $("os-text").value, sendKind()]);
const sendFilled = () => Boolean(sending) && sendText() !== sending.first;
function openSend(mail) {
  sending = { ...mail, to: [...(mail.to ?? [])] };
  $("os-send").innerHTML = `<form id="os-form" novalidate><header><h2 id="os-send-title">${esc(mail.title)}</h2><button type="submit" class="set-apply" id="os-go">${icon("en-send")}Send</button><button type="button" class="set-close" data-os-shut aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${editBox("To <i>*</i>", emailBox("os-to", "To"))}
      ${editBox("Subject", `<input class="oe-box" id="os-subject" type="text" maxlength="120" autocomplete="off" aria-label="Subject" value="${esc(mail.subject)}" />`)}
      ${editBox("Message", `<textarea class="oe-box" id="os-text" aria-label="Message" placeholder="Add a short message (optional)">${esc(mail.text ?? "")}</textarea>`)}
      ${mail.plain ? "" : mail.pdf ? editBox("Attached", `<div class="cb-file os-pdf"><i>pdf</i>${esc(mail.pdf)}</div>`)
        : editBox("Attach as", `<div class="cz-seg" id="os-kind" role="radiogroup" aria-label="Attach as">${["PDF", "Excel"].map((k) => `<button type="button" role="radio" aria-checked="${k === "PDF"}">${k}</button>`).join("")}</div>`)}</div></div></form>`;
  drawEmails("os-to", sending.to);
  sending.first = sendText();
  checkSend();
  $("os-send").showModal();
  $("os-to").focus({ preventScroll: true });
}
const sendAddresses = () => [...sending.to, ...addresses($("os-to").value)]; // with the one still being typed
function checkSend() { $("os-go").disabled = !sendAddresses().length || Boolean(badAddress(sendAddresses())); }
function closeSend() {
  const { from } = sending;
  sending = null;
  $("os-send").close();
  from.focus({ preventScroll: true, focusVisible: false });
}
function askToCloseSend() {
  if (!sendFilled()) return closeSend();
  askFirst({ title: `Close “${sending.title}”?`, note: "This email is not sent yet.", text: "If you close now, your changes to this email will be lost.", yes: "Close", no: "Keep editing" }, closeSend);
}
$("os-send").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("os-go").disabled) return;
  const { sent } = sending, to = sendAddresses(), kind = sendKind(), mail = { subject: $("os-subject").value.trim(), text: $("os-text").value.trim() };
  closeSend();
  sent(to, kind, mail);
});
const sentTo = (to) => (to.length === 1 ? to[0] : `${to.length} people`);
$("os-send").addEventListener("input", checkSend);
$("os-send").addEventListener("emails", () => { if (sending) checkSend(); });
$("os-send").addEventListener("click", (e) => {
  if (e.target === $("os-send") || e.target.closest("[data-os-shut]")) askToCloseSend();
  else if (e.target.matches("#os-kind button")) for (const b of $("os-kind").children) b.setAttribute("aria-checked", b === e.target);
});
$("os-send").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseSend(); });
$("os-send").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); askToCloseSend(); } });
$("os-send").addEventListener("close", () => { sending = null; }); // however the browser closed it
addEventListener("hashchange", () => { if (sending && !$("cf").open) closeSend(); }); // the browser's Back
