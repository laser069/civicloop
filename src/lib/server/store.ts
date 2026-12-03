import fs from "node:fs";
import path from "node:path";

// Tiny file-backed store: each collection lives in data/<name>.txt as pretty
// JSON, is held in memory, and is rewritten (temp file + rename) on every save.
// Single-process only; fine for a small project.

export type Role = "CITIZEN" | "COORDINATOR" | "WORKER";

export interface ServerUser {
  uid: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  departmentId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Department {
  code: string;
  name: string;
  isActive: boolean;
}

export interface ServerComplaint {
  complaintId: string;
  citizenId: string;
  title: string;
  description: string;
  category: string;
  departmentId: string | null;
  status: string;
  location: { latitude: number; longitude: number; addressDescription: string };
  originalImagePaths: string[];
  assignedWorkerId: string | null;
  assignedBy: string | null;
  assignedAt: string | null;
  workerInstructions: string | null;
  latestWorkUpdateId: string | null;
  createdAt: string;
  submittedAt: string | null;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface WorkUpdate {
  workUpdateId: string;
  complaintId: string;
  workerId: string;
  description: string;
  status: string;
  imagePaths: string[];
  createdAt: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewDecision: string | null;
  reviewReason: string | null;
}

export interface ComplaintEvent {
  eventId: string;
  complaintId: string;
  type: string;
  actorId: string;
  actorRole: string;
  message: string;
  createdAt: string;
}

interface State {
  users: ServerUser[];
  departments: Department[];
  complaints: ServerComplaint[];
  workUpdates: WorkUpdate[];
  events: ComplaintEvent[];
}

const FILES: Record<keyof State, string> = {
  users: "users.txt",
  departments: "departments.txt",
  complaints: "complaints.txt",
  workUpdates: "work_updates.txt",
  events: "events.txt",
};

interface Holder {
  state?: State;
  dir?: string;
  txDepth: number;
  dirty: boolean;
}

const g = globalThis as unknown as { __civicloopStore?: Holder };
const holder: Holder = (g.__civicloopStore ??= { txDepth: 0, dirty: false });

function readCollection<T>(dir: string, file: string): T[] {
  const target = path.join(dir, file);
  if (!fs.existsSync(target)) return [];
  const text = fs.readFileSync(target, "utf8").trim();
  return text ? (JSON.parse(text) as T[]) : [];
}

export function connectStore(dir: string) {
  const resolved = path.resolve(dir);
  fs.mkdirSync(resolved, { recursive: true });
  holder.dir = resolved;
  holder.state = {
    users: readCollection(resolved, FILES.users),
    departments: readCollection(resolved, FILES.departments),
    complaints: readCollection(resolved, FILES.complaints),
    workUpdates: readCollection(resolved, FILES.workUpdates),
    events: readCollection(resolved, FILES.events),
  };
  flush();
}

export function store(): State {
  if (!holder.state) throw new Error("Store not connected.");
  return holder.state;
}

function flush() {
  const dir = holder.dir!;
  const state = store();
  for (const key of Object.keys(FILES) as (keyof State)[]) {
    const target = path.join(dir, FILES[key]);
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state[key], null, 2), "utf8");
    fs.renameSync(tmp, target);
  }
}

// Persist after a mutation (deferred until the outermost tx() finishes).
export function save() {
  if (holder.txDepth > 0) holder.dirty = true;
  else flush();
}

// Runs fn as one unit: any thrown error restores the in-memory data and
// nothing is written to disk.
export function tx<T>(fn: () => T): T {
  const snapshot = holder.txDepth === 0 ? structuredClone(store()) : null;
  holder.txDepth += 1;
  try {
    const result = fn();
    holder.txDepth -= 1;
    if (holder.txDepth === 0 && holder.dirty) {
      holder.dirty = false;
      flush();
    }
    return result;
  } catch (err) {
    holder.txDepth -= 1;
    if (snapshot) {
      holder.state = snapshot;
      holder.dirty = false;
    }
    throw err;
  }
}

export function publicDepartment(d: Department) {
  return { code: d.code, name: d.name, isActive: d.isActive };
}
