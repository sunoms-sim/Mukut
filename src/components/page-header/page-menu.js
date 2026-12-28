// The More button (⋮) in the page header: Export, Import, Print and Send feedback.
// Lists do this with their table (components/table/table.js) and components/import, the Profit & loss report with its own figures.
const feedbackKinds = ["Idea", "Problem", "Question"];
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg" id="pg-feedback" aria-labelledby="pg-feedback-title">
  <header><h2 id="pg-feedback-title">Send feedback</h2><button type="button" class="os-close" data-pg-close aria-label="Close">${icon("close")}</button></header>
  <div class="pg-body"><div class="cz-seg" id="pg-kinds" role="radiogroup" aria-label="What is it?">${feedbackKinds.map((k) => `<button type="button" role="radio" aria-checked="false" data-pg-kind="${k}">${k}</button>`).join("")}</div>
    <label class="oe-field"><span>Your feedback</span><textarea class="oe-box" id="pg-text" placeholder="What works well, and what could be better?"></textarea></label></div>
  <footer class="cz-foot"><button type="button" class="od-convert" data-pg-close>Cancel</button><button type="button" class="set-apply" id="pg-send">Send</button></footer></dialog>`);

const pageName = () => $("page-title").textContent;
function openPageMenu(button, on, byKey) { // on: { export, import, print }, the ones this page has
  const items = [["export", "Export"], ["import", "Import"], ["print", "Print"]].filter(([what]) => on[what]);
  popMenu(button, "More options", [...items, ["feedback", "Send feedback"]], (what) => (what === "feedback" ? openFeedback(button) : on[what]()), byKey, "pg-menu");
}
$("po-more").addEventListener("click", (e) => {
  const t = shownTable();
  if (t) openPageMenu($("po-more"), { export: () => t.exportCsv(), import: t.spec.importing && (() => openImport(t)), print: () => t.print(pageName()) }, e.detail === 0);
});
$("pl-more").addEventListener("click", (e) => openPageMenu($("pl-more"), { export: exportReport, print: () => printSheet(pageName(), "Figures in ৳ crore", $("pl-head").innerHTML, $("pl-rows").innerHTML, "portrait") }, e.detail === 0));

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
let feedbackFrom = null;
function pickFeedback(kind) { for (const b of $("pg-kinds").children) { b.setAttribute("aria-checked", b.dataset.pgKind === kind); b.tabIndex = b.dataset.pgKind === kind ? 0 : -1; } }
function clearFeedback() { pickFeedback(feedbackKinds[0]); $("pg-text").value = ""; $("pg-send").disabled = true; } // only after sending, so a click beside the pop-up loses nothing
clearFeedback();
function openFeedback(button) {
  feedbackFrom = button;
  const el = $("pg-feedback"), head = button.closest("header, .page-head").getBoundingClientRect();
  el.style.top = `${head.bottom + 8}px`; // just under the page header, ending where the ⋮ button ends
  el.style.right = `${Math.max(16, document.documentElement.clientWidth - button.getBoundingClientRect().right)}px`;
  el.showModal();
  $("pg-text").focus();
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
$("pg-feedback").addEventListener("close", () => feedbackFrom.focus({ preventScroll: true, focusVisible: false }));

$("pg-feedback").addEventListener("click", (e) => { if (e.target === $("pg-feedback") || e.target.closest("[data-pg-close]")) $("pg-feedback").close(); }); // the dimmed page counts as the dialog itself
