import mongoose from "mongoose";
import { ROLES, LANGUAGE_CODES, DOC_CATEGORIES, DOC_STATUS, PRIORITIES, TRANSLATION_STATUS } from "../lib/constants.js";

const { Schema } = mongoose;
const ref = (name, extra = {}) => ({ type: Schema.Types.ObjectId, ref: name, ...extra });
const make = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

const StateSchema = new Schema({
  name: { type: String, required: true }, slug: { type: String, required: true }, code: { type: String, required: true },
  defaultLanguage: { type: String, enum: LANGUAGE_CODES, default: "en" },
  supportedLanguages: [{ type: String, enum: LANGUAGE_CODES }], isActive: { type: Boolean, default: true },
}, { timestamps: true });
StateSchema.index({ slug: 1 }, { unique: true });
export const State = make("State", StateSchema);

const DepartmentSchema = new Schema({
  name: { type: String, required: true }, code: { type: String, required: true }, description: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
DepartmentSchema.index({ code: 1 }, { unique: true });
export const Department = make("Department", DepartmentSchema);

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: Object.values(ROLES), required: true },
  department: ref("Department"), states: [ref("State")],
  languages: [{ type: String, enum: LANGUAGE_CODES }],
  canPublish: { type: Boolean, default: false }, isActive: { type: Boolean, default: true }, lastLoginAt: Date,
}, { timestamps: true });
UserSchema.index({ email: 1 }, { unique: true });
export const User = make("User", UserSchema);

const DocumentBlockSchema = new Schema({ index: Number, type: String, text: String }, { _id: false });

const DocumentSchema = new Schema({
  docId: { type: String, required: true }, title: { type: String, required: true, trim: true }, description: String,
  referenceNumber: String, department: ref("Department", { required: true }),
  category: { type: String, enum: DOC_CATEGORIES, required: true }, states: [ref("State")],
  issueDate: Date, effectiveDate: Date, priority: { type: String, enum: PRIORITIES, default: "normal" },
  tags: [{ type: String, lowercase: true, trim: true }],
  sourceLanguage: { type: String, enum: LANGUAGE_CODES, default: "en" },
  targetLanguages: [{ type: String, enum: LANGUAGE_CODES }],
  status: { type: String, enum: DOC_STATUS, default: "uploaded" },
  file: { key: String, name: String, size: Number, mime: String, sha256: String },
  extractionMethod: { type: String, default: "none" },
  blocks: [DocumentBlockSchema],
  uploadedBy: ref("User", { required: true }),
}, { timestamps: true });
DocumentSchema.index({ docId: 1 }, { unique: true });
DocumentSchema.index({ "file.sha256": 1 });
DocumentSchema.index({ uploadedBy: 1, createdAt: -1 });
export const Document = make("Document", DocumentSchema);

const TranslationBlockSchema = new Schema({
  index: Number, type: String, source: String, aiText: String, editedText: String,
  confidence: Number, uncertainTerms: [String], flagged: Boolean,
  status: { type: String, enum: ["pending", "translated", "failed"], default: "pending" },
}, { _id: false });

const TranslationSchema = new Schema({
  document: ref("Document", { required: true }), language: { type: String, enum: LANGUAGE_CODES, required: true },
  status: { type: String, enum: TRANSLATION_STATUS, default: "pending" },
  blocks: [TranslationBlockSchema],
  aiModel: String, mode: { type: String, enum: ["gemini", "mock"], default: "gemini" },
  error: { message: String, attempts: Number, at: Date },
  progress: { done: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
  assignedReviewer: ref("User"),
  revisions: [{ _id: false, rev: Number, editedBy: ref("User"), index: Number, text: String, at: { type: Date, default: Date.now } }],
  approvedBy: ref("User"), approvedAt: Date, rejectionReason: String,
}, { timestamps: true });
TranslationSchema.index({ document: 1, language: 1 }, { unique: true });
TranslationSchema.index({ assignedReviewer: 1, status: 1 });
export const Translation = make("Translation", TranslationSchema);

const ReviewSchema = new Schema({
  translation: ref("Translation", { required: true }), reviewer: ref("User", { required: true }),
  action: { type: String, required: true }, blockIndex: Number, comment: String, reason: String,
}, { timestamps: { createdAt: true, updatedAt: false } });
ReviewSchema.index({ translation: 1, createdAt: -1 });
export const Review = make("Review", ReviewSchema);

const PublicationSchema = new Schema({
  document: ref("Document", { required: true }), version: { type: Number, default: 1 }, states: [ref("State")],
  languages: [{ type: String, enum: LANGUAGE_CODES }],
  status: { type: String, enum: ["published", "unpublished", "withdrawn"], default: "published" },
  publishedAt: Date, publishedBy: ref("User"), withdrawnReason: String,
  publicSlug: { type: String, required: true }, verificationCode: String,
  downloadCount: { type: Number, default: 0 }, viewCount: { type: Number, default: 0 },
}, { timestamps: true });
PublicationSchema.index({ publicSlug: 1 }, { unique: true });
PublicationSchema.index({ status: 1, states: 1, languages: 1, publishedAt: -1 });
export const Publication = make("Publication", PublicationSchema);

const NotificationSchema = new Schema({
  user: ref("User", { required: true }), type: String, title: { type: String, required: true }, message: String, link: String, readAt: Date,
}, { timestamps: true });
NotificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });
export const Notification = make("Notification", NotificationSchema);

// Append-only audit log with a hash chain (see lib/audit.js)
const AuditLogSchema = new Schema({
  actor: ref("User"), actorRole: String, action: { type: String, required: true }, entityType: String,
  entityId: Schema.Types.ObjectId, metadata: Schema.Types.Mixed, prevHash: String, hash: String,
}, { timestamps: { createdAt: true, updatedAt: false } });
const blocked = function (next) { next(new Error("Audit logs are append-only")); };
["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete"].forEach((op) => AuditLogSchema.pre(op, blocked));
AuditLogSchema.pre("save", function (next) { if (!this.isNew) return next(new Error("Audit logs are append-only")); next(); });
export const AuditLog = make("AuditLog", AuditLogSchema);
