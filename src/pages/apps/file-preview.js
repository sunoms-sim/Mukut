// Preview of an attached file, in the look of the order's Print preview: PDF pages, pictures, and CSV or text as a sheet.
// Anything else can be downloaded. PDFs are drawn by Mozilla's PDF.js (assets/lib/pdfjs), loaded when the first one is opened.
document.body.insertAdjacentHTML("beforeend", `<dialog class="op fv" id="fv" aria-labelledby="fv-title">
  <header><div><h2 id="fv-title"></h2><small id="fv-about"></small></div>
    <span class="op-zoom"><button type="button" data-fv-zoom="-10" aria-label="Zoom out">${icon("op-minus")}</button><b id="fv-size" role="status"></b><button type="button" data-fv-zoom="10" aria-label="Zoom in">${icon("op-plus")}</button></span>
    <button type="button" class="set-apply" data-fv="print">${icon("op-print")}<span>Print</span></button><button type="button" class="od-convert" data-fv="save">${icon("op-save")}<span>Download</span></button>
    <button type="button" class="set-close" data-fv="close" aria-label="Close preview">${icon("close-red")}</button></header>
  <div class="op-canvas" id="fv-canvas" tabindex="0"><div id="fv-pages"></div></div></dialog>`);

const FILE_ROWS = 200, FILE_TEXT = 200000; // how much of a long list or text is shown
let viewing = null; // { name, file, from, zoom, end: [what to stop or free on closing], ready: draws what is not drawn yet, for printing }
const fileKind = ({ name, file }) => (file.type === "application/pdf" || /\.pdf$/i.test(name) ? "pdf" : /^image\/(png|jpeg|gif|webp|avif|bmp|svg\+xml)$/.test(file.type) ? "image" : /\.(csv|tsv)$/i.test(name) ? "table" : /\.(txt|md|log|json|xml)$/i.test(name) ? "text" : "");

function setFileZoom(percent) {
  viewing.zoom = Math.min(200, Math.max(10, percent));
  $("fv-pages").style.zoom = viewing.zoom / 100;
  $("fv-size").textContent = `${viewing.zoom}%`;
}
function fitFile() { // the widest page fits, but is never enlarged
  $("fv-pages").style.zoom = 1;
  const wide = Math.max(...[...$("fv-pages").children].map((page) => page.offsetWidth));
  setFileZoom(Math.min(100, Math.floor(($("fv-canvas").clientWidth - 24) / wide * 10) * 10));
}
const fileMessage = (title, text) => `<div class="fv-none">${icon("os-attach")}<strong>${title}</strong><p>${text}</p></div>`;
const FILE_VIEWS = {
  async image(view, pages) {
    const url = URL.createObjectURL(view.file), img = Object.assign(new Image(), { src: url, alt: view.name });
    view.end.push(() => URL.revokeObjectURL(url));
    await img.decode();
    if (view !== viewing) return "";
    img.className = "op-sheet";
    pages.replaceChildren(img);
    return `${img.naturalWidth} × ${img.naturalHeight} px`;
  },
  async table(view, pages) {
    const [heads = [], ...rows] = readCsv((await view.file.text()).replace(/^\ufeff/, ""));
    if (!heads.length) throw new Error("empty");
    const number = heads.map((_, i) => rows.length > 0 && rows.every((r) => /^[-৳\d.,\s%]*$/.test(r[i] ?? "")));
    const line = (cells, tag) => `<tr>${heads.map((_, i) => `<${tag}${number[i] ? ' class="right"' : ""}>${esc(cells[i] ?? "")}</${tag}>`).join("")}</tr>`;
    pages.innerHTML = `<div class="op-sheet"><h1>${esc(view.name.replace(/\.\w+$/, ""))}</h1><table><thead>${line(heads, "th")}</thead><tbody>${rows.slice(0, FILE_ROWS).map((r) => line(r, "td")).join("")}</tbody></table>${rows.length > FILE_ROWS ? `<p>The first ${FILE_ROWS} of ${rows.length.toLocaleString("en-IN")} rows. Download the file to see all of them.</p>` : ""}</div>`;
    return plural(rows.length, "row");
  },
  async text(view, pages) {
    const text = await view.file.text();
    pages.innerHTML = `<div class="op-sheet"><pre>${esc(text.slice(0, FILE_TEXT))}</pre>${text.length > FILE_TEXT ? "<p>This is the beginning. Download the file to read all of it.</p>" : ""}</div>`;
    return plural(text.split("\n").length, "line");
  },
  async pdf(view, pages) {
    const lib = (name) => new URL(`assets/lib/pdfjs/${name}`, document.baseURI).href, { getDocument, GlobalWorkerOptions } = await import(lib("pdf.min.mjs"));
    GlobalWorkerOptions.workerSrc = lib("pdf.worker.min.mjs");
    const task = getDocument({ data: await view.file.arrayBuffer(), wasmUrl: lib("wasm/"), isEvalSupported: false, useSystemFonts: true });
    view.end.push(() => task.destroy());
    const pdf = await task.promise, sizes = [];
    for (let n = 1; n <= pdf.numPages; n++) sizes.push((await pdf.getPage(n)).getViewport({ scale: 96 / 72 })); // points to pixels
    if (view !== viewing) return "";
    pages.innerHTML = sizes.map(({ width, height }, i) => `<div class="op-sheet" data-page="${i + 1}" role="img" aria-label="Page ${i + 1} of ${sizes.length}" style="width:${width}px;height:${height}px"></div>`).join("");
    const draw = async (box) => { // twice as sharp as its size, for zooming in
      if (box.firstChild) return;
      const canvas = document.createElement("canvas"), page = await pdf.getPage(+box.dataset.page), viewport = page.getViewport({ scale: 2 * 96 / 72 });
      if (box.firstChild || view !== viewing) return;
      box.append(Object.assign(canvas, { width: viewport.width, height: viewport.height }));
      await page.render({ canvas, viewport }).promise;
    };
    const near = new IntersectionObserver((list) => { // only the pages in sight and the next ones, so a long file stays light
      for (const { target, isIntersecting } of list) if (isIntersecting) draw(target).catch(() => {}); else if (!view.printing) target.replaceChildren();
    }, { root: $("fv-canvas"), rootMargin: "1200px 0px" });
    [...pages.children].forEach((box) => near.observe(box));
    view.end.push(() => near.disconnect());
    view.ready = () => { view.printing = true; return Promise.all([...pages.children].map(draw)); };
    return plural(sizes.length, "page");
  },
};
async function openFile({ name, file }, from) {
  const view = viewing = { name, file, from, zoom: 100, end: [] }, kind = fileKind(view), ext = name.includes(".") ? name.split(".").pop().toUpperCase() : "File", about = `${ext} · ${sizeText(file.size)}`;
  $("fv-title").textContent = $("fv-title").title = name;
  $("fv-about").textContent = about;
  $("fv").classList.add("wait");
  $("fv").dataset.kind = kind;
  $("fv-pages").style.zoom = 1;
  $("fv-pages").innerHTML = kind ? `<div class="fv-none" role="status">${icon("spinner")}<p>Opening…</p></div>` : fileMessage(`${esc(ext)} files can’t be shown here`, "Download the file to open it on your computer.");
  $("fv").showModal();
  $("fv-canvas").scrollTo(0, 0);
  $("fv-canvas").focus({ preventScroll: true, focusVisible: false });
  if (!kind) return;
  try {
    const more = await FILE_VIEWS[kind](view, $("fv-pages"));
    if (view !== viewing) return;
    $("fv-about").textContent = `${about} · ${more}`;
    $("fv").classList.remove("wait");
    fitFile();
  } catch {
    if (view === viewing) $("fv-pages").innerHTML = fileMessage("This file can’t be shown here", "It may be damaged or protected with a password. Download it to open it on your computer.");
  }
}
$("fv").addEventListener("click", async (e) => {
  const b = e.target.closest("button"), what = b?.dataset.fv;
  if (e.target === $("fv") || what === "close") $("fv").close(); // the dimmed page counts as the dialog itself
  else if (b?.dataset.fvZoom) setFileZoom(viewing.zoom + +b.dataset.fvZoom);
  else if (what === "save") saveAttached(viewing);
  else if (what === "print") {
    const view = viewing;
    await view.ready?.();
    if (view === viewing) window.print();
  }
});
$("fv").addEventListener("close", () => {
  const { end, from } = viewing;
  viewing = null;
  end.forEach((stop) => stop());
  $("fv-pages").innerHTML = "";
  $("od-panel").querySelector(`[data-at-open="${from}"]`)?.focus({ preventScroll: true, focusVisible: false });
});
addEventListener("popstate", () => $("fv").close());
