// SIM AI panel beside a list or an order in Apps, opened with the AI button in the page header.
// Every question gets the demo message, as in the main chat. Each page keeps its own conversations until the site is reloaded.
const ORDER_PROMPTS = ["Summarise this PO", "Compare prices with last 3 orders", "Draft a follow-up to the vendor"];
const LIST_PROMPTS = ["Summarise this list", "Show what needs attention", "Compare with last month"];
$("od-split").insertAdjacentHTML("beforeend", `
  <aside class="oa" id="oa" aria-label="SIM AI">
    <header><h2>SIM AI</h2>
      <button type="button" id="oa-new" aria-label="New chat">${icon("chat-add")}</button>
      <button type="button" id="oa-history" aria-label="Chat history" aria-pressed="false">${icon("history")}</button>
      <button type="button" id="oa-close" aria-label="Close SIM AI">${icon("close")}</button></header>
    <div class="oa-talk" id="oa-talk"></div>
    <div class="oa-foot"><span class="oa-tag" id="oa-tag"></span>
      <form class="chat-box" id="oa-form">
        <button class="round" type="button" aria-label="Add attachment">${icon("chat-add")}</button>
        <input id="oa-input" type="text" autocomplete="off" />
        <span class="busy-text" role="status">${icon("spinner")}Responding…</span>
        <button class="round mic" type="button" aria-label="Use voice">${icon("chat-mic")}</button>
        <button class="send" id="oa-send" type="submit" aria-label="Send" disabled>${icon("chat-send")}</button>
        <button class="stop" id="oa-stop" type="button" aria-label="Stop response"><i></i></button>
      </form><small>SIM AI can make mistakes. Check important details.</small></div>
  </aside>`);

const aiButton = document.querySelector(".page-head .set-ai");
const aiPlaces = {}; // one per page: its texts, its chats { title, el } and the chat that is showing
let aiPlace = { key: "", chats: [], chat: null };
const aiPanel = { scroller: $("oa-talk"), form: $("oa-form"), input: $("oa-input"), reply: null, shown: () => $("oa").parentElement.classList.contains("oa-open") };

function setAppAi(open) {
  $("oa").parentElement.classList.toggle("oa-open", open);
  aiButton.classList.toggle("oa-on", open);
  if (currentView === "Apps") aiButton.setAttribute("aria-expanded", open); else aiButton.removeAttribute("aria-expanded");
}
// What the panel shows: the greeting, a conversation, or the list of earlier ones
function showAiChat(next, history = false) {
  if (next !== aiPlace.chat) stopReply(aiPanel);
  aiPlace.chat = next;
  $("oa-history").setAttribute("aria-pressed", history);
  const talk = $("oa-talk");
  if (next) {
    talk.replaceChildren(next.el);
    toBottom(aiPanel);
  } else if (history) {
    talk.innerHTML = `<div class="oa-list"><h3>Chat history</h3>${aiPlace.chats.map((c, i) => `<button type="button" class="side-item" data-oa-chat="${i}"><span class="row-label">${esc(c.title)}</span></button>`).join("") || "<p>No chats on this page yet.</p>"}</div>`;
  } else {
    talk.innerHTML = `<div class="oa-start"><i>${icon("ai")}</i><p>${esc(aiPlace.hello)}</p>${aiPlace.prompts.map((q) => `<button type="button" data-oa-say="${esc(q)}">${icon("ai")}${esc(q)}</button>`).join("")}</div>`;
  }
}
// Called whenever the page changes: moves the panel to that page and shows its own conversations.
// It stays open while moving between a list and its orders, and closes on leaving Apps.
function syncAppAi() {
  if (currentView !== "Apps") {
    stopReply(aiPanel);
    setAppAi(false);
    return;
  }
  const key = orderOpen ? ORDER_PAGE : shownPage, was = aiPlace;
  if (key === was.key) return setAppAi(aiPanel.shown());
  stopReply(aiPanel);
  const open = aiPanel.shown(), name = orderOpen ? "" : APP_PAGES[shownPage].name;
  aiPlace = aiPlaces[key] ??= { key, chats: [], chat: null, ...(orderOpen
    ? { tag: ORDER_NAME, ask: "Ask SIM AI about this PO…", hello: "How can I help with this purchase order?", prompts: ORDER_PROMPTS }
    : { tag: name, ask: "Ask SIM AI about this list…", hello: `How can I help with ${/^[A-Z]{2}/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}?`, prompts: LIST_PROMPTS }) };
  setAppAi(false);
  $(orderOpen ? "od-split" : "po-split").append($("oa"));
  setAppAi(open);
  $("oa-tag").textContent = `@${aiPlace.tag}`;
  $("oa-input").placeholder = aiPlace.ask;
  $("oa-input").setAttribute("aria-label", aiPlace.ask.replace("…", ""));
  setAiQuestion("");
  showAiChat(aiPlace.chat);
}
function setAiQuestion(text) {
  $("oa-input").value = text;
  $("oa-send").disabled = !text.trim();
}
function askAppAi(text) {
  const question = text.trim();
  if (!question || aiPanel.reply) return;
  if (!aiPlace.chat) {
    const el = document.createElement("div");
    el.className = "thread";
    aiPlace.chats.unshift({ title: question, el });
    showAiChat(aiPlace.chats[0]);
  }
  setAiQuestion("");
  addQuestion(question, aiPlace.chat);
  write(addAnswer(demoReply, clock(), aiPlace.chat), aiPanel);
}
syncAppAi();

// In Apps the header's AI button opens this panel; on other pages it still starts a new chat.
aiButton.addEventListener("click", (e) => {
  if (currentView !== "Apps") return;
  e.stopPropagation();
  setAppAi(!aiPanel.shown());
  if (aiPanel.shown() && window.matchMedia("(hover: hover)").matches) $("oa-input").focus({ preventScroll: true });
});
$("oa-close").addEventListener("click", () => { setAppAi(false); aiButton.focus({ preventScroll: true }); });
$("oa-new").addEventListener("click", () => { showAiChat(null); setAiQuestion(""); $("oa-input").focus({ preventScroll: true }); });
$("oa-history").addEventListener("click", () => showAiChat(null, $("oa-history").getAttribute("aria-pressed") !== "true"));
$("oa-input").addEventListener("input", () => setAiQuestion($("oa-input").value));
$("oa-form").addEventListener("submit", (e) => { e.preventDefault(); askAppAi($("oa-input").value); });
$("oa-stop").addEventListener("click", () => stopReply(aiPanel));
$("oa-talk").addEventListener("click", (e) => {
  const { oaSay, oaChat } = e.target.closest("button")?.dataset ?? {};
  if (oaSay) askAppAi(oaSay);
  else if (oaChat) showAiChat(aiPlace.chats[+oaChat]);
  else answerTool(e, aiPanel);
});
