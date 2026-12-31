// SIM AI conversations: shows questions, a thinking state, then the answer as it is written.
const chats = {}; // id -> { el, title }
// nextAbout: what the next new chat is about, after coming here from the side panel in Apps: its name and the order to link to
let nextAbout = {}, chat = null, openPage = null, chatCount = 0, noteTimer;
const scroller = document.querySelector(".body");
// Where a conversation is shown. The order page has a second one in its side panel.
const mainChat = { scroller, form: $("chat"), input: $("prompt"), reply: null, shown: () => chat };
const promptBox = chatBox($("chat"), { send: (asked) => sendMessage(asked), note: (text) => showNote(text), tools: true });
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
let temporary = false; // the next new chat is not listed, and deleted once it is left
const TEMPORARY = "This chat won’t show in Recent, and is deleted when you leave it.";
const DISCLAIMER = "SIM AI can make mistakes. Check important figures before you act.";
const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/* ---------- Building blocks ---------- */
const moreLink = (label) => `<button type="button" class="more" data-demo="${esc(label)}">${esc(label)}${icon("open-link")}</button>`;
const line = (cells, cls = "", dotted = false) => `<div class="line ${cls}">${cells.map((c, i) => `<span${i === 3 && dotted ? ' class="late"' : ""}>${i === 3 && dotted ? "<i></i>" : ""}${esc(c)}</span>`).join("")}</div>`;
const listPanel = (l) => `<div class="panel fade">
  <div class="panel-head">${esc(l.title)}<span class="count">${l.count}</span><span class="push">${moreLink("View all")}</span></div>
  <div class="table"><div>${line(l.cols, "cols")}<div class="lines" tabindex="0" role="group" aria-label="${esc(l.title)}">${l.rows.map((r) => line(r, "", l.dotted)).join("")}</div></div></div>
  <div class="panel-foot"><small>${esc(l.showing)}</small>${l.total ? `<span class="total push">Total<strong>${esc(l.total)}</strong></span>` : ""}</div></div>`;
const recordPanel = (r) => `<div class="panel fade">
  <div class="panel-head">${esc(r.type)}<code>${esc(r.id)}</code><span class="status push"><i></i>${esc(r.status)}</span></div>
  <div class="fields">${r.fields.map(([k, v]) => `<div><small>${esc(k)}</small>${esc(v)}</div>`).join("")}</div>
  <div class="items">${r.items.map(([n, q, a]) => `<p><span>${esc(n)}</span><em>${esc(q)}</em><b>${esc(a)}</b></p>`).join("")}</div>
  <div class="panel-foot"><span>Subtotal<b>${esc(r.subtotal)}</b></span><span>VAT (15%)<b>${esc(r.vat)}</b></span><span class="total push">Total<strong>${esc(r.total)}</strong></span></div></div>`;
const yAt = (v, max) => 10.1 + (v / max) * 79.8;
const barChart = (c) => `<div class="chart" tabindex="0" role="img" aria-label="${esc(`${c.title}: ${c.bars.map(([n, v]) => `${n} ${v}${c.unit || "L"}`).join(", ")}`)}"><div><h4>${esc(c.title)}${icon("more-vertical")}</h4><div class="plot">
  ${c.ticks.map((t) => `<div class="tick" style="bottom:${yAt(t, c.max)}%"><span>${t ? t + (c.unit || "L") : 0}</span></div>`).join("")}
  ${c.bars.map(([n, v], i) => `<div class="bar" style="left:${(16.63 + i * 18.44).toFixed(2)}%;height:${((v / c.max) * 79.8).toFixed(2)}%"><b>${v}${c.unit || "L"}</b><span>${esc(n)}</span></div>`).join("")}
  </div></div></div>`;
const reportPanel = (r) => `<div class="panel fade">
  <div class="panel-head"><span class="panel-title">${esc(r.title)}<small>${esc(r.period)}</small></span>${moreLink("View full report")}</div>
  <div class="report"><div class="metrics">${r.metrics.map(([k, v, s, tone]) => `<div><small>${esc(k)}</small><strong>${esc(v)}</strong><small class="${tone}">${esc(s)}</small></div>`).join("")}</div>
  ${barChart(r.chart)}<div class="findings">${r.findings.map((f) => `<p>${icon("finding")}${esc(f)}</p>`).join("")}</div></div>
  <div class="panel-foot"><span class="total">Total<strong>${esc(r.total)}</strong></span></div></div>`;

// Everything below the answer's text
const afterText = (a) =>
  (a.list ? listPanel(a.list) : "") + (a.record ? recordPanel(a.record) : "") + (a.report ? reportPanel(a.report) : "") +
  (a.actions ? `<div class="msg-actions">${a.actions.map((b, i) => `<button type="button" data-demo="${esc(b)}"${i ? "" : ' class="main"'}>${esc(b)}</button>`).join("")}</div>` : "") +
  (a.feature ? `<div class="msg-actions"><button type="button" class="main" data-feature="${esc(a.feature.name)}" data-rest="${esc(a.feature.rest)}">${esc(a.feature.button)}</button></div>` : "") +
  footer(`Done in ${a.secs.toFixed(1)}s${a.used ? ` · Used ${a.used}` : ""}`, a.open) +
  (a.next ? `<div class="follow">${a.next.map((q) => `<button type="button" class="chip" data-say="${esc(q)}">${icon("ai-small")}${esc(q)}</button>`).join("")}</div>` : "");
const footer = (text, open) => `<div class="ai-foot"><span>${esc(text)}</span>
  <button type="button" class="tool" data-rate aria-pressed="false" aria-label="Helpful">${icon("helpful")}</button>
  <button type="button" class="tool" data-rate aria-pressed="false" aria-label="Not helpful">${icon("not-helpful")}</button>
  <button type="button" class="tool" data-redo aria-label="Regenerate">${icon("regenerate")}</button>${open ? `<button type="button" class="more" data-record="${open === true ? DEMO_RECORD : open}">Open in record${icon("open-link")}</button>` : ""}</div>`;

function add(html, to = chat) {
  to.el.insertAdjacentHTML("beforeend", html);
  return to.el.lastElementChild;
}
// asked: the text, or everything the chat box gave: { text, files, marks }
const addQuestion = (asked, to) => drawQuestion(add('<div class="asked"></div>', to), typeof asked === "string" ? { text: asked } : asked);
const addAnswer = (a, time, to) => {
  const el = add(`<article class="ai"><div class="ai-head"><i>${icon("ai-avatar")}</i>SIM AI<span></span></div><div class="ai-body"></div></article>`, to);
  el.answer = a;
  el.time = time;
  return el;
};
const setMeta = (el, text) => { el.querySelector(".ai-head span").textContent = `${el.answer.agent} · ${text}`; };
const toBottom = (at = mainChat) => { at.scroller.scrollTop = at.scroller.scrollHeight; };
const nearBottom = ({ scroller: s }) => s.scrollHeight - s.scrollTop - s.clientHeight < 60;

/* ---------- Answering ---------- */
// Resolves after ms, or at once if the person presses Stop.
const pause = (ms, job) => new Promise((done) => {
  if (job.stopped) return done();
  const t = setTimeout(done, ms);
  job.wake = () => { clearTimeout(t); done(); };
});

async function write(el, at = mainChat) {
  const a = el.answer, box = el.querySelector(".ai-body"), job = { stopped: false, at };
  at.reply = job;
  at.form.classList.add("busy");
  setMeta(el, "thinking…");
  box.innerHTML = `<div class="thinking"><i></i><i></i><i></i>${esc(a.thinking || "Thinking…")}</div>`;
  toBottom(at);
  await pause(a.secs * 1000, job);

  setMeta(el, el.time);
  if (job.stopped) {
    box.innerHTML = `<p class="ai-text">You stopped this response.</p>${footer("Stopped")}`;
  } else {
    box.innerHTML = '<p class="ai-text"></p>';
    const p = box.firstElementChild, words = a.text.match(/\s*\S+/g);
    for (let i = calm.matches ? words.length : 1; !job.stopped && i <= words.length; i += 1) {
      const follow = el.isConnected && nearBottom(job.at);
      p.textContent = words.slice(0, i).join("");
      if (follow) toBottom(job.at);
      if (i < words.length) await pause(28, job);
    }
    if (!p.textContent) p.textContent = a.text;
    const follow = el.isConnected && nearBottom(job.at);
    box.insertAdjacentHTML("beforeend", job.stopped ? footer("Stopped") : afterText(a));
    if (follow) toBottom(job.at);
  }
  at = job.at;
  if (at.reply === job) {
    at.reply = null;
    at.form.classList.remove("busy");
    if (at.shown() && !openOverlay && (document.activeElement === document.body || at.form.contains(document.activeElement)) && window.matchMedia("(hover: hover)").matches) at.input.focus({ preventScroll: true });
  }
}
function stopReply(at = mainChat) {
  if (!at.reply) return;
  at.reply.stopped = true;
  if (at.reply.wake) at.reply.wake();
}

// Hands a running answer to another place, so it carries on there. Detach first, attach once the page has changed.
function detachReply(at) {
  const job = at.reply;
  at.reply = null;
  at.form.classList.remove("busy");
  return job;
}
function attachReply(job, at) {
  if (!job || job.stopped) return;
  job.at = at;
  at.reply = job;
  at.form.classList.add("busy");
}

/* ---------- Chats ---------- */
function makeChat(id, title, day) {
  const el = document.createElement("div");
  el.className = "thread";
  el.hidden = true;
  el.innerHTML = `<div class="day">${esc(day)}</div>`;
  $("threads").append(el);
  return (chats[id] = { id, title, day, el });
}
for (const [id, [title, day, turns]] of Object.entries(SAMPLE_CHATS)) {
  const sample = makeChat(id, title, day);
  turns.forEach(([question, time, a]) => {
    addQuestion(question, sample);
    const el = addAnswer(a, time, sample);
    setMeta(el, time);
    el.querySelector(".ai-body").innerHTML = `<p class="ai-text">${esc(a.text)}</p>${afterText(a)}`;
  });
}

// The page the chat is about, in the chat box, as in the side panel
function showChatTag() {
  const tag = chat ? chat.tag : nextAbout.tag;
  promptBox.about(tag, () => { (chat ?? nextAbout).tag = ""; showChatTag(); });
}
// The page title of a chat: the first two words of its name and its date. The full name shows under the mouse.
function drawChatTitle() {
  const words = chat.title.trim().split(/\s+/).slice(0, 2).join(" ").replace(/[\s,.;:!?–—-]+$/, "") || chat.title;
  $("page-title").innerHTML = `${esc(words)} <small>${esc(chat.day.split(" · ").at(-1))}</small>`;
  $("page-title").title = chat.title;
}
// Called whenever the address changes. The id is a chat or an AI page such as "scheduled".
// Anything else shows the New chat page.
let newDraft; // what was typed for a new chat; each chat keeps its own
function openChat(id, detail) {
  nextAbout = {};
  const kept = promptBox.state();
  const next = (id && chats[id]) || null, changed = next !== chat || (id && AI_PAGES[id] ? id : null) !== openPage;
  if (changed) { if (chat) chat.draft = kept; else newDraft = kept; }
  if (next !== chat) stopReply();
  if (chat?.temporary && next !== chat) { chat.el.remove(); delete chats[chat.id]; }
  chat = next;
  if (id || currentView !== "SIM AI") temporary = false;
  openPage = id && AI_PAGES[id] ? id : null;
  const page = AI_PAGES[openPage], inside = Boolean(chat || page);
  document.body.classList.toggle("in-chat", inside);
  $("threads").hidden = $("composer").hidden = !chat;
  $("chat-start").hidden = inside || !["Home", "SIM AI"].includes(currentView);
  if (currentView === "SIM AI") {
    document.querySelector(".suggested").hidden = inside || temporary;
    const now = Boolean(chat ? chat.temporary : temporary);
    $("page-title").textContent = page ? page.title : now ? "Temporary chat" : VIEWS["SIM AI"].title;
    $("page-action").textContent = page ? page.action : VIEWS["SIM AI"].action;
    if (chat && !now) drawChatTitle();
    if (!page) quietAction(true, "temp-chat", now);
  }
  $("temp-note").hidden = !temporary;
  if (chat) $("composer").prepend($("chat-wrap"));
  else $("chat-start").insertBefore($("chat-wrap"), $("chat-note"));
  showChatTag();
  showNote("");
  if (chat && chat.el.parentElement !== $("threads")) $("threads").append(chat.el); // it was in the side panel in Apps
  for (const c of Object.values(chats)) if (c.el.parentElement === $("threads")) c.el.hidden = c !== chat;
  if (window.openAiPage) openAiPage(openPage, detail); // it loads later and opens itself the first time
  let found = false; // a chat can be listed twice (pinned and recent): highlight the first
  document.querySelectorAll("#side [data-chat], #side [data-new-chat]").forEach((b) => {
    const on = !found && (inside ? b.dataset.chat === id : "newChat" in b.dataset);
    if (on) found = true;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (!changed) return;
  promptBox.put(chat ? chat.draft : newDraft);
  if (page) scroller.scrollTop = 0;
  if (chat) {
    toBottom(); // open at the newest message
    settle = true;
  }
}
// Late-loading fonts can change a chat's height. Stay at the newest message until the person scrolls.
let settle = false;
new ResizeObserver(() => { if (settle && chat) toBottom(); }).observe($("threads"));
for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) document.addEventListener(type, () => { settle = false; }, { passive: true, capture: true });

// A new conversation, listed first under Recent
function startChat(question, { record = null, tag = "" } = {}) {
  const id = `chat-${++chatCount}`;
  if (!temporary) $("ai-recent").insertAdjacentHTML("afterbegin", `<button type="button" class="side-item" data-chat="${id}"><span class="row-label">${esc(question)}</span></button>`);
  return Object.assign(makeChat(id, question, `Today · ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`), { record, tag, temporary });
}
// The demo answer, with a link to the order when the chat started from one
const answerFor = (c, asked) => window.guideAnswer?.(asked.text) ?? (featureOf(asked.marks) ? featureAnswer(featureOf(asked.marks), asked) : { ...demoReply, open: c.record });
const titleOf = ({ text, files = [] }) => text.trim() || files[0]?.name || "";
function sendMessage(said) { // a text, or what the chat box gave
  const asked = typeof said === "string" ? { text: said } : said, title = titleOf(asked);
  if (!title || (chat && mainChat.reply)) return;
  if (!chat) {
    goTo("SIM AI", startChat(title, nextAbout).id);
    promptBox.put({ project: asked.project }); // the whole chat is in that project
    if (newDraft) newDraft.project = "";
    if (matchMedia("(hover: hover)").matches) $("prompt").focus({ preventScroll: true }); // it moved to the bottom of the chat
  }
  showNote("");
  addQuestion({ ...asked, text: asked.text.trim() });
  write(addAnswer(answerFor(chat, asked), clock()));
}

// A short message near the chat box
function showNote(text) {
  $("chat-note").textContent = text;
  $("composer-note").textContent = text || (chat?.temporary ? `${TEMPORARY} ${DISCLAIMER}` : DISCLAIMER);
  clearTimeout(noteTimer);
  if (text) noteTimer = setTimeout(() => showNote(""), 5000);
}

$("stop").addEventListener("click", () => stopReply());
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-record]");
  if (link) goTo("Apps", link.dataset.record);
});
// The buttons under an answer: helpful, not helpful, regenerate
function answerTool(e, at) {
  const el = e.target.closest("[data-rate], [data-redo]");
  if (!el) return;
  if ("rate" in el.dataset) {
    const on = el.getAttribute("aria-pressed") !== "true";
    el.parentElement.querySelectorAll("[data-rate]").forEach((b) => b.setAttribute("aria-pressed", String(on && b === el)));
  } else if (!at.reply) write(el.closest(".ai"), at);
}
$("threads").addEventListener("click", (e) => {
  const el = e.target.closest("[data-say], [data-demo]");
  if (!el) return answerTool(e, mainChat);
  if (el.dataset.say) sendMessage(el.dataset.say);
  else showNote(`“${el.dataset.demo}” isn't connected in this demo, so nothing was changed or sent.`);
});
