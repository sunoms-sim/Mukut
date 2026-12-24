// Draws Scheduled tasks and Prompt library: the list (#ai/scheduled), a record (#ai/scheduled/task-0008) and the form for a new one (#ai/scheduled/new).
const PAGE_ROWS = 10;
const aiLists = {}; // page -> { draw, reset }
const recordPath = (key, x) => `${key}/${x.id.toLowerCase()}`;

/* ---------- List ---------- */
function makeAiList(key) {
  const page = AI_PAGES[key], root = $(`ai-${key}`), one = (part) => root.querySelector(`[data-part="${part}"]`), cols = page.columns.length + 2;
  const view = { filters: {}, find: "", group: "", sort: 0, up: key === "prompts", page: 1, picked: new Set() };
  root.innerHTML = `<div class="po-bar"><div data-part="filters"></div><div class="po-tools"><div data-part="group"></div>
      <label class="po-find"><input type="search" autocomplete="off" aria-label="Search ${page.noun}s" placeholder="Search" />${icon("search-line")}</label><button type="button" class="po-cols" aria-label="Columns">${icon("columns")}</button></div></div>
    <div class="od-split"><div class="po-box"><div class="po-scroll" data-part="scroll"><table class="al-${key}"><colgroup>${"<col />".repeat(cols)}</colgroup><thead data-part="head"></thead><tbody data-part="rows"></tbody></table></div>
      <div class="po-foot"><span data-part="count" role="status"></span><span class="po-rows-per">Rows per page<label>${PAGE_ROWS}${icon("select-chevron-12")}<select aria-label="Rows per page"><option>${PAGE_ROWS}</option><option disabled>20</option><option disabled>50</option></select></label></span>
        <span class="po-pages"><span data-part="of"></span><button type="button" data-turn="-1" aria-label="Previous page">${icon("page-prev-off")}</button><button type="button" data-turn="1" aria-label="Next page">${icon("page-next")}</button></span></div></div></div>`;
  const search = root.querySelector(".po-find input"), narrowed = () => Boolean(view.find || Object.values(view.filters).some(Boolean));
  const compare = (a, b) => (typeof a === "string" ? a.localeCompare(b) : a - b);
  const visible = () => {
    const find = view.find.trim().toLowerCase(), value = page.columns[view.sort][1], group = page.groups[view.group];
    const list = page.items.filter((x) => Object.entries(view.filters).every(([name, v]) => !v || page.filters[name](x) === v) && (!find || `${x.id} ${x.name} ${x.about} ${x.agent ?? x.group} ${x.by}`.toLowerCase().includes(find)));
    list.sort((a, b) => compare(value(a), value(b)) * (view.up ? 1 : -1));
    return group ? list.sort((a, b) => compare(group(a), group(b))) : list;
  };
  function drawTools() {
    one("filters").innerHTML = Object.entries(page.filters).map(([name, value]) => menu(name, [...new Set(page.items.map(value))].sort(), view.filters[name], `data-filter-by="${name}"`, `Any ${name.toLowerCase()}`)).join("")
      + `<button type="button" class="po-add">${icon("add-filter")}Add filter</button>${narrowed() ? '<button type="button" class="po-add" data-clear>Clear</button>' : ""}`;
    one("group").innerHTML = menu("Group by", Object.keys(page.groups), view.group, "data-group-by", "No grouping");
  }
  function drawRows() {
    const list = visible(), pages = Math.max(1, Math.ceil(list.length / PAGE_ROWS)), group = page.groups[view.group], picked = list.filter((x) => view.picked.has(x.id)).length;
    view.page = Math.max(1, Math.min(view.page, pages));
    const shown = list.slice((view.page - 1) * PAGE_ROWS, view.page * PAGE_ROWS);
    one("head").innerHTML = `<tr><th scope="col">${tick(list.length && picked === list.length, `Select all ${page.noun}s`, "data-all")}</th>${page.columns.map(([name], i) => `<th scope="col"${i === view.sort ? ` aria-sort="${view.up ? "ascending" : "descending"}"` : ""}><button type="button" data-sort="${i}">${name}${i === view.sort ? icon("sort-down") : ""}</button></th>`).join("")}<th scope="col">Action</th></tr>`;
    one("head").querySelector(".po-tick").indeterminate = picked > 0 && picked < list.length;
    let last = null;
    one("rows").innerHTML = shown.map((x) => {
      const name = group?.(x), band = group && name !== last ? `<tr class="po-band"><th scope="colgroup" colspan="${cols}">${esc(name)} <small>${list.filter((y) => group(y) === name).length}</small></th></tr>` : "";
      last = name;
      return `${band}<tr data-id="${x.id}"${view.picked.has(x.id) ? ' class="po-picked"' : ""}><td>${tick(view.picked.has(x.id), `Select ${x.id}`, "data-pick")}</td><th scope="row">${x.id}</th>${page.columns.slice(1).map(([, , show]) => `<td>${show(x)}</td>`).join("")}<td><span class="po-do"><button type="button" class="po-view" aria-label="${page.button} ${esc(x.name)}">${page.button}</button><button type="button" class="po-dots" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for ${esc(x.name)}">${icon("more-vertical")}</button></span></td></tr>`;
    }).join("") || `<tr class="po-none"><td colspan="${cols}">${narrowed() ? `No ${page.noun}s match these filters.` : `No ${page.noun}s yet. Click ${page.action} to add one.`}</td></tr>`;
    one("count").textContent = `Showing ${shown.length} of ${list.length} ${page.noun}${list.length === 1 ? "" : "s"}${picked ? ` · ${picked} selected` : ""}`;
    one("of").textContent = `Page ${view.page} of ${pages}`;
    for (const [step, open, img] of [[-1, view.page > 1, "page-prev-off"], [1, view.page < pages, `page-next${view.page < pages ? "" : "-off"}`]]) {
      const b = root.querySelector(`[data-turn="${step}"]`);
      b.disabled = !open;
      b.classList.toggle("turn-on", open && step < 0);
      b.querySelector("img").src = `assets/${img}.svg`;
    }
  }
  const draw = () => { drawTools(); drawRows(); };
  const reset = (newest) => { // newest: also sort so that a record just made comes first
    Object.assign(view, { filters: {}, find: "", group: "", page: 1 }, newest && { sort: 0, up: false });
    search.value = "";
    draw();
    one("scroll").scrollTo(0, 0);
  };
  root.addEventListener("change", (e) => {
    const { filterBy } = e.target.dataset, row = e.target.closest("[data-id]");
    if (e.target.matches(".po-tick")) {
      for (const id of row ? [row.dataset.id] : visible().map((x) => x.id)) if (e.target.checked) view.picked.add(id); else view.picked.delete(id);
      drawRows();
      return (row ? one("rows").querySelector(`[data-id="${row.dataset.id}"] .po-tick`) : one("head").querySelector(".po-tick")).focus({ preventScroll: true });
    }
    if (filterBy) view.filters[filterBy] = e.target.value; else if ("groupBy" in e.target.dataset) view.group = e.target.value; else return;
    view.page = 1;
    draw();
    root.querySelector(filterBy ? `[data-filter-by="${filterBy}"]` : "[data-group-by]").focus({ preventScroll: true });
  });
  search.addEventListener("input", () => { view.find = search.value; view.page = 1; draw(); });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"), row = e.target.closest("[data-id]"), { sort, turn } = b?.dataset ?? {};
    if (b && "clear" in b.dataset) return reset();
    if (turn) { view.page += +turn; drawRows(); one("scroll").scrollTop = 0; return; }
    if (sort) {
      view.up = +sort === view.sort ? !view.up : Boolean(page.columns[sort][3]);
      view.sort = +sort;
      drawRows();
      return one("head").querySelector(`[data-sort="${sort}"]`).focus({ preventScroll: true });
    }
    if (!row || e.target.closest("td:first-child")) return;
    const x = page.items.find((y) => y.id === row.dataset.id);
    if (b?.matches(".po-dots")) popMenu(b, x.name, page.more(x), (what) => recordAction(key, x, what), e.detail === 0);
    else if (b && key === "prompts") recordAction(key, x, "use");
    else recordAction(key, x, "open");
  });
  aiLists[key] = { draw, reset };
  draw();
}
for (const key of Object.keys(AI_PAGES)) makeAiList(key);

/* ---------- What the buttons do ---------- */
function recordAction(key, x, what) {
  const { items, noun } = AI_PAGES[key];
  if (what === "open" || what === "edit") {
    goTo("SIM AI", recordPath(key, x));
    if (what === "edit") editRecord(true);
  } else if (what === "use") {
    x.used += 1;
    aiLists[key].draw();
    goTo("SIM AI");
    setPrompt(x.about);
  } else if (what === "pause") {
    x.on = !x.on;
    refreshRecord(key);
    showToast(x.on ? "Task resumed" : "Task paused", x.on ? `${x.name} · next run ${whenText(nextRun(x))}` : x.name, ["Undo", () => { x.on = !x.on; refreshRecord(key); }]);
  } else if (what === "run") {
    if (x.broken || !x.runs) x.answer = [`${x.results.at(-1)}.`]; // the old text said it had not finished, or not run
    x.runs += 1;
    x.broken = false;
    (x.byHand ??= []).unshift({ at: new Date(), result: x.results.at(-1), ok: true });
    refreshRecord(key);
    showToast("Task finished", `${x.name} · ${x.results.at(-1)}`, ["View result", () => { goTo("SIM AI", recordPath(key, x)); showRecordTab(1); }]);
  } else if (what === "delete") {
    const at = items.indexOf(x);
    items.splice(at, 1);
    aiLists[key].draw();
    if (record?.item === x) goTo("SIM AI", key);
    showToast(`${noun[0].toUpperCase()}${noun.slice(1)} deleted`, x.name, ["Undo", () => { items.splice(at, 0, x); aiLists[key].draw(); }]);
  }
}
function refreshRecord(key) {
  aiLists[key].draw();
  if (record && !record.draft) drawRecord();
}

/* ---------- One record: details or form ---------- */
let record = null; // { key, item, draft, tab }: item is null for a new one; draft is there while the form shows
$("ai-record").innerHTML = `<div class="od-tools" id="ar-tools"></div>
  <div class="od-split"><div class="od-card" id="ar-card"><div class="od-bar"><h2>General Information</h2>${foldButton("General Information")}</div><div class="od-info" id="ar-info"></div>
    <div class="oe-tabs"><div class="od-tabs" id="ar-tabs" role="tablist" aria-label="Sections"></div></div><div id="ar-panel" role="tabpanel"></div></div></div>`;

const field = ([key, label, kind, extra]) => {
  const value = record.draft[key] ?? "", must = key === "name" ? " <i>*</i>" : "";
  if (kind === "area") return editBox(label, `<textarea class="oe-box" data-ar="${key}" rows="3" aria-label="${label}" placeholder="${extra}">${esc(value)}</textarea>`, "ar-wide");
  if (kind === "select") return editBox(label, `<label class="oe-box${value ? "" : " oe-empty"}"><span>${esc(value || `Select ${label.toLowerCase()}`)}</span>${icon("oe-chevron")}<select data-ar="${key}" aria-label="${label}">${value ? "" : `<option value="">Select ${label.toLowerCase()}</option>`}${extra.map((c) => `<option${c === value ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`);
  return editBox(label + must, `<input class="oe-box" type="${kind}" data-ar="${key}" value="${esc(value)}" maxlength="80" autocomplete="off" aria-label="${label}"${extra ? ` placeholder="${extra}"` : ""} />`);
};
const formRows = (rows) => rows.map((cells) => `<div class="oe-row">${cells.map(field).join("")}</div>`).join("");
const pairRows = (rows) => fieldRows(rows.map((cells) => cells.map((cell) => [cell])));

const RECORD_PANELS = {
  "Run history": (t) => (t.runs ? `<div class="od-pad">${orderTable({ title: "Run history", kind: "runs", sorted: "Date", filters: ["Status", "Date"], heads: ["Run", "Result", "Date", "Time", "Started by", "Status", "Took"],
    rows: runsOf(t).map((r, i) => [`RUN-${String(t.runs - i).padStart(2, "0")}`, r.result, dayOf(r.at), timeOf(r.at), t.byHand?.includes(r) ? ME : "Schedule", [r.ok ? "Completed" : "Failed", RUN_DOT[r.ok ? "Completed" : "Failed"]], `${(2.1 + ((t.runs - i) * 7 % 19) / 10).toFixed(1)} s`]) })}</div>` : '<p class="od-empty">This task has not run yet.</p>'),
  "Last result": (t) => (t.runs ? `<div class="od-pad"><article class="ar-answer"><div class="ai-head"><i>${icon("ai-avatar")}</i>SIM AI<span>${esc(t.agent)} · ${whenText(runsOf(t)[0].at)}</span></div>${t.answer.map((line) => `<p>${esc(line)}</p>`).join("")}<button type="button" class="od-convert" data-ask>Continue in a chat</button></article></div>` : '<p class="od-empty">There is no result yet. Click Run now to get the first one.</p>'),
  Notifications: (t) => `<div class="od-pad">${record.draft ? formRows([[["deliver", "Where to send it", "select", DELIVERY], ["onFail", "If a run fails", "select", ON_FAIL]]]) : pairRows([[["Where to send it", t.deliver], ["Send the answer to", t.people]], [["If a run fails", t.onFail]]])}</div>`,
  "Start from a prompt": () => `<div class="od-scroll"><table class="od-items ar-prompts"><thead><tr><th scope="col">Title</th><th scope="col">Group</th><th scope="col">Prompt</th><th scope="col">Action</th></tr></thead>
    <tbody>${prompts.slice(0, 8).map((p) => `<tr><td>${esc(p.name)}</td><td>${p.group}</td><td title="${esc(p.about)}">${esc(p.about)}</td><td><button type="button" class="po-view" data-take="${p.id}" aria-label="Use ${esc(p.name)}">Use</button></td></tr>`).join("")}</tbody></table></div>`,
};
const recordTabs = () => AI_PAGES[record.key][record.draft ? "formTabs" : "tabs"];
function showRecordTab(at) {
  const names = recordTabs();
  record.tab = Math.min(at, Math.max(0, names.length - 1));
  $("ar-tabs").parentElement.hidden = $("ar-panel").hidden = !names.length;
  $("ar-tabs").innerHTML = names.map((name, i) => `<button type="button" role="tab" aria-controls="ar-panel" aria-selected="${i === record.tab}" tabindex="${i === record.tab ? 0 : -1}">${name}</button>`).join("");
  $("ar-panel").setAttribute("aria-label", names[record.tab] ?? "");
  $("ar-panel").innerHTML = names.length ? RECORD_PANELS[names[record.tab]](record.draft ?? record.item) : "";
}
function drawRecord() {
  const page = AI_PAGES[record.key], { item: x, draft } = record;
  $("ar-actions").innerHTML = (x ? page.actions(x) : [["create", page.save, true], ...(record.key === "scheduled" ? [["draft", 'Save<span class="en-long"> as Draft</span>']] : [])]).map(([act, label, main]) => `<button type="button" class="${main ? "set-apply" : "od-convert"}" data-act="${act}">${label}</button>`).join("")
    + `<button type="button" class="set-close" data-act="close" aria-label="Close">${icon("close-red")}</button>`;
  $("ar-tools").hidden = !x;
  if (x) $("ar-tools").innerHTML = draft ? '<button type="button" class="od-convert oe-save" data-act="save">Save</button><button type="button" class="od-convert oe-drop" data-act="discard">Discard</button>'
    : `<button type="button" data-act="edit">${icon("od-edit")}Edit</button><button type="button" data-act="more" aria-haspopup="menu" aria-expanded="false">${icon("more-vertical")}More</button><span class="ar-gap"></span>${page.badges(x)}`;
  $("ar-info").innerHTML = draft ? `<div class="ar-form">${formRows(page.form)}</div>` : `<div class="od-vendor"><span>${page.lead}</span><p><b>${esc(x.name[0].toUpperCase())}</b><strong>${esc(x.name)}</strong></p></div><div class="od-rest"><div>${pairRows(page.facts(x))}</div></div>`;
  showRecordTab(record.tab);
}
function editRecord(on) {
  record.draft = on ? { ...record.item } : null;
  record.tab = 0;
  drawRecord();
  $("ar-card").scrollTo(0, 0);
  if (on) $("ar-info").querySelector("input").focus({ preventScroll: true });
}
// A new record with a name joins the top of the list; without one there is nothing to keep, but the demo carries on the same way.
function createRecord(draftOnly) {
  const { key, draft } = record, page = AI_PAGES[key], name = draft.name.trim();
  let made = null;
  if (name && !draftOnly) {
    const [head, number] = [page.items[0]?.id.split("-")[0] ?? (key === "scheduled" ? "TASK" : "PRM"), Math.max(0, ...page.items.map((x) => +x.id.split("-")[1])) + 1];
    made = { ...draft, id: `${head}-${String(number).padStart(key === "scheduled" ? 4 : 3, "0")}`, name, about: draft.about.trim() || "—", ...(key === "scheduled" ? { agent: draft.agent || AGENTS[0], repeat: draft.repeat || REPEATS[0], time: draft.time || "09:00", people: draft.people.trim() || ME } : { group: draft.group || PROMPT_GROUPS[0] }) };
    page.items.unshift(made);
  }
  history.replaceState(null, "", `#ai/${key}`); // Back shouldn't return to the finished form
  syncView();
  aiLists[key].reset(Boolean(made));
  const [title, text] = draftOnly ? ["Saved as draft", () => "You can finish this task later."] : page.saved;
  showToast(title, text(made ?? { name: "" }), made ? ["View", () => goTo("SIM AI", recordPath(key, made))] : undefined);
}
function saveRecord() {
  const { item, draft, key } = record, name = draft.name.trim();
  Object.assign(item, draft, { name: name || item.name, about: draft.about.trim() || item.about });
  aiLists[key].draw();
  editRecord(false);
}

function onRecordAction(e) {
  const b = e.target.closest("[data-act]"), act = b?.dataset.act;
  if (!act) return;
  const { key, item } = record;
  if (act === "close") goTo("SIM AI", key);
  else if (act === "create" || act === "draft") createRecord(act === "draft");
  else if (act === "edit" || act === "discard") editRecord(act === "edit");
  else if (act === "save") saveRecord();
  else if (act === "more") popMenu(b, item.name, AI_PAGES[key].more(item).filter(([what]) => !["open", "edit"].includes(what)), (what) => recordAction(key, item, what), e.detail === 0);
  else recordAction(key, item, act);
}
$("ar-actions").addEventListener("click", onRecordAction);
$("ar-tools").addEventListener("click", onRecordAction);
$("ar-back").addEventListener("click", () => goTo("SIM AI", record.key));
$("ar-card").addEventListener("click", (e) => {
  const tab = e.target.closest("#ar-tabs [role=tab]"), bar = e.target.closest(".od-bar"), b = e.target.closest("button");
  if (tab) return showRecordTab([...$("ar-tabs").children].indexOf(tab));
  if (b?.dataset.take) { // a prompt fills in the form
    const p = prompts.find((x) => x.id === b.dataset.take);
    Object.assign(record.draft, { name: p.name, about: p.about, agent: `${p.group} agent` });
    drawRecord();
    $("ar-card").scrollTo({ top: 0, behavior: "smooth" });
    return $("ar-info").querySelector("input").focus({ preventScroll: true });
  }
  if (b && "ask" in b.dataset) { const { about } = record.item; goTo("SIM AI"); return setPrompt(about); }
  if (b?.closest(".od-runs") && b.matches(".po-view")) return showRecordTab(1);
  if (!bar || (b && !b.matches(".od-fold"))) return;
  const fold = bar.querySelector(".od-fold");
  foldOrderBox(fold, fold.getAttribute("aria-expanded") !== "true");
});
$("ar-tabs").addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], count = recordTabs().length;
  if (!step) return;
  showRecordTab((record.tab + step + count) % count);
  $("ar-tabs").children[record.tab].focus();
});
$("ar-card").addEventListener("input", (e) => { if (e.target.dataset.ar) record.draft[e.target.dataset.ar] = e.target.value; });
$("ar-card").addEventListener("change", (e) => {
  if (e.target.matches("select[data-ar]")) { // the box shows the choice
    const box = e.target.closest(".oe-box");
    box.querySelector("span").textContent = e.target.value || e.target.options[0].text;
    box.classList.toggle("oe-empty", !e.target.value);
  } else if (e.target.matches(".po-tick")) {
    const [all, ...ticks] = e.target.closest("table").querySelectorAll(".po-tick");
    if (e.target === all) ticks.forEach((t) => { t.checked = all.checked; });
    const on = ticks.filter((t) => t.checked).length;
    all.checked = on === ticks.length;
    all.indeterminate = on > 0 && on < ticks.length;
  }
});

/* ---------- Which one is open ---------- */
// Called by openChat whenever the address changes. key: "scheduled", "prompts" or null; detail: a record's id, "new" or nothing.
let recordAt = "";
function openAiPage(key, detail) {
  const page = AI_PAGES[key], item = page?.items.find((x) => x.id.toLowerCase() === detail) ?? null, open = Boolean(item || (page && detail === "new"));
  for (const k of Object.keys(AI_PAGES)) $(`ai-${k}`).hidden = k !== key || open;
  $("ai-record").hidden = $("ar-crumb").hidden = $("ar-actions").hidden = !open;
  if (page) document.body.classList.add("view-apps"); // laid out like the pages in Apps
  document.body.classList.toggle("in-record", open);
  if (!open) { record = null; recordAt = ""; return; }
  $("page-primary").hidden = true;
  $("ar-back").textContent = page.title;
  $("page-title").textContent = item ? item.id : "Entry";
  document.title = `${$("page-title").textContent} · Mukut`;
  if (recordAt === `${key}/${detail}`) return;
  recordAt = `${key}/${detail}`;
  record = { key, item, draft: item ? null : page.start(), tab: 0 };
  foldOrderBox($("ar-card").querySelector(".od-fold"), true);
  drawRecord();
  $("ar-card").scrollTo(0, 0);
}
{ const [page, sub, detail] = location.hash.split("/"); openAiPage(page === "#ai" && AI_PAGES[sub] ? sub : null, detail); }
