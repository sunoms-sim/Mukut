// The More button on every Pinned and Recent item in the sidebar: pin, unpin, rename and delete. Changes last until the page is refreshed.
const SIDE_LISTS = [["ai-pinned", "ai-recent", "chat"], ["rep-pinned", "rep-recent", "report"]];
const itemTitle = (row) => row.querySelector(".side-item").textContent.trim();
const pairOf = (row) => SIDE_LISTS.find((pair) => pair.includes(row.parentElement.id));

function addMoreButton(item) {
  const row = document.createElement("div");
  row.className = "side-row";
  item.replaceWith(row);
  row.append(item);
  row.insertAdjacentHTML("beforeend", `<button type="button" class="side-more" aria-haspopup="menu" aria-expanded="false" aria-label="More options for ${esc(itemTitle(row))}">${icon("more-vertical")}</button>`);
}
for (const [pinned, recent, kind] of SIDE_LISTS) for (const id of [pinned, recent]) {
  const list = $(id), dress = () => [...list.children].filter((el) => el.matches(".side-item")).forEach(addMoreButton);
  list.dataset.empty = id === pinned ? "Nothing pinned yet" : `No recent ${kind}s`;
  dress();
  new MutationObserver(dress).observe(list, { childList: true }); // a new chat joins the list by itself
}

// Rows open and close their own space, so the rest of the list glides
function growRow(row) {
  const height = row.offsetHeight;
  row.classList.add("moving");
  Object.assign(row.style, { height: "0px", opacity: 0 });
  row.offsetHeight;
  Object.assign(row.style, { height: `${height}px`, opacity: 1 });
  setTimeout(() => { row.classList.remove("moving"); row.removeAttribute("style"); }, 240);
}
function shrinkRow(row, then) {
  row.classList.add("moving");
  row.style.height = `${row.offsetHeight}px`;
  row.offsetHeight;
  Object.assign(row.style, { height: "0px", opacity: 0 });
  setTimeout(() => { row.classList.remove("moving"); row.removeAttribute("style"); then(); }, 230);
}
const unfold = (list) => document.querySelector(`.fold [aria-controls="${list.id}"]`).setAttribute("aria-expanded", "true");

function pinRow(row) {
  const [pinned, recent] = pairOf(row), to = $(row.parentElement.id === pinned ? recent : pinned);
  shrinkRow(row, () => {
    to.prepend(row);
    unfold(to);
    growRow(row);
    row.querySelector(".side-item").focus({ preventScroll: true, focusVisible: false });
  });
}
// The name turns into a text box in the same place. Enter or a click elsewhere saves, Esc cancels, and an empty name keeps the old one.
function renameRow(row) {
  const item = row.querySelector(".side-item"), label = item.querySelector("span"), before = label.textContent, input = document.createElement("input");
  Object.assign(input, { type: "text", className: "side-rename", value: before, maxLength: 80, autocomplete: "off", spellcheck: false });
  input.setAttribute("aria-label", `New name for ${before}`);
  row.classList.add("renaming");
  row.append(input);
  input.focus();
  input.select();
  let done = false;
  const finish = (save, back) => {
    if (done) return;
    done = true;
    const name = input.value.trim();
    if (save && name) {
      label.textContent = name;
      row.querySelector(".side-more").setAttribute("aria-label", `More options for ${name}`);
      if (chats[item.dataset.chat]) chats[item.dataset.chat].title = name; // also in the side panel's history
    }
    row.classList.remove("renaming");
    input.remove();
    if (back) item.focus({ preventScroll: true, focusVisible: false });
  };
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(e.key === "Enter", true); }
  });
  input.addEventListener("blur", () => finish(true));
}
function deleteRow(row) {
  const list = row.parentElement, after = row.nextElementSibling, [pinned, , kind] = pairOf(row), title = itemTitle(row), { chat: id } = row.querySelector(".side-item").dataset;
  const wasOpen = Boolean(id) && location.hash === `#ai/${id}`;
  shrinkRow(row, () => row.remove());
  if (wasOpen) goTo("SIM AI"); // its page goes too: start fresh
  if (id) for (const place of Object.values(aiPlaces)) if (place.chat?.id === id) place.chat = null;
  showToast(kind === "chat" ? "Chat deleted" : `Removed from ${list.id === pinned ? "Pinned" : "Recent"}`, title, ["Undo", () => {
    list.insertBefore(row, after?.parentElement === list ? after : null);
    unfold(list);
    growRow(row);
    if (wasOpen) goTo("SIM AI", id);
  }]);
}

let sideMenu = null;
function closeSideMenu(focus) {
  if (!sideMenu) return;
  const { el, button } = sideMenu;
  sideMenu = null;
  el.remove();
  button.setAttribute("aria-expanded", "false");
  button.parentElement.classList.remove("on");
  if (focus) button.focus({ preventScroll: true });
}
// A small menu under a button. items: [action, label, class]; pick gets the chosen action. Also used by the lists in ai-records.js.
function popMenu(button, label, items, pick, byKey, look = "") {
  const again = sideMenu?.button === button;
  closeSideMenu();
  if (again) return;
  const el = document.createElement("div");
  el.className = `side-menu ${look}`;
  el.setAttribute("role", "menu");
  el.setAttribute("aria-label", label);
  el.innerHTML = items.map(([what, text, tone = ""]) => `<button type="button" role="menuitem" class="${tone}" data-do="${what}">${text}</button>`).join("");
  document.body.append(el);
  const r = button.getBoundingClientRect(), below = r.bottom + 4 + el.offsetHeight < innerHeight - 8;
  el.style.left = `${Math.max(8, r.right - el.offsetWidth)}px`; // ends where the button ends, so it stays inside
  el.style.top = `${below ? r.bottom + 4 : r.top - 4 - el.offsetHeight}px`;
  button.setAttribute("aria-expanded", "true");
  button.parentElement.classList.add("on");
  sideMenu = { el, button };
  if (byKey) el.firstElementChild.focus();
  el.addEventListener("click", (e) => {
    const what = e.target.closest("[data-do]")?.dataset.do;
    if (!what) return;
    closeSideMenu();
    pick(what);
  });
}
$("side").addEventListener("click", (e) => {
  const button = e.target.closest(".side-more"), row = button?.parentElement;
  if (!button) return;
  const pinned = pairOf(row)[0] === row.parentElement.id;
  popMenu(button, itemTitle(row), [["pin", pinned ? "Unpin" : "Pin"], ["rename", "Rename"], ["delete", "Delete", "danger"]], (what) => ({ pin: pinRow, rename: renameRow, delete: deleteRow })[what](row), e.detail === 0); // detail 0: opened with the keyboard
});
document.addEventListener("pointerdown", (e) => { if (sideMenu && !e.target.closest(".side-menu") && !sideMenu.button.contains(e.target)) closeSideMenu(); }, true);
document.addEventListener("keydown", (e) => {
  if (!sideMenu) return;
  const items = [...sideMenu.el.children], step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeSideMenu(true); }
  else if (e.key === "Tab") closeSideMenu(true);
  else if (step) {
    e.preventDefault();
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  }
}, true);
document.addEventListener("scroll", () => closeSideMenu(), true);
addEventListener("resize", () => closeSideMenu());
addEventListener("popstate", () => closeSideMenu());
