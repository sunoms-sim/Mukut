// Custom reports (#report/custom): the list, and the builder that makes one (#report/custom/new, #report/custom/cr-0005).
// The builder has four steps. Every step starts with a good answer, so it can be finished by clicking Next; what few people need is under More options.
const BUILDER_STEPS = ["General", "Customize rows and columns", "Report layout", "Preview"], PREVIEW = 3, MOST_COLUMNS = 6;
const SOURCE_CARDS = { Sales: ["qa-sales", "Customers, products and revenue"], "Purchase orders": ["purchase", "Vendors and what you ordered"], Expenses: ["expense", "What you spent, against the budget"], Stock: ["qa-inventory", "What came in and what was used"] };
const SHOWN = [["org", "Organization name"], ["logo", "Organization logo"], ["time", "Date and time"], ["mark", "Watermark"], ["chart", "Chart"], ["total", "Total row"]];
const mainColumn = (def) => (def.cols.includes(def.sort) ? def.sort : def.cols[0]); // the one it is sorted by: in its name and its chart
const autoName = (def) => `${mainColumn(def)} by ${def.rows.map((r) => r.toLowerCase()).join(" and ")}${def.top && !TIME_ROWS[def.rows[0]] ? `, top ${def.top}` : ""}${def.filters.map(([, value]) => value && ` · ${value}`).join("")}`;
const reportName = (def) => def.name.trim() || autoName(def);
const openCustomReport = (id) => goTo("Report", `custom/${id.toLowerCase()}`);

/* ---------- The list ---------- */
// The same list as Standard reports, with the date of the last change beside each name. The newest change comes first.
$("cr-page").innerHTML = `<div class="rep-head" id="cr-head"><h2>Custom reports</h2><span id="cr-count"></span><label>${icon("search")}<input id="cr-search" type="search" autocomplete="off" aria-label="Search custom reports" placeholder="Search reports" /></label></div>
  <div class="rep-list" id="cr-list"></div>`;
const pinRowOf = (r) => $("side").querySelector(`[data-custom-report="${r.id}"]`)?.closest(".side-row"); // its line under Pinned or Recent in the side menu
const isPinned = (r) => pinRowOf(r)?.parentElement.id === "rep-pinned";
function drawCustomList() {
  const find = $("cr-search").value.trim(), list = customReports.filter((r) => r.name.toLowerCase().includes(find.toLowerCase())).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const none = !customReports.length;
  $("cr-count").textContent = list.length;
  $("cr-head").hidden = none;
  if (!$("cr-page").hidden) $("page-primary").hidden = none; // the empty page has its own button
  $("cr-list").innerHTML = list.length ? `<div><div class="cr-heads"><span>Report name</span><span>Last changed</span></div>${list.map((r) => `
    <div class="cr-row" data-id="${r.id}"><button type="button" class="rep-item"><span class="row-label">${esc(r.name)}${isPinned(r) ? `<i title="Pinned">${icon("cz-pin")}</i>` : ""}</span><time>${shortDate(r.date)}</time>${icon("chevron-right")}</button><button type="button" class="cr-dots" aria-label="More for ${esc(r.name)}" aria-haspopup="menu" aria-expanded="false">${icon("more-vertical")}</button></div>`).join("")}</div>`
    : none ? `<div class="cr-empty"><i>${icon("report")}</i><h2>No custom reports yet</h2><p>Choose what you want to see, and save it here to open it any time.</p><div><button type="button" class="primary" data-cr-go="custom/new">${icon("plus-inverse")}Create report</button><button type="button" class="od-convert" data-cr-go="ai">${icon("ai-14")}Build with AI</button></div></div>`
    : `<p class="rep-none">No reports match “${esc(find)}”.</p>`;
}
drawCustomList();
$("cr-search").addEventListener("input", drawCustomList);
$("cr-list").addEventListener("click", (e) => {
  const go = e.target.closest("[data-cr-go]")?.dataset.crGo;
  if (go) return goTo("Report", go);
  const r = customReports.find((x) => x.id === e.target.closest(".cr-row")?.dataset.id), dots = e.target.closest(".cr-dots");
  if (!r) return;
  if (dots) popMenu(dots, "Report options", [["pin", isPinned(r) ? "Unpin" : "Pin"], ["rename", "Rename"], ["copy", "Duplicate"], ["delete", "Delete", "danger"]], (what) => ({ pin: pinReport, rename: renameInList, copy: copyReport, delete: deleteReport })[what](r), e.detail === 0);
  else openCustomReport(r.id);
});
const nextReportId = () => `CR-${String(Math.max(0, ...customReports.map((r) => +r.id.slice(3))) + 1).padStart(4, "0")}`;
function copyReport(r) {
  const id = nextReportId();
  logReport(id, `copied this report from ${reportName(r)}`);
  customReports.unshift({ ...structuredClone(r), id, name: `${reportName(r)} (copy)`, by: ME, date: REPORT_TODAY });
  drawCustomList();
  showToast("Report duplicated", customReports[0].name);
}
// Pinned reports are in the side menu, under Pinned. Unpinned there or here, they move to Recent.
function pinReport(r) {
  const row = pinRowOf(r), on = !isPinned(r);
  if (row) pinRow(row);
  else {
    $("rep-pinned").insertAdjacentHTML("afterbegin", `<button type="button" class="side-item" data-custom-report="${r.id}"><span class="row-label">${esc(r.name)}</span></button>`);
    unfold($("rep-pinned"));
    setTimeout(() => growRow(pinRowOf(r))); // it gets its ⋮ button first
    setTimeout(drawCustomList);
  }
  showToast(on ? "Report pinned" : "Report unpinned", r.name);
}
$("side").addEventListener("click", (e) => { const item = e.target.closest("[data-custom-report]"); if (item) openCustomReport(item.dataset.customReport); });
function renameReport(r, name) {
  Object.assign(r, { name, date: REPORT_TODAY });
  logReport(r.id, "renamed this report");
  if (pinRowOf(r)) nameRow(pinRowOf(r), name);
  drawCustomList();
  if (builder?.item === r) { builder.def.name = name; drawBuilder(); } // it is open
}
function renameInList(r) {
  const rowOf = () => $("cr-list").querySelector(`[data-id="${r.id}"]`);
  renameBox(rowOf(), r.name, (name) => renameReport(r, name), () => rowOf()?.querySelector(".rep-item"));
}
function deleteReport(r) {
  const before = [...customReports], row = pinRowOf(r), list = row?.parentElement, after = row?.nextElementSibling;
  row?.remove();
  customReports.splice(customReports.indexOf(r), 1);
  drawCustomList();
  showToast("Report deleted", r.name, ["Undo", () => { customReports.splice(0, customReports.length, ...before); if (row) list.insertBefore(row, after?.parentElement === list ? after : null); drawCustomList(); }]);
}

/* ---------- The builder ---------- */
let builder = null, builderAt = ""; // { item (null for a new one), def, viewing (a saved report is only shown, without the steps), step, more (More options is open, for each step), result }
$("rb-page").innerHTML = `<div class="rb"><nav class="rb-top-steps" aria-label="Steps"><ol class="im-steps" id="rb-steps"></ol></nav>
  <div class="rb-body" id="rb-body" tabindex="-1"></div>
  <div class="rb-view" id="rb-view"></div>
  <footer class="cz-foot" id="rb-foot"><div><button type="button" class="od-convert" id="rb-back"></button><button type="button" class="set-apply" id="rb-next"></button></div></footer></div>`;
const builderPaper = paperView($("rb-view"), "Report preview", `<small id="rb-note" role="status"></small><button type="button" class="pg-link" id="rb-wide" hidden></button>`);

const rbField = (label, html, note = "") => `<div class="oe-field"><span>${label}</span>${html}${note && `<small>${note}</small>`}</div>`;
const rbSeg = (label, key, choices, value) => `<div class="cz-seg" role="radiogroup" aria-label="${label}">${choices.map((c) => `<button type="button" role="radio" aria-checked="${c === value}" data-rb-set="${key}" data-value="${c}">${c}</button>`).join("")}</div>`;
const rbDate = (label, key, value) => `<label class="oe-box"><span>${shortDate(value)}</span>${icon("oe-date")}<input type="date" data-rb="${key}" value="${value}" min="2025-01-01" max="${REPORT_TODAY}" aria-label="${label}" /></label>`;
const rbChips = (label, kind, choices, on, full) => `<div class="rb-chips" role="${kind === "row" ? "radiogroup" : "group"}" aria-label="${label}">${choices.map((c) => `<button type="button" role="${kind === "row" ? "radio" : "checkbox"}" aria-checked="${on.includes(c)}" data-rb-chip="${kind}" data-value="${c}"${full && !on.includes(c) ? " disabled" : ""}><i>${icon("me-check")}</i>${c}</button>`).join("")}</div>`;
const rbHead = (title, text) => `<div class="rb-head"><h2>${title}</h2><p>${text}</p></div>`;
const rbMore = (html) => `<details class="rb-more" data-step="${builder.step}"${builder.more[builder.step] ? " open" : ""}><summary>${icon("rep-chevron")}More options</summary><div>${html}</div></details>`;
const rowChoices = (def) => [...REPORT_SOURCES[def.source].dims, ...Object.keys(TIME_ROWS)], columnChoices = (def) => Object.keys(REPORT_SOURCES[def.source].columns);
const NO_SPLIT = "Don't split", ALL_ROWS = "All rows";
const RB_STEPS = [
  (def) => {
    const source = REPORT_SOURCES[def.source], before = comparedPeriod(def), values = (dim) => [...new Set(source.records().map((r) => r[dim]))].sort(), span = ([a, z]) => `${shortDate(a)} – ${shortDate(z)}`;
    return rbHead("What is this report about?", "Choose the information and the dates.")
      + rbField("Data from", `<div class="rb-cards" role="radiogroup" aria-label="Data from">${Object.entries(SOURCE_CARDS).map(([name, [img, text]]) => `<button type="button" role="radio" aria-checked="${name === def.source}" data-rb-source="${name}"><i>${icon(img)}</i><span><strong>${name}</strong><small>${text}</small></span></button>`).join("")}</div>`)
      + rbField("Period", imSelect("Period", 'data-rb="period"', PERIODS, def.period), def.period === "Custom dates" ? "" : span(periodOf(def)))
      + (def.period === "Custom dates" ? `<div class="rb-two">${rbField("From", rbDate("From", "from", def.from))}${rbField("To", rbDate("To", "to", def.to))}</div>` : "")
      + rbField("Report name", `<input class="oe-box" id="rb-name" autocomplete="off" maxlength="80" aria-label="Report name" placeholder="${esc(autoName(def))}" value="${esc(def.name)}" />`, "You can leave this empty")
      + rbMore(rbField("Compare with", imSelect("Compare with", 'data-rb="compare"', COMPARES, def.compare), before ? span(before) : "")
        + (source.basis ? rbField("Report basis", rbSeg("Report basis", "basis", ["Accrual", "Cash"], def.basis), def.basis === "Cash" ? "Counted on the day the money moved" : "Counted on the day of the invoice or bill") : "")
        + `<div class="rb-three">${source.dims.map((dim) => rbField(dim, imSelect(dim, `data-rb-only="${dim}"`, values(dim), def.filters.find(([d]) => d === dim)?.[1], "All"))).join("")}</div>`);
  },
  (def) => {
    const [main, split] = def.rows, sorts = ["Name", ...def.cols];
    return rbHead("What do you want to see?", "Pick what each row stands for, then the numbers beside it.")
      + rbField("Rows: one for each", rbChips("Rows", "row", rowChoices(def), [main]))
      + rbField("Columns: the numbers to show", rbChips("Columns", "col", columnChoices(def), def.cols, def.cols.length >= MOST_COLUMNS), columnChoices(def).length > MOST_COLUMNS ? `Up to ${MOST_COLUMNS}` : "")
      + rbMore(rbField(`Split each ${main.toLowerCase()} by`, imSelect("Split by", 'data-rb-split="1"', [NO_SPLIT, ...rowChoices(def).filter((c) => c !== main)], split ?? NO_SPLIT))
        + (def.rows.every((r) => TIME_ROWS[r]) ? "" : rbField("Sort by", imSelect("Sort by", 'data-rb="sort"', sorts, sorts.includes(def.sort) ? def.sort : def.cols[0]), def.sort === "Name" ? "A to Z" : "Highest first") + rbField("Show", imSelect("Show", 'data-rb-top="1"', [ALL_ROWS, ...[5, 10, 20].concat(def.top ?? []).filter((n, i, all) => all.indexOf(n) === i).sort((a, b) => a - b).map((n) => `Top ${n}`)], def.top ? `Top ${def.top}` : ALL_ROWS), def.top ? "The rest is added up in one row" : "")));
  },
  (def) => rbHead("How should it look?", "Turn parts on or off, and choose the paper.")
    + rbField("Show on the report", `<ul class="rb-shown">${SHOWN.map(([key, name]) => `<li><span id="rb-s-${key}">${name}</span><button type="button" class="switch" role="switch" aria-checked="${def.show[key]}" aria-labelledby="rb-s-${key}" data-rb-show="${key}"></button></li>`).join("")}</ul>`)
    + rbField("Orientation", rbSeg("Orientation", "turn", ["Portrait", "Landscape"], def.turn))
    + rbMore(rbField("Paper size", imSelect("Paper size", 'data-rb="paper"', Object.keys(PAPERS), def.paper), `${PAPERS[def.paper].join(" × ")} mm`)
      + rbField("Margins (mm)", `<div class="rb-four">${Object.entries(def.margins).map(([side, n]) => `<label><span>${side}</span><input class="oe-box" type="number" min="0" max="40" inputmode="numeric" data-rb-margin="${side}" value="${n}" /></label>`).join("")}</div>`)),
];
function drawBuilder(focus) { // focus: a selector, for what was just used
  const { def, step, item } = builder, last = step === PREVIEW, more = $("rb-body").querySelector(".rb-more");
  if (more) builder.more[more.dataset.step] = more.open; // stays open while its options are changed
  $("rb-steps").innerHTML = BUILDER_STEPS.map((name, i) => `<li${i === step ? ' aria-current="step"' : ""} class="${i < step ? "done" : ""}"><button type="button" data-rb-step="${i}"><i>${i < step ? icon("me-check") : i + 1}</i><span>${name}</span></button></li>`).join("");
  $("rb-body").hidden = last;
  $("rb-view").hidden = $("rb-more").hidden = !last;
  $("rb-steps").parentElement.hidden = $("rb-foot").hidden = builder.viewing;
  $("rb-edit").hidden = !builder.viewing;
  if (last) drawSheet(); else $("rb-body").innerHTML = `<div>${RB_STEPS[step](def)}</div>`;
  $("rb-back").textContent = step ? "Back" : "Cancel";
  $("rb-next").textContent = !last ? "Next" : item ? "Save changes" : "Save report";
  $("page-title").textContent = item || def.name.trim() ? reportName(def) : "New report";
  document.title = `${$("page-title").textContent} · Mukut`;
  if (focus) $("rb-body").querySelector(focus)?.focus({ preventScroll: true });
}

/* The sheet of paper */
function figure(kind, n) {
  if (n === null || !Number.isFinite(n)) return "—";
  const size = kind === "percent" ? `${Math.abs(n).toFixed(1)}%` : (kind === "money" ? "৳ " : "") + Math.round(Math.abs(n)).toLocaleString("en-IN");
  return (n < 0 && /[1-9]/.test(size) ? "−" : "") + size;
}
const shortFigure = (kind, n) => (kind !== "money" || !Number.isFinite(n) ? figure(kind, n) : Math.abs(n) >= CRORE ? `৳ ${(n / CRORE).toFixed(2)} Cr` : Math.abs(n) >= 1e5 ? `৳ ${(n / 1e5).toFixed(1)} L` : figure(kind, n));
const changeOf = (kind, { now, was }) => (was === null || now === null || (kind !== "percent" && !was) ? null : kind === "percent" ? now - was : ((now - was) / Math.abs(was)) * 100);
function sheetChart(def, { rows, before }) { // one column, for the main groups
  const name = mainColumn(def), at = def.cols.indexOf(name), [kind] = REPORT_SOURCES[def.source].columns[name], up = Boolean(TIME_ROWS[def.rows[0]]), list = up ? rows.slice(0, 24) : rows.filter((r) => !r.others).sort((a, b) => (b.cells[at].now ?? 0) - (a.cells[at].now ?? 0)).slice(0, 8);
  const text = (n) => figure(kind, n), short = (n) => shortFigure(kind, n);
  return paperChart(name, list.map((r) => [up && list.length > 6 ? r.name.replace(/ \d\d(\d\d)$/, " $1") : r.name, r.cells[at].now, r.cells[at].was]), { text, short, up, compared: Boolean(before), note: rows.length > list.length ? `Top ${list.length} of ${rows.length}` : "" });
}
function reportSheet(def, result) {
  const source = REPORT_SOURCES[def.source], { show } = def, kinds = def.cols.map((name) => source.columns[name][0]);
  const cells = (list) => list.map((c, i) => { const change = result.before && changeOf(kinds[i], c); return `<td>${figure(kinds[i], c.now)}${result.before ? `<small>${change === null ? "—" : signed(round(change, 1), `${Math.abs(change).toFixed(1)}${kinds[i] === "percent" ? " pts" : "%"}`)}</small>` : ""}</td>`; }).join("");
  const line = (r, above = []) => { const id = [...above.slice(-1), r.name].join(" / "); return `<tr class="${r.under.length ? "rb-group" : ""}"${above.length ? ` data-in="${esc(above.join("|"))}"` : ""}><th scope="row" style="padding-left:${8 + r.level * 16}px">${r.under.length ? foldName(id, r.name) : esc(r.name)}</th>${cells(r.cells)}</tr>${r.under.map((x) => line(x, [...above, id])).join("")}`; };
  const facts = [`${shortDate(result.from)} – ${shortDate(result.to)}`, source.basis && `${def.basis} basis`, result.before && `Compared with ${shortDate(result.before[0])} – ${shortDate(result.before[1])}`, ...def.filters.filter(([, value]) => value).map(([dim, value]) => `${dim}: ${value}`)].filter(Boolean);
  return `${show.mark ? '<div class="rb-mark" aria-hidden="true">XYZ builder</div>' : ""}${paperTop(show)}<h1>${esc(reportName(def))}</h1><p class="rb-facts">${facts.map(esc).join(" · ")}</p>${result.rows.length ? `${show.chart ? sheetChart(def, result) : ""}<table class="rb-table"><thead><tr><th scope="col">${esc(def.rows.join(" / "))}</th>${def.cols.map((name) => `<th scope="col">${esc(name)}</th>`).join("")}</tr></thead><tbody>${result.rows.map((r) => line(r)).join("")}${show.total ? `<tr class="rb-total"><th scope="row">Total</th>${cells(result.total)}</tr>` : ""}</tbody></table>` : '<p class="rb-none">Nothing in this period. Choose other dates or remove a filter.</p>'}`;
}
function drawSheet() {
  const { def } = builder, result = builder.result = readReport(def), wide = builderPaper.show(reportSheet(def, result), def);
  $("rb-note").textContent = `${def.paper} · ${plural(result.all.length, REPORT_SOURCES[def.source].noun)}`;
  $("rb-wide").hidden = !wide;
  $("rb-wide").textContent = wideText(def);
}
// When the table is wider than the paper: what the link says, and what it does
const wideText = (def) => (def.turn === "Portrait" ? "Too wide for the paper. Use landscape" : def.paper === "A3" ? "Too wide. Remove a column" : "Too wide for the paper. Use A3");
function makeRoom(def) { if (def.turn === "Portrait") def.turn = "Landscape"; else if (def.paper !== "A3") def.paper = "A3"; else def.cols.pop(); }

/* Changes */
function showReport(item) { // a saved report, as it was saved
  builder = { item, def: structuredClone(item), viewing: true, step: PREVIEW, more: [] };
  $("rb-body").innerHTML = "";
  drawBuilder();
  builderPaper.fit();
}
$("rb-edit").addEventListener("click", () => { reportActivity($("rb-page"), null); builder.viewing = false; goBuilderStep(0); });
function goBuilderStep(step) {
  builder.step = step;
  drawBuilder();
  $("rb-body").scrollTo(0, 0);
  builderPaper.canvas.scrollTo(0, 0);
  (step === PREVIEW ? builderPaper.canvas : $("rb-body")).focus({ preventScroll: true });
}
$("rb-steps").addEventListener("click", (e) => { const b = e.target.closest("[data-rb-step]"); if (b) goBuilderStep(+b.dataset.rbStep); });
$("rb-back").addEventListener("click", () => (builder.step ? goBuilderStep(builder.step - 1) : builder.item ? showReport(builder.item) : goTo("Report", "custom")));
$("rb-next").addEventListener("click", () => (builder.step < PREVIEW ? goBuilderStep(builder.step + 1) : saveReport()));
$("rb-body").addEventListener("input", (e) => {
  const { def } = builder, side = e.target.dataset.rbMargin;
  if (e.target.id === "rb-name") def.name = e.target.value;
  else if (side) def.margins[side] = Math.min(40, Math.max(0, Math.round(+e.target.value) || 0));
});
$("rb-body").addEventListener("change", (e) => {
  const { def } = builder, el = e.target, d = el.dataset;
  if (d.rbMargin) el.value = def.margins[d.rbMargin];
  else if (d.rb === "from" || d.rb === "to") { if (el.value) def[d.rb] = el.value; drawBuilder(`[data-rb="${d.rb}"]`); }
  else if (d.rb) {
    if (d.rb === "period" && el.value === "Custom dates") [def.from, def.to] = periodOf(def); // starts from what was shown
    def[d.rb] = el.value;
    drawBuilder(`[data-rb="${d.rb}"]`);
  } else if (d.rbSplit) { def.rows = [def.rows[0], ...(el.value === NO_SPLIT ? [] : [el.value])]; drawBuilder("[data-rb-split]"); }
  else if (d.rbTop) { if (el.value === ALL_ROWS) delete def.top; else def.top = parseInt(el.value.slice(4)); drawBuilder("[data-rb-top]"); }
  else if (d.rbOnly) { def.filters = [...def.filters.filter(([dim]) => dim !== d.rbOnly), ...(el.value ? [[d.rbOnly, el.value]] : [])]; drawBuilder(`[data-rb-only="${d.rbOnly}"]`); }
});
$("rb-body").addEventListener("click", (e) => {
  const { def } = builder, b = e.target.closest("button"), d = b?.dataset;
  if (!d) return;
  if (d.rbSource) { // other rows and columns belong to it
    if (d.rbSource !== def.source) Object.assign(def, { source: d.rbSource, filters: [], rows: [...REPORT_SOURCES[d.rbSource].rows], cols: [...REPORT_SOURCES[d.rbSource].cols], sort: "", top: undefined });
    drawBuilder(`[data-rb-source="${d.rbSource}"]`);
  } else if (d.rbSet) { def[d.rbSet] = d.value; drawBuilder(`[data-rb-set="${d.rbSet}"][data-value="${d.value}"]`); }
  else if (d.rbShow) { def.show[d.rbShow] = !def.show[d.rbShow]; b.setAttribute("aria-checked", def.show[d.rbShow]); }
  else if (d.rbChip) {
    if (d.rbChip === "row") def.rows = [d.value, ...def.rows.slice(1).filter((r) => r !== d.value)];
    else if (!def.cols.includes(d.value)) def.cols = columnChoices(def).filter((c) => c === d.value || def.cols.includes(c)); // always in the order of the list
    else if (def.cols.length > 1) def.cols = def.cols.filter((c) => c !== d.value);
    drawBuilder(`[data-rb-chip="${d.rbChip}"][data-value="${d.value}"]`);
  }
});
$("rb-wide").addEventListener("click", () => {
  makeRoom(builder.def);
  drawSheet();
});

/* Save, export and print */
function saveReport() {
  const { def, item } = builder, name = reportName(def);
  if (item) {
    Object.assign(item, structuredClone(def), { name, date: REPORT_TODAY });
    logReport(item.id, "changed this report");
    if (pinRowOf(item)) nameRow(pinRowOf(item), name);
    showReport(item);
    drawCustomList();
    return showToast("Changes saved", name);
  }
  keepReport(def, "created this report");
}
function keepReport(def, how) { // a new one, on top of the list
  const name = reportName(def), made = { ...structuredClone(def), id: nextReportId(), name };
  customReports.unshift(made);
  logReport(made.id, how);
  history.replaceState(null, "", addressOf("Report", "custom", inHome())); // Back shouldn't return to the finished form
  syncView();
  showToast("Report saved", name, ["View", () => openCustomReport(made.id)]);
}
function exportCustom() {
  exportReportFile(builder.def, builder.result);
  if (builder.viewing) logReport(builder.item.id, "exported this report");
}
function exportReportFile(def, result) { // one line for each lowest row, with its groups beside it
  const { columns } = REPORT_SOURCES[def.source], kinds = def.cols.map((name) => columns[name][0]), num = (kind, n) => (n === null ? "" : round(n, kind === "percent" ? 1 : 0));
  const heads = [...def.rows, ...def.cols.flatMap((name, i) => { const unit = { money: " (Tk)", percent: " (%)", number: "" }[kinds[i]]; return [name + unit, ...(result.before ? [`${name} before${unit}`, `${name} change (${kinds[i] === "percent" ? "points" : "%"})`] : [])]; })];
  const values = (cells) => cells.flatMap((c, i) => [num(kinds[i], c.now), ...(result.before ? [num(kinds[i], c.was), num("percent", changeOf(kinds[i], c))] : [])]);
  const lines = (list, above) => list.flatMap((r) => (r.under.length ? lines(r.under, [...above, r.name]) : [[...above, r.name, ...values(r.cells)]]));
  const file = `${reportName(def).replace(/[\\/:*?"<>|]/g, "-")}.csv`;
  saveFile(file, csvText([heads, ...lines(result.rows, []), ...(def.show.total && result.rows.length ? [["Total", ...def.rows.slice(1).map(() => ""), ...values(result.total)]] : [])]));
  showToast("Report exported", file);
}
function printCustom() {
  if (builder.viewing) logReport(builder.item.id, "printed this report");
  drawSheet(); // with the time of printing
  printPaper(builderPaper, builder.def);
}
function buildFrom(def) { // the steps, starting with a report that is already filled in
  goTo("Report", "custom/new");
  builder.def = structuredClone(def);
  drawBuilder();
}
$("rb-close").addEventListener("click", () => goTo("Report", "custom"));
$("rb-crumb").addEventListener("click", (e) => { if (e.target.matches("button")) goTo("Report", "custom"); });
$("rb-more").addEventListener("click", (e) => {
  const { item, viewing } = builder; // a report that isn't saved yet has nobody to send it to and no activity
  openPageMenu($("rb-more"), { export: exportCustom, print: printCustom, ...(viewing && { email: () => openMail($("rb-more"), item.id, item.name), activity: () => reportActivity($("rb-page"), item.id) }) }, e.detail === 0);
});

/* ---------- Which one is open. Called by openReport whenever the address changes. ---------- */
let customOpen = false;
function openCustom(on, detail) {
  const item = customReports.find((r) => r.id.toLowerCase() === detail) ?? null, building = on && Boolean(item || detail === "new"), list = on && !building;
  if (list && !customOpen) { $("cr-search").value = ""; $("cr-list").scrollTop = 0; }
  customOpen = list;
  $("cr-page").hidden = !list;
  if (list) drawCustomList();
  $("rb-page").hidden = $("rb-crumb").hidden = $("rb-actions").hidden = !building;
  document.body.classList.toggle("in-custom", on);
  if (list) {
    $("page-title").textContent = "Custom reports";
    $("page-action").textContent = "New report";
    document.title = "Custom reports · Mukut";
  }
  for (const b of $("side").querySelectorAll("[data-custom-report]")) { // an open report is marked in the side menu, in place of Custom reports
    const here = building && b.dataset.customReport === item?.id, nav = $("rep-nav").querySelector('[data-report="Custom reports"]');
    for (const [el, active] of [[b, here], ...(here ? [[nav, false]] : [])]) { el.classList.toggle("active", active); if (active) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); }
  }
  if (builderAt !== detail || !building) reportActivity($("rb-page"), null);
  if (!building) { builder = null; builderAt = ""; return; }
  document.body.classList.add("in-report");
  $("page-primary").hidden = true;
  if (builderAt !== detail) {
    builderAt = detail;
    if (item) return showReport(item);
    builder = { item, def: newReport(), viewing: false, step: 0, more: [] };
    $("rb-body").innerHTML = "";
    $("rb-body").scrollTo(0, 0);
  }
  drawBuilder();
}
{ const [page, sub, detail] = route(); openCustom(page === "#report" && sub === "custom", detail); }
