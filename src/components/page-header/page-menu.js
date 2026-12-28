// The More button (⋮) in the page header: Export, Import, Print and Send feedback.
// Lists do this with their table (components/table/table.js), the Profit & loss report with its own figures.
const feedbackKinds = ["Idea", "Problem", "Question"];
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc pg" id="pg-import" aria-labelledby="pg-import-title">
  <header><h2 id="pg-import-title"></h2><button type="button" class="os-close" data-pg-close aria-label="Close">${icon("close")}</button></header>
  <div class="pg-body"><label class="pg-drop"><input type="file" id="pg-file" accept=".csv,text/csv" /><strong id="pg-name"></strong><small id="pg-note" role="status"></small></label>
    <p>Not sure about the columns? <button type="button" class="pg-link" id="pg-template">Download a template</button></p></div>
  <footer class="cz-foot"><button type="button" class="od-convert" data-pg-close>Cancel</button><button type="button" class="set-apply" id="pg-do-import">Import</button></footer></dialog>
<dialog class="sc pg" id="pg-feedback" aria-labelledby="pg-feedback-title">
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
  if (t) openPageMenu($("po-more"), { export: () => t.exportCsv(), import: () => openImport(t), print: () => t.print(pageName()) }, e.detail === 0);
});
$("pl-more").addEventListener("click", (e) => openPageMenu($("pl-more"), { export: exportReport, print: () => printSheet(pageName(), "Figures in ৳ crore", $("pl-head").innerHTML, $("pl-rows").innerHTML, "portrait") }, e.detail === 0));

/* ---------- Import. A demo: the file is read and checked, but no rows are added. ---------- */
let importing = null; // { table, rows } while the pop-up is open
function openImport(table) {
  importing = { table, rows: 0 };
  $("pg-import-title").textContent = `Import ${table.spec.noun}s`;
  $("pg-file").value = "";
  showImport("Choose a CSV file", "or drop it here");
  $("pg-import").showModal();
}
function showImport(name, note, tone = "") {
  $("pg-name").textContent = name;
  $("pg-note").textContent = note;
  document.querySelector(".pg-drop").className = `pg-drop ${tone}`;
  $("pg-do-import").disabled = !importing.rows;
}
function readCsv(text) { // rows of cells; a cell in quotes can hold commas and new lines
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows.at(-1);
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (text[i + 1] === '"') { row[row.length - 1] += c; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.filter((row) => row.some((cell) => cell.trim()));
}
async function takeFile(file) {
  if (!file) return;
  const now = importing, { noun, columns } = now.table.spec;
  now.rows = 0;
  if (!/\.csv$/i.test(file.name)) return showImport(file.name, "This is not a CSV file. In Excel, use Save as and choose CSV.", "bad");
  const [heads = [], ...rows] = readCsv((await file.text()).replace(/^\ufeff/, ""));
  if (importing !== now) return; // closed in the meantime
  const known = columns.filter((c) => heads.some((h) => h.trim().toLowerCase() === c.name.toLowerCase())).length;
  if (!known) return showImport(file.name, "Its columns don't match this list. The template shows the names to use.", "bad");
  if (!rows.length) return showImport(file.name, "There are no rows in this file.", "bad");
  now.rows = rows.length;
  showImport(file.name, `${plural(rows.length, noun)} · ${plural(known, "matching column")}`, "good");
}
$("pg-file").addEventListener("change", () => takeFile($("pg-file").files[0]));
for (const type of ["dragover", "dragleave", "drop"]) $("pg-import").addEventListener(type, (e) => {
  e.preventDefault();
  document.querySelector(".pg-drop").classList.toggle("over", type === "dragover");
  if (type === "drop") takeFile(e.dataTransfer.files[0]);
});
$("pg-template").addEventListener("click", () => importing.table.template());
$("pg-do-import").addEventListener("click", () => {
  const { table, rows } = importing, file = $("pg-name").textContent;
  $("pg-import").close();
  showToast(`${plural(rows, table.spec.noun)} imported`, file);
});
$("pg-import").addEventListener("close", () => { importing = null; });

/* ---------- Print: a clean sheet with only the table. It is removed after printing. ---------- */
function printSheet(title, note, head, rows, turn = "landscape") {
  document.querySelector(".pg-sheet")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<section class="pg-sheet"><style>@page { size: A4 ${turn}; margin: 12mm; }</style><header><h1>${esc(title)}</h1><p>XYZ builder · ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} · ${esc(note)}</p></header><table><thead>${head}</thead><tbody>${rows}</tbody></table></section>`);
  print();
}
addEventListener("afterprint", () => document.querySelector(".pg-sheet")?.remove());

/* ---------- Feedback. A demo: nothing is sent. ---------- */
let feedbackFrom = null;
function pickFeedback(kind) { for (const b of $("pg-kinds").children) { b.setAttribute("aria-checked", b.dataset.pgKind === kind); b.tabIndex = b.dataset.pgKind === kind ? 0 : -1; } }
function openFeedback(button) {
  feedbackFrom = button;
  pickFeedback(feedbackKinds[0]);
  $("pg-text").value = "";
  $("pg-send").disabled = true;
  $("pg-feedback").showModal();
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
  showToast("Thanks for your feedback", `About ${pageName()}`);
});
$("pg-feedback").addEventListener("close", () => feedbackFrom.focus({ preventScroll: true, focusVisible: false }));

for (const el of [$("pg-import"), $("pg-feedback")]) el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-pg-close]")) el.close(); }); // the dimmed page counts as the dialog itself
