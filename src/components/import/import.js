// Import, from the More menu of a list. Three steps: choose a file, match its columns to ours, review the rows and fix what doesn't fit.
// What a list takes is in its `importing`:
//   fields: [name, kind, { need, aka, choices, check, hint, unique, money, dot }]; kind is text, date, number or pick (one of choices)
//   sample: the sample file, first its headings; make(values, list): a new item from { field name: value }; sort: how the list opens after an import
// Imported rows stay until the page is refreshed, like every change in this demo.
const IMPORT_STEPS = ["Upload", "Match columns", "Review"], IMPORT_MOST = 1000; // rows in one file
document.body.insertAdjacentHTML("beforeend", `<dialog class="sc im" id="im" aria-labelledby="im-title">
  <header><h2 id="im-title"></h2><ol class="im-steps" id="im-steps"></ol><button type="button" class="os-close" data-im="close" aria-label="Close">${icon("close")}</button></header>
  <div class="im-body" id="im-body" tabindex="-1"></div>
  <footer class="cz-foot"><span id="im-hint" role="status"></span><button type="button" class="od-convert" id="im-back"></button><button type="button" class="set-apply" id="im-next"></button></footer></dialog>`);

let im = null; // the import that is open: { table, fields, step, file, heads, lines, map, rows, only }
function openImport(table) {
  const { fields, sample } = table.spec.importing;
  im = { table, sample, fields: fields.map(([name, kind, more = {}]) => ({ name, kind, ...more })), step: 0, file: null, problem: "", heads: [], lines: [], map: [], rows: [], only: false, busy: false };
  $("im-title").textContent = `Import ${table.spec.noun}s`;
  drawImport();
  $("im").showModal();
}
function closeImport() { if (!im?.busy) $("im").close(); }
$("im").addEventListener("close", () => { im = null; });
$("im").addEventListener("cancel", (e) => { if (im.busy) e.preventDefault(); });
$("im").addEventListener("click", (e) => { if (e.target === $("im") && !im.file) closeImport(); }); // beside the pop-up; not once there is work to lose
addEventListener("popstate", () => { if (im) $("im").close(); });

/* ---------- Reading the file ---------- */
function readCsv(text) { // rows of cells; a cell in quotes can hold separators and new lines
  const first = text.split("\n", 1)[0], sep = [",", "\t", ";"].map((s) => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0], rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows.at(-1);
    if (quoted) {
      if (c !== '"') row[row.length - 1] += c;
      else if (text[i + 1] === '"') { row[row.length - 1] += c; i++; } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === sep) row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return rows.map((row) => row.map((cell) => cell.trim())).filter((row) => row.some(Boolean));
}
async function takeFile(file) {
  if (!file || im.busy) return;
  const now = im;
  let problem = "", heads = [], lines = [];
  if (/\.xlsx?$/i.test(file.name)) problem = "Excel files need one step first: in Excel, use Save as and choose CSV.";
  else if (!/\.(csv|tsv|txt)$/i.test(file.name)) problem = "This file type can't be read. Choose a CSV or TSV file.";
  else {
    [heads = [], ...lines] = readCsv((await file.text()).replace(/^\ufeff/, ""));
    if (im !== now) return; // closed in the meantime
    if (!lines.length) problem = "There are no rows under the headings in this file.";
    else if (lines.length > IMPORT_MOST) problem = `This file has ${plural(lines.length, "row")}. Split it into files of ${IMPORT_MOST.toLocaleString("en-IN")} rows or fewer.`;
  }
  Object.assign(im, { problem, file: problem ? null : file, heads: heads.map((h, i) => h || `Column ${i + 1}`), lines, rows: [], only: false });
  if (!problem) matchColumns();
  drawImport();
  (problem ? $("im-file") : $("im-next")).focus({ preventScroll: true });
}
const sampleFile = () => new File([csvText(im.sample)], `sample-${im.table.spec.noun}s.csv`, { type: "text/csv" });

/* ---------- Matching the columns ---------- */
const SHORT_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DATE_FORMATS = { // how a date is written → [year, month, day]
  "DD/MM/YYYY": (s) => { const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m && [m[3], m[2], m[1]]; },
  "MM/DD/YYYY": (s) => { const m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m && [m[3], m[1], m[2]]; },
  "YYYY-MM-DD": (s) => { const m = s.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/); return m && [m[1], m[2], m[3]]; },
  "DD Mon YYYY": (s) => { const m = s.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{4})$/i), at = m && SHORT_MONTHS.indexOf(m[2].toLowerCase()) + 1; return at ? [m[3], at, m[1]] : null; },
};
const NUMBER_FORMATS = { // how a number is written → digits with a dot
  "1,000.00": (s) => s.replace(/,/g, ""),
  "1.000,00": (s) => s.replace(/\./g, "").replace(",", "."),
};
const formatsOf = (f) => Object.keys({ date: DATE_FORMATS, number: NUMBER_FORMATS }[f?.kind] ?? {});
// What a cell holds: { value } or, when it doesn't fit, { error }
function readCell(f, text, format) {
  const s = text.trim();
  if (!s) return f.need ? { error: `Enter ${/^[aeiou]/i.test(f.name) ? "an" : "a"} ${lowerName(f)}` } : { value: null };
  if (f.kind === "date") {
    const [y, m, d] = (DATE_FORMATS[format](s) ?? []).map(Number), day = new Date(Date.UTC(y, m - 1, d));
    return y && day.getUTCMonth() === m - 1 && day.getUTCDate() === d ? { value: day.toISOString().slice(0, 10) } : { error: y ? "No such date" : `Use ${format}` };
  }
  if (f.kind === "number") {
    const n = NUMBER_FORMATS[format](s.replace(/৳|tk\.?|bdt|%|\s/gi, ""));
    return /^\d+(\.\d+)?$/.test(n) ? { value: +n } : { error: "Use a number" };
  }
  if (f.kind === "pick") {
    const one = f.choices.find((c) => c.toLowerCase() === s.toLowerCase());
    return one ? { value: one } : { error: "Choose one from the list" };
  }
  return f.check && !f.check.test(s) ? { error: f.hint } : { value: s };
}
const lowerName = (f) => (/^[A-Z]{2}/.test(f.name) ? f.name : f.name[0].toLowerCase() + f.name.slice(1));
const plainName = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const misfits = (at, f, format) => im.lines.filter((line) => line[at] && readCell(f, line[at], format).error).length;
const bestFormat = (at, f) => formatsOf(f).map((format) => [format, misfits(at, f, format)]).sort((a, b) => a[1] - b[1])[0]?.[0] ?? "";
function matchColumns() { // by name first; the person can change it
  const free = new Set(im.fields);
  im.map = im.heads.map((head, at) => {
    const f = [...free].find((x) => [x.name, ...(x.aka ?? [])].some((name) => plainName(name) === plainName(head)));
    free.delete(f);
    return { field: f ?? null, format: f ? bestFormat(at, f) : "" };
  });
}
const missingFields = () => im.fields.filter((f) => f.need && !im.map.some((m) => m.field === f));
const andList = (names) => names.join(", ").replace(/, ([^,]*)$/, " and $1");

/* ---------- The rows to review: { on, cells: [{ text, value, error, fix }] }, a cell for each field in im.used ---------- */
function readRows() {
  im.used = im.fields.map((f) => ({ f, at: im.map.findIndex((m) => m.field === f) })).filter(({ at }) => at >= 0).map((x) => ({ ...x, format: im.map[x.at].format }));
  im.taken = new Set(im.table.spec.items().map((x) => String(im.table.spec.idOf(x)).toLowerCase()));
  im.rows = im.lines.map((line) => ({ on: true, cells: im.used.map(({ f, at, format }) => ({ text: line[at] ?? "", ...readCell(f, line[at] ?? "", format) })) }));
  checkNumbers();
  for (const row of im.rows) {
    for (const cell of row.cells) cell.fix = !!cell.error; // stays open for editing once it was wrong
    if (row.cells.some((c) => c.again)) row.on = false; // already here: skipped unless the number is changed
  }
}
function checkNumbers() { // the same number can't be in the list twice
  const at = im.used.findIndex(({ f }) => f.unique), seen = new Set(im.taken);
  if (at < 0) return;
  for (const { cells } of im.rows) {
    const cell = cells[at], key = String(cell.value ?? "").toLowerCase();
    if (cell.again) { cell.again = false; cell.error = ""; }
    if (cell.error || !key) continue;
    if (seen.has(key)) Object.assign(cell, { again: true, fix: true, error: im.taken.has(key) ? "Already in the list" : "Twice in this file" });
    seen.add(key);
  }
}
const isWrong = (row) => row.cells.some((c) => c.error);

/* ---------- Drawing ---------- */
const imSelect = (label, attr, choices, value, none) => `<label class="oe-box${value ? "" : " oe-empty"}"><span>${esc(value || none)}</span>${icon("oe-chevron")}<select aria-label="${esc(label)}" ${attr}>${none ? `<option value="">${none}</option>` : ""}${choices.map((c) => `<option value="${esc(c)}"${c === value ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;
function drawImport() {
  $("im-steps").innerHTML = IMPORT_STEPS.map((name, i) => `<li${i === im.step ? ' aria-current="step"' : ""} class="${i < im.step ? "done" : ""}"><button type="button" data-im-step="${i}"${i < im.step ? "" : " disabled"}><i>${i < im.step ? icon("me-check") : i + 1}</i><span>${name}</span></button></li>`).join("");
  $("im-body").innerHTML = [uploadStep, matchStep, reviewStep][im.step]();
  $("im-body").scrollTo(0, 0);
  drawFoot();
}
function drawFoot() {
  const need = im.step === 1 ? missingFields() : [], going = im.rows.filter((r) => r.on), wrong = going.reduce((n, r) => n + r.cells.filter((c) => c.error).length, 0), out = im.rows.length - going.length;
  const [hint, tone] = im.step === 0 ? ["", ""] : im.step === 1 ? (need.length ? [`Still needed: ${andList(need.map((f) => f.name))}`, "bad"] : ["Everything needed is matched", "good"])
    : wrong ? [`Fix ${plural(wrong, "cell")}, or untick ${wrong === 1 ? "its row" : "their rows"}`, "bad"] : [!going.length ? (im.rows.every((r) => r.cells.some((c) => c.again)) ? "Everything in this file is already in the list" : "Tick the rows to import") : out ? `${plural(out, "row")} will be skipped` : "Every row is ready", out ? "" : "good"];
  $("im-hint").textContent = hint;
  $("im-hint").className = tone;
  $("im-back").textContent = im.step ? "Back" : "Cancel";
  $("im-next").innerHTML = im.busy ? `${icon("spinner")}Importing…` : im.step < 2 ? "Next" : `Import ${plural(going.length, im.table.spec.noun)}`;
  $("im-next").disabled = im.busy || [!im.file, need.length > 0, wrong > 0 || !going.length][im.step];
  $("im-back").disabled = im.busy;
  $("im").classList.toggle("busy", im.busy);
}
function uploadStep() {
  const { file, problem, table: { spec: { noun } } } = im, size = file && (file.size < 1e6 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1048576).toFixed(1)} MB`);
  return `<div class="im-upload"><label class="pg-drop${problem ? " bad" : ""}"><input type="file" id="im-file" accept=".csv,.tsv,.txt,text/csv" aria-label="Choose a file" /><i class="im-mark">${file ? icon("me-check") : icon("im-upload")}</i>
      <strong>${file ? esc(file.name) : "Drop your file here, or choose one"}</strong><small role="status">${file ? `${plural(im.lines.length, "row")} · ${plural(im.heads.length, "column")} · ${size}` : problem || `CSV or TSV, up to ${IMPORT_MOST.toLocaleString("en-IN")} rows`}</small>${file ? '<span class="im-other">Choose another file</span>' : ""}</label>
    <div class="im-sample"><span>No file at hand?</span><button type="button" class="pg-link" data-im="use-sample">Use the sample file</button><button type="button" class="pg-link" data-im="sample">Download it</button></div>
    <h3>Before you import</h3><ul><li>Put all your ${noun}s in one file, one ${noun} in each row.</li><li>The first row must hold the column names.</li><li>These are needed: ${esc(andList(im.fields.filter((f) => f.need).map((f) => f.name)))}.</li></ul></div>`;
}
function matchState({ field, format }, at) {
  if (!field) return ["", "Not imported"];
  const wrong = misfits(at, field, format);
  return wrong ? ["os-warn", `${plural(wrong, "cell")} to fix`] : ["os-ok", "Ready"];
}
function matchStep() {
  return `<div class="im-top"><p><strong>Match your columns</strong>Tell us what each column of ${esc(im.file.name)} holds.</p></div>
    <div class="im-map"><div class="im-heads" aria-hidden="true"><span>Column in your file</span><span>Goes to</span><span>Written as</span><span>Status</span></div>${im.heads.map((head, at) => {
    const m = im.map[at], [mark, state] = matchState(m, at), formats = formatsOf(m.field), example = im.lines.find((line) => line[at])?.[at] ?? "Empty";
    return `<div class="im-line${m.field ? "" : " off"}"><p><strong>${esc(head)}</strong><small>${esc(example)}</small></p>${imSelect(`${head} goes to`, `data-im-field="${at}"`, im.fields.map((f) => f.name), m.field?.name, "Don't import")}
      ${formats.length ? imSelect(`${head} is written as`, `data-im-format="${at}"`, formats, m.format) : "<i></i>"}<span class="im-state">${mark && icon(mark)}${state}</span></div>`;
  }).join("")}</div>`;
}
const IM_WIDTHS = { text: 156, pick: 146, date: 112, number: 112 };
function showCell({ f, format }, cell, name) {
  if (!cell.fix) {
    if (cell.value === null) return "—";
    const text = f.kind === "date" ? shortDate(cell.value) : f.money ? taka(cell.value) : String(cell.value);
    return f.dot ? `<span class="po-status" style="--dot:${f.dot[cell.value]}">${esc(text)}</span>` : esc(text);
  }
  const label = `${f.name}, ${name}`;
  return `<div class="im-fix${cell.error ? " bad" : ""}">${f.kind === "pick" ? imSelect(label, "data-im-cell", f.choices, cell.error ? "" : cell.value, cell.error ? cell.text || "Choose" : "") : `<input class="oe-box" data-im-cell autocomplete="off" aria-label="${esc(label)}" aria-invalid="${!!cell.error}" placeholder="${f.kind === "date" ? format : ""}" value="${esc(cell.text)}" />`}<small>${esc(cell.error || "Fixed")}</small></div>`;
}
const reviewRow = (row, i) => `<tr data-im-row="${i}" class="${row.on ? "" : "off"}"><td>${tick(row.on, `Import row ${i + 1}`, "data-im-tick")}</td>${row.cells.map((cell, n) => `<td class="${im.used[n].f.unique ? "im-no" : ""}"${cell.fix ? "" : ` title="${esc(cell.text)}"`}>${showCell(im.used[n], cell, `row ${i + 1}`)}</td>`).join("")}</tr>`;
function reviewStep() {
  const fixes = im.rows.filter((r) => r.cells.some((c) => c.fix)).length, list = im.rows.map((r, i) => [r, i]).filter(([r]) => !im.only || r.cells.some((c) => c.fix));
  const widths = im.used.map(({ f }) => IM_WIDTHS[f.kind]);
  return `<div class="im-top"><p><strong>Check before you import</strong>${plural(im.rows.length, im.table.spec.noun)} in ${esc(im.file.name)}</p>${fixes ? `<button type="button" class="pg-link" data-im="fixed" id="im-fixed"${im.rows.some((r) => r.cells.some((c) => c.fix && !c.error)) ? "" : " hidden"}>Download fixed file</button>
      <div class="cz-seg" role="radiogroup" aria-label="Which rows to show">${[["All rows", false, im.rows.length], ["To check", true, fixes]].map(([name, only, n]) => `<button type="button" role="radio" aria-checked="${im.only === only}" data-im-only="${only}">${name} (${n})</button>`).join("")}</div>` : ""}</div>
    <div class="po im-review"><div class="po-box"><div class="po-scroll"><table style="min-width:${widths.reduce((a, b) => a + b, 48)}px"><colgroup><col style="width:48px" />${widths.map((w) => `<col style="width:${w}px" />`).join("")}</colgroup>
      <thead><tr><th>${tick(im.rows.every((r) => r.on), "Import every row", "data-im-all")}</th>${im.used.map(({ f }) => `<th scope="col">${esc(f.name)}</th>`).join("")}</tr></thead><tbody>${list.map(([r, i]) => reviewRow(r, i)).join("")}</tbody></table></div></div></div>`;
}
function markAll() {
  const all = $("im-body").querySelector("[data-im-all]"), on = im.rows.filter((r) => r.on).length;
  if (all) { all.checked = on === im.rows.length; all.indeterminate = on > 0 && on < im.rows.length; }
}
function goStep(step) {
  if (step === 2) { im.only = false; readRows(); }
  im.step = step;
  drawImport();
  markAll();
  $("im-body").focus({ preventScroll: true });
}

/* ---------- Clicks and changes ---------- */
$("im-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-im-step]"); if (b && !im.busy) goStep(+b.dataset.imStep); });
$("im-back").addEventListener("click", () => (im.step ? goStep(im.step - 1) : closeImport()));
$("im-next").addEventListener("click", () => (im.step < 2 ? goStep(im.step + 1) : finishImport()));
$("im").addEventListener("click", (e) => {
  const what = e.target.closest("[data-im]")?.dataset.im, only = e.target.closest("[data-im-only]");
  if (what === "close") closeImport();
  else if (what === "sample") saveFile(`sample-${im.table.spec.noun}s.csv`, csvText(im.sample));
  else if (what === "use-sample") takeFile(sampleFile());
  else if (what === "fixed") saveFile(im.file.name.replace(/\.\w+$/, "") + "-fixed.csv", csvText([im.used.map(({ f }) => f.name), ...im.rows.map((r) => r.cells.map((c) => c.text))]));
  else if (only) { im.only = only.dataset.imOnly === "true"; $("im-body").innerHTML = reviewStep(); markAll(); $("im-body").querySelector(`[data-im-only="${im.only}"]`).focus(); }
});
for (const type of ["dragover", "dragleave", "drop"]) $("im").addEventListener(type, (e) => {
  e.preventDefault(); // a file dropped beside the box shouldn't open in the browser
  const box = $("im-body").querySelector(".pg-drop");
  box?.classList.toggle("over", type === "dragover");
  if (type === "drop" && box) takeFile(e.dataTransfer.files[0]);
});
$("im-body").addEventListener("change", (e) => {
  const el = e.target, d = el.dataset, row = im.rows[el.closest("[data-im-row]")?.dataset.imRow];
  if (el.id === "im-file") takeFile(el.files[0]);
  else if ("imField" in d || "imFormat" in d) {
    const at = +(d.imField ?? d.imFormat), m = im.map[at];
    if ("imField" in d) {
      const f = im.fields.find((x) => x.name === el.value) ?? null;
      for (const other of im.map) if (f && other.field === f) Object.assign(other, { field: null, format: "" }); // a field takes one column
      Object.assign(m, { field: f, format: f ? bestFormat(at, f) : "" });
    } else m.format = el.value;
    const top = $("im-body").scrollTop;
    $("im-body").innerHTML = matchStep();
    $("im-body").scrollTop = top;
    $("im-body").querySelector(`[data-im-${"imField" in d ? "field" : "format"}="${at}"]`).focus({ preventScroll: true });
    drawFoot();
  } else if ("imAll" in d || "imTick" in d) {
    for (const r of row ? [row] : im.rows) r.on = el.checked && (!!row || !r.cells.some((c) => c.again));
    for (const tr of $("im-body").querySelectorAll("[data-im-row]")) { const r = im.rows[tr.dataset.imRow]; tr.className = r.on ? "" : "off"; tr.querySelector(".po-tick").checked = r.on; }
    markAll();
    drawFoot();
  }
});
$("im-body").addEventListener("input", (e) => { // a cell being fixed: checked while typing, without drawing it again
  if (!("imCell" in e.target.dataset)) return;
  const td = e.target.closest("td"), tr = td.parentElement, row = im.rows[tr.dataset.imRow], at = td.cellIndex - 1, cell = row.cells[at], { f, format } = im.used[at];
  const wasAgain = cell.again, before = im.rows.map((r) => r.cells[at].error);
  Object.assign(cell, { text: e.target.value, value: null, error: "", again: false }, readCell(f, e.target.value, format));
  if (f.unique) checkNumbers();
  if (wasAgain && !cell.error) row.on = true;
  im.rows.forEach((r, i) => { // another row can change too, when two had the same number
    if (r !== row && r.cells[at].error === before[i]) return;
    const line = $("im-body").querySelector(`[data-im-row="${i}"]`), box = line?.cells[at + 1].querySelector(".im-fix");
    if (!line) return;
    if (!box) { line.outerHTML = reviewRow(r, i); return; }
    line.className = r.on ? "" : "off";
    line.querySelector(".po-tick").checked = r.on;
    box.classList.toggle("bad", !!r.cells[at].error);
    box.querySelector("small").textContent = r.cells[at].error || "Fixed";
    box.querySelector("input")?.setAttribute("aria-invalid", !!r.cells[at].error);
    if (r === row && f.kind === "pick") { const name = box.querySelector(".oe-box span"); name.textContent = e.target.value || "Choose"; name.parentElement.classList.toggle("oe-empty", !e.target.value); }
  });
  $("im-fixed").hidden = !im.rows.some((r) => r.cells.some((c) => c.fix && !c.error));
  markAll();
  drawFoot();
});

/* ---------- Done: the new rows go to the top of the list ---------- */
function finishImport() {
  im.busy = true;
  drawFoot();
  setTimeout(() => {
    const { table, used, file } = im, { spec } = table, list = spec.items(), before = [...list], going = im.rows.filter((r) => r.on), out = im.rows.length - going.length;
    const made = [];
    for (const row of [...going].reverse()) { // last one first, so they end up in the order of the file
      const item = spec.importing.make(Object.fromEntries(used.map(({ f }, i) => [f.name, row.cells[i].value])), list);
      list.unshift(item);
      made.push(String(spec.idOf(item)));
    }
    im.busy = false;
    $("im").close();
    table.reset(spec.importing.sort ?? { by: spec.columns[0].name, up: false });
    for (const tr of table.rows.querySelectorAll("[data-id]")) if (made.includes(tr.dataset.id)) tr.classList.add("im-new");
    showToast(`${plural(made.length, spec.noun)} imported`, out ? `${plural(out, "row")} skipped` : file.name, ["Undo", () => { list.splice(0, list.length, ...before.filter((x) => list.includes(x))); table.draw(); }]);
  }, 900);
}
