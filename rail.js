// Primary nav: a tile that glides to the page or panel that is open, and one name tag that follows the pointer.
const rail = document.querySelector(".rail");
rail.insertAdjacentHTML("afterbegin", '<span class="rail-mark" aria-hidden="true"></span>');
rail.insertAdjacentHTML("beforeend", '<span class="rail-tip" aria-hidden="true"></span>');
const railMark = rail.querySelector(".rail-mark"), railTip = rail.querySelector(".rail-tip");
const SEARCH_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
for (const img of rail.querySelectorAll(".rail-item img")) new Image().src = img.src.replace("-default", "").replace(/(-active)?\.svg/, "-active.svg").replace("nav-home-active", "nav-home"); // no blink the first time

const railTop = (el) => el.getBoundingClientRect().top - rail.getBoundingClientRect().top;
// Called whenever another page or panel is highlighted. The profile photo has its own ring instead of the tile.
function placeRail(glide = true) {
  markSide();
  const item = rail.querySelector(".rail-item.active");
  const jump = !glide || !railMark.classList.contains("on");
  railMark.classList.toggle("on", Boolean(item));
  if (!item) return;
  if (jump) railMark.classList.add("still");
  railMark.style.transform = `translateY(${railTop(item)}px)`;
  if (jump) { railMark.offsetTop; railMark.classList.remove("still"); }
}
// The line under the sidebar's header. In Apps the search box stays too, so there is none.
function markSide() {
  const menu = [...$("side").children].find((el) => el.dataset.view && el.offsetParent);
  $("side").classList.toggle("scrolled", Boolean(menu && menu.scrollTop > 0));
}
$("side").addEventListener("scroll", markSide, true);
placeRail(false);
addEventListener("resize", () => placeRail(false));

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

// The first name waits a moment; while it is showing, it glides straight to the next icon.
let tipTimer = 0;
function showRailTip(button, wait) {
  clearTimeout(tipTimer);
  if (button.getAttribute("aria-expanded") === "true") return hideRailTip();
  const shown = railTip.classList.contains("on");
  tipTimer = setTimeout(() => {
    const name = button.getAttribute("aria-label");
    railTip.innerHTML = `${esc(name)}${name === "Search" ? `<kbd>${SEARCH_KEYS}</kbd>` : ""}`;
    if (!shown) railTip.classList.add("still");
    railTip.style.top = `${railTop(button) + button.offsetHeight / 2}px`;
    if (!shown) { railTip.offsetTop; railTip.classList.remove("still"); }
    railTip.classList.add("on");
  }, shown ? 0 : wait);
}
function hideRailTip(wait = 0) {
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => railTip.classList.remove("on"), wait);
}
let tabbing = false; // names also show when moving with the Tab key, but not when a closed panel hands the focus back
document.addEventListener("keydown", (e) => { tabbing = e.key === "Tab"; }, true);
document.addEventListener("pointerdown", () => { tabbing = false; }, true);
for (const button of rail.querySelectorAll("button")) {
  button.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") showRailTip(button, 160); });
  button.addEventListener("pointerleave", () => hideRailTip(90)); // long enough to cross the gap to the next icon
  button.addEventListener("focus", () => { if (tabbing) showRailTip(button, 0); });
  button.addEventListener("blur", () => hideRailTip());
  button.addEventListener("click", () => hideRailTip());
}

// Pinned and Recent in the sidebar fold away with a click on their name. They stay that way until the page is refreshed.
for (const button of document.querySelectorAll(".fold button")) button.addEventListener("click", () => {
  button.setAttribute("aria-expanded", button.getAttribute("aria-expanded") !== "true");
});
