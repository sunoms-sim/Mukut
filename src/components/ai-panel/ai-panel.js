// SIM AI panel beside a list or an order in Apps, My approvals and the settings pages, opened with the AI button in the page header.
// Every question gets the demo message, as in the main chat. The conversations are the same ones as on the SIM AI page; each page remembers which one it was showing.
const ORDER_PROMPTS = ["Summarise this PO", "Compare prices with last 3 orders", "Draft a follow-up to the vendor"];
const PANEL_NOTE = "SIM AI can make mistakes. Check important details.";
const APPROVAL_PROMPTS = ["What should I approve first?", "Summarise my pending requests", "Show overdue approvals"];
const SETTING_AI = { // the settings pages: what the panel says there
  Setting: ["General Settings", "Ask about these settings…", "How can I help with your company settings?", ["What should I set up first?", "Explain the fiscal year settings", "Check my registration details"]],
  Profile: ["Profile", "Ask about your account…", "How can I help with your account?", ["How do I keep my account safe?", "Who approves while I’m away?", "Which devices am I signed in on?"]],
  Personalization: ["Personalization", "Ask about personalization…", "How can I help you personalize SIM?", ["Which theme is best for long days?", "Show more rows on my screen", "Which apps do I use most?"]],
  Accessibility: ["Accessibility", "Ask about accessibility…", "How can I make SIM easier to use?", ["Make text easier to read", "Which colour filter is right for me?", "Set it up for keyboard only"]],
  "Keyboard shortcuts": ["Keyboard shortcuts", "Ask about shortcuts…", "Which shortcut are you looking for?", ["Which ones should I learn first?", "How do I approve without the mouse?", "Turn off single-letter shortcuts"]],
  Subscription: ["Subscription", "Ask about your plan…", "How can I help with your plan?", ["Do we have enough seats?", "Why did the AI credits go up?", "Compare Business and Enterprise"]],
  "Help Center": ["Help Center", "Ask how to do something…", "What do you need help with?", ["How do I approve purchase orders?", "How do I file a VAT return?", "How do I add a new user?"]],
};
const LIST_PROMPTS = ["Summarise this list", "Show what needs attention", "Compare with last month"];
$("od-split").insertAdjacentHTML("beforeend", `
  <aside class="oa" id="oa" aria-label="SIM AI">
    <header><h2>SIM AI</h2><button type="button" id="oa-full" aria-label="Open the SIM AI page" title="Open full page">${icon("oa-link")}</button><span></span>
      <button type="button" id="oa-new" aria-label="New chat">${icon("chat-add")}</button>
      <button type="button" id="oa-history" aria-label="Chat history" aria-pressed="false">${icon("history")}</button>
      <button type="button" id="oa-close" aria-label="Close SIM AI">${icon("close")}</button></header>
    <div class="oa-talk" id="oa-talk"></div>
    <div class="oa-foot">
      <form class="chat-box" id="oa-form">
        <button class="round" type="button" title="Add files or a project" aria-label="Add files or a project">${icon("chat-add")}</button>
        <textarea id="oa-input" rows="1"></textarea>
        <span class="busy-text" role="status">${icon("spinner")}Responding…</span>
        <button class="round mic" type="button" aria-label="Use voice">${icon("chat-mic")}</button>
        <button class="send" id="oa-send" type="submit" title="Send" aria-label="Send" disabled>${icon("chat-send")}</button>
        <button class="stop" id="oa-stop" type="button" title="Stop" aria-label="Stop response"><i></i></button>
      </form><small id="oa-note" role="status">${PANEL_NOTE}</small></div>
  </aside>`);

const aiButton = document.querySelector(".page-head .set-ai");
const aiBeside = () => currentView === "Apps" || Boolean(SETTING_AI[currentView]) || document.body.classList.contains("in-approvals"); // pages with this panel
const aiPlaces = {}; // one per page: its texts, the chat that is showing, and whether a next question is about the page (its name in the box)
let aiPlace = { key: "", chat: null, tagged: true }, panelNoteTimer;
const aiPanel = { scroller: $("oa-talk"), form: $("oa-form"), input: $("oa-input"), reply: null, shown: () => $("oa").parentElement.classList.contains("oa-open") };

function setAppAi(open) {
  if (open) {
    window.closeTalk?.(); // the support chat in the Help Center
    if (orderPanel) openOrderPanel(null);
    openCustomize(false);
    for (const t of tables) t.customize(false);
  }
  $("oa").parentElement.classList.toggle("oa-open", open);
  aiButton.classList.toggle("oa-on", open);
  if (aiBeside()) aiButton.setAttribute("aria-expanded", open); else aiButton.removeAttribute("aria-expanded");
}
// What the panel shows: the greeting or a conversation
const panelAbout = () => ({ record: orderRecord(), tag: aiPlace.tagged ? aiPlace.tag : "" });
const orderRecord = () => (orderOpen && !inEntry ? `${shownPage}/${ORDER_PAGE}` : null);
function showAiChat(next) {
  if (next !== aiPlace.chat) stopReply(aiPanel);
  aiPlace.chat = next;
  $("oa-history").setAttribute("aria-pressed", "false");
  const tag = next ? next.tag : aiPlace.tagged && aiPlace.tag;
  panelBox.about(tag, () => { if (next) next.tag = ""; else aiPlace.tagged = false; showAiChat(next); });
  $("oa-input").placeholder = tag ? aiPlace.ask : "Ask SIM AI anything…";
  $("oa-input").setAttribute("aria-label", $("oa-input").placeholder.replace("…", ""));
  const talk = $("oa-talk");
  if (next) {
    next.el.hidden = false;
    talk.replaceChildren(next.el);
    toBottom(aiPanel);
  } else {
    talk.innerHTML = `<div class="oa-start"><i>${icon("ai")}</i><p>${esc(aiPlace.hello)}</p>${aiPlace.prompts.map((q) => `<button type="button" data-oa-say="${esc(q)}">${icon("ai")}${esc(q)}</button>`).join("")}</div>`;
  }
}
// The same Pinned and Recent chats as in the SIM AI sidebar
function showAiHistory() {
  $("oa-history").setAttribute("aria-pressed", "true");
  const list = (from) => [...$(from).querySelectorAll("[data-chat]")].map(({ dataset: { chat: id } }) => `<button type="button" class="side-item${chats[id] === aiPlace.chat ? " active" : ""}" data-oa-chat="${id}"><span class="row-label">${esc(chats[id].title)}</span></button>`).join("");
  $("oa-talk").innerHTML = `<div class="oa-list"><h3 class="group">Pinned</h3>${list("ai-pinned")}<h3 class="group">Recent</h3>${list("ai-recent")}</div>`;
  $("oa-talk").scrollTop = 0;
}
// Called whenever the page changes: moves the panel to that page and shows what it had there.
// It stays open while moving between a list and its orders, and closes on leaving them.
function syncAppAi() {
  if (!aiBeside()) {
    stopReply(aiPanel);
    setAppAi(false);
    return;
  }
  const approvals = currentView === "Home", setting = SETTING_AI[currentView], key = setting ? currentView : approvals ? "approvals" : orderAt || shownPage, was = aiPlace;
  if (key === was.key) return setAppAi(aiPanel.shown());
  stopReply(aiPanel);
  const open = aiPanel.shown(), name = orderOpen || approvals || setting ? "" : APP_PAGES[shownPage].name;
  aiPlace = aiPlaces[key] ??= { key, chat: null, tagged: true, ...(setting ? { tag: setting[0], ask: setting[1], hello: setting[2], prompts: setting[3] } : orderOpen
    ? { tag: inEntry ? "New PO" : ORDER_NAME, ask: "Ask SIM AI about this PO…", hello: "How can I help with this purchase order?", prompts: ORDER_PROMPTS }
    : approvals ? { tag: "My approvals", ask: "Ask about your approvals…", hello: "How can I help with your approvals?", prompts: APPROVAL_PROMPTS }
    : { tag: name, ask: "Ask SIM AI about this list…", hello: `How can I help with ${/^[A-Z]{2}/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}?`, prompts: LIST_PROMPTS }) };
  setAppAi(false);
  if (setting) document.querySelector(".page").append($("oa"));
  else $(orderOpen ? "od-split" : approvals ? "rq-split" : "po-split").append($("oa"));
  setAppAi(open);
  was.draft = panelBox.state(); // each page keeps what was typed there
  panelBox.put(aiPlace.draft);
  showAiChat(aiPlace.chat);
}
function askAppAi(said) { // a text, or what the chat box gave
  const asked = typeof said === "string" ? { text: said } : said, title = titleOf(asked);
  if (!title || aiPanel.reply) return;
  const to = aiPlace.chat ?? startChat(title, panelAbout());
  showAiChat(to);
  addQuestion({ ...asked, text: asked.text.trim() }, to);
  write(addAnswer(answerFor(to, asked), clock(), to), aiPanel);
}
function panelNote(text) {
  $("oa-note").textContent = text;
  clearTimeout(panelNoteTimer);
  panelNoteTimer = setTimeout(() => { $("oa-note").textContent = PANEL_NOTE; }, 5000);
}
const panelBox = chatBox($("oa-form"), { send: askAppAi, note: panelNote, tools: true });

// On these pages the header's AI button opens this panel; on other pages it still starts a new chat.
aiButton.addEventListener("click", (e) => {
  if (!aiBeside()) return;
  e.stopPropagation();
  setAppAi(!aiPanel.shown());
  if (aiPanel.shown() && !aiPlace.chat) aiPlace.tagged = true; // opened afresh: about this page again
  if (aiPanel.shown()) showAiChat(aiPlace.chat);
  if (aiPanel.shown() && window.matchMedia("(hover: hover)").matches) $("oa-input").focus({ preventScroll: true });
});
$("oa-close").addEventListener("click", () => { setAppAi(false); aiButton.focus({ preventScroll: true }); });
// The full SIM AI page, with the same conversation or the question typed so far
$("oa-full").addEventListener("click", () => leaveFirst(() => {
  const { chat: current } = aiPlace, typed = panelBox.state(), job = detachReply(aiPanel), about = panelAbout();
  goTo("SIM AI", current ? current.id : "");
  attachReply(job, mainChat);
  if (!current) {
    nextAbout = about;
    showChatTag();
  }
  promptBox.put(typed);
  $("prompt").focus({ preventScroll: true });
  panelBox.put();
}));
$("oa-new").addEventListener("click", () => { aiPlace.tagged = false; showAiChat(null); panelBox.put(); $("oa-input").focus({ preventScroll: true }); });
$("oa-history").addEventListener("click", () => { if ($("oa-history").getAttribute("aria-pressed") === "true") showAiChat(aiPlace.chat); else showAiHistory(); });
$("oa-stop").addEventListener("click", () => stopReply(aiPanel));
$("oa-talk").addEventListener("click", (e) => {
  const { oaSay, oaChat, say, demo } = e.target.closest("button")?.dataset ?? {};
  if (oaSay || say) askAppAi(oaSay || say);
  else if (oaChat) showAiChat(chats[oaChat]);
  else if (demo) panelNote(`“${demo}” isn't connected in this demo, so nothing was changed or sent.`); // the same as in the main chat
  else answerTool(e, aiPanel);
});
