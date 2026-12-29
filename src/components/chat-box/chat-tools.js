// What the full chat box can do: attach files and a project (+), call a record (@), use a feature (/) and voice.
const PROJECTS = ["Gazipur warehouse extension", "Head office renovation", "Tongi plant upgrade", "ERP rollout 2026"];
// name, what it does, icon, and for the ones that open a page: the answer, its button and what the button does with the rest of the message
const AI_FEATURES = [
  { name: "Summarize", about: "The main points of a record, a list or a file", icon: "list-view" },
  { name: "Compare", about: "Put records, prices or periods side by side", icon: "columns" },
  { name: "Draft an email", about: "To a customer, a vendor or your team", icon: "od-edit" },
  { name: "Build a report", about: "Say what you need and get a report", icon: "report", text: "I can build this in the AI report builder, where you can also change it by chatting.", button: "Build the report", open(rest) { goTo("Report", "ai"); if (rest && route()[1] === "ai") { startAiOver(); askReport(rest); } } },
  { name: "Schedule a task", about: "Let SIM AI do something again and again", icon: "ai-scheduled", text: "Choose how often it should run, and I'll do it for you every time.", button: "Set up the task", open: () => goTo("SIM AI", "scheduled/new") },
  { name: "Create a purchase order", about: "Start a new order to a vendor", icon: "purchase", text: "The entry form is ready. Check it before you send it for approval.", button: "Open the purchase order form", open: () => goTo("Apps", "purchase-orders/new") },
  { name: "Create an invoice", about: "Bill a customer", icon: "invoice", text: "The entry form is ready. Check it before you send it.", button: "Open the invoice form", open: () => goTo("Apps", "invoices/new") },
];
const featureOf = (marks = []) => AI_FEATURES.find((f) => f.open && marks.some((m) => m.text === `/${f.name}`));
// The answer to a message with one of them
const featureAnswer = (f, { text }) => ({ agent: demoReply.agent, secs: .7, text: f.text, feature: { name: f.name, button: f.button, rest: text.replace(`/${f.name}`, "").trim() } });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-feature]");
  if (b) AI_FEATURES.find((f) => f.name === b.dataset.feature).open(b.dataset.rest);
});

/* ---------- What @ and / find: [group, [{ text (what goes in the box), title, note, end, icon }]] ---------- */
function atRecords(find) {
  const of = (group) => RECORDS.filter((r) => r.group === group).map((r) => ({ title: r.title.split(" · ")[0], note: [r.title.split(" · ")[1], r.meta].filter(Boolean).join(" · "), end: r.status, icon: r.icon }));
  const all = [
    ["Purchase orders", ORDERS.map((o) => ({ title: o[0], note: `${o[1]} · ${taka(o[7]).replace(/\.00$/, "")}`, end: o[5], icon: "result-purchase" }))],
    ["Vendors", VENDORS.map((name) => ({ title: name, note: "Vendor", icon: "result-vendor" }))],
    ["Customers", of("Customers")], ["Invoices", of("Invoices")], ["Bills", of("Bills")],
    ["Products", ITEMS.map((i) => ({ title: i.name, note: i.code || i.sku, icon: "result-product" }))],
    ["Reports", of("Reports").map((r) => ({ ...r, note: "Report" }))],
  ];
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  return all.map(([group, list]) => [group, list.filter((r) => words.every((w) => `${group} ${r.title} ${r.note} ${r.end ?? ""}`.toLowerCase().includes(w))).slice(0, find ? 5 : 2).map((r) => ({ ...r, group, text: `@${r.title}` }))]);
}
function slashFeatures(find) {
  const has = (...texts) => texts.join(" ").toLowerCase().includes(find.trim().toLowerCase());
  return [["Features", AI_FEATURES.filter((f) => has(f.name, f.about)).map((f) => ({ title: f.name, note: f.about, icon: f.icon, text: `/${f.name}` }))],
    ["Saved prompts", prompts.filter((p) => has(p.name, p.about, p.group)).slice(0, find ? 6 : 4).map((p) => ({ title: p.name, note: p.about, icon: "ai-prompts", text: p.about, plain: true }))]];
}

const pageIcon = (name) => (name === "My approvals" ? "my-approvals" : /^(PO \d|New PO)/.test(name) ? "purchase" : "list-view");
function chatTools(box) {
  const { form, input } = box, plus = form.querySelector(".round:not(.mic)"), mic = form.querySelector(".mic"), id = `${form.id}-list`;
  form.insertAdjacentHTML("afterbegin", '<ul class="cb-files cb-in" aria-label="Attached" hidden></ul>');
  form.insertAdjacentHTML("beforeend", '<input type="file" multiple hidden /><div class="cb-drop" aria-hidden="true">Drop files here to attach them</div>');
  const chips = form.querySelector(".cb-in"), chooser = form.querySelector("[type=file]");
  input.setAttribute("aria-autocomplete", "list");
  plus.setAttribute("aria-haspopup", "menu");
  plus.setAttribute("aria-expanded", "false");

  /* ---------- Files and the project, shown above the text ---------- */
  let page = "", leavePage = null; // the page the question is about, such as PO 00332, and what its ✕ does
  box.about = (name, off) => { [page, leavePage] = [name || "", off]; box.draw(); };
  box.draw = () => {
    const { files, project } = box;
    chips.hidden = !files.length && !project && !page;
    chips.innerHTML = (page ? `<li class="cb-file cb-project"><span>${icon(pageIcon(page))}${esc(page)}</span><button type="button" data-cb-off="page" aria-label="Don't ask about ${esc(page)}">${icon("close")}</button></li>` : "")
      + (project ? `<li class="cb-file cb-project"><span>${icon("app-projects")}${esc(project)}</span><button type="button" data-cb-off="project" aria-label="Remove the project ${esc(project)}">${icon("close")}</button></li>` : "")
      + files.map((f, i) => `<li class="cb-file">${fileCard(f, i)}<button type="button" data-cb-off="${i}" aria-label="Remove ${esc(f.name)}">${icon("close")}</button></li>`).join("");
  };
  const change = (next) => { const at = input.selectionStart; box.put({ ...box.state(), ...next }); input.focus({ preventScroll: true }); input.setSelectionRange(at, at); };
  function attach(list) {
    const files = [...box.files], big = [];
    let left = 0;
    for (const f of list) {
      if (f.size > ATTACH_MOST * 1048576) big.push(f.name);
      else if (files.some((x) => x.name === f.name && x.size === f.size && x.file.lastModified === f.lastModified)) continue;
      else if (files.length >= BOX_FILES) left++;
      else files.push({ name: f.name, size: f.size, file: f, url: /^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(f.type) ? URL.createObjectURL(f) : "" });
    }
    change({ files });
    chips.scrollTop = chips.scrollHeight;
    if (big.length) box.note(`${big[0]}${big.length > 1 ? ` and ${big.length - 1} more are` : " is"} over ${ATTACH_MOST} MB, so ${big.length > 1 ? "they were" : "it was"} not attached.`);
    else if (left) box.note(`You can attach up to ${BOX_FILES} files to one message.`);
  }
  chips.addEventListener("click", (e) => {
    const { cbOff } = e.target.closest("[data-cb-off]")?.dataset ?? {};
    if (cbOff === "page") { leavePage(); input.focus({ preventScroll: true }); }
    else if (cbOff === "project") change({ project: "" });
    else if (cbOff) change({ files: box.files.filter((_, i) => i !== +cbOff) });
  });
  chooser.addEventListener("change", () => { if (chooser.files.length) attach([...chooser.files]); chooser.value = ""; });
  plus.addEventListener("click", (e) => {
    const byKey = e.detail === 0;
    popMenu(plus, "Add to your message", [["files", `${icon("os-attach")}Attach files`], ["project", `${icon("app-projects")}Add to a project${icon("me-chevron")}`]], (what) => {
      if (what === "files") return chooser.click();
      popMenu(plus, "Projects", PROJECTS.map((name, i) => [i, `${icon("app-projects")}<span>${esc(name)}</span>${name === box.project ? icon("me-check") : ""}`]), (i) => change({ project: PROJECTS[i] }), byKey, "cb-menu cb-projects");
    }, byKey, "cb-menu");
  });
  input.addEventListener("paste", (e) => { // a picture; a copied table also has one, and there the text is meant
    const files = [...e.clipboardData.files];
    if (files.length && !e.clipboardData.getData("text/plain")) { e.preventDefault(); attach(files); }
  });
  const area = () => (form.checkVisibility({ visibilityProperty: true }) && !document.querySelector("dialog[open]") ? form.closest(".oa") ?? document.querySelector(".page") : null);
  let leaving;
  for (const type of ["dragover", "drop"]) document.addEventListener(type, (e) => { // anywhere beside the box will do
    const on = e.dataTransfer?.types.includes("Files") && !e.defaultPrevented && area()?.contains(e.target);
    clearTimeout(leaving);
    if (on) e.preventDefault(); // or the browser opens the file
    form.classList.toggle("drop", on && type === "dragover");
    leaving = setTimeout(() => form.classList.remove("drop"), 200); // dragover repeats while the file is over the page
    if (on && type === "drop") attach([...e.dataTransfer.files]);
  });

  /* ---------- The list for @ and / ---------- */
  let list = null, off = -1; // list: { el, from, rows, at }; off: where a list was closed with Esc, so it stays closed there
  const closeList = () => {
    list?.el.remove();
    list = null;
    input.removeAttribute("aria-controls");
    input.removeAttribute("aria-activedescendant");
  };
  function asked() { // { sign, from, find } of the @ or / before the caret
    const at = input.selectionStart, before = input.value.slice(0, at), m = at === input.selectionEnd && before.match(/(?:^|\s)([@/])([^\n@/]{0,40})$/);
    if (!m) return null;
    const from = at - m[2].length - 1, after = input.value.slice(from);
    return box.marks.some((k) => after.startsWith(k.text) && at - from >= k.text.length) || /^\s/.test(m[2]) ? null : { sign: m[1], from, find: m[2] };
  }
  function signAt() { // how far from the left the @ or / is, measured on a hidden copy of the text
    const copy = document.createElement("div");
    copy.className = "cb-marks";
    copy.style.cssText = `width: ${input.clientWidth}px; visibility: hidden;`;
    copy.append(input.value.slice(0, list.from), document.createElement("span"));
    copy.lastChild.textContent = list.sign;
    copy.append(input.value.slice(list.from + 1));
    input.parentElement.append(copy);
    const x = copy.querySelector("span").getBoundingClientRect().left;
    copy.remove();
    return x;
  }
  function place() { // under the box, or above it, starting where the @ or / is
    const { el } = list, r = form.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 300 && above > below, width = Math.min(400, Math.max(260, r.width - 48));
    Object.assign(el.style, { width: `${width}px`, left: `${Math.max(r.left, Math.min(signAt() - 13, r.right - width))}px`, maxHeight: `${Math.min(360, up ? above : below)}px`, top: up ? "auto" : `${r.bottom + 4}px`, bottom: up ? `${innerHeight - r.top + 4}px` : "auto" });
  }
  function mark(at, scroll = true) {
    list.at = at;
    list.el.querySelectorAll("[role=option]").forEach((row, i) => { row.classList.toggle("at", i === at); row.setAttribute("aria-selected", i === at); });
    const row = list.el.querySelector(".at");
    if (row) input.setAttribute("aria-activedescendant", row.id); else input.removeAttribute("aria-activedescendant");
    if (scroll) (at ? row : list.el.querySelector("h4"))?.scrollIntoView({ block: "nearest" });
  }
  function drawList() {
    const q = document.activeElement === input && asked();
    if (!q) { off = -1; return closeList(); }
    if (q.from === off) return;
    const groups = (q.sign === "@" ? atRecords : slashFeatures)(q.find).filter(([, rows]) => rows.length), rows = groups.flatMap(([, x]) => x);
    if (!rows.length && /\s/.test(q.find)) return closeList(); // it was just text
    if (!list) {
      const el = document.createElement("div");
      el.className = "fp cb-list";
      el.addEventListener("mousedown", (e) => e.preventDefault()); // the text keeps the caret
      el.addEventListener("pointermove", (e) => { const row = e.target.closest("[data-at]"); if (row && +row.dataset.at !== list.at) mark(+row.dataset.at, false); });
      el.addEventListener("click", (e) => { const row = e.target.closest("[data-at]"); if (row) choose(+row.dataset.at); });
      document.body.append(el);
      list = { el };
      input.setAttribute("aria-controls", id);
    }
    let i = 0;
    Object.assign(list, q, { rows });
    list.el.innerHTML = `<div class="fp-list" id="${id}" role="listbox" aria-label="${q.sign === "@" ? "Records" : "Features"}">${groups.map(([name, x]) => `<h4 role="presentation">${name}</h4>${x.map((r) => `<div role="option" id="${id}-${i}" data-at="${i++}">${icon(r.icon)}<span>${esc(r.title)}<small>${esc(r.note)}</small></span>${r.end ? `<em>${esc(r.end)}</em>` : ""}</div>`).join("")}`).join("")
      || `<p role="status">No ${q.sign === "@" ? "record" : "feature"} matches “${esc(q.find)}”</p>`}</div>`;
    place();
    mark(0);
  }
  function choose(at) {
    const { rows, from } = list, r = rows[at], to = input.selectionStart;
    if (!r) return;
    closeList();
    if (!r.plain) box.know({ text: r.text, group: r.group });
    box.type(r.text + (/^\s/.test(input.value.slice(to)) ? "" : " "), from, to);
  }
  input.addEventListener("input", drawList);
  input.addEventListener("click", drawList);
  input.addEventListener("keyup", (e) => { if (/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) drawList(); });
  input.addEventListener("blur", closeList);
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (list) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], n = list.rows.length;
      if (step && n) { e.preventDefault(); return mark((list.at + step + n) % n); }
      if ((e.key === "Enter" && !e.shiftKey || e.key === "Tab") && n) { e.preventDefault(); return choose(list.at); }
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); off = list.from; return closeList(); }
    }
    if (e.key === "Backspace" && input.selectionStart === input.selectionEnd) { // a name goes in one press
      const at = input.selectionStart, m = box.marks.find((k) => input.value.slice(0, at).endsWith(k.text));
      if (m) { e.preventDefault(); box.type("", at - m.text.length, at); }
    }
  });
  document.addEventListener("scroll", (e) => { if (list && e.target !== input && !list.el.contains(e.target)) place(); }, true);
  addEventListener("resize", () => { if (list) place(); });
  addEventListener("popstate", closeList);

  /* ---------- Voice: the browser writes down what is said ---------- */
  const Listener = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  mic.hidden = !Listener; // not every browser can
  let hearing = null;
  const hearingNow = (on) => { mic.setAttribute("aria-pressed", on); mic.setAttribute("aria-label", on ? "Stop listening" : "Use voice"); mic.title = on ? "Stop listening" : "Use voice"; };
  box.quiet = () => { const was = hearing; hearing = null; was?.abort(); hearingNow(false); };
  if (Listener) hearingNow(false);
  mic.addEventListener("click", () => {
    input.focus({ preventScroll: true });
    if (hearing) return hearing.stop();
    const before = input.value && !/\s$/.test(input.value) ? `${input.value} ` : input.value, me = hearing = new Listener();
    Object.assign(me, { lang: navigator.language || "en-US", continuous: true, interimResults: true });
    me.onresult = (e) => {
      if (hearing !== me) return;
      input.value = before + [...e.results].map((r) => r[0].transcript).join("");
      box.refresh();
      input.scrollTop = input.scrollHeight;
    };
    me.onerror = ({ error }) => { if (hearing === me && error !== "aborted") box.note({ "not-allowed": "Allow the microphone in your browser to use voice.", "no-speech": "I didn't hear anything. Try again.", "audio-capture": "No microphone was found." }[error] ?? "Voice isn't working right now. Please type your question."); };
    me.onend = () => { if (hearing === me) { hearing = null; hearingNow(false); } };
    try { me.start(); hearingNow(true); } catch { box.quiet(); }
  });
}
