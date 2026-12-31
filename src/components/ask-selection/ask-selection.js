// Select text anywhere and an Ask AI button shows beside it. The text goes above the question in the chat box that is nearest:
// the one on the page, the SIM AI panel beside the page, or else a new chat in SIM AI.
(() => {
  const MOST = 1000; // letters; longer text is cut
  let button = null, text = "", before = "", from = null, onTouch = false, timer = 0;
  const hide = () => { clearTimeout(timer); button?.remove(); button = null; };

  // { text, rect } of what is selected, or nothing
  function selected(at) {
    const field = document.activeElement;
    if (field?.matches("textarea, input:is([type=text], :not([type]))") && field.selectionStart !== field.selectionEnd) {
      if (!at || field.closest(".chat-box, .search, .side-rename, .li")) return null; // the place of text in a field is where the mouse is
      return { text: field.value.slice(field.selectionStart, field.selectionEnd), rect: { left: at.x, right: at.x, top: at.y - 8, bottom: at.y + 8 } };
    }
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return null;
    const range = s.getRangeAt(0), el = range.commonAncestorContainer;
    if ((el.nodeType === 1 ? el : el.parentElement).closest(".chat-box, .cf, .li")) return null;
    return { text: s.toString(), rect: range.getBoundingClientRect() };
  }
  const clean = (s) => s.replace(/\t+/g, " · ").replace(/\s+/g, " ").trim();
  function show(at) {
    hide();
    if (document.body.classList.contains("view-login")) return;
    const found = selected(at);
    text = found ? clean(found.text) : "";
    if (text.length < 2) return;
    if (text.length > MOST) text = `${text.slice(0, MOST).trim()}…`;
    button = document.createElement("button");
    button.type = "button";
    button.className = "ask-sel";
    button.innerHTML = `${icon("ai-14")}Ask AI`;
    button.addEventListener("pointerdown", (e) => e.preventDefault());
    button.addEventListener("mousedown", (e) => e.preventDefault()); // the text stays selected
    button.addEventListener("click", ask);
    ([...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body).append(button); // beside a pop-up nothing can be clicked
    const { left, right, top, bottom } = found.rect, high = button.offsetHeight, wide = button.offsetWidth, above = top - high - 8, below = bottom + 8;
    const y = !onTouch && above > 8 ? above : below + high < innerHeight - 8 ? below : at ? at.y - high - 16 : innerHeight / 2; // a phone has its own menu above the text
    button.style.left = `${Math.max(8, Math.min((Math.max(left, 0) + Math.min(right, innerWidth)) / 2 - wide / 2, innerWidth - wide - 8))}px`;
    button.style.top = `${Math.max(8, Math.min(y, innerHeight - high - 8))}px`;
  }

  function ask() {
    const quote = text;
    hide();
    getSelection().removeAllRanges();
    const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
    if (dialog) {
      dialog.dispatchEvent(new MouseEvent("click")); // as a click beside it: it closes, or asks its question first
      if (document.querySelector("dialog[open]")) return;
    }
    const put = (box) => {
      box.put({ ...box.state(), quote });
      const type = () => box.input.focus({ preventScroll: true });
      type();
      if (dialog) setTimeout(type, 60); // a pop-up that closes gives the focus back to its button first
    };
    if (openOverlay) showOverlay(null);
    if (promptBox.form.checkVisibility()) {
      put(promptBox);
      return promptBox.form.scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
    }
    if (aiBeside()) {
      setAppAi(true);
      showAiChat(aiPlace.chat);
      return put(panelBox);
    }
    const tag = $("page-title").textContent;
    leaveFirst(() => {
      goTo("SIM AI");
      nextAbout = currentView === "Companies" ? {} : { tag };
      showChatTag();
      put(promptBox);
    });
  }

  addEventListener("pointerdown", (e) => {
    onTouch = e.pointerType !== "mouse";
    if (button?.contains(e.target)) return;
    hide();
    before = String(getSelection());
    from = { x: e.clientX, y: e.clientY };
  }, true);
  addEventListener("pointerup", (e) => {
    if (e.pointerType !== "mouse" || button?.contains(e.target)) return;
    const at = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => show(at)); // once a click on selected text has let go of it
  }, true);
  // Text can be selected in a row or a button without opening it
  addEventListener("click", (e) => {
    if (!from || !e.detail || button?.contains(e.target) || Math.hypot(e.clientX - from.x, e.clientY - from.y) < 5) return;
    const now = String(getSelection());
    if (now.trim() && now !== before && !e.target.closest("input, textarea, label")) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("selectionchange", () => {
    if (button && !selected(from)) hide();
    if (!onTouch) return;
    clearTimeout(timer);
    timer = setTimeout(() => show(), 500); // a finger can still move the ends
  });
  addEventListener("keydown", (e) => {
    if (!button) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); getSelection().removeAllRanges(); }
    if (!["Shift", "Control", "Meta", "Alt", "Tab"].includes(e.key) && !((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") && document.activeElement !== button) hide();
  }, true);
  addEventListener("keyup", (e) => { if (e.shiftKey && /^(Arrow|Home|End)/.test(e.key)) show(); });
  document.addEventListener("scroll", hide, true);
  addEventListener("resize", hide);
  addEventListener("popstate", hide);
})();
