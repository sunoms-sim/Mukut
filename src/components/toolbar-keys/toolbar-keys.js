// Keyboard shortcuts in the toolbar of a details page: Shift + E edits, Shift + S saves, Shift + D discards.
// A button takes part by having keyOf("E") in its tag, and shows its keys with keyHint("S") under the word, or with keyTip("E") on hover.
const keyOf = (letter) => `aria-keyshortcuts="Shift+${letter}"`;
const keyHint = (letter) => `<kbd class="od-key" aria-hidden="true">Shift + ${letter}</kbd>`, keyTip = (letter) => `<span class="od-tip" aria-hidden="true">Shift + ${letter}</span>`;

// Capital letters still have to work while writing. Numbers, dates and lists take no letters, so the shortcuts work there.
const writing = (el) => el.isContentEditable || (el.matches("input, textarea") && !el.matches('[type=checkbox], [type=radio], [type=date], [type=time], [inputmode=numeric], [inputmode=decimal]'));

document.addEventListener("keydown", (e) => {
  if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing || writing(e.target)) return;
  const letter = (/^[a-z]$/i.test(e.key) ? e.key : e.code.replace("Key", "")).toUpperCase(); // the key's place, on a keyboard in another language
  if (!["E", "S", "D"].includes(letter) || document.querySelector("dialog[open], .side-menu, .fp")) return;
  const button = [...document.querySelectorAll(`.od-tools [${keyOf(letter)}]`)].find((b) => b.offsetParent && !b.closest("[inert]"));
  if (!button) return;
  e.preventDefault();
  const tools = button.parentElement;
  button.click();
  if (letter === "E" || document.activeElement === document.body) tools.querySelector("button")?.focus({ preventScroll: true }); // ready for the next shortcut
});
