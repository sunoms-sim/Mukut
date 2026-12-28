// Custom reports (#report/custom): the list, and the builder that makes one (#report/custom/new, #report/custom/cr-0005).
// The builder has four steps. Every step starts with a good answer, so it can be finished by clicking Next; what few people need is under More options.
const BUILDER_STEPS = ["General", "Customize rows and columns", "Report layout", "Preview"], PREVIEW = 3, MOST_COLUMNS = 6;
const SOURCE_CARDS = { Sales: ["qa-sales", "Customers, products and revenue"], "Purchase orders": ["purchase", "Vendors and what you ordered"], Expenses: ["expense", "What you spent, against the budget"], Stock: ["qa-inventory", "What came in and what was used"] };
const PAPERS = { A4: [210, 297], A3: [297, 420], Letter: [216, 279], Legal: [216, 356] }, MM = 96 / 25.4; // millimetres; pixels in one
const SHOWN = [["org", "Organization name"], ["logo", "Organization logo"], ["time", "Date and time"], ["mark", "Watermark"], ["chart", "Chart"], ["total", "Total row"]];
const autoName = (def) => `${def.cols[0]} by ${def.rows.map((r) => r.toLowerCase()).join(" and ")}`;
const reportName = (def) => def.name.trim() || autoName(def);
const openCustomReport = (id) => goTo("Report", `custom/${id.toLowerCase()}`);

/* ---------- The list ---------- */
const customList = makeTable($("cr-page"), {
  id: "cr", noun: "report", items: () => customReports, idOf: (r) => r.id, nameOf: (r) => r.name, text: (r) => `${r.id} ${r.name} ${r.source} ${r.rows} ${r.by}`, page: () => "custom-reports", none: () => "No custom reports yet. Click New report to make one.",
  tickWidth: [38.5, 38.5], actionColumn: { w: [88.5, 88.5] }, filters: ["Data from", "Created by"], groups: ["Data from", "Created by"], sort: { by: "Last changed", up: false },
  columns: [
    column("Report ID", "text", (r) => r.id, { w: [92, 92] }),
    column("Report", "text", (r) => r.name, { w: [220, 210], cls: "c-strong" }),
    column("Data from", "pick", (r) => r.source, { w: [130, 124] }),
    column("Rows", "text", (r) => r.rows.join(", "), { w: [150, 140] }),
    column("Period", "pick", (r) => r.period, { w: [110, 106] }),
    column("Created by", "pick", (r) => r.by, { w: [130, 124] }),
    column("Last changed", "date", (r) => r.date, { show: (r) => shortDate(r.date), w: [116, 112] }),
  ],
  button: () => "Open", press: (r) => openCustomReport(r.id), open: (r) => openCustomReport(r.id),
  more: () => [["open", "Open"], ["copy", "Duplicate"], ["delete", "Delete", "danger"]],
  act: (r, what) => (what === "open" ? openCustomReport(r.id) : what === "copy" ? copyReport(r) : deleteReports([r])),
  bulk: () => [["delete", "Delete", "danger"]], actAll: (list) => deleteReports(list),
});
const nextReportId = () => `CR-${String(Math.max(0, ...customReports.map((r) => +r.id.slice(3))) + 1).padStart(4, "0")}`;
function copyReport(r) {
  customReports.unshift({ ...structuredClone(r), id: nextReportId(), name: `${reportName(r)} (copy)`, by: ME, date: REPORT_TODAY });
  customList.draw();
  showToast("Report duplicated", customReports[0].name);
}
function deleteReports(list) {
  const before = [...customReports];
  customReports.splice(0, customReports.length, ...before.filter((r) => !list.includes(r)));
  customList.draw();
  showToast(`${plural(list.length, "report")} deleted`, list.length === 1 ? list[0].name : "", ["Undo", () => { customReports.splice(0, customReports.length, ...before); customList.draw(); }]);
}

/* ---------- The builder ---------- */
let builder = null, builderAt = ""; // { item (null for a new one), def, viewing (a saved report is only shown, without the steps), step, more (More options is open, for each step), result, zoom (null: as wide as fits) }
$("rb-page").innerHTML = `<nav class="rb-top-steps" aria-label="Steps"><ol class="im-steps" id="rb-steps"></ol></nav>
  <div class="rb-body" id="rb-body" tabindex="-1"></div>
  <div class="rb-view" id="rb-view"><div class="rb-bar"><small id="rb-note" role="status"></small><button type="button" class="pg-link" id="rb-wide" hidden></button>
    <span class="op-zoom"><button type="button" data-rb-zoom="-10" aria-label="Zoom out">${icon("op-minus")}</button><b id="rb-size"></b><button type="button" data-rb-zoom="10" aria-label="Zoom in">${icon("op-plus")}</button></span></div>
    <div class="rb-canvas" id="rb-canvas" tabindex="0" role="region" aria-label="Report preview"><div class="rb-paper" id="rb-paper"></div></div></div>
  <footer class="cz-foot" id="rb-foot"><div><button type="button" class="od-convert" id="rb-back"></button><button type="button" class="set-apply" id="rb-next"></button></div></footer>`;

const rbField = (label, html, note = "") => `<div class="oe-field"><span>${label}</span>${html}${note && `<small>${note}</small>`}</div>`;
const rbSeg = (label, key, choices, value) => `<div class="cz-seg" role="radiogroup" aria-label="${label}">${choices.map((c) => `<button type="button" role="radio" aria-checked="${c === value}" data-rb-set="${key}" data-value="${c}">${c}</button>`).join("")}</div>`;
const rbDate = (label, key, value) => `<label class="oe-box"><span>${shortDate(value)}</span>${icon("oe-date")}<input type="date" data-rb="${key}" value="${value}" min="2025-01-01" max="${REPORT_TODAY}" aria-label="${label}" /></label>`;
const rbChips = (label, kind, choices, on, full) => `<div class="rb-chips" role="${kind === "row" ? "radiogroup" : "group"}" aria-label="${label}">${choices.map((c) => `<button type="button" role="${kind === "row" ? "radio" : "checkbox"}" aria-checked="${on.includes(c)}" data-rb-chip="${kind}" data-value="${c}"${full && !on.includes(c) ? " disabled" : ""}><i>${icon("me-check")}</i>${c}</button>`).join("")}</div>`;
const rbHead = (title, text) => `<div class="rb-head"><h2>${title}</h2><p>${text}</p></div>`;
const rbMore = (html) => `<details class="rb-more" data-step="${builder.step}"${builder.more[builder.step] ? " open" : ""}><summary>${icon("rep-chevron")}More options</summary><div>${html}</div></details>`;
const rowChoices = (def) => [...REPORT_SOURCES[def.source].dims, ...Object.keys(TIME_ROWS)], columnChoices = (def) => Object.keys(REPORT_SOURCES[def.source].columns);
const NO_SPLIT = "Don't split";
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
        + (def.rows.every((r) => TIME_ROWS[r]) ? "" : rbField("Sort by", imSelect("Sort by", 'data-rb="sort"', sorts, sorts.includes(def.sort) ? def.sort : def.cols[0]), def.sort === "Name" ? "A to Z" : "Highest first")));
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
const changeOf = (kind, { now, was }) => (was === null || now === null || (kind !== "percent" && !was) ? null : kind === "percent" ? now - was : ((now - was) / Math.abs(was)) * 100);
function sheetChart(def, { rows, before }) { // the first column, for the main groups
  const name = def.cols[0], [kind] = REPORT_SOURCES[def.source].columns[name], time = Boolean(TIME_ROWS[def.rows[0]]), list = time ? rows.slice(0, 24) : [...rows].sort((a, b) => (b.cells[0].now ?? 0) - (a.cells[0].now ?? 0)).slice(0, 8), most = Math.max(...list.flatMap(({ cells: [c] }) => [c.now, c.was]).map((n) => n ?? 0), 0);
  if (!most) return "";
  const part = (n) => `${Math.max(0, (100 * (n ?? 0)) / most).toFixed(1)}%`, short = (n) => (kind !== "money" ? figure(kind, n) : Math.abs(n) >= CRORE ? `৳ ${(n / CRORE).toFixed(2)} Cr` : Math.abs(n) >= 1e5 ? `৳ ${(n / 1e5).toFixed(1)} L` : figure(kind, n));
  return `<figure class="rb-chart ${time ? "up" : ""}"><figcaption><b>${esc(name)}</b>${before ? '<span class="now">This period</span><span>Compared with</span>' : ""}${rows.length > list.length ? `<span class="most">Top ${list.length} of ${rows.length}</span>` : ""}</figcaption><div>${list.map((r) => `<p title="${esc(r.name)}: ${figure(kind, r.cells[0].now)}"><span>${esc(time ? r.name.replace(/ \d\d(\d\d)$/, list.length > 6 ? " $1" : " 20$1") : r.name)}</span><i>${before ? `<s style="--part:${part(r.cells[0].was)}"></s>` : ""}<u style="--part:${part(r.cells[0].now)}"></u></i><b>${short(r.cells[0].now ?? 0)}</b></p>`).join("")}</div></figure>`;
}
function reportSheet(def, result) {
  const source = REPORT_SOURCES[def.source], { show } = def, kinds = def.cols.map((name) => source.columns[name][0]);
  const cells = (list) => list.map((c, i) => { const change = result.before && changeOf(kinds[i], c); return `<td>${figure(kinds[i], c.now)}${result.before ? `<small>${change === null ? "—" : signed(round(change, 1), `${Math.abs(change).toFixed(1)}${kinds[i] === "percent" ? " pts" : "%"}`)}</small>` : ""}</td>`; }).join("");
  const line = (r) => `<tr class="${r.under.length ? "rb-group" : ""}"><th scope="row" style="padding-left:${8 + r.level * 16}px">${esc(r.name)}</th>${cells(r.cells)}</tr>${r.under.map(line).join("")}`;
  const facts = [`${shortDate(result.from)} – ${shortDate(result.to)}`, source.basis && `${def.basis} basis`, result.before && `Compared with ${shortDate(result.before[0])} – ${shortDate(result.before[1])}`, ...def.filters.filter(([, value]) => value).map(([dim, value]) => `${dim}: ${value}`)].filter(Boolean);
  const head = show.logo || show.org || show.time ? `<div class="rb-top">${show.logo ? '<img src="assets/images/logo.png" width="28" height="28" alt="" />' : ""}${show.org ? "<strong>XYZ builder</strong>" : ""}${show.time ? `<time>${new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase().replace(/ ([A-Z])([A-Z]{2}) /, (_, a, b) => ` ${a}${b.toLowerCase()} `)}</time>` : ""}</div>` : "";
  return `${show.mark ? '<div class="rb-mark" aria-hidden="true">XYZ builder</div>' : ""}${head}<h1>${esc(reportName(def))}</h1><p class="rb-facts">${facts.map(esc).join(" · ")}</p>${result.rows.length ? `${show.chart ? sheetChart(def, result) : ""}<table class="rb-table"><thead><tr><th scope="col">${esc(def.rows.join(" / "))}</th>${def.cols.map((name) => `<th scope="col">${esc(name)}</th>`).join("")}</tr></thead><tbody>${result.rows.map(line).join("")}${show.total ? `<tr class="rb-total"><th scope="row">Total</th>${cells(result.total)}</tr>` : ""}</tbody></table>` : '<p class="rb-none">Nothing in this period. Choose other dates or remove a filter.</p>'}`;
}
function drawSheet() {
  const { def } = builder, result = builder.result = readReport(def), paper = $("rb-paper"), [w, h] = def.turn === "Portrait" ? PAPERS[def.paper] : [...PAPERS[def.paper]].reverse(), { Top, Right, Bottom, Left } = def.margins;
  paper.innerHTML = reportSheet(def, result);
  paper.style.setProperty("--page", `${h * MM}px`);
  Object.assign(paper.style, { width: `${w * MM}px`, minHeight: `${h * MM}px`, padding: [Top, Right, Bottom, Left].map((n) => `${n * MM}px`).join(" ") });
  $("rb-note").textContent = `${def.paper} · ${plural(result.all.length, REPORT_SOURCES[def.source].noun)}`;
  drawZoom();
  const table = paper.querySelector(".rb-table"), wide = table && table.offsetWidth > Math.ceil((w - Left - Right) * MM) + 1;
  $("rb-wide").hidden = !wide;
  $("rb-wide").textContent = def.turn === "Portrait" ? "Too wide for the paper. Use landscape" : def.paper === "A3" ? "Too wide. Remove a column" : "Too wide for the paper. Use A3";
}
function drawZoom() {
  const paper = $("rb-paper"), fit = Math.max(20, Math.min(100, Math.floor((($("rb-canvas").clientWidth - 48) / parseFloat(paper.style.width)) * 100)));
  paper.style.zoom = (builder.zoom ?? fit) / 100;
  $("rb-size").textContent = `${builder.zoom ?? fit}%`;
}
new ResizeObserver(() => { if (builder && $("rb-canvas").clientWidth) drawZoom(); }).observe($("rb-canvas"));

/* Changes */
function showReport(item) { // a saved report, as it was saved
  builder = { item, def: structuredClone(item), viewing: true, step: PREVIEW, more: [], zoom: null };
  $("rb-body").innerHTML = "";
  drawBuilder();
  $("rb-canvas").scrollTo(0, 0);
}
$("rb-edit").addEventListener("click", () => { builder.viewing = false; goBuilderStep(0); });
function goBuilderStep(step) {
  builder.step = step;
  drawBuilder();
  $("rb-body").scrollTo(0, 0);
  $("rb-canvas").scrollTo(0, 0);
  $(step === PREVIEW ? "rb-canvas" : "rb-body").focus({ preventScroll: true });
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
  else if (d.rbOnly) { def.filters = [...def.filters.filter(([dim]) => dim !== d.rbOnly), ...(el.value ? [[d.rbOnly, el.value]] : [])]; drawBuilder(`[data-rb-only="${d.rbOnly}"]`); }
});
$("rb-body").addEventListener("click", (e) => {
  const { def } = builder, b = e.target.closest("button"), d = b?.dataset;
  if (!d) return;
  if (d.rbSource) { // other rows and columns belong to it
    if (d.rbSource !== def.source) Object.assign(def, { source: d.rbSource, filters: [], rows: [...REPORT_SOURCES[d.rbSource].rows], cols: [...REPORT_SOURCES[d.rbSource].cols], sort: "" });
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
document.querySelector(".rb-bar").addEventListener("click", (e) => {
  const step = +e.target.closest("[data-rb-zoom]")?.dataset.rbZoom, { def } = builder;
  if (step) { builder.zoom = Math.min(150, Math.max(30, Math.round((parseInt($("rb-size").textContent) + step) / 10) * 10)); drawZoom(); }
  else if (e.target.id === "rb-wide") {
    if (def.turn === "Portrait") def.turn = "Landscape"; else if (def.paper !== "A3") def.paper = "A3"; else def.cols.pop();
    drawSheet();
  }
});

/* Save, export and print */
function saveReport() {
  const { def, item } = builder, name = reportName(def);
  if (item) {
    Object.assign(item, structuredClone(def), { name, date: REPORT_TODAY });
    showReport(item);
    customList.draw();
    return showToast("Changes saved", name);
  }
  const made = { ...structuredClone(def), id: nextReportId(), name };
  customReports.unshift(made);
  history.replaceState(null, "", addressOf("Report", "custom", inHome())); // Back shouldn't return to the finished form
  syncView();
  customList.reset({ by: "Report ID", up: false });
  showToast("Report saved", name, ["View", () => openCustomReport(made.id)]);
}
function exportCustom() { // one line for each lowest row, with its groups beside it
  const { def, result } = builder, { columns } = REPORT_SOURCES[def.source], kinds = def.cols.map((name) => columns[name][0]), num = (kind, n) => (n === null ? "" : round(n, kind === "percent" ? 1 : 0));
  const heads = [...def.rows, ...def.cols.flatMap((name, i) => { const unit = { money: " (Tk)", percent: " (%)", number: "" }[kinds[i]]; return [name + unit, ...(result.before ? [`${name} before${unit}`, `${name} change (${kinds[i] === "percent" ? "points" : "%"})`] : [])]; })];
  const values = (cells) => cells.flatMap((c, i) => [num(kinds[i], c.now), ...(result.before ? [num(kinds[i], c.was), num("percent", changeOf(kinds[i], c))] : [])]);
  const lines = (list, above) => list.flatMap((r) => (r.under.length ? lines(r.under, [...above, r.name]) : [[...above, r.name, ...values(r.cells)]]));
  const file = `${reportName(def).replace(/[\\/:*?"<>|]/g, "-")}.csv`;
  saveFile(file, csvText([heads, ...lines(result.rows, []), ...(def.show.total && result.rows.length ? [["Total", ...def.rows.slice(1).map(() => ""), ...values(result.total)]] : [])]));
  showToast("Report exported", file);
}
function printCustom() {
  const { def, result } = builder, { Top, Right, Bottom, Left } = def.margins, [w, h] = PAPERS[def.paper];
  printPage(`${w}mm ${h}mm`, def.turn.toLowerCase(), `${Top}mm ${Right}mm ${Bottom}mm ${Left}mm`, `<div class="rb-print">${reportSheet(def, result)}</div>`);
}
$("rb-close").addEventListener("click", () => goTo("Report", "custom"));
$("rb-crumb").addEventListener("click", (e) => { if (e.target.matches("button")) goTo("Report", "custom"); });
$("rb-more").addEventListener("click", (e) => openPageMenu($("rb-more"), { export: exportCustom, print: printCustom }, e.detail === 0));

/* ---------- Which one is open. Called by openReport whenever the address changes. ---------- */
let customOpen = false;
function openCustom(on, detail) {
  const item = customReports.find((r) => r.id.toLowerCase() === detail) ?? null, building = on && Boolean(item || detail === "new"), list = on && !building;
  if (list && !customOpen) customList.reset();
  customOpen = list;
  $("cr-page").hidden = !list;
  $("rb-page").hidden = $("rb-crumb").hidden = $("rb-actions").hidden = !building;
  document.body.classList.toggle("in-custom", on);
  if (list) {
    document.body.classList.add("view-apps"); // laid out like a list in Apps
    $("po-more").hidden = false;
    $("page-title").textContent = "Custom reports";
    $("page-action").textContent = "New report";
    document.title = "Custom reports · Mukut";
  }
  if (!building) { builder = null; builderAt = ""; return; }
  document.body.classList.add("in-report");
  $("page-primary").hidden = true;
  if (builderAt !== detail) {
    builderAt = detail;
    if (item) return showReport(item);
    builder = { item, def: newReport(), viewing: false, step: 0, more: [], zoom: null };
    $("rb-body").innerHTML = "";
    $("rb-body").scrollTo(0, 0);
  }
  drawBuilder();
}
{ const [page, sub, detail] = route(); openCustom(page === "#report" && sub === "custom", detail); }
