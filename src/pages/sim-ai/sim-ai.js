// SIM AI: its menu, the New chat page and the suggestions.
// SIM AI page content (sample data from the design)
const AI_NAV = [["New Chat", "ai-new-chat", ""], ["Scheduled tasks", "ai-scheduled", "scheduled"], ["Prompt library", "ai-prompts", "prompts"]];
const AI_PINNED = ["reorder", "quotes"];
const AI_RECENT = ["check-in", "shipping", "label", "delivery", "vat"];
const INSIGHTS = [
  { tone: "critical", agent: "Sales agent", title: "17 orders are late this week", detail: "৳ 6,12,400 at risk across 9 customers", action: "Review orders", prompt: "Review the 17 orders that are late this week" },
  { tone: "warning", agent: "Inventory agent", title: "Low stock in Gazipur", detail: "12 items below reorder level", action: "Create reorder", prompt: "Create a reorder for the 12 low stock items in Gazipur" },
  { tone: "info", agent: "Sales agent", title: "Quote for Meghna Traders", detail: "Uses last order and contract prices", action: "Draft quotation", prompt: "Draft a quotation for Meghna Traders using their last order and contract prices" },
];

const chatItems = (ids) => ids.map((id) => `<button type="button" class="side-item" data-chat="${id}"><span class="row-label">${esc(SAMPLE_CHATS[id][0])}</span></button>`).join("");
$("ai-nav").innerHTML = AI_NAV.map(([label, img, page]) => `
  <button type="button" class="side-item" ${page ? `data-chat="${page}"` : "data-new-chat"}>${sideIcon(img)}<span>${esc(label)}</span></button>`).join("");
$("ai-pinned").innerHTML = chatItems(AI_PINNED);
$("ai-recent").innerHTML = chatItems(AI_RECENT);
$("insights").innerHTML = INSIGHTS.map((c, i) => `
  <button type="button" class="insight" data-insight="${i}">
    <span class="insight-from"><i>${icon("tone-" + c.tone)}</i>${esc(c.agent)}</span>
    <span class="insight-text"><strong>${esc(c.title)}</strong><span>${esc(c.detail)}</span></span>
    <span class="insight-action">${esc(c.action)}${icon("arrow-link")}</span>
  </button>`).join("");

function setPrompt(text) {
  promptBox.put({ text });
  $("prompt").focus({ preventScroll: true });
}

function newChat() {
  temporary = false;
  goTo("SIM AI");
  setPrompt("");
}
$("page-action").parentElement.addEventListener("click", () => {
  if (currentView !== "SIM AI") return;
  if (openPage) AI_PAGES[openPage].onAction();
  else { // Temporary chat: on for a new chat, or off again
    const on = !(chat ? chat.temporary : temporary);
    temporary = on;
    goTo("SIM AI");
    $("prompt").focus({ preventScroll: true });
  }
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-new-chat], [data-insight], [data-chat]");
  if (!el) return;
  if (el.dataset.chat) goTo("SIM AI", el.dataset.chat);
  else if (el.dataset.insight) sendMessage(INSIGHTS[+el.dataset.insight].prompt);
  else newChat();
});
