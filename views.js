// Pages opened from the left rail. The address keeps track (#ai), so Back and refresh work.
const railButton = (label) => document.querySelector(`.rail-item[aria-label="${label}"]`);
const VIEWS = {
  Home: { hash: "", title: "Overview", action: "Customize", icon: "nav-home-default", activeIcon: "nav-home" },
  "SIM AI": { hash: "#ai", title: "New chat", action: "New chat", icon: "nav-ai", activeIcon: "nav-ai-active" },
};
let currentView = "Home";

// SIM AI page content (sample data from the design)
const AI_NAV = [["New Chat", "ai-new-chat", true], ["Scheduled tasks", "ai-scheduled"], ["Prompt library", "ai-prompts"]];
const AI_PINNED = ["Reorder packaging materials", "Compare supplier quotes"];
const AI_RECENT = ["Schedule supplier check-in", "Review shipping cost estimates", "Update product label artwork", "Confirm delivery dates", "Compare supplier quotes", "VAT return checklist"];
const INSIGHTS = [
  { tone: "critical", agent: "Sales agent", title: "17 orders are late this week", detail: "৳ 6,12,400 at risk across 9 customers", action: "Review orders", prompt: "Review the 17 orders that are late this week" },
  { tone: "warning", agent: "Inventory agent", title: "Low stock in Gazipur", detail: "12 items below reorder level", action: "Create reorder", prompt: "Create a reorder for the 12 low stock items in Gazipur" },
  { tone: "info", agent: "Sales agent", title: "Quote for Meghna Traders", detail: "Uses last order and contract prices", action: "Draft quotation", prompt: "Draft a quotation for Meghna Traders using their last order and contract prices" },
];

const plainItems = (names) => names.map((n) => `<button type="button" class="side-item" data-soon="${esc(n)}"><span class="row-label">${esc(n)}</span></button>`).join("");
$("ai-nav").innerHTML = AI_NAV.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}" ${active ? 'aria-current="page" data-new-chat' : `data-soon="${esc(label)}"`}>${icon(img)}<span>${esc(label)}</span></button>`).join("");
$("ai-pinned").innerHTML = plainItems(AI_PINNED).replace('data-soon="Reorder packaging materials"', 'data-chat="reorder"');
$("ai-recent").innerHTML = plainItems(AI_RECENT);
$("insights").innerHTML = INSIGHTS.map((c, i) => `
  <button type="button" class="insight" data-insight="${i}">
    <span class="insight-from"><i>${icon("tone-" + c.tone)}</i>${esc(c.agent)}</span>
    <span class="insight-text"><strong>${esc(c.title)}</strong><span>${esc(c.detail)}</span></span>
    <span class="insight-action">${esc(c.action)}${icon("arrow-link")}</span>
  </button>`).join("");

function setPrompt(text) {
  $("prompt").value = text;
  $("prompt").dispatchEvent(new Event("input"));
  $("prompt").focus({ preventScroll: true });
}

// Highlight the open panel if there is one, otherwise the current page.
function paintRail(panel) {
  for (const [label, v] of Object.entries(VIEWS)) {
    const on = !panel && label === currentView;
    railButton(label).classList.toggle("active", on);
    railButton(label).querySelector("img").src = `assets/${on ? v.activeIcon : v.icon}.svg`;
    if (label === currentView) railButton(label).setAttribute("aria-current", "page");
    else railButton(label).removeAttribute("aria-current");
  }
}

function showView(label) {
  const view = VIEWS[label], changed = label !== currentView;
  currentView = label;
  document.querySelectorAll("[data-view]").forEach((el) => { el.hidden = el.dataset.view !== label; });
  document.body.classList.toggle("view-ai", label === "SIM AI");
  document.title = `${label === "SIM AI" ? "SIM AI" : view.title} · Mukut`;
  $("page-title").textContent = view.title;
  $("page-action").textContent = view.action;
  $("side").setAttribute("aria-label", label);
  paintRail(openOverlay);
  if (changed) {
    document.querySelector(".body").scrollTop = $("side").scrollTop = 0;
    $("prompt").value = "";
    $("prompt").dispatchEvent(new Event("input"));
  }
}

// "sub" is a page inside a view, such as a chat: #ai/reorder
function goTo(label, sub = "") {
  const hash = VIEWS[label].hash + (sub && `/${sub}`);
  if (hash !== location.hash) history.pushState(null, "", hash || location.pathname + location.search);
  syncView();
}
function syncView() {
  const [page, sub] = location.hash.split("/");
  showOverlay(null);
  showView(page === "#ai" ? "SIM AI" : "Home");
  openChat(page === "#ai" ? sub : null);
}
window.addEventListener("popstate", syncView);
for (const label of Object.keys(VIEWS)) railButton(label).addEventListener("click", () => goTo(label));

function newChat() {
  goTo("SIM AI");
  setPrompt("");
}
$("page-action").parentElement.addEventListener("click", () => { if (currentView === "SIM AI") newChat(); });
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-new-chat], [data-soon], [data-insight], [data-chat]");
  if (!el) return;
  if (el.dataset.chat) goTo("SIM AI", el.dataset.chat);
  else if (el.dataset.insight) sendMessage(INSIGHTS[+el.dataset.insight].prompt);
  else if (el.dataset.soon) showNote(`“${el.dataset.soon}” doesn't have a page yet. This is a design preview.`);
  else newChat();
});
