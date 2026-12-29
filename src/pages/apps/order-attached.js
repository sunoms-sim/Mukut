// The Attached tab of a purchase order: files and notes, which a new order or Edit can change. It's a demo: the files stay in this browser tab.
const ATTACH_MOST = 10; // MB for one file
const sizeText = (size) => (size < 1e6 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1048576).toFixed(1)} MB`);
let attachProblem = "";

const fileList = (files, change) => `<ul class="at-list">${files.map((f, i) => `<li><i>${esc(f.name.includes(".") ? f.name.split(".").pop().slice(0, 4) : "file")}</i><p><button type="button" data-at-open="${i}" title="${esc(f.name)}">${esc(f.name)}</button><small>${sizeText(f.size)}</small></p>${change ? `<button type="button" class="at-remove" data-at-remove="${i}" aria-label="Remove ${esc(f.name)}">${icon("oe-trash")}</button>` : ""}</li>`).join("")}</ul>`;
function attachedTab() {
  const { files, notes } = orderDraft ?? order;
  if (!orderDraft) { // the details page only shows them
    return `<div class="od-pad"><div class="oe-row at-view"><div class="oe-field"><span>Files</span>${files.length ? fileList(files) : "<p>No files</p>"}</div><div class="oe-field"><span>Notes</span><p>${esc(notes) || "No notes"}</p></div></div></div>`;
  }
  return `<div class="od-pad"><div class="oe-row">
    <div class="oe-field"><span>Files</span><div class="pg-drop at-drop${attachProblem ? " bad" : ""}"><input type="file" id="at-files" multiple aria-label="Choose files" /><i>${icon("im-upload")}</i><strong>Drop files here, or choose them</strong><small role="status">${esc(attachProblem) || `Any type, up to ${ATTACH_MOST} MB each`}</small></div>${files.length ? fileList(files, true) : ""}</div>
    ${editText("notes", "Notes", notes)}</div></div>`;
}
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
  if (atOpen) openAttached((orderDraft ?? order).files[atOpen]);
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

/* ---------- What is attached to the sample order: a real little PDF and a CSV, so both open ---------- */
function samplePdf(lines) { // [size, text] from the top of an A4 page
  const text = lines.map(([size, line], i) => `BT /F1 ${size} Tf 56 ${780 - i * 24} Td (${line.replace(/[^\x20-\x7e]/g, "x").replace(/[()\\]/g, "\\$&")}) Tj ET`).join("\n");
  const parts = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${text.length}>>stream\n${text}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  let pdf = "%PDF-1.4\n";
  const starts = parts.map((part, i) => { const at = pdf.length; pdf += `${i + 1} 0 obj\n${part}\nendobj\n`; return at; }), table = pdf.length;
  return `${pdf}xref\n0 6\n0000000000 65535 f \n${starts.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${table}\n%%EOF`;
}
{
  const bdt = (n) => `BDT ${n.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
  const quotation = samplePdf([[18, order.vendor], [12, "Quotation QT-2026-0118"], [11, "Date: 9 Nov 2026"], [11, "To: SIM Industries Ltd."], [11, ""], ...order.lines.map((l) => [11, `${l.item}:  ${qtyText(l)}  at  ${bdt(l.price)}  =  ${bdt(l.qty * l.price)}`]), [11, ""], [12, `Total before VAT: ${bdt(orderSum(order).sub)}`], [11, "Valid for 30 days."]]);
  const items = csvText([["Item", "Quantity", "Unit price"], ...order.lines.map((l) => [l.item, l.qty, l.price])]);
  order.files = [new File([quotation], "Quotation QT-2026-0118.pdf", { type: "application/pdf" }), new File([items], "Item list.csv", { type: "text/csv" })].map((file) => ({ name: file.name, size: file.size, file }));
  order.notes = "Prices are from quotation QT-2026-0118.\nCall Rafiq Ahmed one day before delivery, so the warehouse can get ready.";
}
