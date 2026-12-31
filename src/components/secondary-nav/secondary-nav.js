// Secondary nav: the Home menu, and collapsing the sidebar. The other menus are drawn by their own pages.
const SIDE_HOME = [["Overview", "overview", true], ["Dashboard", "dashboard"], ["My approvals", "my-approvals"]];

$("side-home").innerHTML = SIDE_HOME.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}"${active ? ' aria-current="page"' : ""}>${sideIcon(img)}<span>${esc(label)}</span></button>`).join("");

// The M in the Primary nav. On Home, Apps, SIM AI and Report it opens the collapsed sidebar, and is only a logo while that is open.
// Everywhere else (Setting, the profile menu's pages, an open panel such as Search) it goes to Home. Its icon under the mouse shows which.
let markDoes = "";
function markExpand() {
  markDoes = openOverlay || !["Home", "Apps", "SIM AI", "Report"].includes(currentView) ? "home" : document.body.classList.contains("side-closed") ? "open" : "";
  $("expand").disabled = !markDoes;
  $("expand").setAttribute("aria-label", { home: "Go to Overview", open: "Open side menu", "": "Mukut" }[markDoes]);
  if (markDoes) $("expand").querySelector("img").src = `assets/icons/${markDoes === "home" ? "overview" : "sidebar"}.svg`;
}
function setSidebar(open, moveFocus = true) {
  document.body.classList.toggle("side-closed", !open);
  window.shadePage?.(open);
  markExpand();
  if (moveFocus) $(open ? "collapse" : "expand").focus({ preventScroll: true });
}
$("collapse").addEventListener("click", () => setSidebar(false));
$("expand").addEventListener("click", () => (markDoes === "home" ? railButton("Home").click() : setSidebar(true)));

// On phones the sidebar covers the page, so start with it closed.
if (onPhone()) {
  document.body.classList.add("side-closed");
}
