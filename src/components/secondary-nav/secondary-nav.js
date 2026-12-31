// Secondary nav: the Home menu, and collapsing the sidebar. The other menus are drawn by their own pages.
const SIDE_HOME = [["Overview", "overview", true], ["Dashboard", "dashboard"], ["My approvals", "my-approvals"]];

$("side-home").innerHTML = SIDE_HOME.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}"${active ? ' aria-current="page"' : ""}>${sideIcon(img)}<span>${esc(label)}</span></button>`).join("");

// The M in the Primary nav opens the sidebar again. It is only a logo while the sidebar is open, and on pages that have none or always show it.
function markExpand() {
  const can = document.body.classList.contains("side-closed") && !document.body.matches(".view-own, .view-setting, .view-integrations");
  $("expand").disabled = !can;
  $("expand").setAttribute("aria-label", can ? "Open side menu" : "Mukut");
}
function setSidebar(open, moveFocus = true) {
  document.body.classList.toggle("side-closed", !open);
  window.shadePage?.(open);
  markExpand();
  if (moveFocus) $(open ? "collapse" : "expand").focus({ preventScroll: true });
}
$("collapse").addEventListener("click", () => setSidebar(false));
$("expand").addEventListener("click", () => setSidebar(true));

// On phones the sidebar covers the page, so start with it closed.
if (onPhone()) {
  document.body.classList.add("side-closed");
}
