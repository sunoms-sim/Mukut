// Skeleton loaders. Grey bars are drawn exactly where the real text and icons are, so nothing jumps when they go away.
// The left rail and the sidebar load once, when the site opens. Each page's content loads the first time that page is opened.
// The table in Apps has its own loader for switching between lists (load in table.js).
const LOAD_TIME = 650, FIRST_LOAD_TIME = 900;
const loadedPages = new Set();
let endLoading = null;

// Bars for everything visible in an element: one per line of text, and one block per icon, picture, tick box or dark button
function bonesOf(root, hide) {
  const bones = [], frames = new Map();
  const frame = (el) => { // the part of the screen an element's contents can show in
    if (!el || el === document.documentElement) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (frames.has(el)) return frames.get(el);
    let f = frame(el.parentElement);
    if (getComputedStyle(el).overflow !== "visible") {
      const r = el.getBoundingClientRect();
      f = { left: Math.max(f.left, r.left), top: Math.max(f.top, r.top), right: Math.min(f.right, r.right), bottom: Math.min(f.bottom, r.bottom) };
    }
    frames.set(el, f);
    return f;
  };
  const add = (r, el, block, radius) => {
    const f = frame(el), left = Math.max(r.left, f.left), right = Math.min(r.right, f.right), height = block ? r.height : Math.max(8, Math.round(r.height * .5));
    const top = r.top + (r.height - height) / 2, bottom = Math.min(top + height, f.bottom);
    if (right - left < 3 || top < f.top - 1 || bottom - top < 3) return;
    const last = bones[bones.length - 1];
    if (!block && last && !last.block && Math.abs(last.top - top) < 3 && left >= last.left && left - last.right < 8) last.right = Math.max(last.right, right);
    else bones.push({ left, right, top, bottom, block, radius });
  };
  const dark = (color) => {
    const [r, g, b, a = 1] = color.match(/[\d.]+/g).map(Number);
    return a > .5 && r + g + b < 460;
  };
  const walk = (el) => {
    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0" || el.matches("option, .sr, .rail-logo")) return;
    if (el.matches("img, svg, canvas, i, input[type=checkbox]") || (el.matches("button, a, span") && dark(style.backgroundColor))) {
      hide.push(el);
      return add(el.getBoundingClientRect(), el, true, [el, el.parentElement].some((x) => getComputedStyle(x).borderRadius === "50%") ? "50%" : `${Math.min(8, Math.max(4, parseFloat(style.borderRadius) || 0))}px`);
    }
    if (el.matches("input, textarea, select")) {
      const r = el.getBoundingClientRect(), pad = parseFloat(style.paddingLeft) + 1, height = Math.min(r.height, 40);
      return add({ left: r.left + pad, right: r.left + pad + Math.min(160, r.width - 2 * pad), top: r.top, height }, el, false);
    }
    for (const node of el.childNodes) {
      if (node.nodeType === 1) walk(node);
      else if (node.nodeType === 3 && node.data.trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) add(r, el, false);
      }
    }
  };
  walk(root);
  return bones;
}

function showBones(roots, time) {
  // Anything fading or sliding in is measured where it ends up
  for (const a of roots.flatMap((root) => root.getAnimations({ subtree: true }))) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish();
  const hide = [], sheet = document.createElement("div");
  sheet.className = `sk-sheet${roots.length > 1 ? " sk-first" : ""}`;
  sheet.setAttribute("aria-hidden", "true");
  sheet.innerHTML = roots.flatMap((root) => bonesOf(root, hide)).map((b) => `<i class="po-bone" style="left:${b.left}px;top:${b.top}px;width:${b.right - b.left}px;height:${b.bottom - b.top}px${b.block ? `;border-radius:${b.radius}` : ""}"></i>`).join("");
  for (const el of hide) el.classList.add("sk-hide");
  for (const root of roots) { root.classList.add("sk"); root.setAttribute("aria-busy", "true"); }
  document.querySelector(roots.length > 1 ? "body" : ".page").append(sheet);

  const end = () => {
    clearTimeout(timer);
    removeEventListener("scroll", end, true);
    removeEventListener("resize", end);
    for (const el of hide) el.classList.remove("sk-hide");
    for (const root of roots) { root.classList.remove("sk"); root.removeAttribute("aria-busy"); }
    sheet.classList.add("sk-out");
    setTimeout(() => sheet.remove(), 200);
    endLoading = null;
  };
  const timer = setTimeout(end, time);
  setTimeout(() => { // moving the page would leave the bars behind, so then it is simply done
    if (endLoading !== end) return;
    addEventListener("scroll", end, true);
    addEventListener("resize", end);
  }, 60);
  endLoading = end;
}

// Called whenever the address changes. A form to fill in and a chat you just had are there at once.
function showLoading() {
  endLoading?.();
  const key = `${currentView}/${location.hash}`, seen = loadedPages.has(key);
  loadedPages.add(key);
  if (seen || inEntry || location.hash.endsWith("/new") || orderList.scroll.getAttribute("aria-busy")) return;
  if (currentView === "SIM AI" && chat && !SAMPLE_CHATS[route()[1]]) return;
  const parts = { Home: ["snapshot", "cards", "dash", "rq"], "SIM AI": ["suggested", "ai-scheduled", "ai-prompts", "ai-record", "threads"], Apps: ["po", "od"], Report: ["rep", "rb"], Integrations: ["ig"], Companies: ["co"], Login: [], Setting: ["set"], Profile: ["set"], Personalization: ["set"], "Keyboard shortcuts": ["set"], Accessibility: ["set"], Subscription: ["set"], "Help Center": ["set"] }[currentView];
  const roots = parts.flatMap((name) => [...document.querySelectorAll(`.page .${name}, .page #${name}`)]).filter((el) => el.offsetParent);
  if (roots.length) showBones([roots.length > 1 ? document.querySelector(".body") : roots[0]], LOAD_TIME);
}

document.documentElement.classList.remove("boot");
loadedPages.add(`${currentView}/${location.hash}`);
showBones([document.querySelector(".rail"), $("side"), document.querySelector(".page-head"), document.querySelector(".body")], FIRST_LOAD_TIME);
