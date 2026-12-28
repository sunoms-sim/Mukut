// AI report builder (#report/ai): say what you need, and the report appears beside the chat. Every next message changes it.
// ai-ask.js reads the messages; the report, its paper and saving are the same as in Custom reports; the chat is the one from SIM AI (chat.js).
const AI_EXAMPLES = [
  ["qa-sales", "Top customers", "Top 5 customers by revenue this year"],
  ["qa-sales", "Sales against last year", "Monthly sales compared with last year"],
  ["expense", "Spending and budget", "Expenses against budget by category last quarter"],
  ["purchase", "Vendors", "Purchase orders by vendor and status this year"],
  ["qa-inventory", "Stock used", "Stock used by item in the last 3 months"],
  ["qa-sales", "Branch margins", "Profit and margin by branch this quarter"],
];
$("ab-page").innerHTML = `<div class="ab-start" id="ab-start"><i class="ab-mark">${icon("ai")}</i><h2>What report do you need?</h2><p>Say it in your own words. SIM AI builds the report, and you can change it by chatting.</p>
    <div id="ab-ask"><form class="chat-box" id="ab-form"><input id="ab-input" type="text" autocomplete="off" aria-label="Describe your report" /><span class="busy-text" role="status">${icon("spinner")}Working on it…</span>
      <button class="send" id="ab-send" type="submit" aria-label="Send" disabled>${icon("chat-send")}</button><button class="stop" id="ab-stop" type="button" aria-label="Stop"><i></i></button></form></div>
    <h3>Try one of these</h3><div class="rb-cards">${AI_EXAMPLES.map(([img, title, text]) => `<button type="button" data-say="${text}"><i>${icon(img)}</i><span><strong>${title}</strong><small>${text}</small></span></button>`).join("")}</div></div>
  <div class="ab-work" id="ab-work" hidden><section class="ab-chat" aria-label="Chat with SIM AI"><div class="oa-talk" id="ab-talk"></div><div class="oa-foot" id="ab-foot"><small>${PANEL_NOTE}</small></div></section>
    <div class="rb" id="ab-view"></div></div>`;
const aiPaper = paperView($("ab-view"), "Report preview", '<small id="ab-note" role="status"></small><button type="button" class="pg-link" id="ab-wide" hidden></button>');
let making = null; // the report being made: { def (null until there is one), result, before (earlier versions, for undo), last (the last question and what there was before it), el (the chat) }
const aiPlaceHere = { scroller: $("ab-talk"), form: $("ab-form"), input: $("ab-input"), reply: null, shown: () => making && !$("ab-page").hidden };

function setAsk(text) { $("ab-input").value = text; $("ab-send").disabled = !text.trim(); }
function askReport(text) {
  const question = text.trim();
  if (!question || aiPlaceHere.reply) return;
  if (!making) {
    making = { def: null, result: null, before: [], last: null, el: document.createElement("div") };
    making.el.className = "thread";
    $("ab-talk").replaceChildren(making.el);
    drawAiPage();
  }
  setAsk("");
  making.last = { question, def: making.def, before: [...making.before] };
  addQuestion(question, making);
  const at = making, ask = readAsk(question, making.def), { answer, then } = answerAsk(ask);
  if (ask.def && ask.fresh) { aiPaper.show(`<div aria-hidden="true">${[180, 320, 0, 640, 640, 640, 640, 640, 640].map((w) => `<i class="po-bone ab-bone" style="width:${Math.round(w / 6.8)}%"></i>`).join("")}</div>`, newReport()); $("ab-note").textContent = "Building your report…"; $("ab-wide").hidden = true; }
  write(addAnswer({ agent: "Report agent", ...answer }, clock(), making), aiPlaceHere);
  const job = aiPlaceHere.reply;
  setTimeout(() => { if (making !== at) return; if (!job.stopped) then?.(); drawAiSheet(); }, answer.secs * 1000); // the report changes when the answer starts
}

// What SIM AI answers, and what happens with it
function answerAsk(ask) {
  const { def: now } = making;
  if (ask.lost) return { answer: { secs: .6, text: now ? "I didn't find a change in that. You can ask me to change the rows, columns, dates, filters or the look of this report." : "I can build reports about sales, purchase orders, expenses and stock. Which one do you need?", next: now ? nextAsks(now) : AI_EXAMPLES.slice(1, 4).map(([, , text]) => text) } };
  if (ask.action === "standard") return { answer: { secs: .6, text: "Profit & loss is ready for you in Standard reports, so there is no need to build it. I can make a report about sales, purchase orders, expenses or stock.", next: ["Profit and margin by branch this quarter", "Expenses against budget by category last quarter"] } };
  if (ask.action === "undo") {
    const last = making.before.at(-1);
    return last ? { answer: { secs: .5, text: "Done. The report is back to how it was before the last change." }, then: () => { making.def = making.before.pop(); } } : { answer: { secs: .5, text: "There is no earlier version to go back to." } };
  }
  if (ask.action) return { answer: { secs: .5, text: { save: "Saving it to your custom reports.", print: "Opening the print window.", export: "Your file is downloading." }[ask.action] }, then: () => setTimeout({ save: saveAiReport, print: printAi, export: exportAi }[ask.action], 500) };
  const { def, did, note, fresh } = ask, result = readReport(def), told = fresh ? [] : reportStory(now, making.result), facts = [...reportStory(def, result).filter((x) => !told.includes(x)), note].filter(Boolean).join(" "); // nothing twice
  return {
    answer: { secs: fresh ? 1.4 : .8, thinking: fresh ? `Reading ${plural(result.all.length, REPORT_SOURCES[def.source].noun)}…` : "Changing the report…", used: def.source, text: fresh ? `Here is ${reportName(def)}, from ${shortDate(result.from)} to ${shortDate(result.to)}. ${facts}` : did.length ? `Done. I ${saidList(did)}. ${facts}`.trim() : note, next: nextAsks(def) },
    then: () => { if (now) making.before.push(now); making.def = def; if (fresh) aiPaper.fit(); },
  };
}
const saidList = (did) => andList(did.map((x) => x.replace(/^show /, "now show ")));
// Ideas for the next message, only ones that would change this report
function nextAsks(def) {
  const spare = REPORT_SOURCES[def.source].dims.find((d) => !def.rows.includes(d) && !def.filters.some(([x]) => x === d)), column = columnChoices(def).find((c) => !def.cols.includes(c));
  return [def.compare === COMPARES[0] && "Compare with last year", def.rows.length < 2 && spare && `Split by ${spare.toLowerCase()}`, !def.show.chart && "Add a chart", column && def.cols.length < MOST_COLUMNS && `Add ${column.toLowerCase()}`].filter(Boolean).slice(0, 3);
}

/* ---------- Drawing ---------- */
function drawAiPage() {
  const has = Boolean(making);
  $("ab-start").hidden = has;
  $("ab-work").hidden = !has;
  if (has) $("ab-foot").prepend($("ab-form")); else $("ab-ask").append($("ab-form"));
  $("ab-input").placeholder = has ? "Ask for a change…" : "For example: sales by customer this year";
  if (has) drawAiSheet();
  drawAiHead();
}
function drawAiHead() {
  if ($("ab-page").hidden) return;
  const { def } = making ?? {};
  $("ab-crumb").hidden = $("ab-actions").hidden = !making;
  $("ab-save").hidden = $("ab-more").hidden = !def;
  $("page-title").textContent = !making ? "AI report builder" : def ? reportName(def) : "New report";
  document.title = `${$("page-title").textContent} · Mukut`;
}
function drawAiSheet() {
  const { def } = making;
  if (!def) {
    aiPaper.show('<p class="rb-none">Your report will show here.</p>', newReport());
    $("ab-note").textContent = "";
    $("ab-wide").hidden = true;
    return;
  }
  making.result = readReport(def);
  const wide = aiPaper.show(reportSheet(def, making.result), def);
  $("ab-note").textContent = `${def.paper} · ${plural(making.result.all.length, REPORT_SOURCES[def.source].noun)}`;
  $("ab-wide").hidden = !wide;
  $("ab-wide").textContent = wideText(def);
  drawAiHead();
}

/* ---------- Clicks ---------- */
$("ab-form").addEventListener("submit", (e) => { e.preventDefault(); askReport($("ab-input").value); });
$("ab-input").addEventListener("input", () => setAsk($("ab-input").value));
$("ab-stop").addEventListener("click", () => stopReply(aiPlaceHere));
$("ab-page").addEventListener("click", (e) => {
  const say = e.target.closest("[data-say]")?.dataset.say;
  if (say) askReport(say);
  else if (e.target.closest("[data-redo]")) { // the last question once more, from where the report was
    if (aiPlaceHere.reply) return;
    const { question, def, before } = making.last;
    Object.assign(making, { def, before });
    making.el.lastElementChild.remove();
    making.el.lastElementChild.remove();
    askReport(question);
  } else if (e.target.closest("#ab-talk")) answerTool(e, aiPlaceHere);
});
$("ab-wide").addEventListener("click", () => { makeRoom(making.def); drawAiSheet(); });
function startAiOver() { // back to the first page
  stopReply(aiPlaceHere);
  making = null;
  setAsk("");
  drawAiPage();
}
$("ab-close").addEventListener("click", startAiOver);
$("ab-crumb").addEventListener("click", (e) => { if (e.target.matches("button")) startAiOver(); });
function saveAiReport() {
  if (!making?.def) return;
  const { def } = making;
  startAiOver();
  keepReport(def, "made this report with SIM AI");
}
const exportAi = () => { if (making?.def) exportReportFile(making.def, making.result); };
const printAi = () => { if (making?.def) { drawAiSheet(); printPaper(aiPaper, making.def); } };
$("ab-save").addEventListener("click", saveAiReport);
$("ab-more").addEventListener("click", (e) => openPageMenu($("ab-more"), { steps: () => { const { def } = making; startAiOver(); buildFrom(def); }, export: exportAi, print: printAi }, e.detail === 0));

// Called by openReport whenever the address changes. The chat stays while you look at other pages, until it is closed or saved.
function openAiBuilder(on) {
  if (!on) stopReply(aiPlaceHere);
  $("ab-page").hidden = !on;
  if (!on) { $("ab-crumb").hidden = $("ab-actions").hidden = true; return; }
  document.body.classList.add("in-report");
  $("page-primary").hidden = document.querySelector(".page-head .set-ai").hidden = true; // SIM AI is already here
  drawAiPage();
  if (matchMedia("(hover: hover)").matches) $("ab-input").focus({ preventScroll: true });
}
{ const [page, sub] = route(); openAiBuilder(page === "#report" && sub === "ai"); }
