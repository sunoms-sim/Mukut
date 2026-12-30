// Profile menu, opened from the photo in the left rail. Sample account from the design.
const ME_MENU = [["Profile", "me-profile"], ["Personalization", "me-personalization"], ["Keyboard shortcuts", "me-keyboard"], ["Accessibility", "me-accessibility"], ["Integrations", "set-integrations"], ["Subscription", "me-subscription", "Active"], ["Help Center", "me-help"]];
const WORKSPACES = [["Dhaka HQ", "Procurement · Purchase Manager"], ["Gazipur Factory", "Inventory · Store Supervisor"]];
let workspace = 0;

$("me-menu").innerHTML = ME_MENU.map(([label, img, badge]) => `
  <button type="button" class="me-item" data-me="${esc(label)}">${icon(img)}<span>${esc(label)}</span>${badge ? `<span class="me-badge">${esc(badge)}</span>` : ""}${icon("me-chevron")}</button>`).join("");

function drawWorkspaces() {
  $("me-spaces").innerHTML = WORKSPACES.map(([name, role], i) => `
    <button type="button" class="me-space" role="radio" aria-checked="${i === workspace}" data-space="${i}">
      <img src="assets/images/logo.png" width="24" height="24" alt="" /><span><strong>${esc(name)}</strong><small>${esc(role)}</small></span><img class="me-check" src="assets/icons/me-check.svg" alt="" /></button>`).join("");
}
drawWorkspaces();

$("me").addEventListener("click", (e) => {
  const el = e.target.closest("[data-space]");
  if (!el) return;
  workspace = +el.dataset.space;
  drawWorkspaces();
  $("me-spaces").children[workspace].focus();
});

addOverlay("Your profile", {
  el: $("me"), icon: "avatar", ext: "png", light: true,
  onOpen() {
    $("me").scrollTop = 0;
    $("me").focus({ preventScroll: true });
  },
});
