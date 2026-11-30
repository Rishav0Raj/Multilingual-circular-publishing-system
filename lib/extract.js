export async function extractBlocks(buffer, ext) {
  let text = "";
  if (ext === "pdf") {
    const pdf = (await import("pdf-parse/lib/pdf-parse.js")).default;
    text = (await pdf(buffer)).text;
  } else if (ext === "docx") {
    const mammoth = (await import("mammoth")).default;
    text = (await mammoth.extractRawText({ buffer })).value;
  }
  const blocks = text.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean)
    .map((t, i) => ({ index: i, text: t, type: t.length < 80 && !/[.;,:]$/.test(t) ? "heading" : "paragraph" }));
  return blocks;
}
