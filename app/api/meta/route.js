import { guard, json } from "@/lib/api";
import { State, Department } from "@/models/index.js";
export const GET = guard(null, async () => json({
  states: await State.find({ isActive: true }).sort("name").lean(),
  departments: await Department.find({ isActive: true }).sort("name").lean(),
}));
