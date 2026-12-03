import { AsyncLocalStorage } from "node:async_hooks";
import dns from "node:dns";
import mongoose, { Schema, type ClientSession, type Model } from "mongoose";

/* eslint-disable @typescript-eslint/no-explicit-any */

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

// Timestamps are stored as ISO strings so API responses keep their shape.
const opts = { versionKey: false } as const;
const str = { type: String, required: true };
const nullableStr = { type: String, default: null };

const userSchema = new Schema<ServerUser>(
  {
    uid: { ...str, unique: true },
    fullName: str,
    email: { ...str, unique: true },
    passwordHash: str,
    role: str,
    departmentId: nullableStr,
    isActive: { type: Boolean, default: true },
    createdAt: str,
  },
  opts
);
userSchema.index({ role: 1, departmentId: 1, isActive: 1 });

const departmentSchema = new Schema<Department>(
  { code: { ...str, unique: true }, name: str, isActive: { type: Boolean, default: true } },
  opts
);

const complaintSchema = new Schema<ServerComplaint>(
  {
    complaintId: { ...str, unique: true },
    citizenId: { ...str, index: true },
    title: str,
    description: str,
    category: str,
    departmentId: { ...nullableStr, index: true },
    status: str,
    location: {
      type: new Schema(
        { latitude: Number, longitude: Number, addressDescription: String },
        { _id: false }
      ),
      required: true,
    },
    originalImagePaths: { type: [String], default: [] },
    assignedWorkerId: { ...nullableStr, index: true },
    assignedBy: nullableStr,
    assignedAt: nullableStr,
    workerInstructions: nullableStr,
    latestWorkUpdateId: nullableStr,
    createdAt: str,
    submittedAt: nullableStr,
    updatedAt: str,
    resolvedAt: nullableStr,
  },
  opts
);

const workUpdateSchema = new Schema<WorkUpdate>(
  {
    workUpdateId: str,
    complaintId: str,
    workerId: str,
    description: str,
    status: str,
    imagePaths: { type: [String], default: [] },
    createdAt: str,
    submittedAt: nullableStr,
    reviewedAt: nullableStr,
    reviewedBy: nullableStr,
    reviewDecision: nullableStr,
    reviewReason: nullableStr,
  },
  opts
);
workUpdateSchema.index({ complaintId: 1, workUpdateId: 1 }, { unique: true });

const eventSchema = new Schema<ComplaintEvent>(
  {
    eventId: str,
    complaintId: str,
    type: str,
    actorId: str,
    actorRole: str,
    message: str,
    createdAt: str,
  },
  opts
);
eventSchema.index({ complaintId: 1, eventId: 1 }, { unique: true });

// Reuse models across Next.js hot reloads.
function model<T>(name: string, schema: Schema<T>, collection: string): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema, collection);
}

export const UserModel = model("User", userSchema, "users");
export const DepartmentModel = model("Department", departmentSchema, "departments");
export const ComplaintModel = model("Complaint", complaintSchema, "complaints");
export const WorkUpdateModel = model("WorkUpdate", workUpdateSchema, "work_updates");
export const EventModel = model("Event", eventSchema, "events");

// --- connection (cached across hot reloads and serverless invocations) ---

const g = globalThis as unknown as { __civicloopMongo?: Promise<typeof mongoose> };

// Some local resolvers refuse the SRV lookup mongodb+srv:// needs; this lets
// you point Node at public DNS (e.g. MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1).
function applyDnsServers() {
  const dnsServers = process.env.MONGODB_DNS_SERVERS;
  if (dnsServers) dns.setServers(dnsServers.split(",").map((x) => x.trim()));
}

// A cold start can hit a transient DNS/network error, so try a few times.
async function connectWithRetry(uri: string, attempts = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      applyDnsServers();
      return await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    } catch (err) {
      console.error(
        `[db] connect attempt ${attempt} failed (dns servers: ${dns.getServers().join(",")}):`,
        (err as Error).message
      );
      if (attempt >= attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
}

export function connectDb(): Promise<typeof mongoose> {
  if (!g.__civicloopMongo) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      return Promise.reject(
        new Error("MONGODB_URI is not set. Copy .env.example to .env.local first.")
      );
    }
    g.__civicloopMongo = connectWithRetry(uri).catch((err) => {
      g.__civicloopMongo = undefined;
      throw err;
    });
  }
  return g.__civicloopMongo;
}

export async function disconnectDb() {
  if (g.__civicloopMongo) {
    await mongoose.disconnect();
    g.__civicloopMongo = undefined;
  }
}

// --- transactions: queries inside tx() join one Mongo session automatically ---

const sessionStore = new AsyncLocalStorage<ClientSession>();
export const currentSession = () => sessionStore.getStore() ?? null;

// Runs fn as one unit: any thrown error aborts every write made inside it.
export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (sessionStore.getStore()) return fn();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await sessionStore.run(session, fn);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

// --- small query helpers (lean objects without _id, session-aware) ---

export async function findOne<T>(m: Model<any>, filter: Record<string, unknown>) {
  return (await m.findOne(filter).select("-_id").session(currentSession()).lean()) as T | null;
}

export async function findMany<T>(
  m: Model<any>,
  filter: Record<string, unknown>,
  sort?: Record<string, 1 | -1>,
  limit?: number
) {
  let query = m.find(filter).select("-_id").session(currentSession());
  if (sort) query = query.sort(sort);
  if (limit) query = query.limit(limit);
  return (await query.lean()) as T[];
}

export async function insert<T>(m: Model<any>, doc: T) {
  await m.create([doc], { session: currentSession() ?? undefined });
}

export async function updateOne(
  m: Model<any>,
  filter: Record<string, unknown>,
  set: Record<string, unknown>
) {
  return m.updateOne(filter, { $set: set }).session(currentSession());
}

export function publicDepartment(d: Department) {
  return { code: d.code, name: d.name, isActive: d.isActive };
}
