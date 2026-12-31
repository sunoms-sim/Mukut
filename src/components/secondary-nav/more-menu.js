// The More button on every item under Pinned and Recent (SIM AI) and Favorites (Report) in the sidebar: pin or remove, rename and delete. Changes last until the page is refreshed.
const SIDE_LISTS = [["ai-pinned", "ai-recent", "chat"], ["rep-favorites", "", "report"]]; // reports have no recent ones;
const favoriteLabel = (on) => (on ? "Remove from Favorites" : "Add to Favorites");
const itemTitle = (row) => row.querySelector(".side-item").textContent.trim();
const pairOf = (row) => SIDE_LISTS.find((pair) => pair.includes(row.parentElement.id));

function addMoreButton(item) {
  const row = document.createElement("div");
  row.className = "side-row";
  item.replaceWith(row);
  row.append(item);
  row.insertAdjacentHTML("beforeend", `<button type="button" class="side-more" aria-haspopup="menu" aria-expanded="false" aria-label="More options for ${esc(itemTitle(row))}">${icon("more-vertical")}</button>`);
}
for (const [top, recent, kind] of SIDE_LISTS) for (const id of [top, recent].filter(Boolean)) {
  const list = $(id), dress = () => [...list.children].filter((el) => el.matches(".side-item")).forEach(addMoreButton);
  list.dataset.empty = id === top ? (kind === "chat" ? "Nothing pinned yet" : "No favorites yet") : `No recent ${kind}s`;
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

function moveRow(row) {
  const [top, recent] = pairOf(row), to = $(row.parentElement.id === top ? recent : top);
  if (!to) return deleteRow(row); // a report only leaves Favorites
  shrinkRow(row, () => {
    to.prepend(row);
    unfold(to);
    growRow(row);
    row.querySelector(".side-item").focus({ preventScroll: true, focusVisible: false });
  });
}
// The name turns into a text box in the same place. Enter or a click elsewhere saves, Esc cancels, and an empty name keeps the old one.
// row: what the box lies over; save gets the new name; back: gets the focus after a key. Also used by the list of custom reports.
function renameBox(row, before, save, back) {
  const input = document.createElement("input");
  Object.assign(input, { type: "text", className: "side-rename", value: before, maxLength: 80, autocomplete: "off", spellcheck: false });
  input.setAttribute("aria-label", `New name for ${before}`);
  row.classList.add("renaming");
  row.append(input);
  input.focus();
  input.select();
  let done = false;
  const finish = (keep, byKey) => {
    if (done) return;
    done = true;
    const name = input.value.trim();
    row.classList.remove("renaming");
    input.remove();
    if (keep && name && name !== before) save(name);
    if (byKey) back()?.focus({ preventScroll: true, focusVisible: false });
  };
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(e.key === "Enter", true); }
  });
  input.addEventListener("blur", () => finish(true));
}
function nameRow(row, name) {
  row.querySelector(".side-item span").textContent = name;
  row.querySelector(".side-more").setAttribute("aria-label", `More options for ${name}`);
}
function renameRow(row) {
  const item = row.querySelector(".side-item"), { chat: id, customReport } = item.dataset;
  renameBox(row, itemTitle(row), (name) => {
    nameRow(row, name);
    if (chats[id]) chats[id].title = name; // also in the side panel's history
    if (id && chat === chats[id]) drawChatTitle();
    if (customReport) renameReport(customReports.find((r) => r.id === customReport), name);
  }, () => item);
}
function deleteRow(row) {
  const list = row.parentElement, after = row.nextElementSibling, [, , kind] = pairOf(row), title = itemTitle(row), { chat: id } = row.querySelector(".side-item").dataset;
  const wasOpen = Boolean(id) && location.hash === `#ai/${id}`;
  shrinkRow(row, () => { row.remove(); markReports(); });
  if (wasOpen) goTo("SIM AI"); // its page goes too: start fresh
  if (id) for (const place of Object.values(aiPlaces)) if (place.chat?.id === id) place.chat = null;
  showToast(kind === "chat" ? "Chat deleted" : "Removed from Favorites", title, ["Undo", () => {
    list.insertBefore(row, after?.parentElement === list ? after : null);
    unfold(list);
    growRow(row);
    markReports();
    if (wasOpen) goTo("SIM AI", id);
  }]);
}

$("side").addEventListener("click", (e) => {
  const button = e.target.closest(".side-more"), row = button?.parentElement;
  if (!button) return;
  const [top, , kind] = pairOf(row), on = row.parentElement.id === top, report = kind === "report" && sideReport(row.querySelector(".side-item"));
  popMenu(button, itemTitle(row), [["move", kind === "report" ? favoriteLabel(on) : on ? "Unpin" : "Pin"], ...(report ? scheduleOptions(report) : []), ["rename", "Rename"], ...(kind === "chat" ? [["delete", "Delete", "danger"]] : [])], (what) => ({ move: moveRow, rename: renameRow, delete: (x) => askDelete(`“${itemTitle(x)}”`, "SIM AI chat", () => deleteRow(x)), schedule: () => openSchedule(report), unschedule: () => unschedule(report) })[what](row), e.detail === 0, report ? "wide" : ""); // detail 0: opened with the keyboard
});
