import fs from "node:fs/promises";
import nodePath from "node:path";
import bcrypt from "bcryptjs";
import {
  ComplaintModel,
  connectDb,
  DepartmentModel,
  disconnectDb,
  EventModel,
  findMany,
  findOne,
  UserModel,
  WorkUpdateModel,
  type ServerComplaint,
  type ServerUser,
  type WorkUpdate,
} from "./db";
import { DEPARTMENTS } from "./constants";
import { newId } from "./helpers";
import { resolveUploadPath } from "./storage";

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "CivicLoop123!";

// Minimal 1x1 PNG so seeded complaints render valid placeholder images.
const PLACEHOLDER_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

interface SeedUser { email: string; fullName: string; role: string; departmentId: string | null }
const SEED_USERS: SeedUser[] = [
  { email: "citizen@civicloop.local", fullName: "Asha Citizen", role: "CITIZEN", departmentId: null },
  { email: "coordinator.roads@civicloop.local", fullName: "Ramesh Road Coordinator", role: "COORDINATOR", departmentId: "ROAD_INFRASTRUCTURE" },
  { email: "coordinator.sanitation@civicloop.local", fullName: "Meena Sanitation Coordinator", role: "COORDINATOR", departmentId: "SANITATION" },
  { email: "coordinator.drainage@civicloop.local", fullName: "Karthik Drainage Coordinator", role: "COORDINATOR", departmentId: "DRAINAGE" },
  { email: "coordinator.water@civicloop.local", fullName: "Divya Water Coordinator", role: "COORDINATOR", departmentId: "WATER_MANAGEMENT" },
  { email: "worker.roads1@civicloop.local", fullName: "Vikram Road Worker", role: "WORKER", departmentId: "ROAD_INFRASTRUCTURE" },
  { email: "worker.roads2@civicloop.local", fullName: "Suresh Road Worker", role: "WORKER", departmentId: "ROAD_INFRASTRUCTURE" },
  { email: "worker.sanitation1@civicloop.local", fullName: "Priya Sanitation Worker", role: "WORKER", departmentId: "SANITATION" },
  { email: "worker.drainage1@civicloop.local", fullName: "Arun Drainage Worker", role: "WORKER", departmentId: "DRAINAGE" },
  { email: "worker.water1@civicloop.local", fullName: "Neha Water Worker", role: "WORKER", departmentId: "WATER_MANAGEMENT" },
];

interface SeedComplaint {
  complaintId: string; title: string; description: string; category: string;
  departmentId: string; status: string; latitude: number; longitude: number;
  addressDescription: string; assignedWorkerEmail?: string; assignedByEmail?: string;
  workerInstructions?: string;
  workUpdate?: { workUpdateId: string; status: string; description: string; reviewReason: string | null };
}
const SEED_COMPLAINTS: SeedComplaint[] = [
  {
    complaintId: "seed-complaint-01",
    title: "Large pothole near main bus stop",
    description:
      "Deep pothole on the left lane near the central bus stop causing traffic slowdowns and water accumulation.",
    category: "ROAD_DAMAGE",
    departmentId: "ROAD_INFRASTRUCTURE",
    status: "SUBMITTED",
    latitude: 11.0168,
    longitude: 76.9558,
    addressDescription: "Opposite Central Bus Stand main entrance",
  },
  {
    complaintId: "seed-complaint-02",
    title: "Overflowing garbage bin on Market Road",
    description:
      "Public waste bin has not been cleared for two days and waste is spilling onto the footpath.",
    category: "GARBAGE",
    departmentId: "SANITATION",
    status: "ASSIGNED",
    latitude: 11.0192,
    longitude: 76.9605,
    addressDescription: "Near Market Road vegetable stalls",
    assignedWorkerEmail: "worker.sanitation1@civicloop.local",
    assignedByEmail: "coordinator.sanitation@civicloop.local",
    workerInstructions: "Clear the bin and sanitize the surrounding pavement.",
  },
  {
    complaintId: "seed-complaint-03",
    title: "Blocked storm drain at 3rd Cross",
    description:
      "Stormwater drain grate is clogged with silt and plastic debris, causing standing water along the curb.",
    category: "DRAINAGE",
    departmentId: "DRAINAGE",
    status: "IN_PROGRESS",
    latitude: 11.0145,
    longitude: 76.9512,
    addressDescription: "3rd Cross Street corner near pharmacy",
    assignedWorkerEmail: "worker.drainage1@civicloop.local",
    assignedByEmail: "coordinator.drainage@civicloop.local",
    workerInstructions: "Remove debris and flush the drain outlet.",
  },
  {
    complaintId: "seed-complaint-04",
    title: "Water pipe leakage near school gate",
    description:
      "Continuous clean water leakage from a roadside supply joint next to the primary school gate.",
    category: "WATER_LEAKAGE",
    departmentId: "WATER_MANAGEMENT",
    status: "REWORK_REQUIRED",
    latitude: 11.021,
    longitude: 76.953,
    addressDescription: "Government Primary School main gate",
    assignedWorkerEmail: "worker.water1@civicloop.local",
    assignedByEmail: "coordinator.water@civicloop.local",
    workerInstructions: "Replace damaged coupling and verify pressure.",
    workUpdate: {
      workUpdateId: "seed-update-01",
      status: "REWORK_REQUESTED",
      description:
        "Tightened the pipe joint and cleared standing water around the valve.",
      reviewReason:
        "Minor seepage is still visible in the photo. Please replace the rubber gasket and upload a dry-joint photo.",
    },
  },
  {
    complaintId: "seed-complaint-05",
    title: "Damaged speed breaker on Lake View Road",
    description:
      "Broken concrete speed breaker leaving exposed sharp edges across the northbound lane.",
    category: "ROAD_DAMAGE",
    departmentId: "ROAD_INFRASTRUCTURE",
    status: "RESOLVED",
    latitude: 11.012,
    longitude: 76.962,
    addressDescription: "Lake View Road near East Park",
    assignedWorkerEmail: "worker.roads1@civicloop.local",
    assignedByEmail: "coordinator.roads@civicloop.local",
    workerInstructions: "Rebuild the damaged section and paint warning stripes.",
    workUpdate: {
      workUpdateId: "seed-update-01",
      status: "APPROVED",
      description:
        "Resurfaced the damaged speed breaker with fresh asphalt and repainted reflective stripes.",
      reviewReason: null,
    },
  },
];

async function upsertDepartments() {
  for (const dept of DEPARTMENTS) {
    await DepartmentModel.replaceOne({ code: dept.code }, dept, { upsert: true });
  }
}

async function upsertUser(input: SeedUser, passwordHash: string) {
  const existing = await findOne<ServerUser>(UserModel, { email: input.email });
  const uid = existing?.uid ?? newId();
  const user: ServerUser = {
    uid,
    email: input.email,
    fullName: input.fullName,
    passwordHash,
    role: input.role as ServerUser["role"],
    departmentId: input.departmentId,
    isActive: true,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  await UserModel.replaceOne({ email: input.email }, user, { upsert: true });
  return uid;
}

async function writePlaceholderImage(storagePath: string) {
  const target = resolveUploadPath(storagePath);
  await fs.mkdir(nodePath.dirname(target), { recursive: true });
  await fs.writeFile(target, PLACEHOLDER_PNG);
}

// Images are only placeholders; a read-only disk must not fail the seeding.
async function writePlaceholderImages(storagePaths: string[]) {
  for (const p of storagePaths) {
    try {
      await writePlaceholderImage(p);
    } catch (err) {
      console.warn(`[seed] could not write placeholder image ${p}:`, (err as Error).message);
      return;
    }
  }
}

async function insertComplaintRecords(
  spec: SeedComplaint,
  uidByEmail: Record<string, string>,
  citizenId: string,
  now: string
): Promise<string[]> {
  const originalImagePath = `complaints/${spec.complaintId}/original/${citizenId}/seed-photo-1.png`;
  const assignedWorkerId = spec.assignedWorkerEmail
    ? uidByEmail[spec.assignedWorkerEmail] ?? null
    : null;
  const assignedBy = spec.assignedByEmail ? uidByEmail[spec.assignedByEmail] ?? null : null;

  let latestWorkUpdateId: string | null = null;
  let completionPath: string | null = null;
  if (spec.workUpdate && assignedWorkerId && assignedBy) {
    latestWorkUpdateId = spec.workUpdate.workUpdateId;
    completionPath = `complaints/${spec.complaintId}/workUpdates/${latestWorkUpdateId}/${assignedWorkerId}/seed-completion-1.png`;
    const workUpdate: WorkUpdate = {
      workUpdateId: latestWorkUpdateId,
      complaintId: spec.complaintId,
      workerId: assignedWorkerId,
      description: spec.workUpdate.description,
      status: spec.workUpdate.status,
      imagePaths: [completionPath],
      createdAt: now,
      submittedAt: now,
      reviewedAt: now,
      reviewedBy: assignedBy,
      reviewDecision: spec.workUpdate.status,
      reviewReason: spec.workUpdate.reviewReason,
    };
    await WorkUpdateModel.replaceOne(
      { complaintId: spec.complaintId, workUpdateId: latestWorkUpdateId },
      workUpdate,
      { upsert: true }
    );
  }

  const complaint: ServerComplaint = {
    complaintId: spec.complaintId,
    citizenId,
    title: spec.title,
    description: spec.description,
    category: spec.category,
    departmentId: spec.departmentId,
    status: spec.status,
    location: {
      latitude: spec.latitude,
      longitude: spec.longitude,
      addressDescription: spec.addressDescription,
    },
    originalImagePaths: [originalImagePath],
    assignedWorkerId,
    assignedBy,
    assignedAt: assignedWorkerId ? now : null,
    workerInstructions: spec.workerInstructions ?? null,
    latestWorkUpdateId,
    createdAt: now,
    submittedAt: now,
    updatedAt: now,
    resolvedAt: spec.status === "RESOLVED" ? now : null,
  };
  await ComplaintModel.replaceOne({ complaintId: spec.complaintId }, complaint, { upsert: true });

  await EventModel.replaceOne(
    { complaintId: spec.complaintId, eventId: "seed-event-submitted" },
    {
      eventId: "seed-event-submitted",
      complaintId: spec.complaintId,
      type: "COMPLAINT_SUBMITTED",
      actorId: citizenId,
      actorRole: "CITIZEN",
      message: "Complaint submitted by citizen.",
      createdAt: now,
    },
    { upsert: true }
  );

  return [originalImagePath, completionPath].filter((p): p is string => Boolean(p));
}

// Full (re)seed: departments, demo accounts, sample complaints and images.
// Every write is an upsert, so re-running resets the demo records safely.
export async function seedAll() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const now = new Date().toISOString();

  await upsertDepartments();
  const uidByEmail: Record<string, string> = {};
  for (const user of SEED_USERS) {
    uidByEmail[user.email] = await upsertUser(user, passwordHash);
  }
  const citizenId = uidByEmail["citizen@civicloop.local"];
  const imagePaths: string[] = [];
  for (const spec of SEED_COMPLAINTS) {
    imagePaths.push(...(await insertComplaintRecords(spec, uidByEmail, citizenId, now)));
  }
  await writePlaceholderImages(imagePaths);

  console.log(
    `Seeded ${DEPARTMENTS.length} departments, ${SEED_USERS.length} accounts, and ${SEED_COMPLAINTS.length} sample complaints.`
  );
}

// Rewrites placeholder images missing from disk (e.g. after a deploy wiped
// ephemeral storage) without touching any records.
async function restoreSeedImages() {
  const ids = SEED_COMPLAINTS.map((c) => c.complaintId);
  const complaints = await findMany<ServerComplaint>(ComplaintModel, {
    complaintId: { $in: ids },
  });
  const updates = await findMany<WorkUpdate>(WorkUpdateModel, { complaintId: { $in: ids } });
  const paths = [
    ...complaints.flatMap((c) => c.originalImagePaths),
    ...updates.flatMap((w) => w.imagePaths),
  ].filter((p) => p.includes("/seed-"));

  let restored = 0;
  for (const p of paths) {
    try {
      await fs.access(resolveUploadPath(p));
    } catch {
      await writePlaceholderImages([p]);
      restored += 1;
    }
  }
  if (restored > 0) console.log(`Restored ${restored} missing seed image(s).`);
}

// Called on server start when AUTO_SEED=true: seeds only an empty database,
// so restarts never overwrite real data or reset demo complaints.
export async function autoSeed() {
  if ((await UserModel.estimatedDocumentCount()) === 0) {
    console.log("Empty database detected, seeding demo data...");
    await seedAll();
  } else {
    await restoreSeedImages();
  }
}

// CLI entry (npm run seed): scripts/seed.ts calls this.
export async function runSeedCli() {
  await connectDb();
  try {
    await seedAll();
  } finally {
    await disconnectDb();
  }
}
