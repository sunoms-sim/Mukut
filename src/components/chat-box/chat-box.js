// The box to ask SIM AI. It grows with the text up to three lines, then scrolls. Enter sends, Shift + Enter starts a new line.
// chatBox(form, { send, note }) makes one work. With tools: true it also has files, a project, @ for a record, / for a feature and voice (chat-tools.js).
// quote: text that was selected on a page to ask about (components/ask-selection), above the text until it is taken off or sent.
// What it gives back, also as form.box: state() is what is in it, put(state) fills it (nothing empties it), take() empties it to send.
const BOX_FILES = 10; // files in one message; the size of one is ATTACH_MOST in pages/apps/order-attached.js
function chatBox(form, { send, note = () => {}, tools = false }) {
  const input = form.querySelector("textarea"), button = form.querySelector(".send");
  input.insertAdjacentHTML("beforebegin", '<div class="cb-text"><div class="cb-marks" aria-hidden="true"></div></div>');
  const holder = input.previousElementSibling, marked = holder.firstElementChild;
  holder.append(input);
  const quoted = document.createElement("div");
  quoted.className = "cb-quote cb-in";
  quoted.hidden = true;
  form.prepend(quoted);
  let quote = "";
  let files = [], marks = [], known = [], project = ""; // known: every name chosen, so Ctrl + Z brings one back in color; marks: the ones in the text
  const full = () => Boolean(input.value.trim() || files.length);

  function refresh() {
    marks = known.filter((m) => input.value.includes(m.text));
    const was = input.scrollTop, atEnd = input.selectionEnd === input.value.length;
    input.classList.remove("cb-long");
    input.style.height = "auto";
    const line = parseFloat(getComputedStyle(input).lineHeight), all = input.scrollHeight;
    if (all) input.style.height = `${Math.min(all, line * 3)}px`; // 0 while its page is hidden
    input.classList.toggle("cb-long", all > line * 3 + 1);
    input.scrollTop = atEnd ? all : was;
    // the colored @ and / names are drawn on a layer under the text, line for line the same
    input.classList.toggle("marked", marks.length > 0);
    marked.innerHTML = marks.length ? `${markText(input.value, marks, (m, text) => `<mark>${text}</mark>`)}\n\n` : "";
    marked.style.width = `${input.clientWidth}px`;
    marked.scrollTop = input.scrollTop;
    button.disabled = !full();
  }
  const box = {
    form, input, refresh, note,
    get files() { return files; }, get marks() { return marks; }, know(m) { if (!known.some((k) => k.text === m.text)) known.push(m); }, get project() { return project; },
    busy: () => form.classList.contains("busy"),
    state: () => ({ text: input.value, files, marks, project, quote }),
    put({ text = "", files: f = [], marks: m = [], project: p = "", quote: q = "" } = {}) {
      [files, known, project, quote] = [f, [...m], p, q];
      quoted.hidden = !quote;
      quoted.innerHTML = quote ? `<p title="${esc(quote)}">${esc(quote)}</p><button type="button" aria-label="Remove the selected text" title="Remove">${icon("remove")}</button>` : "";
      input.value = text;
      box.draw?.();
      refresh();
    },
    take() { // the project stays for the next question
      const now = box.state();
      box.quiet?.();
      box.put({ project });
      return now;
    },
    type(text, from, to = from) { // as if it was typed, so Ctrl + Z works
      input.focus({ preventScroll: true });
      input.setSelectionRange(from, to);
      if (!document.execCommand(text ? "insertText" : "delete", false, text)) { input.setRangeText(text, from, to, "end"); refresh(); }
    },
  };
  quoted.addEventListener("click", (e) => { if (e.target.closest("button")) { box.put({ ...box.state(), quote: "" }); input.focus({ preventScroll: true }); } });
  const submit = () => { if (full() && !box.busy()) send(box.take()); };
  form.addEventListener("submit", (e) => { e.preventDefault(); submit(); });
  input.addEventListener("input", refresh);
  input.addEventListener("scroll", () => { marked.scrollTop = input.scrollTop; });
  form.addEventListener("click", (e) => { if (e.target === form || e.target === holder) input.focus({ preventScroll: true }); }); // anywhere in the box
  if (tools) chatTools(box);
  input.addEventListener("keydown", (e) => { // after the list of records, which takes Enter while it is open
    if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.defaultPrevented || matchMedia("(hover: none)").matches) return; // on a phone Enter is a new line
    e.preventDefault();
    submit();
  });
  let width = 0;
  const long = input.placeholder;
  new ResizeObserver(() => {
    if (holder.clientWidth === width) return;
    width = holder.clientWidth;
    if (input.dataset.short) input.placeholder = width < 380 ? input.dataset.short : long; // on a phone
    refresh();
  }).observe(holder);
  document.fonts?.ready.then(refresh);
  form.box = box;
  return box;
}
// The text with each @ and / name drawn by show(mark, name)
function markText(text, marks, show) {
  if (!marks.length) return esc(text);
  const names = [...marks].sort((a, b) => b.text.length - a.text.length), find = new RegExp(`(${names.map((m) => m.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?!\\w)`, "g");
  return text.split(find).map((part, i) => (i % 2 ? show(names.find((m) => m.text === part), esc(part)) : esc(part))).join("");
}
const fileThumb = (f) => (f.url ? `<img src="${f.url}" alt="" />` : `<i>${esc(f.name.includes(".") ? f.name.split(".").pop().slice(0, 4) : "file")}</i>`);
const fileCard = (f, i) => `<button type="button" class="cb-open" data-cb-file="${i}" title="${esc(f.name)}">${fileThumb(f)}<span>${esc(f.name)}<small>${sizeText(f.size)}</small></span></button>`;
// A question in a conversation: the selected text it is about, its files, then the text. The @ names open their record.
function drawQuestion(el, { text, files = [], marks = [], quote = "" }) {
  el.innerHTML = (quote ? `<p class="cb-quoted" title="${esc(quote)}">${esc(quote)}</p>` : "") + (files.length ? `<div class="cb-files">${files.map((f, i) => `<div class="cb-file">${fileCard(f, i)}</div>`).join("")}</div>` : "")
    + (text ? `<div class="said">${markText(text, marks, (m, name) => (m.group ? `<button type="button" class="cb-link" data-cb-record="${esc(m.group)}">${name}</button>` : `<b>${name}</b>`))}</div>` : "");
  el.files = files;
}
document.addEventListener("click", (e) => {
  const { cbFile, cbRecord } = e.target.closest("[data-cb-file], [data-cb-record]")?.dataset ?? {};
  if (cbFile) openFile((e.target.closest(".asked") ?? e.target.closest("form").box).files[cbFile]);
  else if (cbRecord) goTo(...RESULT_PAGES[cbRecord]);
});
