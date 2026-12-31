// Help Center (#help): search and SIM AI, the topics (#help/purchase, #help/all) and their articles (#help/create-po), common questions, and support by chat, email or phone.
// A demo: nothing is sent, and new requests last until the page is refreshed.
let helpFind = "", helpDone = {}; // helpDone: the articles that got a yes or a no
const helpTopic = (id) => HELP_TOPICS.find(([t]) => t === id), helpArticle = (id) => HELP_ARTICLES.find(([a]) => a === id);
const helpRow = ([id, topic, title, mins]) => `<li><button type="button" data-hc-go="${id}"><span><b>${esc(title)}</b><small>${esc(helpTopic(topic)[1])} · ${mins} min read</small></span>${icon("chevron-right")}</button></li>`;
const helpList = (title, list) => `<section class="ac-card"><header><h3>${esc(title)}</h3></header><ul class="hc-rows">${list.map(helpRow).join("")}</ul></section>`;
const faqList = (list) => `<div class="hc-faq">${list.map(([ask, answer]) => `<details name="hc-faq"><summary>${esc(ask)}${icon("chevron-down")}</summary><p>${esc(answer)}</p></details>`).join("")}</div>`;
const TICKET_DOTS = { "In progress": "#2f6feb", "Waiting on you": "#c97f0a", Resolved: "#1f9d55", New: "#7b7f83" };

function drawHelp(sub) {
  const article = helpArticle(sub), topic = helpTopic(sub), title = article?.[2] ?? (sub === "all" ? "All articles" : topic?.[1]);
  if (title) { $("page-title").textContent = title; document.title = `${title} · Mukut`; }
  if (article) return drawArticle(article);
  if (title) {
    $("ps-page").innerHTML = `<h2>${esc(title)}</h2><p>${esc(topic?.[3] ?? "Everything in the Help Center, by topic.")}</p><div class="hc-lists">${HELP_TOPICS.filter(([id]) => !topic || id === sub).map(([id, name]) => helpList(topic ? plural(HELP_ARTICLES.filter(([, t]) => t === id).length, "article") : name, HELP_ARTICLES.filter(([, t]) => t === id))).join("")}</div>`;
    return;
  }
  helpFind = "";
  $("ps-page").innerHTML = `<div class="hc-hero"><h2>How can we help ?</h2><p>Search guides, or ask SIM AI how to do something.</p>
      <form id="hc-ask"><label>${icon("search")}<input id="hc-find" type="search" autocomplete="off" placeholder="Search articles, e.g. VAT return or add a user" aria-label="Search articles" /></label><button type="submit" class="set-apply">${icon("ai-14")}Ask SIM AI</button></form></div>
    <div id="hc-found" hidden role="region" aria-label="Search results"></div>
    <div id="hc-home"><div class="ac-head"><h3>Browse by topic</h3><button type="button" class="hc-link" data-hc-go="all">All ${HELP_ARTICLES.length} articles${icon("arrow-link")}</button></div>
      <div class="hc-topics">${HELP_TOPICS.map(([id, name, img, about]) => `<button type="button" data-hc-go="${id}"><i>${icon(img)}</i><b>${esc(name)}</b><span>${esc(about)}</span><small>${plural(HELP_ARTICLES.filter(([, t]) => t === id).length, "article")}</small></button>`).join("")}</div>
      <div class="hc-two">${helpList("Popular articles", HELP_ARTICLES.slice(0, 6))}
        <section class="ac-card"><header><h3>Contact support</h3><p>Business plan · priority support</p></header><ul class="hc-rows">${[["chat", "Chat with us", "Online now · usually replies in 5 min", "on"], ["email", "Email support", SUPPORT.email], ["call", `Call ${SUPPORT.phone}`, "Sun–Thu, 9:00 AM – 6:00 PM"], ["train", "Book a training session", "30 min with an ERP specialist"]].map(([what, name, about, on]) => `<li><button type="button" data-hc="${what}"><i class="hc-dot ${on ?? ""}"></i><span><b>${name}</b><small class="${on ? "good" : ""}">${about}</small></span>${icon("chevron-right")}</button></li>`).join("")}</ul></section></div>
      <div class="ac-head"><h3>Common questions</h3></div>${faqList(HELP_FAQ)}
      <div class="ac-head"><h3>Your support requests</h3></div><div class="ac-table" id="hc-tickets"></div>
      <p class="hc-foot"><span class="po-status" style="--dot:#1f9d55">All systems operational</span><button type="button" data-hc-page="Keyboard shortcuts">Keyboard shortcuts</button><button type="button" data-hc-page="Accessibility">Accessibility</button><button type="button" data-li-read="privacy">Privacy Policy</button><button type="button" data-li-read="terms">Terms of Use</button></p></div>`;
  drawTickets();
}
function drawTickets() {
  if ($("hc-tickets")) $("hc-tickets").innerHTML = `<table><thead><tr>${["Request", "Subject", "Topic", "Status", "Updated", "Action"].map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${supportTickets.map((t) => `<tr><th scope="row">${t.id}</th><td><b title="${esc(t.subject)}">${esc(t.subject)}</b></td><td>${esc(t.topic)}</td><td>${planPill(t.status, TICKET_DOTS[t.status])}</td><td>${t.updated}</td><td><button type="button" class="po-view" data-hc-ticket="${t.id}" aria-label="Open ${t.id}">Open</button></td></tr>`).join("")}</tbody></table>`;
}
function drawArticle([id, topic, title, mins, first, steps]) {
  const more = HELP_ARTICLES.filter(([other, t]) => t === topic && other !== id);
  $("ps-page").innerHTML = `<article class="hc-article"><h2>${esc(title)}</h2><p>${esc(helpTopic(topic)[1])} · ${mins} min read · Updated 12 Dec 2026</p><p class="hc-first">${esc(first)}</p><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    <div class="ig-end"><div><h3>Was this helpful?</h3><p id="hc-thanks" role="status">${helpDone[id] ?? "It helps us write better guides."}</p></div><button type="button" class="od-convert" data-hc-rate="yes">Yes</button><button type="button" class="od-convert" data-hc-rate="no">No</button></div>
    <div class="ig-end"><div><h3>Still need help?</h3><p>SIM AI can explain it another way, or a person can look at it with you.</p></div><button type="button" class="od-convert" data-hc="ai">Ask SIM AI</button><button type="button" class="od-convert" data-hc="chat">Chat with us</button></div></article>
    ${helpList(`More about ${helpTopic(topic)[1]}`, more)}`;
}

/* ---------- Search, and SIM AI with the answers of the articles ---------- */
function helpHits(text) {
  const words = text.toLowerCase().split(/\s+/).filter((w) => w.length > 1), has = (s) => words.every((w) => s.toLowerCase().includes(w));
  return [HELP_ARTICLES.filter(([, t, title, , first, steps, asks]) => words.length && (asks.test(text) || has(`${title} ${helpTopic(t)[1]} ${first} ${steps.join(" ")}`))), HELP_FAQ.filter((f) => words.length && has(f.join(" ")))];
}
function drawFound() {
  const text = helpFind.trim(), [articles, faq] = helpHits(text);
  $("hc-found").hidden = text.length < 2;
  $("hc-home").hidden = text.length >= 2;
  $("hc-found").innerHTML = articles.length || faq.length ? (articles.length ? helpList(plural(articles.length, "article"), articles) : "") + (faq.length ? `<div class="ac-head"><h3>Common questions</h3></div>${faqList(faq)}` : "")
    : `<div class="ig-none"><p>No article about “${esc(text)}”. SIM AI or our support team can help.</p><button type="button" class="od-convert" data-hc="chat">Chat with us</button></div>`;
}
// Used by SIM AI while the Help Center is open: the steps of the article that fits the question
function guideAnswer(text) {
  if (ownPage !== "Help Center") return null;
  const found = HELP_ARTICLES.find((a) => a[6].test(text));
  return found ? { agent: "Help Center", thinking: "Looking in the guides…", secs: 1.1, used: "1 article", text: `${found[4]}\n\n${found[5].map((s, i) => `${i + 1}. ${s}`).join("\n")}` } : null;
}
function askGuide(text) {
  setAppAi(true);
  if (!text) { showAiChat(aiPlace.chat); return $("oa-input").focus({ preventScroll: true }); }
  aiPlace.tagged = true;
  showAiChat(null);
  askAppAi(text);
}

/* ---------- Support: one conversation beside the page, for a chat and for the requests ---------- */
document.querySelector(".page").insertAdjacentHTML("beforeend", `<aside class="oa" id="hc" aria-label="Support"><header><h2 id="hc-title"></h2><span></span><button type="button" id="hc-close" aria-label="Close support">${icon("close")}</button></header>
  <div class="oa-talk" id="hc-talk"><p class="hc-about" id="hc-about"></p><div class="thread" id="hc-thread" aria-live="polite"></div></div>
  <div class="oa-foot"><form class="chat-box" id="hc-form"><textarea id="hc-input" rows="1" placeholder="Write a message…" aria-label="Message to support"></textarea><button class="send" type="submit" title="Send" aria-label="Send" disabled>${icon("chat-send")}</button></form><small id="hc-note">You also get the answers by email.</small></div></aside>`);
let talkOf = null, talkTimer = 0; // the request that is open, or a new chat: { talk: [] }
const talkFace = `<i>${SUPPORT.who[0]}</i>`;
function drawTalk() {
  $("hc-title").textContent = talkOf.id ?? "Chat with us";
  $("hc-about").innerHTML = talkOf.id ? `<b>${esc(talkOf.subject)}</b>${planPill(talkOf.status, TICKET_DOTS[talkOf.status])}` : `<b>${SUPPORT.who}</b><span class="good">Online now · usually replies in 5 min</span>`;
  $("hc-thread").innerHTML = talkOf.talk.map(([who, text, time]) => (who ? `<div class="asked"><div class="said">${esc(text)}</div></div>` : `<article class="ai"><div class="ai-head">${talkFace}${SUPPORT.who}<span>${esc(time)}</span></div><div class="ai-body"><p class="ai-text">${esc(text)}</p></div></article>`)).join("")
    + (talkOf.waits ? `<article class="ai"><div class="ai-head">${talkFace}${SUPPORT.who}</div><div class="ai-body"><div class="thinking"><i></i><i></i><i></i>Writing…</div></div></article>` : "");
  $("hc-talk").scrollTop = $("hc-talk").scrollHeight;
}
function openTalk(ticket) {
  setAppAi(false);
  talkOf = ticket ?? { talk: [["", "Hi Mustak, I’m Nadia from support. What can I help you with?", clock()]] };
  document.querySelector(".page").classList.add("hc-open");
  drawTalk();
  if (matchMedia("(hover: hover)").matches) $("hc-input").focus({ preventScroll: true });
}
function closeTalk() { document.querySelector(".page").classList.remove("hc-open"); }
function addTicket({ subject, topic, text, talk }) {
  const t = { id: `TKT-${1043 + supportTickets.length - 3}`, subject, topic, opened: dayOf(new Date()), status: "New", updated: "Just now", talk: talk ?? (text ? [["me", text, clock()]] : []) };
  supportTickets = [t, ...supportTickets];
  drawTickets();
  return t;
}
const talkBox = chatBox($("hc-form"), { send: ({ text }) => {
  const said = text.trim();
  if (!said) return;
  let to = talkOf;
  to.talk.push(["me", said, clock()]);
  const first = !to.id;
  if (first) { // a chat becomes a request, so it can be found again
    to = talkOf = addTicket({ subject: said.length > 60 ? `${said.slice(0, 57)}…` : said, topic: "Chat", talk: to.talk });
  }
  to.waits = true;
  Object.assign(to, { updated: "Just now", ...(to.status === "Waiting on you" && { status: "In progress" }) });
  drawTickets();
  drawTalk();
  clearTimeout(talkTimer);
  talkTimer = setTimeout(() => {
    to.waits = false;
    to.talk.push(["", first ? `Thank you. I saved this as ${to.id} and I’m looking at it now. You can close this chat, I’ll also reply by email.` : "Thanks, I added this to your request. I’ll get back to you soon.", clock()]);
    if (to.status === "New") to.status = "In progress";
    drawTickets();
    if (talkOf === to) drawTalk();
  }, 1600);
} });
$("hc-close").addEventListener("click", () => { closeTalk(); document.querySelector('[data-hc="chat"]')?.focus({ preventScroll: true, focusVisible: false }); });
$("hc-new").addEventListener("click", () => openForm({ title: "New request", button: "Send", from: $("hc-new"),
  fields: [["subject", "Subject", "text", { need: true, placeholder: "What is it about?" }], ["topic", "Topic", "select", { need: true, choices: [...HELP_TOPICS.map(([, name]) => name), "Integrations", "Subscription", "Something else"] }], ["text", "What happened?", "area", { need: true, placeholder: "What did you do, and what did you see?" }]],
  done: (values) => { const t = addTicket(values); showToast(`${t.id} sent`, "We reply within 4 working hours", ["View", () => { if (ownPage === "Help Center") openTalk(t); }]); } }));

$("ps-page").addEventListener("input", (e) => { if (e.target.id === "hc-find") { helpFind = e.target.value; drawFound(); } });
$("ps-page").addEventListener("submit", (e) => { e.preventDefault(); if (e.target.id === "hc-ask") askGuide($("hc-find").value.trim()); });
$("ps-page").addEventListener("click", (e) => {
  const b = e.target.closest("button"), { hc, hcGo, hcTicket, hcPage, hcRate } = b?.dataset ?? {};
  if (hcGo) return goTo("Help Center", hcGo);
  if (hcPage) return goTo(hcPage);
  if (hcTicket) return openTalk(supportTickets.find((t) => t.id === hcTicket));
  if (hcRate) { $("hc-thanks").textContent = helpDone[ownSub] = hcRate === "yes" ? "Thank you! Good to know." : "Thank you. We’ll make this guide clearer."; return; }
  if (hc === "ai") return askGuide(helpArticle(ownSub)[2]);
  if (hc === "chat") return openTalk();
  if (hc === "call") return navigator.clipboard?.writeText(SUPPORT.phone).then(() => showToast("Number copied", SUPPORT.phone), () => {});
  if (hc === "email") return openSend({ title: "Email support", to: [SUPPORT.email], subject: "", from: b, plain: true, sent: (to, kind, { subject, text }) => { const t = addTicket({ subject: subject || "Email to support", topic: "Email", text }); showToast(`${t.id} sent`, "We reply within 4 working hours", ["View", () => { if (ownPage === "Help Center") openTalk(t); }]); } });
  if (hc === "train") return openForm({ title: "Book a training session", button: "Book", from: b, lead: "30 minutes on a video call with an ERP specialist, for you and your team.", fields: [["topic", "What about?", "select", { choices: HELP_TOPICS.map(([, name]) => name) }], ["day", "Day", "date", { need: true }], ["time", "Time", "select", { choices: ["10:00 AM", "11:30 AM", "2:00 PM", "4:00 PM"] }]],
    done: ({ topic, day, time }) => showToast("Session booked", `${topic} · ${shortDate(day)}, ${time}`) });
});
openOwn(currentView, route()[1]); // this file is the last one the profile menu's pages need
