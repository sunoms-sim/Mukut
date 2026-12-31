// Panels that open from the left rail (Search, Quick Add, profile, alerts). Only one is open at a time.
const overlays = {}; // name -> { el, icon, ext, src (instead of icon), light, onOpen, onClose }
let openOverlay = null;

function showOverlay(name) {
  if (name === openOverlay) return;
  if (name && onPhone()) setSidebar(false, false); // one sheet at a time
  overlays[openOverlay]?.onClose?.();
  openOverlay = name;
  for (const [label, o] of Object.entries(overlays)) {
    const on = label === name;
    o.el.hidden = !on;
    railButton(label).classList.toggle("active", on);
    railButton(label).querySelector("img").src = o.src ?? `assets/${o.ext ? "images" : "icons"}/${o.icon}${on ? "-active" : ""}.${o.ext || "svg"}`;
    railButton(label).setAttribute("aria-expanded", on);
  }
  paintRail(name);
  $("scrim").hidden = !name;
  $("scrim").classList.toggle("light", Boolean(name && overlays[name].light));
  $("side").inert = document.querySelector(".page").inert = Boolean(name);
  window.markExpand?.();
  if (name) overlays[name].onOpen();
}

function closeOverlay() {
  const from = openOverlay;
  showOverlay(null);
  if (from) (onPhone() ? document.querySelector(`[data-mb="${from}"]`) ?? $("mb-menu") : railButton(from)).focus({ preventScroll: true });
}

function addOverlay(label, options) {
  overlays[label] = options;
  railButton(label).setAttribute("aria-expanded", "false");
  railButton(label).addEventListener("click", () => (openOverlay === label ? closeOverlay() : showOverlay(label)));
  options.el.querySelector("[data-close]").addEventListener("click", closeOverlay);
}

$("scrim").addEventListener("click", closeOverlay);
// The Primary nav still works beside a pop-up. A click there counts as one beside the pop-up, which closes it or asks its question; once it is closed, the icon gets the click.
document.addEventListener("click", (e) => {
  const open = document.querySelector("dialog.cf[open]") ?? document.querySelector("dialog[open]");
  if (!open || !e.isTrusted || !e.detail || onPhone() || e.clientX >= 64 || e.target.closest(".fp")) return;
  open.dispatchEvent(new MouseEvent("click"));
  if (!document.querySelector("dialog[open]")) document.elementFromPoint(e.clientX, e.clientY)?.closest(".rail button")?.click();
});
