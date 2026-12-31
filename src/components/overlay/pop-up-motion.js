// When a pop-up opens, its parts rise and sharpen one just after the other, behind the sheet itself (pop-up-motion.css). Only then: not when it is drawn again.
const POP_PARTS = ".ad-body > div > *, .lg-body > div > *, .im-bar, .im-body > *, .sc-find, .sc-list > *, .sc-mine > *, .op-canvas > *, .pg-body > *, .cz-body > *, #pg-topics > *";
new MutationObserver((changes) => {
  for (const { target } of changes) {
    if (target.tagName !== "DIALOG" || !target.open || matchMedia("(prefers-reduced-motion: reduce)").matches) continue;
    [...target.querySelectorAll(POP_PARTS)].filter((el) => el.offsetParent).forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)", filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
      { duration: 380, delay: 70 + 28 * Math.min(i, 10), easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" }));
  }
}).observe(document.body, { subtree: true, attributeFilter: ["open"] });
