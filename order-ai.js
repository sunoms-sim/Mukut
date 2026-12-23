// SIM AI panel beside an order, opened with the AI button in the page header.
// Every question gets the demo message, as in the main chat. Conversations last until the order is closed.
const ORDER_PROMPTS = ["Summarise this PO", "Compare prices with last 3 orders", "Draft a follow-up to the vendor"];
$("od-split").insertAdjacentHTML("beforeend", `
  <aside class="oa" id="oa" aria-label="SIM AI">
    <header><h2>SIM AI</h2>
      <button type="button" id="oa-new" aria-label="New chat">${icon("chat-add")}</button>
      <button type="button" id="oa-history" aria-label="Chat history" aria-pressed="false">${icon("history")}</button>
      <button type="button" id="oa-close" aria-label="Close SIM AI">${icon("close")}</button></header>
    <div class="oa-talk" id="oa-talk"></div>
    <div class="oa-foot"><span class="oa-tag">@${ORDER_NAME}</span>
      <form class="chat-box" id="oa-form">
        <button class="round" type="button" aria-label="Add attachment">${icon("chat-add")}</button>
        <input id="oa-input" type="text" autocomplete="off" aria-label="Ask SIM AI about this PO" placeholder="Ask SIM AI about this PO…" />
        <span class="busy-text" role="status">${icon("spinner")}Responding…</span>
        <button class="round mic" type="button" aria-label="Use voice">${icon("chat-mic")}</button>
        <button class="send" id="oa-send" type="submit" aria-label="Send" disabled>${icon("chat-send")}</button>
        <button class="stop" id="oa-stop" type="button" aria-label="Stop response"><i></i></button>
      </form><small>SIM AI can make mistakes. Check important details.</small></div>
  </aside>`);

const orderAiButton = document.querySelector(".page-head .set-ai");
let orderChats = [], orderChat = null; // { title, el }
const orderPanel = { scroller: $("oa-talk"), form: $("oa-form"), input: $("oa-input"), reply: null, shown: () => $("od-split").classList.contains("oa-open") };

function setOrderAi(open) {
  $("od-split").classList.toggle("oa-open", open);
  orderAiButton.classList.toggle("oa-on", open);
  if (orderOpen) orderAiButton.setAttribute("aria-expanded", open); else orderAiButton.removeAttribute("aria-expanded");
}
// What the panel shows: the greeting, a conversation, or the list of earlier ones
function showOrderChat(next, history = false) {
  if (next !== orderChat) stopReply(orderPanel);
  orderChat = next;
  $("oa-history").setAttribute("aria-pressed", history);
  const talk = $("oa-talk");
  if (next) {
    talk.replaceChildren(next.el);
    toBottom(orderPanel);
  } else if (history) {
    talk.innerHTML = `<div class="oa-list"><h3>Chat history</h3>${orderChats.map((c, i) => `<button type="button" class="side-item" data-oa-chat="${i}"><span class="row-label">${esc(c.title)}</span></button>`).join("") || "<p>No chats about this order yet.</p>"}</div>`;
  } else {
    talk.innerHTML = `<div class="oa-start"><i>${icon("ai")}</i><p>How can I help with this purchase order?</p>${ORDER_PROMPTS.map((q) => `<button type="button" data-oa-say="${esc(q)}">${icon("ai")}${esc(q)}</button>`).join("")}</div>`;
  }
}
function resetOrderAi() {
  setOrderAi(false);
  showOrderChat(null);
  orderChats = [];
  setOrderQuestion("");
}
function setOrderQuestion(text) {
  $("oa-input").value = text;
  $("oa-send").disabled = !text.trim();
}
function askAboutOrder(text) {
  const question = text.trim();
  if (!question || orderPanel.reply) return;
  if (!orderChat) {
    const el = document.createElement("div");
    el.className = "thread";
    orderChats.unshift({ title: question, el });
    showOrderChat(orderChats[0]);
  }
  setOrderQuestion("");
  addQuestion(question, orderChat);
  write(addAnswer(demoReply, clock(), orderChat), orderPanel);
}
showOrderChat(null);

// On an order the header's AI button opens this panel; on other pages it still starts a new chat.
orderAiButton.addEventListener("click", (e) => {
  if (!orderOpen) return;
  e.stopPropagation();
  setOrderAi(!orderPanel.shown());
  if (orderPanel.shown() && window.matchMedia("(hover: hover)").matches) $("oa-input").focus({ preventScroll: true });
});
$("oa-close").addEventListener("click", () => { setOrderAi(false); orderAiButton.focus({ preventScroll: true }); });
$("oa-new").addEventListener("click", () => { showOrderChat(null); setOrderQuestion(""); $("oa-input").focus({ preventScroll: true }); });
$("oa-history").addEventListener("click", () => showOrderChat(null, $("oa-history").getAttribute("aria-pressed") !== "true"));
$("oa-input").addEventListener("input", () => setOrderQuestion($("oa-input").value));
$("oa-form").addEventListener("submit", (e) => { e.preventDefault(); askAboutOrder($("oa-input").value); });
$("oa-stop").addEventListener("click", () => stopReply(orderPanel));
$("oa-talk").addEventListener("click", (e) => {
  const { oaSay, oaChat } = e.target.closest("button")?.dataset ?? {};
  if (oaSay) askAboutOrder(oaSay);
  else if (oaChat) showOrderChat(orderChats[+oaChat]);
  else answerTool(e, orderPanel);
});
