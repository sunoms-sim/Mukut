// Secondary nav: the Home menu, and collapsing the sidebar. The other menus are drawn by their own pages.
const SIDE_HOME = [["Overview", "overview", true], ["Dashboard", "dashboard"], ["My approvals", "my-approvals"]];

$("side-home").innerHTML = SIDE_HOME.map(([label, img, active]) => `
  <button type="button" class="side-item${active ? " active" : ""}"${active ? ' aria-current="page"' : ""}>${sideIcon(img)}<span>${esc(label)}</span></button>`).join("");

function setSidebar(open, moveFocus = true) {
  document.body.classList.toggle("side-closed", !open);
  if (moveFocus) $(open ? "collapse" : "expand").focus({ preventScroll: true });
}
$("collapse").addEventListener("click", () => setSidebar(false));
$("expand").addEventListener("click", () => setSidebar(true));

// On phones the sidebar covers the page, so start with it closed.
if (window.matchMedia("(max-width: 760px)").matches) {
  document.body.classList.add("side-closed");
}
