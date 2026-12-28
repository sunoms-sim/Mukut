// Secondary nav: the line under its header, the animation when another menu opens, and the groups that fold.
// The line under the sidebar's header. In Apps the search box stays too, so there is none.
function markSide() {
  const menu = [...$("side").children].find((el) => el.dataset.view && el.offsetParent);
  $("side").classList.toggle("scrolled", Boolean(menu && menu.scrollTop > 0));
}
$("side").addEventListener("scroll", markSide, true);

// Another menu comes into focus in place: its rows rise a little and sharpen, one just after the other.
let menuMoves = [];
function revealMenu() {
  for (const a of menuMoves) a.cancel();
  menuMoves = [];
  const menu = [...$("side").children].find((el) => el.dataset.view && el.offsetParent);
  if (!menu || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rows = [...menu.querySelectorAll(".ap-find, .group, .ap-app, .side-row, .side-item, .sc-none")].filter((el) => el.offsetParent && !el.parentElement.closest(".ap-app, .side-row"));
  menuMoves = rows.map((el, i) => el.animate([{ opacity: 0, transform: "translateY(6px)", filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
    { duration: 360, delay: 14 * Math.min(i, 14), easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }));
}

// Pinned, Favorites and Recent in the sidebar fold away with a click on their name. They stay that way until the page is refreshed.
for (const button of document.querySelectorAll(".fold button")) button.addEventListener("click", () => {
  button.setAttribute("aria-expanded", button.getAttribute("aria-expanded") !== "true");
});
