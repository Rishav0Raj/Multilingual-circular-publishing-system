import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import mongoose from "mongoose";
import { z } from "zod";
import { guard, json, HttpError } from "@/lib/api";
import { Document, Translation } from "@/models/index.js";
import { DOC_CATEGORIES, PRIORITIES, LANGUAGE_CODES } from "@/lib/constants";
import { extractBlocks } from "@/lib/extract";
import { runTranslation, recomputeDocStatus } from "@/lib/translate";
import { audit } from "@/lib/audit";

const MAX = 20 * 1024 * 1024;
const schema = z.object({
  title: z.string().min(3).max(300), description: z.string().max(2000).optional(), referenceNumber: z.string().max(100).optional(),
  department: z.string().refine(mongoose.isValidObjectId, "invalid department"), category: z.enum(DOC_CATEGORIES),
  states: z.array(z.string().refine(mongoose.isValidObjectId)).min(1, "select at least one state"),
  targetLanguages: z.array(z.enum(LANGUAGE_CODES)).min(1, "select at least one target language"),
  sourceLanguage: z.enum(LANGUAGE_CODES), priority: z.enum(PRIORITIES).default("normal"),
  issueDate: z.string().optional(), effectiveDate: z.string().optional(), tags: z.string().optional(),
});

export const GET = guard(["super_admin", "official"], async (req, ctx, user) => {
  const q = user.role === "super_admin" ? {} : { uploadedBy: user._id };
  const docs = await Document.find(q).select("-blocks").populate("department", "name").sort("-createdAt").limit(200).lean();
  const ts = await Translation.find({ document: { $in: docs.map((d) => d._id) } }).select("document language status progress").lean();
  return json({ documents: docs.map((d) => ({ ...d, translations: ts.filter((t) => String(t.document) === String(d._id)) })) });
});

export const POST = guard(["super_admin", "official"], async (req, ctx, user) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") throw new HttpError(400, "Choose a PDF or DOCX file");
  const ext = file.name.split(".").pop().toLowerCase();
  if (!["pdf", "docx"].includes(ext)) throw new HttpError(400, "Only PDF and DOCX files are supported");
  if (file.size > MAX) throw new HttpError(400, "File is larger than 20 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const magic = buf.subarray(0, 4).toString("latin1");
  if ((ext === "pdf" && !magic.startsWith("%PDF")) || (ext === "docx" && !magic.startsWith("PK"))) throw new HttpError(400, "File content does not match its extension");

  const data = schema.parse({
    title: form.get("title"), description: form.get("description") || undefined, referenceNumber: form.get("referenceNumber") || undefined,
    department: form.get("department"), category: form.get("category"), sourceLanguage: form.get("sourceLanguage"),
    priority: form.get("priority") || "normal", issueDate: form.get("issueDate") || undefined, effectiveDate: form.get("effectiveDate") || undefined,
    tags: form.get("tags") || undefined, states: JSON.parse(form.get("states") || "[]"), targetLanguages: JSON.parse(form.get("targetLanguages") || "[]"),
  });
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const dup = await Document.findOne({ "file.sha256": sha256 }).select("docId title");
  if (dup) throw new HttpError(409, `Duplicate file: already uploaded as ${dup.docId} (${dup.title})`);

  let blocks = [];
  try { blocks = await extractBlocks(buf, ext); } catch { throw new HttpError(422, "Could not read text from this file"); }
  if (!blocks.length) throw new HttpError(422, "No text found. Scanned PDFs need OCR, which is not included in this version.");

  const key = `${sha256}.${ext}`;
  const uploadDir = process.env.VERCEL ? path.join(os.tmpdir(), "uploads") : path.join(process.cwd(), "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, key), buf);

  const count = await Document.countDocuments();
  const doc = await Document.create({
    ...data, docId: `GOV-${new Date().getFullYear()}-${String(count + 1).padStart(6, "0")}`,
    tags: (data.tags || "").split(",").map((t) => t.trim()).filter(Boolean),
    file: { key, name: file.name, size: file.size, mime: file.type, sha256 }, extractionMethod: ext === "pdf" ? "text" : "docx",
    blocks, uploadedBy: user._id, status: "processing",
  });
  const trans = await Translation.insertMany(data.targetLanguages.map((language) => ({ document: doc._id, language })));
  await audit(user, "document.upload", "Document", doc._id, { docId: doc.docId, languages: data.targetLanguages });
  await recomputeDocStatus(doc._id);
  const runAll = trans.map((t) => runTranslation(t._id).catch((e) => console.error("translation failed", e)));
  if (process.env.VERCEL) await Promise.allSettled(runAll);
  return json({ id: doc._id, docId: doc.docId }, 201);
});
