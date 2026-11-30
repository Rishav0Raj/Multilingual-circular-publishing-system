import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../lib/mongodb.js";
import { ROLES, LANGUAGE_CODES } from "../lib/constants.js";
import { State, Department, User } from "../models/index.js";

if (process.env.NODE_ENV === "production") { console.error("Refusing to seed in production."); process.exit(1); }
const PASSWORD = process.env.SEED_PASSWORD || "ChangeMe@123";

const states = [
  ["Punjab", "punjab", "PB", "pa", ["pa", "en", "hi", "ur"]], ["Uttar Pradesh", "uttar-pradesh", "UP", "hi", ["hi", "en", "ur"]],
  ["Maharashtra", "maharashtra", "MH", "mr", ["mr", "en", "hi"]], ["Tamil Nadu", "tamil-nadu", "TN", "ta", ["ta", "en"]],
  ["West Bengal", "west-bengal", "WB", "bn", ["bn", "en", "hi"]], ["Gujarat", "gujarat", "GJ", "gu", ["gu", "en", "hi"]],
  ["Karnataka", "karnataka", "KA", "kn", ["kn", "en"]], ["Kerala", "kerala", "KL", "ml", ["ml", "en"]],
  ["Odisha", "odisha", "OD", "or", ["or", "en", "hi"]], ["Assam", "assam", "AS", "as", ["as", "en", "bn"]],
  ["Telangana", "telangana", "TS", "te", ["te", "en", "ur"]],
].map(([name, slug, code, defaultLanguage, supportedLanguages]) => ({ name, slug, code, defaultLanguage, supportedLanguages }));

const departments = [
  { name: "Department of School Education", code: "EDU" }, { name: "Department of Health & Family Welfare", code: "HLTH" },
  { name: "Department of Personnel & Training", code: "DOPT" }, { name: "Department of Revenue", code: "REV" },
  { name: "Department of Agriculture", code: "AGRI" },
];

await connectDB();
for (const s of states) await State.updateOne({ slug: s.slug }, { $set: s }, { upsert: true });
for (const d of departments) await Department.updateOne({ code: d.code }, { $set: d }, { upsert: true });
const punjab = await State.findOne({ slug: "punjab" });
const edu = await Department.findOne({ code: "EDU" });
const passwordHash = await bcrypt.hash(PASSWORD, 12);
const users = [
  { name: "Super Admin", email: "admin@example.gov.in", role: ROLES.SUPER_ADMIN, canPublish: true, languages: LANGUAGE_CODES },
  { name: "Ravi Official", email: "official@example.gov.in", role: ROLES.OFFICIAL, department: edu._id, states: [punjab._id] },
  { name: "Simran Reviewer (Punjabi)", email: "reviewer.pa@example.gov.in", role: ROLES.REVIEWER, languages: ["pa", "en"] },
  { name: "Anil Reviewer (Hindi)", email: "reviewer.hi@example.gov.in", role: ROLES.REVIEWER, languages: ["hi", "en"] },
  { name: "Citizen Demo", email: "citizen@example.com", role: ROLES.CITIZEN },
];
for (const u of users) await User.updateOne({ email: u.email }, { $set: { ...u, isActive: true }, $setOnInsert: { passwordHash } }, { upsert: true });
console.log(`Seeded ${states.length} states, ${departments.length} departments, ${users.length} users. Password: ${PASSWORD}`);
await mongoose.disconnect();
