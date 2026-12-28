// Custom reports (#report/custom): the list, and the builder that makes one (#report/custom/new, #report/custom/cr-0005).
// The builder has its settings on the left, in three parts, and the finished sheet of paper on the right. Every change shows at once.
const BUILDER_PARTS = ["General", "Rows & columns", "Layout"], MOST_ROWS = 3, MOST_COLUMNS = 6;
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
let builder = null, builderAt = ""; // { item (null for a new one), def, part, result, zoom (null: as wide as fits) }
$("rb-page").innerHTML = `<div class="rb-set"><div class="rb-parts"><div class="cz-seg" id="rb-tabs" role="tablist" aria-label="Report settings">${BUILDER_PARTS.map((name, i) => `<button type="button" role="tab" id="rb-tab-${i}" aria-controls="rb-body" data-rb-part="${i}">${name}</button>`).join("")}</div></div>
    <div class="rb-body" id="rb-body" role="tabpanel"></div><footer class="cz-foot"><button type="button" class="od-convert" id="rb-back">Back</button><button type="button" class="set-apply" id="rb-next"></button></footer></div>
  <div class="rb-view"><div class="rb-bar"><strong>Preview</strong><small id="rb-note" role="status"></small><button type="button" class="pg-link" id="rb-wide" hidden></button>
    <span class="op-zoom"><button type="button" data-rb-zoom="-10" aria-label="Zoom out">${icon("op-minus")}</button><b id="rb-size"></b><button type="button" data-rb-zoom="10" aria-label="Zoom in">${icon("op-plus")}</button></span></div>
    <div class="rb-canvas" id="rb-canvas" tabindex="0" role="region" aria-label="Report preview"><div class="rb-paper" id="rb-paper"></div></div></div>`;

const rbField = (label, html, note = "") => `<div class="oe-field"><span>${label}</span>${html}${note && `<small>${note}</small>`}</div>`;
const rbSeg = (label, key, choices, value) => `<div class="cz-seg" role="radiogroup" aria-label="${label}">${choices.map((c) => `<button type="button" role="radio" aria-checked="${c === value}" data-rb-set="${key}" data-value="${c}">${c}</button>`).join("")}</div>`;
const rbDate = (label, key, value) => `<label class="oe-box"><span>${shortDate(value)}</span>${icon("oe-date")}<input type="date" data-rb="${key}" value="${value}" min="2025-01-01" max="${REPORT_TODAY}" aria-label="${label}" /></label>`;
const rbList = (kind, list, choices) => `<ul class="rb-list" data-rb-list="${kind}">${list.map((name, i) => `<li><button type="button" class="cz-grip" aria-label="Move ${name}: use the up and down arrow keys">${icon("oe-grip")}</button>${imSelect(`${kind === "rows" ? "Row" : "Column"} ${i + 1}`, `data-rb-pick="${kind}" data-at="${i}"`, choices.filter((c) => c === name || !list.includes(c)), name)}<button type="button" class="rb-drop" data-rb-drop="${kind}" data-at="${i}" aria-label="Remove ${name}"${list.length === 1 ? " disabled" : ""}>${icon("oe-trash")}</button></li>`).join("")}</ul>`;
const rbAdd = (kind, label, room) => `<button type="button" class="po-add rb-add" data-rb-add="${kind}"${room ? "" : " disabled"}>${icon("add-filter")}${label}</button>`;
const rowChoices = (def) => [...REPORT_SOURCES[def.source].dims, ...Object.keys(TIME_ROWS)], columnChoices = (def) => Object.keys(REPORT_SOURCES[def.source].columns);
const RB_PARTS = [
  (def) => {
    const source = REPORT_SOURCES[def.source], [from, to] = periodOf(def), before = comparedPeriod(def), values = (dim) => [...new Set(source.records().map((r) => r[dim]))].sort(), span = ([a, z]) => `${shortDate(a)} – ${shortDate(z)}`;
    return rbField("Report name", `<input class="oe-box" id="rb-name" autocomplete="off" maxlength="80" aria-label="Report name" placeholder="${esc(autoName(def))}" value="${esc(def.name)}" />`)
      + rbField("Data from", imSelect("Data from", 'data-rb="source"', Object.keys(REPORT_SOURCES), def.source))
      + rbField("Period", imSelect("Period", 'data-rb="period"', PERIODS, def.period), def.period === "Custom dates" ? "" : span([from, to]))
      + (def.period === "Custom dates" ? `<div class="rb-two">${rbField("From", rbDate("From", "from", def.from))}${rbField("To", rbDate("To", "to", def.to))}</div>` : "")
      + rbField("Compare with", imSelect("Compare with", 'data-rb="compare"', COMPARES, def.compare), before ? span(before) : "")
      + (source.basis ? rbField("Report basis", rbSeg("Report basis", "basis", ["Accrual", "Cash"], def.basis), def.basis === "Cash" ? "Counted on the day the money moved" : "Counted on the day of the invoice or bill") : "")
      + rbField("Filters", `<ul class="rb-list">${def.filters.map(([dim, value], i) => `<li>${imSelect(`Filter ${i + 1}`, `data-rb-filter="${i}"`, source.dims.filter((d) => d === dim || !def.filters.some(([x]) => x === d)), dim)}${imSelect(dim, `data-rb-value="${i}"`, values(dim), value, "All")}<button type="button" class="rb-drop" data-rb-drop="filters" data-at="${i}" aria-label="Remove filter ${dim}">${icon("oe-trash")}</button></li>`).join("")}</ul>${rbAdd("filters", "Add filter", def.filters.length < source.dims.length)}`);
  },
  (def) => rbField("Rows", rbList("rows", def.rows, rowChoices(def)) + rbAdd("rows", "Add row", def.rows.length < MOST_ROWS), "The first one is the main group. The next ones go inside it.")
    + rbField("Columns", rbList("cols", def.cols, columnChoices(def)) + rbAdd("cols", "Add column", def.cols.length < Math.min(MOST_COLUMNS, columnChoices(def).length)))
    + (def.rows.every((r) => TIME_ROWS[r]) ? "" : rbField("Sort by", imSelect("Sort by", 'data-rb="sort"', ["Name", ...def.cols], def.sort === "Name" || def.cols.includes(def.sort) ? def.sort : def.cols[0]), `${def.sort === "Name" ? "A to Z" : "Highest first"}${def.rows.some((r) => TIME_ROWS[r]) ? ". Months and quarters stay in order" : ""}`)),
  (def) => rbField("Show on the report", `<ul class="rb-shown">${SHOWN.map(([key, name]) => `<li><span id="rb-s-${key}">${name}</span><button type="button" class="switch" role="switch" aria-checked="${def.show[key]}" aria-labelledby="rb-s-${key}" data-rb-show="${key}"></button></li>`).join("")}</ul>`)
    + rbField("Paper size", imSelect("Paper size", 'data-rb="paper"', Object.keys(PAPERS), def.paper), `${PAPERS[def.paper].join(" × ")} mm`)
    + rbField("Orientation", rbSeg("Orientation", "turn", ["Portrait", "Landscape"], def.turn))
    + rbField("Margins (mm)", `<div class="rb-four">${Object.entries(def.margins).map(([side, n]) => `<label><span>${side}</span><input class="oe-box" type="number" min="0" max="40" inputmode="numeric" data-rb-margin="${side}" value="${n}" /></label>`).join("")}</div>`),
];
function drawBuilder(focus) { // focus: a selector, for what was just used
  const { def, part, item } = builder;
  for (const [i, b] of [...$("rb-tabs").children].entries()) { b.setAttribute("aria-selected", i === part); b.setAttribute("aria-checked", i === part); b.tabIndex = i === part ? 0 : -1; }
  $("rb-body").setAttribute("aria-labelledby", `rb-tab-${part}`);
  $("rb-body").innerHTML = RB_PARTS[part](def);
  $("rb-back").hidden = !part;
  $("rb-next").textContent = part < 2 ? "Next" : item ? "Save changes" : "Save report";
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
  const { def, item } = builder, result = builder.result = readReport(def), paper = $("rb-paper"), [w, h] = def.turn === "Portrait" ? PAPERS[def.paper] : [...PAPERS[def.paper]].reverse(), { Top, Right, Bottom, Left } = def.margins;
  paper.innerHTML = reportSheet(def, result);
  paper.style.setProperty("--page", `${h * MM}px`);
  Object.assign(paper.style, { width: `${w * MM}px`, minHeight: `${h * MM}px`, padding: [Top, Right, Bottom, Left].map((n) => `${n * MM}px`).join(" ") });
  $("rb-note").textContent = `${def.paper} · ${plural(result.all.length, REPORT_SOURCES[def.source].noun)}`;
  drawZoom();
  const table = paper.querySelector(".rb-table"), wide = table && table.offsetWidth > Math.ceil((w - Left - Right) * MM) + 1;
  $("rb-wide").hidden = !wide;
  $("rb-wide").textContent = def.turn === "Portrait" ? "Too wide for the paper. Use landscape" : def.paper === "A3" ? "Too wide. Remove a column" : "Too wide for the paper. Use A3";
  $("page-title").textContent = item || def.name.trim() ? reportName(def) : "New report";
  document.title = `${$("page-title").textContent} · Mukut`;
}
function drawZoom() {
  const paper = $("rb-paper"), fit = Math.max(20, Math.min(100, Math.floor((($("rb-canvas").clientWidth - 48) / parseFloat(paper.style.width)) * 100)));
  paper.style.zoom = (builder.zoom ?? fit) / 100;
  $("rb-size").textContent = `${builder.zoom ?? fit}%`;
}
new ResizeObserver(() => { if (builder && $("rb-canvas").clientWidth) drawZoom(); }).observe($("rb-canvas"));

/* Changes */
function changed(focus) { drawBuilder(focus); drawSheet(); }
function goPart(part) { builder.part = part; drawBuilder(); $("rb-body").scrollTo(0, 0); }
$("rb-tabs").addEventListener("click", (e) => { if (e.target.dataset.rbPart) goPart(+e.target.dataset.rbPart); });
$("rb-tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  goPart((builder.part + step + 3) % 3);
  $("rb-tabs").children[builder.part].focus();
});
$("rb-back").addEventListener("click", () => goPart(builder.part - 1));
$("rb-next").addEventListener("click", () => (builder.part < 2 ? goPart(builder.part + 1) : saveReport()));
$("rb-body").addEventListener("input", (e) => {
  const { def } = builder, side = e.target.dataset.rbMargin;
  if (e.target.id === "rb-name") def.name = e.target.value;
  else if (side) def.margins[side] = Math.min(40, Math.max(0, Math.round(+e.target.value) || 0));
  else return;
  drawSheet();
});
$("rb-body").addEventListener("change", (e) => {
  const { def } = builder, el = e.target, d = el.dataset, at = +d.at;
  if (d.rbMargin) el.value = def.margins[d.rbMargin];
  else if (d.rb === "source") { // other rows and columns belong to it
    Object.assign(def, { source: el.value, filters: [], rows: [...REPORT_SOURCES[el.value].rows], cols: [...REPORT_SOURCES[el.value].cols], sort: "" });
    changed('[data-rb="source"]');
  } else if (d.rb === "from" || d.rb === "to") { if (el.value) def[d.rb] = el.value; changed(`[data-rb="${d.rb}"]`); }
  else if (d.rb) {
    if (d.rb === "period" && el.value === "Custom dates") [def.from, def.to] = periodOf(def); // starts from what was shown
    def[d.rb] = el.value;
    changed(`[data-rb="${d.rb}"]`);
  } else if (d.rbPick) {
    if (def.sort === def[d.rbPick][at]) def.sort = "";
    def[d.rbPick][at] = el.value;
    changed(`[data-rb-pick="${d.rbPick}"][data-at="${at}"]`);
  } else if (d.rbFilter) { def.filters[d.rbFilter] = [el.value, ""]; changed(`[data-rb-value="${d.rbFilter}"]`); }
  else if (d.rbValue) { def.filters[d.rbValue][1] = el.value; changed(`[data-rb-value="${d.rbValue}"]`); }
});
$("rb-body").addEventListener("click", (e) => {
  const { def } = builder, b = e.target.closest("button"), d = b?.dataset;
  if (!d) return;
  if (d.rbSet) { def[d.rbSet] = d.value; changed(`[data-rb-set="${d.rbSet}"][data-value="${d.value}"]`); }
  else if (d.rbShow) { def.show[d.rbShow] = !def.show[d.rbShow]; b.setAttribute("aria-checked", def.show[d.rbShow]); drawSheet(); }
  else if (d.rbAdd === "filters") {
    def.filters.push([REPORT_SOURCES[def.source].dims.find((x) => !def.filters.some(([y]) => x === y)), ""]);
    changed(`[data-rb-value="${def.filters.length - 1}"]`);
  } else if (d.rbAdd) {
    const list = def[d.rbAdd];
    list.push((d.rbAdd === "rows" ? rowChoices : columnChoices)(def).find((x) => !list.includes(x)));
    changed(`[data-rb-pick="${d.rbAdd}"][data-at="${list.length - 1}"]`);
  } else if (d.rbDrop) { def[d.rbDrop].splice(+d.at, 1); changed(`[data-rb-add="${d.rbDrop}"]`); }
});
sortable($("rb-body"), "li", ".cz-grip", (from, to) => { // the rows and the columns are two lists, so the place is looked up in the one being moved
  const kind = builder.moving;
  if (kind) { moveIn(builder.def[kind], from, to); changed(`[data-rb-list="${kind}"] li:nth-child(${to + 1}) .cz-grip`); }
});
for (const type of ["pointerdown", "keydown"]) $("rb-body").addEventListener(type, (e) => { builder.moving = e.target.closest("[data-rb-list]")?.dataset.rbList; }, true);
document.querySelector(".rb-bar").addEventListener("click", (e) => {
  const step = +e.target.closest("[data-rb-zoom]")?.dataset.rbZoom, { def } = builder;
  if (step) { builder.zoom = Math.min(150, Math.max(30, Math.round((parseInt($("rb-size").textContent) + step) / 10) * 10)); drawZoom(); }
  else if (e.target.id === "rb-wide") {
    if (def.turn === "Portrait") def.turn = "Landscape"; else if (def.paper !== "A3") def.paper = "A3"; else def.cols.pop();
    changed();
  }
});

/* Save, export and print */
function saveReport() {
  const { def, item } = builder, name = reportName(def);
  if (item) {
    Object.assign(item, structuredClone(def), { name, date: REPORT_TODAY });
    drawSheet();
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
$("rb-save").addEventListener("click", saveReport);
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
  $("rb-save").innerHTML = `Save<span class="en-long"> ${item ? "changes" : "report"}</span>`;
  if (builderAt !== detail) {
    builderAt = detail;
    builder = { item, def: item ? structuredClone(item) : newReport(), part: 0, zoom: null };
    drawBuilder();
    $("rb-body").scrollTo(0, 0);
    $("rb-canvas").scrollTo(0, 0);
  }
  drawSheet();
}
{ const [page, sub, detail] = route(); openCustom(page === "#report" && sub === "custom", detail); }
