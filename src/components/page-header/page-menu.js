// The More button (⋮) in the page header: Export, Import, Print, Learn more and Send feedback.
// Lists do this with their table (components/table/table.js) and components/import; opened reports in pages/reports.
const feedbackKinds = ["Idea", "Problem", "Question"];
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg" id="pg-feedback" aria-labelledby="pg-feedback-title">
  <header><h2 id="pg-feedback-title">Send feedback</h2><button type="button" class="os-close" data-pg-close aria-label="Close">${icon("close")}</button></header>
  <div class="pg-body"><div class="cz-seg" id="pg-kinds" role="radiogroup" aria-label="What is it?">${feedbackKinds.map((k) => `<button type="button" role="radio" aria-checked="false" data-pg-kind="${k}">${k}</button>`).join("")}</div>
    <label class="oe-field"><span>Your feedback</span><textarea class="oe-box" id="pg-text" placeholder="What works well, and what could be better?"></textarea></label></div>
  <footer class="cz-foot"><button type="button" class="od-convert" data-pg-close>Cancel</button><button type="button" class="set-apply" id="pg-send">Send</button></footer></dialog>`);

const pageName = () => $("page-title").textContent;
function openPageMenu(button, on, byKey) { // on: { steps, export, import, print, email, activity }, the ones this page has
  const items = [["steps", "Edit in steps"], ["export", "Export"], ["import", "Import"], ["print", "Print"], ["email", "Send by email"], ["activity", "Activity"]].filter(([what]) => on[what]);
  popMenu(button, "More options", [...items, ["help", "Learn more"], ["feedback", "Send feedback"]], (what) => (what === "help" ? openHelp(button, on) : what === "feedback" ? openFeedback(button) : on[what]()), byKey, "pg-menu");
}
$("po-more").addEventListener("click", (e) => {
  const t = shownTable();
  if (t) openPageMenu($("po-more"), { export: () => t.exportCsv(), import: t.spec.importing && (() => openImport(t)), print: () => t.print(pageName()) }, e.detail === 0);
});

/* ---------- Print: a clean sheet with only the table. It is removed after printing. ---------- */
function printSheet(title, note, head, rows, turn = "landscape") {
  printPage("A4", turn, "12mm", `<header><h1>${esc(title)}</h1><p>XYZ builder · ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} · ${esc(note)}</p></header><table><thead>${head}</thead><tbody>${rows}</tbody></table>`);
}
function printPage(paper, turn, margin, html) {
  document.querySelector(".pg-sheet")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<section class="pg-sheet"><style>@page { size: ${paper} ${turn}; margin: ${margin}; }</style>${html}</section>`);
  print();
}
addEventListener("afterprint", () => document.querySelector(".pg-sheet")?.remove());

/* ---------- Feedback. A demo: nothing is sent. ---------- */
let popFrom = null;
function pickFeedback(kind) { for (const b of $("pg-kinds").children) { b.setAttribute("aria-checked", b.dataset.pgKind === kind); b.tabIndex = b.dataset.pgKind === kind ? 0 : -1; } }
function clearFeedback() { pickFeedback(feedbackKinds[0]); $("pg-text").value = ""; $("pg-send").disabled = true; } // only after sending, so a click beside the pop-up loses nothing
clearFeedback();
function openFeedback(button) {
  popFrom = button;
  openUnderHeader($("pg-feedback"), button);
  $("pg-text").focus();
}
function openUnderHeader(el, button) {
  const head = button.closest("header, .page-head").getBoundingClientRect();
  el.style.top = `${head.bottom + 8}px`; // just under the page header, ending where the ⋮ button ends
  el.showModal();
  const room = document.documentElement.clientWidth;
  el.style.right = `${Math.max(16, Math.min(room - 80 - el.offsetWidth, room - button.getBoundingClientRect().right))}px`; // stays on a small screen, beside the Primary nav
}
$("pg-text").addEventListener("input", () => { $("pg-send").disabled = !$("pg-text").value.trim(); });
$("pg-kinds").addEventListener("click", (e) => { if (e.target.dataset.pgKind) pickFeedback(e.target.dataset.pgKind); });
$("pg-kinds").addEventListener("keydown", (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  const at = feedbackKinds.indexOf(e.target.dataset.pgKind) + step, next = $("pg-kinds").children[(at + feedbackKinds.length) % feedbackKinds.length];
  pickFeedback(next.dataset.pgKind);
  next.focus();
});
$("pg-send").addEventListener("click", () => {
  $("pg-feedback").close();
  clearFeedback();
  showToast("Thanks for your feedback", `About ${pageName()}`);
});

/* ---------- Learn more: short answers about what this page can do, and a box to ask SIM AI ---------- */
// SIM AI gives the short answer when the question is about one of them, and the demo message for anything else. These talks are not kept.
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg" id="pg-help" aria-labelledby="pg-help-title">
  <header><h2 id="pg-help-title">Learn more</h2><button type="button" class="os-close" data-pg-close aria-label="Close">${icon("close")}</button></header>
  <div class="pg-answers" id="pg-answers"><div id="pg-topics"></div><div class="thread" id="pg-talk" aria-live="polite"></div></div>
  <div class="pg-ask"><form class="chat-box" id="pg-form"><input id="pg-ask" type="text" autocomplete="off" placeholder="Ask SIM AI for help…" aria-label="Ask SIM AI for help" /><span class="busy-text" role="status">${icon("spinner")}Responding…</span>
    <button class="send" id="pg-go" type="submit" aria-label="Send" disabled>${icon("chat-send")}</button><button class="stop" id="pg-stop" type="button" aria-label="Stop response"><i></i></button></form></div></dialog>`);
const helpChat = { scroller: $("pg-answers"), form: $("pg-form"), input: $("pg-ask"), reply: null, shown: () => $("pg-help").open };
let helpTopics = [];
function helpAnswers(on) { // [question, answer, words that ask for it]
  const list = Boolean(shownTable()), it = list ? "this list" : "this report";
  return [
    list && ["How do I find a record?", "Use the filters above the table. Add filter gives you more of them, and Group by puts similar rows together.", /\b(find|filter|search|group|sort|look for)/i],
    list && ["How do I change the columns?", "Click the Customize columns button above the table. There you can show, hide and move columns.", /\bcolumn/i],
    on.steps && ["How do I change this report?", "Open More (⋮) and choose Edit in steps, or write what you want to change in the chat.", /\b(edit|change)/i],
    on.import && ["How do I import records?", "Open More (⋮) and choose Import. Upload your file, match its columns, then review the records before you add them.", /\b(import|upload)/i],
    on.export && [`How do I export ${it}?`, `Open More (⋮) and choose Export. You get a CSV file that opens in Excel${list ? ", with the filters you have on" : ""}.`, /\b(export|download|csv|excel)/i],
    on.print && [`How do I print ${it}?`, "Open More (⋮) and choose Print. You can also save it as a PDF from there.", /\b(print|pdf|paper)/i],
    on.email && ["How do I send it by email?", "Open More (⋮) and choose Send by email. Add the email addresses, then send.", /\b(e-?mail|send|share)/i],
    on.activity && ["Who worked on this report?", "Open More (⋮) and choose Activity to see changes and comments.", /\b(activity|who|history|comment)/i],
  ].filter(Boolean);
}
function openHelp(button, on) {
  popFrom = button;
  helpTopics = helpAnswers(on);
  $("pg-talk").innerHTML = "";
  setHelpAsk("");
  $("pg-topics").innerHTML = helpTopics.map(([ask, answer], i) => `<details name="pg-help"${i ? "" : " open"}><summary>${ask}${icon("oe-chevron")}</summary><p>${answer}</p></details>`).join("");
  openUnderHeader($("pg-help"), button);
  $("pg-answers").scrollTop = 0;
  if (matchMedia("(hover: hover)").matches) $("pg-ask").focus({ preventScroll: true });
}
function setHelpAsk(text) { $("pg-ask").value = text; $("pg-go").disabled = !text.trim(); }
function askHelp(text) {
  const question = text.trim(), to = { el: $("pg-talk") };
  if (!question || helpChat.reply) return;
  const [, answer] = helpTopics.find(([, , words]) => words.test(question)) ?? [];
  setHelpAsk("");
  for (const d of $("pg-topics").children) d.open = false; // room for the answer
  addQuestion(question, to);
  write(addAnswer(answer ? { agent: demoReply.agent, secs: 1, text: answer } : demoReply, clock(), to), helpChat);
}
$("pg-ask").addEventListener("input", () => setHelpAsk($("pg-ask").value));
$("pg-form").addEventListener("submit", (e) => { e.preventDefault(); askHelp($("pg-ask").value); });
$("pg-stop").addEventListener("click", () => stopReply(helpChat));
$("pg-talk").addEventListener("click", (e) => answerTool(e, helpChat));
$("pg-help").addEventListener("close", () => stopReply(helpChat));

for (const el of [$("pg-feedback"), $("pg-help")]) {
  el.addEventListener("close", () => popFrom.focus({ preventScroll: true, focusVisible: false }));
  el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-pg-close]")) el.close(); }); // the dimmed page counts as the dialog itself
}
