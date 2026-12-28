// The list and the calendar that open under a form field, instead of the browser's own.
// The field keeps its real <select> or <input type="date"> inside the box, so forms still listen to its input and change events.
// An option can say more: data-note is a second line, data-end is on the right. On the select, data-search always shows the search box
// and data-avatar puts the first letter in front. data-add="vendor" puts "Add new vendor" under the search box:
// the field then gets an "fp-add" event with what was typed.
(() => {
  const BOXES = ".oe-box, .pl-filter", FIELDS = "select, input[type=date]", WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString("en-GB", { month: "long" }));
  let open = null; // { el, box, field }

  const fieldIn = (box) => { const f = box?.querySelector(FIELDS); return f && !f.disabled ? f : null; };
  function close(focus) {
    if (!open) return;
    const { el, box, field } = open;
    open = null;
    el.remove();
    box.classList.remove("fp-on");
    if (focus) field.focus({ preventScroll: true });
  }
  function choose(value) {
    const { field } = open, same = field.value === value;
    close(true);
    if (same) return;
    field.value = value;
    for (const type of ["input", "change"]) field.dispatchEvent(new Event(type, { bubbles: true }));
  }
  function place() { // under the box, or above it when there is more room there
    const { el, box } = open, r = box.getBoundingClientRect(), calendar = el.classList.contains("fp-days"), gap = 4, edge = 8;
    if (!calendar) el.style.width = `${Math.min(Math.max(r.width, 220), innerWidth - 2 * edge)}px`;
    el.style.maxHeight = "";
    const below = innerHeight - r.bottom - gap - edge, above = r.top - gap - edge, up = el.offsetHeight > below && above > below;
    el.style.maxHeight = `${Math.max(120, up ? above : below)}px`;
    el.style.left = `${Math.max(edge, Math.min(r.left, innerWidth - edge - el.offsetWidth))}px`;
    el.style.top = `${up ? r.top - gap - el.offsetHeight : r.bottom + gap}px`;
  }
  function show(box) {
    const field = fieldIn(box), again = open?.box === box;
    close();
    if (!field || again) return;
    const el = document.createElement("div");
    el.className = "fp";
    open = { el, box, field };
    box.classList.add("fp-on");
    (box.closest("dialog") ?? document.body).append(el); // a dialog covers everything outside it
    el.addEventListener("keydown", (e) => { // the page's own shortcuts wait
      e.stopPropagation();
      if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); close(true); }
    });
    (field.matches("select") ? fillList : fillCalendar)(el, field);
  }

  /* ---------- List ---------- */
  function fillList(el, field) {
    const options = [...field.options], none = options.find((o) => !o.value && /^(Select|Choose)\b/.test(o.text)), choices = options.filter((o) => o !== none);
    const searching = "search" in field.dataset || choices.length > 12, avatar = "avatar" in field.dataset, { add } = field.dataset;
    el.innerHTML = `${searching ? `<label class="fp-find">${icon("search-line")}<input type="text" autocomplete="off" spellcheck="false" placeholder="Search" role="combobox" aria-expanded="true" aria-controls="fp-list" aria-label="Search" /></label>` : ""}
      ${add ? `<div class="fp-new"><button type="button" id="fp-new" tabindex="-1">${icon("add-filter")}Add new ${esc(add)}</button></div>` : ""}
      <div class="fp-list" id="fp-list" role="listbox" tabindex="${searching ? -1 : 0}" aria-label="${esc(field.getAttribute("aria-label") ?? "Choices")}"></div>
      ${none && field.value ? '<div class="fp-foot"><button type="button" data-fp-clear>Clear</button></div>' : ""}`;
    const fresh = el.querySelector("#fp-new"), list = el.querySelector(".fp-list"), find = el.querySelector("input"), keys = find ?? list;
    let shown = [], at = 0;
    const mark = (i, scroll = true) => {
      at = i; // -1: Add new
      fresh?.classList.toggle("at", at < 0);
      [...list.querySelectorAll("[role=option]")].forEach((row, n) => row.classList.toggle("at", n === at));
      const row = el.querySelector(".at");
      if (row) keys.setAttribute("aria-activedescendant", row.id); else keys.removeAttribute("aria-activedescendant");
      if (scroll) row?.scrollIntoView({ block: "nearest" });
    };
    const draw = () => {
      const text = find?.value.trim().toLowerCase() ?? "";
      shown = choices.filter((o) => `${o.text} ${o.dataset.note ?? ""}`.toLowerCase().includes(text));
      list.innerHTML = shown.map((o, i) => `<div role="option" id="fp-${i}" data-at="${i}" aria-selected="${o.selected}"${o.disabled ? ' aria-disabled="true"' : ""}>${avatar ? `<b>${esc(o.text[0])}</b>` : ""}<span>${esc(o.text)}${o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ""}</span>${o.dataset.end ? `<em>${esc(o.dataset.end)}</em>` : ""}${o.selected ? icon("me-check") : "<i></i>"}</div>`).join("")
        || `<p>No match for “${esc(find.value.trim())}”</p>`;
      mark(fresh && !shown.length ? -1 : text ? 0 : Math.max(0, shown.findIndex((o) => o.selected)));
    };
    const step = (by) => { // over the ones that can't be chosen
      for (let i = at + by; i >= 0 && i < shown.length; i += by) if (!shown[i].disabled) return mark(i);
      if (fresh && by < 0) mark(-1);
    };
    const addNew = () => {
      const typed = find?.value.trim() ?? "";
      close();
      field.dispatchEvent(new CustomEvent("fp-add", { bubbles: true, detail: typed }));
    };
    const pick = (i) => { if (i < 0 && fresh) addNew(); else if (shown[i] && !shown[i].disabled) choose(shown[i].value); };
    draw();
    place();
    list.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
    if (!find || matchMedia("(hover: hover)").matches) keys.focus({ preventScroll: true }); // no keyboard over the list on a phone
    find?.addEventListener("input", () => { draw(); place(); });
    fresh?.addEventListener("pointermove", () => { if (at >= 0) mark(-1, false); });
    list.addEventListener("pointermove", (e) => { const row = e.target.closest("[data-at]"); if (row && +row.dataset.at !== at) mark(+row.dataset.at, false); });
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-fp-clear]")) return choose("");
      if (e.target.closest("#fp-new")) return addNew();
      const row = e.target.closest("[data-at]");
      if (row) pick(+row.dataset.at);
    });
    el.addEventListener("keydown", (e) => {
      if (e.target.closest("[data-fp-clear]")) return;
      const moves = { ArrowDown: () => step(1), ArrowUp: () => step(-1), Enter: () => pick(at), ...(find ? {} : { " ": () => pick(at), Home: () => { at = -1; step(1); }, End: () => { at = shown.length; step(-1); } }) };
      if (moves[e.key]) { e.preventDefault(); moves[e.key](); }
      else if (!find && e.key.length === 1) { // jumps to the next one that starts with that letter
        const next = [...shown.keys()].map((i) => (at + 1 + i) % shown.length).find((i) => !shown[i].disabled && shown[i].text.toLowerCase().startsWith(e.key.toLowerCase()));
        if (next !== undefined) mark(next);
      }
    });
  }

  /* ---------- Calendar. Weeks start on Sunday, as the working week does here. ---------- */
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dateOf = (text) => { const [y, m, d] = text.split("-").map(Number); return new Date(y, m - 1, d); };
  function fillCalendar(el, field) {
    const today = iso(new Date()), allowed = (day) => (!field.min || day >= field.min) && (!field.max || day <= field.max);
    let on = dateOf(field.value || (field.max && today > field.max ? field.max : field.min && today < field.min ? field.min : today)), months = false; // on: the day the keyboard is at
    el.classList.add("fp-days");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", field.getAttribute("aria-label") ?? "Choose a date");
    const draw = (focus) => {
      const y = on.getFullYear(), m = on.getMonth(), start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
      const turn = (by, label) => `<button type="button" class="fp-turn" data-by="${by}" aria-label="${label}">${icon("page-next")}</button>`;
      const cells = months
        ? MONTH_NAMES.map((name, i) => `<button type="button" data-month="${i}"${field.value && field.value.startsWith(iso(new Date(y, i, 1)).slice(0, 7)) ? ' aria-pressed="true"' : ""}${allowed(iso(new Date(y, i, 1))) || allowed(iso(new Date(y, i + 1, 0))) ? "" : " disabled"} tabindex="${i === m ? 0 : -1}">${name.slice(0, 3)}</button>`).join("")
        : Array.from({ length: 42 }, (_, i) => {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), day = iso(d);
          return `<button type="button" data-day="${day}" class="${d.getMonth() === m ? "" : "out"}" aria-label="${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}"${day === field.value ? ' aria-pressed="true"' : ""}${day === today ? ' aria-current="date"' : ""}${allowed(day) ? "" : " disabled"} tabindex="${day === iso(on) ? 0 : -1}">${d.getDate()}</button>`;
        }).join("");
      el.innerHTML = `<div class="fp-head">${turn(-1, months ? "Previous year" : "Previous month")}<button type="button" class="fp-title" aria-expanded="${months}" aria-live="polite">${months ? y : `${MONTH_NAMES[m]} ${y}`}${icon("select-chevron")}</button>${turn(1, months ? "Next year" : "Next month")}</div>
        ${months ? "" : `<div class="fp-week" aria-hidden="true">${WEEK.map((w) => `<span>${w}</span>`).join("")}</div>`}<div class="${months ? "fp-months" : "fp-grid"}">${cells}</div>
        <div class="fp-foot">${field.value && !field.required ? '<button type="button" data-fp-clear>Clear</button>' : ""}<button type="button" class="fp-today" data-day="${today}"${allowed(today) ? "" : " disabled"}>Today</button></div>`;
      if (focus) el.querySelector(typeof focus === "string" ? focus : ':is(.fp-grid, .fp-months) [tabindex="0"]')?.focus({ preventScroll: true });
    };
    const go = (by) => { on = months ? new Date(on.getFullYear() + by, on.getMonth(), 1) : new Date(on.getFullYear(), on.getMonth() + by, Math.min(on.getDate(), new Date(on.getFullYear(), on.getMonth() + by + 1, 0).getDate())); };
    draw();
    place();
    el.querySelector('.fp-grid [tabindex="0"]').focus({ preventScroll: true, focusVisible: false });
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"), d = b?.dataset;
      if (!b) return;
      if (d.day) return choose(d.day);
      if ("fpClear" in d) return choose("");
      if (d.by) { go(+d.by); draw(`[data-by="${d.by}"]`); }
      else if (d.month) { on = new Date(on.getFullYear(), +d.month, 1); months = false; draw(true); }
      else { months = !months; draw(".fp-title"); }
      if (open) place();
    });
    el.addEventListener("keydown", (e) => {
      if (!e.target.closest(".fp-grid, .fp-months")) return;
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: months ? -3 : -7, ArrowDown: months ? 3 : 7, Home: months ? 0 : -on.getDay(), End: months ? 0 : 6 - on.getDay() }[e.key];
      if (by === undefined && !/^Page(Up|Down)$/.test(e.key)) return;
      e.preventDefault();
      if (by === undefined) go(e.key === "PageUp" ? -1 : 1);
      else on = months ? new Date(on.getFullYear(), on.getMonth() + by, 1) : new Date(on.getFullYear(), on.getMonth(), on.getDate() + by);
      draw(true);
    });
  }

  /* ---------- Opening and closing ---------- */
  document.addEventListener("click", (e) => {
    const box = e.target.closest(BOXES);
    if (!fieldIn(box)) return;
    e.preventDefault(); // or the label clicks its field too
    show(box);
  });
  document.addEventListener("keydown", (e) => {
    if (!e.target.matches?.(FIELDS) || !["Enter", " ", "ArrowDown", "ArrowUp", "F4"].includes(e.key)) return;
    const box = e.target.closest(BOXES);
    if (!fieldIn(box)) return;
    e.preventDefault();
    show(box);
  });
  document.addEventListener("pointerdown", (e) => { if (open && !open.el.contains(e.target) && !open.box.contains(e.target)) close(); }, true);
  document.addEventListener("scroll", (e) => { if (open && !open.el.contains(e.target)) close(); }, true);
  addEventListener("resize", () => { if (open) place(); });
  addEventListener("popstate", () => close());
})();
