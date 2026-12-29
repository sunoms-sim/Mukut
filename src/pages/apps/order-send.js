// Send, in the ⋮ menu of a row: the order goes to its vendor by email. A demo: nothing is sent. The pop-up is the one of Add vendor (add-record.js).
document.body.insertAdjacentHTML("beforeend", '<dialog class="ad" id="os-send" aria-labelledby="os-send-title"></dialog>');
let sending = null; // { row (of the list), to, first (what it opened with), dots (the button it came from) }
const sendText = () => JSON.stringify([...sending.to, $("os-to").value.trim(), $("os-subject").value, $("os-text").value]);
const sendFilled = () => Boolean(sending) && sendText() !== sending.first;
function openSend(row, dots) {
  const [no, vendor, , due] = row, mail = vendorCard(vendor).sections[0][1].find(([k]) => k === "Email")[1];
  sending = { row, dots, to: mail.includes("@") ? [mail] : [] };
  $("os-send").innerHTML = `<form id="os-form" novalidate><header><h2 id="os-send-title">Send ${esc(no)}</h2><button type="submit" class="set-apply" id="os-go">${icon("en-send")}Send</button><button type="button" class="set-close" data-os-shut aria-label="Close">${icon("close-red")}</button></header>
    <div class="ad-body"><div>${editBox("To <i>*</i>", emailBox("os-to", "To"))}
      ${editBox("Subject", `<input class="oe-box" id="os-subject" type="text" maxlength="120" autocomplete="off" aria-label="Subject" value="${esc(`Purchase order ${no}`)}" />`)}
      ${editBox("Message", `<textarea class="oe-box" id="os-text" aria-label="Message">${esc(`Dear ${vendor},\n\nPlease find our purchase order ${no} attached. Kindly confirm that you can deliver by ${shortDate(due)}.\n\nBest regards,\n${ME}`)}</textarea>`)}
      ${editBox("Attached", `<div class="cb-file os-pdf"><i>pdf</i>${esc(no)}.pdf</div>`)}</div></div></form>`;
  drawEmails("os-to", sending.to);
  sending.first = sendText();
  checkSend();
  $("os-send").showModal();
  $("os-to").focus({ preventScroll: true });
}
const sendAddresses = () => [...sending.to, ...addresses($("os-to").value)]; // with the one still being typed
function checkSend() { $("os-go").disabled = !sendAddresses().length || Boolean(badAddress(sendAddresses())); }
function closeSend() {
  const { dots } = sending;
  sending = null;
  $("os-send").close();
  dots.focus({ preventScroll: true, focusVisible: false });
}
function askToCloseSend() {
  if (!sendFilled()) return closeSend();
  askFirst({ title: `Close “Send ${sending.row[0]}”?`, note: "This email is not sent yet.", text: "If you close now, your changes to this email will be lost.", yes: "Close", no: "Keep editing" }, closeSend);
}
$("os-send").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("os-go").disabled) return;
  const { row: [no] } = sending, to = sendAddresses();
  closeSend();
  showToast("Order sent", `${no} · ${to.length === 1 ? to[0] : `${to.length} people`}`);
});
$("os-send").addEventListener("input", checkSend);
$("os-send").addEventListener("emails", () => { if (sending) checkSend(); });
$("os-send").addEventListener("click", (e) => { if (e.target === $("os-send") || e.target.closest("[data-os-shut]")) askToCloseSend(); });
$("os-send").addEventListener("cancel", (e) => { e.preventDefault(); askToCloseSend(); });
$("os-send").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); askToCloseSend(); } });
$("os-send").addEventListener("close", () => { sending = null; }); // however the browser closed it
addEventListener("hashchange", () => { if (sending && !$("cf").open) closeSend(); }); // the browser's Back
