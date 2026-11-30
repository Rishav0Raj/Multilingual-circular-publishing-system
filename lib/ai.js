// Translation service. AI_MODE=mock returns clearly labelled placeholder text (never presented as real translation).
import { langName } from "./constants.js";

export async function translateTexts(texts, from, to) {
  if (process.env.AI_MODE !== "gemini") {
    return {
      mode: "mock", model: "dev-mock",
      results: texts.map((t) => ({ text: `[DEV MOCK - NOT A REAL TRANSLATION to ${langName(to)}] ${t}`, confidence: 0.5, uncertain: [] })),
    };
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = `You translate Indian government documents from ${langName(from)} to ${langName(to)}.
Rules: keep numbering, dates, reference numbers, names, URLs and official terms exactly as written; keep the meaning faithful and formal; do not add commentary.
Input is a JSON array of ${texts.length} text blocks. Return ONLY a JSON array of ${texts.length} objects in the same order:
{"text": "<translation>", "confidence": <0..1 your confidence>, "uncertain": ["<terms you are unsure how to render>"]}
Input: ${JSON.stringify(texts)}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.1 } }),
  });
  if (!res.ok) throw new Error(`Gemini API error ${res.status}`);
  const data = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
  let arr;
  try { arr = JSON.parse(raw.replace(/```json|```/g, "").trim()); } catch { throw new Error("Gemini returned invalid JSON"); }
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error("Gemini returned a different number of blocks");
  return {
    mode: "gemini", model,
    results: arr.map((r) => ({ text: String(r.text ?? ""), confidence: Number(r.confidence ?? 0.6), uncertain: Array.isArray(r.uncertain) ? r.uncertain.map(String) : [] })),
  };
}
