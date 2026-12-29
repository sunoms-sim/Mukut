// The Attached tab of a new purchase order: files and notes. It's a demo: the files stay in this browser tab.
const ATTACH_MOST = 10; // MB for one file
const sizeText = (size) => (size < 1e6 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1048576).toFixed(1)} MB`);
let attachProblem = "";

const attachedTab = () => `<div class="od-pad"><div class="oe-row">
  <div class="oe-field"><span>Files</span><div class="pg-drop at-drop${attachProblem ? " bad" : ""}"><input type="file" id="at-files" multiple aria-label="Choose files" /><i>${icon("im-upload")}</i><strong>Drop files here, or choose them</strong><small role="status">${esc(attachProblem) || `Any type, up to ${ATTACH_MOST} MB each`}</small></div>
    ${orderDraft.files.length ? `<ul class="at-list">${orderDraft.files.map((f, i) => `<li><i>${esc(f.name.includes(".") ? f.name.split(".").pop().slice(0, 4) : "file")}</i><p><button type="button" data-at-open="${i}" title="${esc(f.name)}">${esc(f.name)}</button><small>${sizeText(f.size)}</small></p><button type="button" class="at-remove" data-at-remove="${i}" aria-label="Remove ${esc(f.name)}">${icon("oe-trash")}</button></li>`).join("")}</ul>` : ""}</div>
  ${editText("notes", "Notes", orderDraft.notes)}</div></div>`;
function attachFiles(list) {
  const big = [];
  for (const f of list) {
    if (f.size > ATTACH_MOST * 1048576) big.push(f.name);
    else if (!orderDraft.files.some((x) => x.name === f.name && x.size === f.size)) orderDraft.files.push({ name: f.name, size: f.size, file: f });
  }
  attachProblem = big.length ? `${big[0]}${big.length > 1 ? ` and ${big.length - 1} more` : ""} is over ${ATTACH_MOST} MB`.replace(/( more) is/, "$1 are") : "";
  showOrderTab(orderTab);
  attachProblem = ""; // said once
  $("at-files").focus({ preventScroll: true });
}
// Pictures and PDFs open in a new tab, anything else is downloaded
function openAttached({ name, file }) {
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), target: "_blank", rel: "noopener" });
  if (!/^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(file.type)) link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
$("od-panel").addEventListener("change", (e) => { if (e.target.id === "at-files" && e.target.files.length) attachFiles([...e.target.files]); });
$("od-panel").addEventListener("click", (e) => {
  const { atOpen, atRemove } = e.target.closest("button")?.dataset ?? {};
  if (atOpen) openAttached(orderDraft.files[atOpen]);
  else if (atRemove) {
    orderDraft.files.splice(+atRemove, 1);
    showOrderTab(orderTab);
    $("at-files").focus({ preventScroll: true });
  }
});
for (const type of ["dragover", "dragleave", "drop"]) $("od-panel").addEventListener(type, (e) => {
  const box = $("od-panel").querySelector(".at-drop");
  if (!box || !e.dataTransfer?.types.includes("Files")) return;
  e.preventDefault(); // anywhere in the tab will do
  box.classList.toggle("over", type === "dragover");
  if (type === "drop") attachFiles([...e.dataTransfer.files]);
});
