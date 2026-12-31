// The keyboard shortcuts of the whole site. They are listed in pages/account/keys.js; Ctrl/⌘ + K is in components/search, the ones in the chat box in components/chat-box,
// and Shift + E, S and D in components/toolbar-keys. Each one presses the button that is already on the page. Single letters can be turned off in Accessibility.
(() => {
  const seen = (selector) => [...document.querySelectorAll(selector)].find((b) => b.offsetParent && !b.disabled && !b.closest("[inert]"));
  const busy = () => document.querySelector("dialog[open], .side-menu, .fp") || document.body.matches(".view-login, .view-companies");
  const letters = () => OWN_PAGES.Accessibility.saved["Single-letter shortcuts"] !== false;
  const table = () => shownTable()?.root;
  const press = (selector) => { const b = seen(selector); b?.click(); return Boolean(b); };
  const order = (what) => seen(`#od-tools [data-od="${what}"]`);

  /* The row the arrow keys are at */
  const rowAt = () => table()?.querySelector("tr.kb-at");
  function moveRow(by) {
    const rows = [...(table()?.querySelectorAll("tbody tr[data-id]") ?? [])], was = rows.indexOf(rowAt());
    if (!rows.length) return false;
    const to = was < 0 ? (by > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, was + by));
    rows[was]?.classList.remove("kb-at");
    rows[to].classList.add("kb-at");
    if (table().contains(document.activeElement)) document.activeElement.blur(); // Enter is for the row now
    rows[to].scrollIntoView({ block: "nearest" });
    return true;
  }
  document.addEventListener("pointerdown", () => rowAt()?.classList.remove("kb-at"));

  function askAi() {
    const button = seen(".page-head .set-ai");
    if (!button) return goTo("SIM AI");
    button.click();
  }
  const WITH_MOD = {
    j: askAi,
    s: () => press(".od-tools .oe-save, #ps-save, #set-apply, #ar-actions [data-act=save], #en-draft"),
    z: () => { const b = document.querySelector("#toasts [data-toast-do]"); return b?.textContent === "Undo" && (b.click(), true); },
    "\\": () => (document.querySelector(".side").checkVisibility() || document.body.classList.contains("side-closed")) && !document.body.matches(".view-own") && (setSidebar(document.body.classList.contains("side-closed"), false), true),
    "[": () => !onMac && (history.back(), true), // a Mac's browser has it already
    d: () => orderOpen && !inEntry && !orderDraft && (changeOrders([ORDERS.find((o) => o[0] === (orderFrom?.no ?? "PO-2026-0452"))], "copy"), true),
    p: () => { const b = order("print"); b?.click(); return Boolean(b); },
    a: () => { const all = table()?.querySelector("thead .po-tick"); all?.click(); return Boolean(all); },
    enter: () => { const b = document.body.classList.contains("in-approvals") && rowAt()?.querySelector(".po-view"); if (b?.textContent !== "Approve") return false; b.click(); return true; },
  };
  const ALONE = {
    "?": () => (goTo("Keyboard shortcuts"), true),
    c: () => currentView === "Apps" && press("#page-primary"),
    e: () => press(`.od-tools [${keyOf("E")}]`),
    m: () => { const b = seen("#od-tools [data-os=activity]"); b?.click(); return Boolean(b); },
    x: () => { const tick = rowAt()?.querySelector(".po-tick"), id = rowAt()?.dataset.id; tick?.click(); table()?.querySelector(`tr[data-id="${id}"]`)?.classList.add("kb-at"); return Boolean(tick); },
    f: () => { const b = table()?.querySelector("[data-add-filter]"); b?.click(); return Boolean(b); },
    "[": () => press('.po [data-turn="-1"]'), "]": () => press('.po [data-turn="1"]'),
    arrowdown: () => moveRow(1), arrowup: () => moveRow(-1),
    enter: () => { const row = rowAt(); row?.click(); return Boolean(row); },
  };
  const AFTER_G = { h: () => goTo("Home"), r: () => goTo("Report"), a: () => goTo("Home", "approvals"), t: () => goTo("SIM AI", "scheduled") };

  let gAt = 0, free = false; // when G was pressed; and whether nothing was open that Esc closes first
  window.addEventListener("keydown", () => { free = !busy() && !tablePop; }, true);
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.isComposing || e.repeat && !e.key.startsWith("Arrow") || !free) return;
    const key = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey, on = e.target;
    if (key === "escape") { // what is on top first
      if (openOverlay) return closeOverlay();
      if (aiPanel.reply) return stopReply(aiPanel);
      if (mainChat.reply) return stopReply();
      if (document.body.querySelector(".page.hc-open")) return closeTalk();
      if (aiPanel.shown()) { setAppAi(false); aiButton.focus({ preventScroll: true }); }
      return;
    }
    if (openOverlay || e.altKey) return;
    if (mod) {
      if (e.shiftKey && key === "o") { e.preventDefault(); return newChat(); }
      if (e.shiftKey || (writing(on) && ["a", "z", "enter"].includes(key))) return; // the field's own
      if (WITH_MOD[key]?.()) e.preventDefault(); else if (["j", "s", "d"].includes(key)) e.preventDefault(); // not the browser's
      return;
    }
    if (writing(on) || on.isContentEditable || !letters() && key.length === 1 && key !== "?") return;
    const then = Date.now() - gAt < 1500 ? AFTER_G[key] : null;
    gAt = 0;
    if (then) { e.preventDefault(); return then(); }
    if (key === "g" && !e.shiftKey) { gAt = Date.now(); return; }
    if (e.shiftKey && key !== "?") return;
    if (key === "enter" && on.closest("button, a, select, input, [tabindex='0'], summary")) return; // they have their own use there
    if (key.startsWith("arrow") && on.closest("select, input:not([type=checkbox]), [role=tablist], [role=radiogroup], .tb-cz")) return;
    if (ALONE[key]?.()) e.preventDefault();
  });
})();
