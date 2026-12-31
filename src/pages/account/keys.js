// Keyboard shortcuts (#shortcuts), also opened with ?. What each one does is in components/keyboard/keyboard.js, so this list is what really works.
// Keys: "mod" is ⌘ on a Mac and Ctrl elsewhere; "then" stands between two keys pressed one after the other.
const KEY_GROUPS = [
  ["General", "Works everywhere in SIM.", [["Search anything", "mod K"], ["Ask SIM AI", "mod J"], ["Show keyboard shortcuts", "?"], ["Save", "mod S"], ["Undo the last change", "mod Z"], ["Close panel or cancel", "Esc"]]],
  ["Navigation", "Press G, then the letter.", [["Go to Home", "G then H"], ["Go to Reports", "G then R"], ["Go to My approvals", "G then A"], ["Go to Tasks", "G then T"], ["Show or hide side menu", "mod \\"], ["Go back", "mod ["]]],
  ["Records", "On a list or a record in Apps.", [["New record", "C"], ["Edit record", "E"], ["Duplicate record", "mod D"], ["Discard changes", "shift D"], ["Open activity and comments", "M"], ["Print preview", "mod P"]]],
  ["Tables & lists", "On any page with a table.", [["Move between rows", "↑ ↓"], ["Open selected row", "enter"], ["Select row", "X"], ["Select all rows", "mod A"], ["Approve selected request", "mod enter"], ["Add a filter", "F"], ["Previous or next page", "[ ]"]]],
  ["AI assistant", "In the chat box.", [["Mention a record", "@"], ["Use a feature", "/"], ["Choose from the list", "Tab"], ["New chat", "mod shift O"], ["Stop response", "Esc"], ["New line", "shift enter"]]],
];
const onMac = /Mac|iPhone|iPad/.test(navigator.platform);
let keyMac = onMac, keyGroup = "", keyFind = "";
const KEY_NAMES = { mod: () => (keyMac ? ["⌘", "Command"] : ["Ctrl", "Control"]), shift: () => (keyMac ? ["⇧", "Shift"] : ["Shift", "Shift"]), enter: () => (keyMac ? ["↵", "Enter"] : ["Enter", "Enter"]), "↑": () => ["↑", "Up"], "↓": () => ["↓", "Down"] };
const keyCaps = (keys) => keys.split(" ").map((k) => {
  if (k === "then") return "<small>then</small>";
  const [text, name] = KEY_NAMES[k]?.() ?? [k, k];
  return `<kbd aria-label="${esc(name)}">${esc(text)}</kbd>`;
}).join("");
function drawKeys() {
  $("ps-page").innerHTML = `<div class="ig-head"><div><h2>Keyboard shortcuts</h2><p>Work faster without the mouse. Press ? on any page to open this list.</p></div>
    <div class="cz-seg kb-os" role="radiogroup" aria-label="Keyboard">${[["macOS", true], ["Windows", false]].map(([name, mac]) => `<button type="button" role="radio" data-kb-mac="${mac}" aria-checked="${mac === keyMac}">${name}</button>`).join("")}</div>
    <label>${icon("search")}<input id="kb-find" type="search" autocomplete="off" placeholder="Search shortcuts" aria-label="Search shortcuts" value="${esc(keyFind)}" /></label></div>
    <div class="ig-kinds" id="kb-kinds" role="group" aria-label="Group"></div><div class="kb-groups" id="kb-groups"></div><p class="kb-note">Single-letter shortcuts don’t work while you are typing in a field. You can turn them off in <button type="button" data-kb-off>Accessibility</button>.</p>`;
  drawKeyGroups();
}
function drawKeyGroups() {
  const text = keyFind.trim().toLowerCase(), hits = KEY_GROUPS.map(([name, about, list]) => [name, about, list.filter(([what]) => `${what} ${name}`.toLowerCase().includes(text))]);
  const count = hits.reduce((n, [, , list]) => n + list.length, 0), shown = hits.filter(([name, , list]) => list.length && (!keyGroup || name === keyGroup));
  $("kb-kinds").innerHTML = [["All", count, ""], ...hits.map(([name, , list]) => [name, list.length, name])].map(([name, n, id]) => `<button type="button" aria-pressed="${id === keyGroup}" data-kb-group="${esc(id)}">${esc(name)}<span>${n}</span></button>`).join("");
  $("kb-groups").innerHTML = shown.map(([name, about, list]) => `<section class="ac-card"><header><h3>${esc(name)}</h3><p>${esc(about)}</p></header><dl>${list.map(([what, keys]) => `<div><dt>${esc(what)}</dt><dd>${keyCaps(keys)}</dd></div>`).join("")}</dl></section>`).join("")
    || `<p class="empty">No shortcut matches “${esc(keyFind.trim())}”.</p>`;
}
$("ps-page").addEventListener("input", (e) => { if (e.target.id === "kb-find") { keyFind = e.target.value; drawKeyGroups(); } });
$("ps-page").addEventListener("click", (e) => {
  const d = e.target.closest("button")?.dataset ?? {};
  if ("kbOff" in d) return goTo("Accessibility");
  if (d.kbGroup !== undefined) { keyGroup = d.kbGroup; drawKeyGroups(); [...$("kb-kinds").children].find((b) => b.dataset.kbGroup === keyGroup).focus({ preventScroll: true }); }
  if (d.kbMac) { keyMac = d.kbMac === "true"; for (const b of e.target.closest(".cz-seg").children) b.setAttribute("aria-checked", (b.dataset.kbMac === "true") === keyMac); drawKeyGroups(); }
});
