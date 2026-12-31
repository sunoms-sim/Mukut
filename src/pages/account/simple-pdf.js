// A small PDF made in the browser: simplePdf([page, …]), where a page is a list of [x, y, size, text, bold] in points from the top left, or ["line", x, y, x2].
// Only plain Latin letters, so amounts are written as BDT.
function simplePdf(pages) {
  const plain = (s) => String(s).replace(/৳\s?/g, "BDT ").replace(/[–—]/g, "-").replace(/·/g, "|").replace(/→/g, "to").replace(/•/g, "*").replace(/[^\x20-\x7e]/g, "").replace(/[\\()]/g, "\\$&");
  const parts = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
  pages.forEach((lines, i) => {
    const text = lines.map((l) => (l[0] === "line" ? `0.8 G ${l[1]} ${842 - l[2]} m ${l[3]} ${842 - l[2]} l S` : `BT /F${l[4] ? 2 : 1} ${l[2]} Tf ${l[0]} ${842 - l[1]} Td (${plain(l[3])}) Tj ET`)).join("\n");
    parts.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`, `<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
  });
  let out = "%PDF-1.4\n";
  const at = parts.map((p, i) => { const start = out.length; out += `${i + 1} 0 obj\n${p}\nendobj\n`; return start; }), table = out.length;
  out += `xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${parts.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new Blob([out], { type: "application/pdf" });
}
