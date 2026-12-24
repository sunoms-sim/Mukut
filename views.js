// Pages opened from the left rail. The address keeps track (#ai), so Back and refresh work.
const railButton = (label) => document.querySelector(`.rail button[aria-label="${label}"]`);
const VIEWS = {
  Home: { hash: "", title: "Overview", action: "Customize", icon: "nav-home-default", activeIcon: "nav-home" },
  "SIM AI": { hash: "#ai", title: "New chat", action: "New chat", icon: "nav-ai", activeIcon: "nav-ai-active" },
  Apps: { hash: "#apps", title: "Chart of accounts", action: "Add", icon: "nav-apps", activeIcon: "nav-apps-active" },
  Report: { hash: "#report", title: "Standard reports", action: "Custom", icon: "nav-report", activeIcon: "nav-report-active" },
  Setting: { hash: "#settings", title: "Setting", action: "", icon: "nav-settings", activeIcon: "nav-settings-active" },
};
let currentView = "Home";

// A page opened from Shortcuts keeps the Home menu beside it. Its address starts with #home: #home/apps/purchase-orders is #apps/purchase-orders inside Home.
const inHome = () => location.hash.startsWith("#home/");
const route = () => (inHome() ? `#${location.hash.slice(6)}` : location.hash).split("/"); // [view, page, detail]
const menuView = () => (inHome() ? "Home" : currentView); // the rail icon and sidebar that belong to the open page
// True for the shortcut's own list and what opens from it: its records and forms
function isShortcutPage(label, sub) {
  const [page, list = ""] = route(), first = sub.split("/")[0];
  if (!inHome() || VIEWS[label].hash !== page) return false;
  return label === "Report" || (label === "Apps" ? (first || FIRST_PAGE) === (list || FIRST_PAGE) : first === list);
}
function addressOf(label, sub, home) {
  const own = label === "Home" ? sub && `#${sub}` : VIEWS[label].hash + (sub && `/${sub}`); // Home has no name of its own in the address
  return home ? `#home/${own.slice(1)}` : own;
}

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
  $("prompt").value = text;
  $("prompt").dispatchEvent(new Event("input"));
  $("prompt").focus({ preventScroll: true });
}

// Highlight the open panel if there is one, otherwise the current page.
function paintRail(panel) {
  for (const [label, v] of Object.entries(VIEWS)) {
    const on = !panel && label === menuView();
    railButton(label).classList.toggle("active", on);
    railButton(label).querySelector("img").src = `assets/${on ? v.activeIcon : v.icon}.svg`;
    if (label === menuView()) railButton(label).setAttribute("aria-current", "page");
    else railButton(label).removeAttribute("aria-current");
  }
  if (window.placeRail) placeRail();
}

function showView(label) {
  const view = VIEWS[label], changed = label !== currentView, side = $("side").getAttribute("aria-label");
  currentView = label;
  document.querySelectorAll("[data-view]").forEach((el) => { el.hidden = !el.dataset.view.split(",").includes(el.parentElement === $("side") ? menuView() : label); });
  document.body.classList.toggle("view-ai", label === "SIM AI");
  document.body.classList.toggle("view-setting", label === "Setting");
  document.body.classList.toggle("view-report", label === "Report");
  document.body.classList.toggle("view-apps", label === "Apps");
  document.title = `${label === "SIM AI" ? "SIM AI" : view.title} · Mukut`;
  $("page-title").textContent = view.title;
  $("page-action").textContent = view.action;
  $("page-primary").hidden = !view.action;
  $("side").setAttribute("aria-label", menuView());
  paintRail(openOverlay);
  if (side !== menuView()) {
    document.querySelectorAll(".side > [data-view], #app-list").forEach((el) => { el.scrollTop = 0; });
    if (window.revealMenu) revealMenu();
  }
  if (changed) {
    document.querySelector(".body").scrollTop = 0;
    $("prompt").value = "";
    $("prompt").dispatchEvent(new Event("input"));
  }
}

// "sub" is a page inside a view, such as a chat: #ai/reorder
// home: beside the Home menu. Without it, only a page of the open shortcut stays there.
function goTo(label, sub = "", home = label !== "Home" && isShortcutPage(label, sub)) {
  const hash = addressOf(label, sub, home);
  if (hash !== location.hash) history.pushState(null, "", hash || location.pathname + location.search);
  syncView();
}
function syncView() {
  const [page, sub, detail] = route();
  showOverlay(null);
  showView(Object.keys(VIEWS).find((label) => VIEWS[label].hash === page) || "Home");
  openChat(page === "#ai" ? sub : null, detail);
  if (window.openDashboard) openDashboard(page);
  if (window.openApprovals) openApprovals(page === "#approvals");
  if (window.openAppPage) openAppPage(page === "#apps" ? sub : ""); // these load later and open themselves the first time
  if (window.openPrint) openOrder(page === "#apps" ? detail : "");
  if (window.openReport) openReport(page === "#report" ? sub : "");
  if (window.markShortcut) markShortcut();
  if (window.showLoading) showLoading();
}
window.addEventListener("popstate", syncView);
// A page's rail icon also brings back its collapsed sidebar. On phones the sidebar covers the page, so there it takes a second tap.
for (const label of Object.keys(VIEWS)) railButton(label).addEventListener("click", () => {
  const phone = window.matchMedia("(max-width: 760px)").matches;
  if (phone ? label === menuView() && !openOverlay : label !== "Setting") setSidebar(true, false);
  goTo(label, "", false);
});

function newChat() {
  goTo("SIM AI");
  setPrompt("");
}
$("page-action").parentElement.addEventListener("click", () => {
  if (currentView !== "SIM AI") return;
  if (openPage) AI_PAGES[openPage].onAction(); else newChat();
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-new-chat], [data-insight], [data-chat]");
  if (!el) return;
  if (el.dataset.chat) goTo("SIM AI", el.dataset.chat);
  else if (el.dataset.insight) sendMessage(INSIGHTS[+el.dataset.insight].prompt);
  else newChat();
});
