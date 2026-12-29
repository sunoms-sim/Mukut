// The table every list uses: Apps (orders-list.js), My approvals (my-approvals.js), Scheduled tasks and Prompt library (pages/sim-ai/records.js).
// It has filters, grouping, search, sorting, paging, ticking rows for bulk actions, resizing columns, CSV export and the Customization panel.
// Which columns show, their order and width, frozen columns and rows per page are remembered in this browser, for each page.
const tick = (on, label, attr) => `<input type="checkbox" class="po-tick" aria-label="${esc(label)}" ${attr}${on ? " checked" : ""} />`;
const plural = (n, noun) => `${n.toLocaleString("en-IN")} ${noun}${n === 1 ? "" : "s"}`;
function csvText(lines) {
  const cell = (v) => { // a leading = + - @ would run as a formula in Excel
    const s = String(v ?? ""), safe = typeof v === "string" && /^[=+\-@\t]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "\ufeff" + lines.map((line) => line.map(cell).join(",")).join("\r\n");
}
function saveFile(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const ACTION = "Action", PAGE_SIZES = [8, 16, 32, 64], PAGE_SIZE = 16; // rows per page
const tightTable = matchMedia("(max-width: 1500px)"), phoneTable = matchMedia("(max-width: 760px)");
const tables = [];
const shownTable = () => tables.find((t) => t.root.offsetParent);

// A column. kind says how it is filtered: "pick" from its values, "date" or "number" between two, "text" contains.
// more: show (HTML, default the value), w ([width, width on a laptop]), cls, out (for the export, default the value), off (hidden until turned on in Customization), min and max (how narrow and wide it can be made), day (yyyy-mm-dd, for a date column that sorts by something else)
const column = (name, kind, value, more = {}) => ({ name, kind, value, show: (x) => esc(String(value(x))), out: value, cls: "", w: [110, 100], ...more });

/* ---------- Dragging by the dots: columns here, and the lines of an order. done(from, to) gets the old and new place. ---------- */
// Runs change(), which moves, adds or removes rows of a list, and lets the others glide to their new place
const stillMotion = matchMedia("(prefers-reduced-motion: reduce)"), GLIDE = { duration: 200, easing: "cubic-bezier(.2, .8, .2, 1)" };
function glide(list, change, except) {
  const rows = [...list.children].filter((r) => r !== except), were = rows.map((r) => r.getBoundingClientRect().top);
  change();
  if (stillMotion.matches) return;
  rows.forEach((r, i) => {
    if (!r.isConnected) return;
    r.getAnimations().forEach((a) => { if (a.id === "glide") a.cancel(); });
    const by = were[i] - r.getBoundingClientRect().top;
    if (by) r.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { ...GLIDE, id: "glide" });
  });
}
// Dragging a row of a list: it lifts up and follows the pointer, the others make room, and it lands softly. landed(its new place)
function carry(row, start, landed) {
  const list = row.parentElement, grab = start.clientY - row.getBoundingClientRect().top;
  let by = 0;
  const place = (y) => { // where the pointer has it, inside the list
    row.style.transform = "none";
    const box = list.getBoundingClientRect(), top = Math.max(box.top - 4, Math.min(y - grab, box.bottom + 4 - row.offsetHeight));
    by = top - row.getBoundingClientRect().top;
    row.style.transform = `translateY(${by}px) scale(1.02)`;
  };
  const move = (ev) => {
    place(ev.clientY);
    for (let n = list.children.length; n; n--) { // a fast drag passes more than one row at a time
      const at = row.offsetTop + by, next = row.nextElementSibling, last = row.previousElementSibling;
      if (next && at + row.offsetHeight > next.offsetTop + next.offsetHeight / 2) glide(list, () => next.after(row), row);
      else if (last && at < last.offsetTop + last.offsetHeight / 2) glide(list, () => last.before(row), row);
      else break;
      place(ev.clientY);
    }
  };
  const end = () => {
    for (const [type, run] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) removeEventListener(type, run);
    const rest = () => { row.style.transform = ""; row.classList.remove("dragging"); landed([...list.children].indexOf(row)); };
    if (stillMotion.matches || !by) return rest();
    row.animate([{ transform: `translateY(${by}px) scale(1.02)` }, { transform: "none" }], GLIDE).onfinish = rest;
  };
  for (const [type, run] of [["pointermove", move], ["pointerup", end], ["pointercancel", end]]) addEventListener(type, run);
}
function sortable(root, item, grip, done) {
  root.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest(grip), row = handle?.closest(item);
    if (!row || e.button) return;
    e.preventDefault();
    const list = row.parentElement, from = [...list.children].indexOf(row);
    row.classList.add("dragging");
    if (row.matches("li")) return carry(row, e, (to) => { if (to !== from) done(from, to); });
    const move = (ev) => {
      const over = [...list.children].find((r) => r !== row && ev.clientY >= r.getBoundingClientRect().top && ev.clientY < r.getBoundingClientRect().bottom);
      if (!over) return;
      const box = over.getBoundingClientRect(), after = ev.clientY > box.top + box.height / 2;
      if (after && row.nextElementSibling !== over.nextElementSibling) over.after(row);
      else if (!after && row.previousElementSibling !== over.previousElementSibling) over.before(row);
    };
    const end = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      row.classList.remove("dragging");
      const to = [...list.children].indexOf(row);
      if (to !== from) done(from, to);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  });
  root.addEventListener("keydown", (e) => {
    const handle = e.target.closest(grip), step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!handle || !step) return;
    e.preventDefault();
    const row = handle.closest(item), list = row.parentElement, from = [...list.children].indexOf(row), to = from + step;
    if (to < 0 || to >= list.children.length) return;
    done(from, to);
    root.querySelectorAll(grip)[to]?.focus({ preventScroll: true });
  });
}
const moveIn = (list, from, to) => list.splice(to, 0, list.splice(from, 1)[0]);

/* ---------- The small window under a filter button. One is open at a time. ---------- */
let tablePop = null;
function closeTablePop(focus) {
  if (!tablePop) return;
  const { el, button } = tablePop;
  tablePop = null;
  el.remove();
  button()?.setAttribute("aria-expanded", "false");
  if (focus) button()?.focus({ preventScroll: true });
}
function openTablePop(button, label, html) { // button: a function, because the toolbar is drawn again while the window is open
  closeTablePop();
  const el = document.createElement("div"), r = button().getBoundingClientRect();
  el.className = "side-menu tb-pop";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", label);
  el.innerHTML = html;
  document.body.append(el);
  el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${r.bottom + 4}px`;
  el.style.maxHeight = `${innerHeight - r.bottom - 16}px`;
  button().setAttribute("aria-expanded", "true");
  tablePop = { el, button };
  el.querySelector("input")?.focus({ preventScroll: true });
  return el;
}
document.addEventListener("pointerdown", (e) => { if (tablePop && !tablePop.el.contains(e.target) && !tablePop.button()?.contains(e.target)) closeTablePop(); }, true);
document.addEventListener("keydown", (e) => { if (tablePop && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeTablePop(true); } }, true);
addEventListener("resize", () => { if (!phoneTable.matches) closeTablePop(); }); // on phones the keyboard resizes the page
addEventListener("popstate", () => closeTablePop());

/* ---------- The table ---------- */
// spec: id (of its parts), noun, items(), idOf(x), columns, filters and groups (column names), sort {by, up},
//   button(x) (its label), press(x, row) for that button, open(x) for a row, more(x) and act(x, what, row) for its menu,
//   importing: what Import takes (components/import/import.js), bulk and actAll(items, what) for ticked rows, sum(x) in taka, page() for what is remembered, none() for an empty list
function makeTable(root, spec) {
  const names = [...spec.columns.map((c) => c.name), ACTION], byName = new Map(spec.columns.map((c) => [c.name, c]));
  const view = { filters: {}, added: [], find: "", group: "", folded: new Set(), sort: { ...spec.sort }, page: 1, picked: new Set(), layout: null };
  let lastTicked = null, shift = false, loadTimer = 0, draft = null;
  root.innerHTML = `<div class="po-bar tb-tools"><div data-part="filters"></div><div class="po-tools"><button type="button" class="po-drop" data-group aria-haspopup="menu" aria-expanded="false"></button>
      <label class="po-find"><input type="search" autocomplete="off" aria-label="Search ${spec.noun}s" placeholder="Search" />${icon("search-line")}</label>
      <button type="button" class="po-cols" data-columns aria-label="Customize columns" title="Customize columns" aria-expanded="false">${icon("columns")}</button></div></div>
    <div class="po-bar tb-picked" data-part="picked" role="toolbar" aria-label="Selected ${spec.noun}s" hidden></div>
    <div class="od-split" id="${spec.id}-split"><div class="po-box">
      <div class="po-scroll" id="${spec.id}-scroll"><table><colgroup></colgroup><thead></thead><tbody></tbody></table></div><i class="tb-shade" data-shade="left"></i><i class="tb-shade" data-shade="right"></i>
      <div class="po-foot"><span data-part="count" role="status"></span><span class="po-rows-per">Rows per page<button type="button" data-sizes aria-haspopup="menu" aria-expanded="false"><span data-part="size"></span>${icon("select-chevron-12")}</button></span>
        <span class="po-pages"><span data-part="of"></span><button type="button" data-turn="-1" aria-label="Previous page">${icon("page-prev-off")}</button><button type="button" data-turn="1" aria-label="Next page">${icon("page-next")}</button></span></div></div>
      <aside class="cz tb-cz" aria-label="Customization"><div class="os-title"><h2>Customization</h2><button type="button" class="os-close" data-cz-close aria-label="Close customization">${icon("close")}</button></div>
        <div class="cz-body"></div><div class="cz-foot"><button type="button" class="tb-reset" data-cz-reset>Reset to default</button><button type="button" class="od-convert" data-cz-close>Cancel</button><button type="button" class="set-apply" data-cz-apply>Apply</button></div></aside></div>`;
  const find = (selector) => root.querySelector(selector), part = (name) => find(`[data-part="${name}"]`);
  const split = find(".od-split"), scroll = find(".po-scroll"), table = find("table"), head = find("thead"), rows = find("tbody"), search = find(".po-find input"), panel = find(".tb-cz");
  const filterButton = (name) => () => [...root.querySelectorAll("[data-filter]")].find((b) => b.dataset.filter === name);

  /* What is remembered */
  const freshLayout = () => ({ columns: names.map((name) => [name, !byName.get(name)?.off]), widths: {}, size: PAGE_SIZE });
  const storeKey = () => `mukut-table/${spec.page()}`;
  function loadLayout() {
    const fresh = freshLayout();
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey()));
      const known = saved.columns.filter(([name]) => names.includes(name));
      known.splice(-1, 0, ...fresh.columns.filter(([name]) => !known.some(([n]) => n === name))); // columns added to the table since then
      if (known.length === names.length && known.some(([, on]) => on)) return { ...fresh, ...saved, columns: known, size: PAGE_SIZES.includes(saved.size) ? saved.size : PAGE_SIZE };
    } catch { /* nothing saved, or not allowed: start with the default */ }
    return fresh;
  }
  function keepLayout() { try { localStorage.setItem(storeKey(), JSON.stringify(view.layout)); } catch { /* then it lasts until the page is refreshed */ } }

  /* Rows */
  const isOn = (name) => { const f = view.filters[name]; return Array.isArray(f) ? f.length > 0 : typeof f === "string" ? Boolean(f.trim()) : Boolean(f && (f.from || f.to)); };
  const narrowed = () => Boolean(view.find.trim() || Object.keys(view.filters).some(isOn));
  function passes(x, name) {
    const c = byName.get(name), f = view.filters[name], v = (c.day ?? c.value)(x);
    if (Array.isArray(f)) return f.includes(v);
    if (typeof f === "string") return String(v).toLowerCase().includes(f.trim().toLowerCase());
    if (v === null) return false;
    return c.kind === "date" ? (!f.from || v >= f.from) && (!f.to || v <= f.to) : (!f.from || v >= +f.from) && (!f.to || v <= +f.to);
  }
  const compare = (a, b) => (typeof a === "string" && typeof b === "string" ? a.localeCompare(b, undefined, { numeric: true }) : (a ?? -1) - (b ?? -1));
  function visible() {
    const text = view.find.trim().toLowerCase(), on = Object.keys(view.filters).filter(isOn), by = byName.get(view.sort.by), group = byName.get(view.group);
    const list = spec.items().filter((x) => on.every((name) => passes(x, name)) && (!text || spec.text(x).toLowerCase().includes(text)));
    list.sort((a, b) => compare(by.value(a), by.value(b)) * (view.sort.up ? 1 : -1));
    return group ? list.sort((a, b) => compare(group.value(a), group.value(b))) : list;
  }
  const shownColumns = () => view.layout.columns.filter(([, on]) => on).map(([name]) => name);

  /* Columns: widths, and the ones that stay in view */
  const widthOf = (name) => {
    const first = (byName.get(name) ?? spec.actionColumn).w[tightTable.matches ? 1 : 0];
    return name === ACTION ? first : view.layout.widths[name] ?? first; // the button and ⋮ just fit, so that one has only this width
  };
  function drawWidths() {
    const names = shownColumns(), cols = [spec.tickWidth[tightTable.matches ? 1 : 0], ...names.map((name, i) => widthOf(name) + (phoneTable.matches ? (i ? 0 : 12) : i === names.length - 1 && name !== ACTION && !view.layout.widths[name] ? 14 : 0))]; // a pinned column has more space beside it
    const sum = (list) => list.reduce((a, b) => a + b, 0), grows = (i) => i && names[i - 1] !== ACTION, spare = scroll.clientWidth - sum(cols), base = sum(cols.filter((_, i) => grows(i)));
    if (spare > 0) cols.forEach((w, i) => { if (grows(i)) cols[i] = w + (spare * w) / base; }); // the room that is left goes to the columns with data
    find("colgroup").innerHTML = cols.map((w) => `<col style="width:${w}px" />`).join("");
    table.style.minWidth = `${Math.floor(sum(cols))}px`;
    markEdges();
  }
  function markEdges() { // a frozen column gets a shadow while others are hidden behind it
    const hidden = scroll.scrollWidth - scroll.clientWidth;
    table.style.setProperty("--tick", `${head.querySelector("th")?.offsetWidth ?? 40}px`);
    table.classList.toggle("tb-wide", hidden > 1);
    // One shadow along the whole column, header included
    const cells = head.querySelectorAll("th"), height = Math.min(scroll.clientHeight, table.offsetHeight), phone = phoneTable.matches, tickWidth = cells[0].offsetWidth, on = cells.length > 2;
    const place = (side, shows, x) => { const el = find(`[data-shade="${side}"]`); el.classList.toggle("on", Boolean(shows)); if (x) Object.assign(el.style, { left: `${x}px`, height: `${height}px` }); };
    place("left", on && scroll.scrollLeft > (phone ? tickWidth : 1), on && cells[1].offsetWidth + (phone ? 0 : tickWidth));
    place("right", on && !phone && hidden - scroll.scrollLeft > 1, on && scroll.clientWidth - cells[cells.length - 1].offsetWidth);
  }
  // Always frozen: the first and last column on a computer, only the first on a phone (table.css)
  const freezeOf = (i, count) => (i === 0 ? " fz-l" : i === count - 1 ? " fz-r" : "");

  /* Drawing */
  function chipText(name) {
    const f = view.filters[name], c = byName.get(name), say = (v) => (c.kind === "date" ? shortDate(v) : (+v).toLocaleString("en-IN"));
    if (!isOn(name)) return name;
    if (Array.isArray(f)) return `${name}: ${f[0]}${f.length > 1 ? ` +${f.length - 1}` : ""}`;
    if (typeof f === "string") return `${name}: ${f.trim()}`;
    return `${name}: ${f.from && f.to ? `${say(f.from)} – ${say(f.to)}` : f.from ? `from ${say(f.from)}` : `up to ${say(f.to)}`}`;
  }
  function drawTools() {
    const open = tablePop?.name;
    part("filters").innerHTML = [...spec.filters, ...view.added].map((name) => `<button type="button" class="po-drop${isOn(name) ? " on" : ""}" data-filter="${name}" aria-haspopup="dialog" aria-expanded="${open === name}"><span>${esc(chipText(name))}</span>${icon("select-chevron")}</button>`).join("")
      + (spec.filters.length + view.added.length < spec.columns.length ? `<button type="button" class="po-add" data-add-filter aria-haspopup="menu" aria-expanded="false">${icon("add-filter")}Add filter</button>` : "")
      + (narrowed() || view.added.length ? '<button type="button" class="po-add" data-clear>Clear</button>' : "");
    const group = find("[data-group]");
    group.innerHTML = `<span>Group by${view.group ? `: ${view.group}` : ""}</span>${icon("select-chevron")}`;
    group.classList.toggle("on", Boolean(view.group));
  }
  function drawRows() {
    clearTimeout(loadTimer);
    scroll.removeAttribute("aria-busy");
    rows.classList.remove("po-ready");
    const list = visible(), ids = new Set(list.map(spec.idOf)), group = byName.get(view.group), cols = shownColumns(), { size } = view.layout;
    for (const id of view.picked) if (!ids.has(id)) view.picked.delete(id); // only rows that can be seen stay ticked
    // A folded group is one line, however many rows it has
    const lines = [], groups = new Map();
    for (const x of list) {
      const name = group && String(group.value(x));
      if (group) {
        if (!groups.has(name)) { groups.set(name, { name, items: [] }); if (view.folded.has(name)) lines.push({ name }); }
        groups.get(name).items.push(x);
        if (view.folded.has(name)) continue;
      }
      lines.push({ name, x });
    }
    const pages = Math.max(1, Math.ceil(lines.length / size));
    view.page = Math.max(1, Math.min(view.page, pages));
    const from = (view.page - 1) * size, shown = lines.slice(from, from + size), onPage = shown.filter((l) => l.x).map((l) => spec.idOf(l.x)), ticked = onPage.filter((id) => view.picked.has(id)).length;
    head.innerHTML = `<tr><th scope="col" class="fz-t">${tick(onPage.length && ticked === onPage.length, `Select all ${spec.noun}s on this page`, "data-all")}</th>${cols.map((name, i) => {
      const on = name === view.sort.by, edge = name === ACTION ? "" : `<span class="tb-size" data-size="${name}" title="Drag to resize, double-click to reset"></span>`;
      return `<th scope="col" class="${freezeOf(i, cols.length).trim()}"${on ? ` aria-sort="${view.sort.up ? "ascending" : "descending"}"` : ""}>${name === ACTION ? name : `<button type="button" data-sort="${name}">${name}${on ? icon("sort-down") : ""}</button>`}${edge}</th>`;
    }).join("")}</tr>`;
    head.querySelector(".po-tick").indeterminate = ticked > 0 && ticked < onPage.length;
    let last = null;
    rows.innerHTML = shown.map(({ name, x }) => {
      const g = groups.get(name), folded = view.folded.has(name);
      const band = g && name !== last ? `<tr class="po-band"><th scope="colgroup" colspan="${cols.length + 1}"><button type="button" data-fold="${esc(name)}" aria-expanded="${!folded}">${icon("select-chevron")}${esc(name)} <small>${g.items.length}${spec.sum ? ` · ${taka(g.items.reduce((sum, y) => sum + spec.sum(y), 0))}` : ""}</small></button></th></tr>` : "";
      last = name;
      if (!x) return band;
      const id = spec.idOf(x), on = view.picked.has(id), label = spec.nameOf?.(x) ?? id;
      return `${band}<tr data-id="${id}"${on ? ' class="po-picked"' : ""}><td class="fz-t">${tick(on, `Select ${id}`, "data-pick")}</td>${cols.map((col, i) => {
        const cls = freezeOf(i, cols.length);
        if (col === ACTION) return `<td class="c-action${cls}"><span class="po-do"><button type="button" class="po-view" aria-label="${spec.button(x)} ${esc(label)}">${spec.button(x)}</button><button type="button" class="po-dots" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for ${esc(label)}">${icon("more-vertical")}</button></span></td>`;
        const c = byName.get(col), id1 = col === spec.columns[0].name;
        return id1 ? `<th scope="row" class="${cls.trim()}">${c.show(x)}</th>` : `<td class="${`${c.cls}${cls}`.trim()}">${c.show(x)}</td>`;
      }).join("")}</tr>`;
    }).join("") || `<tr class="po-none"><td colspan="${cols.length + 1}">${narrowed() ? `No ${spec.noun}s match these filters.` : spec.none()}</td></tr>`;
    part("count").textContent = !list.length ? `0 ${spec.noun}s` : view.folded.size && group ? plural(list.length, spec.noun) : `Showing ${from + 1}–${from + shown.length} of ${plural(list.length, spec.noun)}`;
    part("of").textContent = `Page ${view.page} of ${pages}`;
    part("size").textContent = size;
    find("[data-sizes]").setAttribute("aria-label", `Rows per page: ${size}`);
    for (const [step, open, img] of [[-1, view.page > 1, "page-prev-off"], [1, view.page < pages, `page-next${view.page < pages ? "" : "-off"}`]]) {
      const b = find(`[data-turn="${step}"]`);
      b.disabled = !open;
      b.classList.toggle("turn-on", open && step < 0);
      b.querySelector("img").src = `assets/icons/${img}.svg`;
    }
    drawPicked(list, onPage.length > 0 && ticked === onPage.length);
    drawWidths();
  }
  // While rows are ticked, the toolbar makes way for what can be done with them
  function drawPicked(list, wholePage) {
    const chosen = list.filter((x) => view.picked.has(spec.idOf(x))), bar = part("picked");
    bar.hidden = !chosen.length;
    find(".tb-tools").hidden = Boolean(chosen.length);
    if (!chosen.length) return;
    closeTablePop();
    bar.innerHTML = `<div><strong>${chosen.length.toLocaleString("en-IN")} selected</strong>${spec.sum ? `<span>${taka(chosen.reduce((sum, x) => sum + spec.sum(x), 0))}</span>` : ""}${wholePage && chosen.length < list.length ? `<button type="button" class="po-add" data-every>Select all ${plural(list.length, spec.noun)}</button>` : ""}</div>
      <div>${[...spec.bulk(chosen), ["export", "Export CSV"]].sort((a, b) => (a[2] ? 1 : 0) - (b[2] ? 1 : 0)).map(([what, label, tone = ""]) => `<button type="button" class="po-drop ${tone}" data-bulk="${what}">${label}</button>`).join("")}<button type="button" class="po-cols" data-unpick aria-label="Clear selection" title="Clear selection">${icon("close")}</button></div>`;
  }
  const draw = () => { drawTools(); drawRows(); };
  function redrawFrom1() { view.page = 1; draw(); scroll.scrollTop = 0; }
  function clear() {
    Object.assign(view, { filters: {}, added: [], find: "" });
    search.value = "";
    redrawFrom1();
  }
  function reset(sort) { // a fresh start, as when another page opens
    closeTablePop();
    customize(false);
    Object.assign(view, { filters: {}, added: [], find: "", group: "", page: 1, layout: loadLayout() }, sort && { sort: { ...sort } });
    view.folded.clear();
    view.picked.clear();
    search.value = "";
    draw();
    scroll.scrollTo(0, 0);
  }
  function load() { // grey bars for a moment, while switching between pages
    const cols = shownColumns(), bar = (w) => `<i class="po-bone" style="width:${w}px"></i>`;
    scroll.setAttribute("aria-busy", "true");
    rows.innerHTML = Array.from({ length: Math.min(view.layout.size, 16) }, (_, i) => `<tr class="po-loading" aria-hidden="true"><td>${bar(16)}</td>${cols.map((name, at) => `<td>${bar(name === ACTION ? 64 : 64 + ((i * 23 + at * 17) % 40))}</td>`).join("")}</tr>`).join("");
    loadTimer = setTimeout(() => { drawRows(); rows.classList.add("po-ready"); }, 700);
  }

  /* Filters */
  function openFilter(name) {
    const c = byName.get(name), added = view.added.includes(name), foot = `<div class="tb-pop-foot"><button type="button" data-pop-clear>Clear</button>${added ? '<button type="button" data-pop-remove>Remove filter</button>' : ""}</div>`;
    let body;
    if (c.kind === "pick") {
      const counts = new Map();
      for (const x of spec.items()) counts.set(c.value(x), (counts.get(c.value(x)) ?? 0) + 1);
      const chosen = view.filters[name] ?? [];
      body = `<div class="tb-pop-list">${[...counts].sort((a, b) => compare(a[0], b[0])).map(([v, n]) => `<label><input type="checkbox" class="po-tick" value="${esc(String(v))}"${chosen.includes(v) ? " checked" : ""} /><span>${esc(String(v))}</span><small>${n}</small></label>`).join("")}</div>`;
    } else if (c.kind === "text") {
      body = `<div class="tb-pop-form"><label>Contains<input type="text" class="oe-box" autocomplete="off" value="${esc(view.filters[name] ?? "")}" /></label></div>`;
    } else {
      const f = view.filters[name] ?? {};
      body = `<div class="tb-pop-form">${[["from", c.kind === "date" ? "From" : "At least"], ["to", c.kind === "date" ? "To" : "At most"]].map(([end, label]) => `<label>${label}<input type="${c.kind}" class="oe-box" data-end="${end}" value="${f[end] ?? ""}" /></label>`).join("")}</div>`;
    }
    const el = openTablePop(filterButton(name), `Filter by ${name}`, body + foot);
    tablePop.name = name;
    const change = () => {
      if (c.kind === "pick") view.filters[name] = [...el.querySelectorAll("input:checked")].map((i) => i.value);
      else if (c.kind === "text") view.filters[name] = el.querySelector("input").value;
      else view.filters[name] = Object.fromEntries([...el.querySelectorAll("input")].map((i) => [i.dataset.end, i.value]));
      redrawFrom1();
    };
    el.addEventListener("input", change);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      delete view.filters[name];
      if ("popRemove" in b.dataset) view.added = view.added.filter((n) => n !== name);
      closeTablePop(true);
      redrawFrom1();
      (filterButton(name)() ?? find("[data-add-filter]"))?.focus({ preventScroll: true });
    });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") closeTablePop(true); });
  }

  /* Export: what the filters show, or the ticked rows, with the columns as they are on screen */
  const dataColumns = () => shownColumns().filter((n) => n !== ACTION).map((n) => byName.get(n));
  function exportCsv(list = visible()) {
    const cols = dataColumns(), name = `${spec.page()}.csv`;
    saveFile(name, csvText([cols.map((c) => c.name), ...list.map((x) => cols.map((c) => c.out(x)))]));
    showToast(`${plural(list.length, spec.noun)} exported`, name);
  }
  function printList(title) { // every page of the list, as filtered, sorted and grouped
    const cols = dataColumns(), list = visible(), text = document.createElement("i"), filters = Object.keys(view.filters).filter(isOn).map(chipText);
    const cell = (html) => { text.innerHTML = html; return `<td>${esc(text.textContent.trim())}</td>`; };
    const total = spec.sum && list.length ? `<tr class="pg-sum"><td colspan="${cols.length}">Total ${taka(list.reduce((sum, x) => sum + spec.sum(x), 0))}</td></tr>` : "";
    printSheet(title, [plural(list.length, spec.noun), ...filters, view.find.trim() && `Search: ${view.find.trim()}`].filter(Boolean).join(" · "), `<tr>${cols.map((c) => `<th>${c.name}</th>`).join("")}</tr>`, list.map((x) => `<tr>${cols.map((c) => cell(c.show(x))).join("")}</tr>`).join("") + total);
  }

  /* Customization panel. Nothing changes until Apply. */
  const pickLayout = ({ columns, widths }) => structuredClone({ columns, widths });
  function drawPanel() {
    const { columns } = draft, shown = columns.filter(([, on]) => on).map(([name]) => name), count = shown.length;
    const pinned = phoneTable.matches ? [shown[0]] : [shown[0], shown[count - 1]]; // a hidden column can't be the pinned one
    const toggle = (attr, on, label, off) => `<button type="button" class="switch" role="switch" ${attr} aria-checked="${on}" aria-label="${label}"${off ? " disabled" : ""}></button>`;
    panel.querySelector(".cz-body").innerHTML = `<h3>Columns</h3><p>Drag to reorder. ${phoneTable.matches ? "The first column is the pinned one." : "The first and last columns are the pinned ones."}</p>
      <ul>${columns.map(([name, on]) => `<li>${pinned.includes(name) ? `<span class="cz-pin" title="Pinned">${icon("cz-pin")}</span>` : ""}<button type="button" class="cz-grip" aria-label="Move ${name}${pinned.includes(name) ? " (pinned)" : ""}: use the up and down arrow keys">${icon("oe-grip")}</button><span>${name}</span>${toggle(`data-cz-column="${name}"`, on, `Show ${name}`, on && count === 1)}</li>`).join("")}</ul>`;
    panel.querySelector("[data-cz-apply]").disabled = JSON.stringify(draft) === JSON.stringify(pickLayout(view.layout));
  }
  function customize(on, focus) {
    if (on) {
      if (aiPanel.shown()) setAppAi(false);
      draft = pickLayout(view.layout);
      drawPanel();
      panel.querySelector(".cz-body").scrollTop = 0;
    }
    split.classList.toggle("cz-open", on);
    find("[data-columns]").setAttribute("aria-expanded", on);
    if (focus) find("[data-columns]").focus({ preventScroll: true });
  }
  sortable(panel, "li", ".cz-grip", (from, to) => {
    moveIn(draft.columns, from, to); // whichever column is first or last now is the pinned one
    drawPanel();
  });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"), { czColumn } = b?.dataset ?? {};
    if (!b) return;
    if ("czClose" in b.dataset) return customize(false, true);
    if ("czApply" in b.dataset) {
      Object.assign(view.layout, draft);
      keepLayout();
      customize(false, true);
      return draw();
    }
    if (czColumn) { const c = draft.columns.find(([name]) => name === czColumn); c[1] = !c[1]; }
    else if ("czReset" in b.dataset) draft = pickLayout(freshLayout());
    else return;
    drawPanel();
    (czColumn ? panel.querySelector(`[data-cz-column="${czColumn}"]`) : b).focus({ preventScroll: true });
  });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); customize(false, true); } });

  /* Resizing a column by its right edge, between its narrowest and widest. A column can bring its own min and max; without them its whole name still fits, and it gets at most 2.5 times as wide as it starts. */
  function limitsOf(name) {
    const c = byName.get(name), th = head.querySelector(`[data-size="${name}"]`).parentElement, text = document.createRange(), pad = getComputedStyle(th);
    text.selectNodeContents(th.querySelector("button").firstChild);
    const fits = Math.ceil(text.getBoundingClientRect().width + parseFloat(pad.paddingLeft) + parseFloat(pad.paddingRight)) + 18; // with the arrow of the sorting
    return [c.min ?? Math.max(64, fits), c.max ?? Math.max(240, Math.round(c.w[0] * 2.5))];
  }
  head.addEventListener("pointerdown", (e) => {
    const name = e.target.closest("[data-size]")?.dataset.size, cols = shownColumns(), at = cols.indexOf(name);
    if (!name || e.button) return;
    e.preventDefault();
    const cells = [...head.querySelectorAll("th")].slice(1), start = Object.fromEntries(cols.map((n, i) => [n, cells[i].offsetWidth])), room = scroll.clientWidth - head.querySelector("th").offsetWidth;
    const mirror = at === cols.length - 1; // the frozen last column grows to the left
    const [min, max] = limitsOf(name), low = Math.min(min, start[name]), high = Math.max(max, start[name]), handle = e.target.closest("[data-size]");
    const atLimit = (on) => { handle.classList.toggle("limit", on); document.documentElement.classList.toggle("tb-limit", on); };
    let moved = false;
    table.classList.add("tb-sizing");
    document.documentElement.classList.add("tb-drag");
    const move = (ev) => {
      const by = (ev.clientX - e.clientX) * (mirror ? -1 : 1);
      if (!moved && Math.abs(by) < 3) return;
      moved = true;
      const wish = start[name] + by;
      atLimit(wish <= low || wish >= high);
      const widths = { ...start, [name]: Math.max(low, Math.min(high, wish)) }, short = room - Object.values(widths).reduce((a, b) => a + b, 0);
      const near = [cols[at + 1], ...cols.slice(0, at).reverse()].find((n) => n && n !== ACTION);
      if (short > 0 && near) widths[near] += short; // no gap: the next column takes the room
      Object.assign(view.layout.widths, widths);
      drawWidths();
    };
    const end = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      table.classList.remove("tb-sizing");
      document.documentElement.classList.remove("tb-drag");
      atLimit(false);
      if (moved) keepLayout();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  });
  head.addEventListener("dblclick", (e) => {
    const name = e.target.closest("[data-size]")?.dataset.size;
    if (!name) return;
    delete view.layout.widths[name];
    keepLayout();
    drawWidths();
  });

  /* Clicks and changes */
  const sureDelete = (list, run) => { // asks before one or many rows go
    const [x] = list, names = list.map((y) => spec.nameOf?.(y) ?? spec.idOf(y));
    if (list.length === 1) return askDelete(spec.nameOf ? `“${names[0]}”` : names[0], spec.noteOf?.(x) ?? spec.idOf(x), run);
    askDelete(plural(list.length, spec.noun), names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : andList(names), run);
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"), row = e.target.closest("tr[data-id]"), d = b?.dataset ?? {}, byKey = e.detail === 0;
    if (e.target.matches(".po-tick")) { shift = e.shiftKey; return; }
    if (d.filter) return tablePop?.name === d.filter ? closeTablePop(true) : openFilter(d.filter);
    if ("addFilter" in d) return popMenu(b, "Add filter", spec.columns.filter((c) => !spec.filters.includes(c.name) && !view.added.includes(c.name)).map((c) => [c.name, c.name]), (name) => { view.added.push(name); drawTools(); openFilter(name); }, byKey);
    if ("clear" in d) return clear();
    if ("group" in d) return popMenu(b, "Group by", ["", ...spec.groups].map((name) => [name || "none", name || "No grouping", name === view.group ? "now" : ""]), (name) => { view.group = name === "none" ? "" : name; view.folded.clear(); redrawFrom1(); }, byKey);
    if ("sizes" in d) return popMenu(b, "Rows per page", PAGE_SIZES.map((n) => [n, n, n === view.layout.size ? "now" : ""]), (n) => { view.layout.size = +n; keepLayout(); view.page = 1; drawRows(); scroll.scrollTop = 0; b.focus({ preventScroll: true, focusVisible: false }); }, byKey, "tb-sizes");
    if ("columns" in d) return customize(!split.classList.contains("cz-open"));
    if (d.fold) { if (!view.folded.delete(d.fold)) view.folded.add(d.fold); drawRows(); return [...rows.querySelectorAll("[data-fold]")].find((x) => x.dataset.fold === d.fold)?.focus({ preventScroll: true }); }
    if (d.turn) { view.page += +d.turn; drawRows(); scroll.scrollTop = 0; return; }
    if (d.sort) {
      const c = byName.get(d.sort);
      view.sort = { by: d.sort, up: d.sort === view.sort.by ? !view.sort.up : c.kind !== "date" && c.kind !== "number" && c !== spec.columns[0] }; // names start A to Z, dates and numbers highest first
      view.page = 1;
      drawRows();
      return head.querySelector(`[data-sort="${d.sort}"]`).focus({ preventScroll: true });
    }
    if ("every" in d) { for (const x of visible()) view.picked.add(spec.idOf(x)); return drawRows(); }
    if ("unpick" in d) { view.picked.clear(); return drawRows(); }
    if (d.bulk) {
      const chosen = visible().filter((x) => view.picked.has(spec.idOf(x)));
      if (d.bulk === "export") return exportCsv(chosen);
      const run = () => { view.picked.clear(); spec.actAll(chosen, d.bulk); };
      return d.bulk === "delete" ? sureDelete(chosen, run) : run();
    }
    if (!row || e.target.closest("td:first-child")) return;
    const x = spec.items().find((y) => spec.idOf(y) === row.dataset.id);
    if (!x) return;
    if (b?.matches(".po-dots")) popMenu(b, `Actions for ${row.dataset.id}`, spec.more(x), (what) => {
      b.focus({ preventScroll: true, focusVisible: false }); // where a pop-up goes back to
      const run = () => spec.act(x, what, row);
      if (what === "delete") sureDelete([x], run); else run();
    }, byKey);
    else if (b && spec.press) spec.press(x, row);
    else spec.open(x);
  });
  root.addEventListener("change", (e) => {
    if (!e.target.matches("table .po-tick")) return;
    const row = e.target.closest("[data-id]"), onPage = [...rows.querySelectorAll("[data-id]")].map((r) => r.dataset.id), on = e.target.checked;
    let ids = row ? [row.dataset.id] : onPage;
    if (row && shift && onPage.includes(lastTicked)) { // with Shift: every row from the last ticked one
      const [a, z] = [onPage.indexOf(lastTicked), onPage.indexOf(row.dataset.id)].sort((m, n) => m - n);
      ids = onPage.slice(a, z + 1);
    }
    lastTicked = row?.dataset.id ?? null;
    for (const id of ids) if (on) view.picked.add(id); else view.picked.delete(id);
    drawRows();
    (row ? rows.querySelector(`[data-id="${row.dataset.id}"] .po-tick`) : head.querySelector(".po-tick")).focus({ preventScroll: true });
  });
  search.addEventListener("input", () => { view.find = search.value; redrawFrom1(); });
  rows.addEventListener("pointerover", (e) => { // the full text of a cell that is cut off
    const cell = e.target.closest("td, th");
    if (cell && !cell.matches(".c-action")) { if (cell.scrollWidth > cell.clientWidth) cell.title = cell.textContent; else cell.removeAttribute("title"); }
  });
  scroll.addEventListener("scroll", markEdges, { passive: true });
  let roomWas = 0;
  new ResizeObserver(() => { if (scroll.clientWidth === roomWas) return markEdges(); roomWas = scroll.clientWidth; drawWidths(); }).observe(scroll);
  for (const size of [tightTable, phoneTable]) size.addEventListener("change", drawWidths);

  view.layout = loadLayout();
  const api = {
    root, scroll, rows, draw, reset, load, exportCsv, customize, spec, view,
    print: printList,
  };
  tables.push(api);
  draw();
  return api;
}
