// Profile menu, opened from the photo in the left rail. Sample account from the design.
const ME_MENU = [["Profile", "me-profile"], ["Personalization", "me-personalization"], ["Keyboard shortcuts", "me-keyboard"], ["Accessibility", "me-accessibility"], ["Subscription", "me-subscription", "Active"], ["Help Center", "me-help"]];
const WORKSPACES = [["Dhaka HQ", "Procurement · Purchase Manager"], ["Gazipur Factory", "Inventory · Store Supervisor"]];
let workspace = 0;

$("me-menu").innerHTML = ME_MENU.map(([label, img, badge]) => `
  <button type="button" class="me-item" data-me="${esc(label)}">${icon(img)}<span>${esc(label)}</span>${badge ? `<span class="me-badge">${esc(badge)}</span>` : ""}${icon("me-chevron")}</button>`).join("");

function drawWorkspaces() {
  $("me-spaces").innerHTML = WORKSPACES.map(([name, role], i) => `
    <button type="button" class="me-space" role="radio" aria-checked="${i === workspace}" data-space="${i}">
      <img src="assets/logo.png" width="24" height="24" alt="" /><span><strong>${esc(name)}</strong><small>${esc(role)}</small></span><img class="me-check" src="assets/me-check.svg" alt="" /></button>`).join("");
}
drawWorkspaces();

$("me").addEventListener("click", (e) => {
  const el = e.target.closest("[data-me], [data-space]");
  if (!el) return;
  if (el.dataset.space) {
    workspace = +el.dataset.space;
    drawWorkspaces();
    $("me-spaces").children[workspace].focus();
    $("me-note").textContent = `Switched to ${WORKSPACES[workspace][0]}. The sample data stays the same in this demo.`;
  } else if (el.dataset.me === "Log out") $("me-note").textContent = "There's no real account in this demo, so you stay signed in.";
  else $("me-note").textContent = `“${el.dataset.me}” doesn't have a page yet. This is a design preview.`;
});

addOverlay("Your profile", {
  el: $("me"), icon: "avatar", ext: "png", light: true,
  onOpen() {
    $("me-note").textContent = "";
    $("me").scrollTop = 0;
    $("me").focus({ preventScroll: true });
  },
});
