# CivicLoop — MVP Implementation Plan

> **Purpose:** This document is the single implementation guide for the first working version of CivicLoop. Follow the scope, architecture, data model, status rules, and build order exactly. Do not add features that are not listed here.
>
> **Product:** Public complaint reporting and department task management web application.
> **Backend:** Firebase.
> **AI:** No AI or machine-learning features.
> **MVP roles:** Citizen, Department Coordinator, Field Worker.

---

# 1. What We Are Building

CivicLoop allows citizens to report public issues and follow the progress of the work done to resolve them.

A citizen submits a complaint with a category, description, location, and photographs. The complaint goes to the department responsible for that category. A department coordinator assigns it to a field worker. The worker performs the work and uploads completion photographs. The coordinator checks the submission and either marks the complaint as resolved or asks the worker to do the work again.

The citizen can see the status, original photographs, completion photographs, and a simple activity history.

## 1.1 The one main workflow

1. Citizen reports a pothole and attaches photographs.
2. The system routes it to the Road Infrastructure Department.
3. The department coordinator assigns a worker.
4. The worker opens the task and starts the work.
5. The worker completes the work and uploads new photographs with a short description.
6. The coordinator checks the submitted photographs and description.
7. The coordinator either approves the work or requests rework with a reason.
8. Once approved, the complaint is marked as resolved and the citizen can see the result.

**The complete workflow above is the definition of a working MVP.** Do not spend time polishing optional features while this workflow is broken.

---

# 2. Strict MVP Scope

## 2.1 Features to build

- Citizen registration and login.
- Staff login for pre-created staff accounts.
- Three roles: `CITIZEN`, `COORDINATOR`, `WORKER`.
- Citizen complaint form.
- Four fixed complaint categories.
- Current location capture and manual map pin selection.
- One to three complaint photographs.
- Automatic department selection based on complaint category.
- Complaint ID and complaint tracking page.
- Coordinator complaint list and complaint details.
- Coordinator assigns a worker from their own department.
- Worker task list and task details.
- Worker starts work and submits completion photographs.
- Coordinator approves work or requests rework.
- Complaint activity timeline.
- Simple dashboard counts.
- Responsive web interface for desktop and mobile.

## 2.2 Explicitly remove from this version

Do not implement:

- Supervisor role or supervisor dashboard.
- Citizen dispute, appeal, or reopen workflow.
- AI classification, AI photo comparison, chatbots, or automated decisions.
- Worker live GPS tracking or distance-based assignment.
- Automatic duplicate complaint detection.
- WhatsApp, SMS, push, or email notifications.
- Public complaint feed, voting, comments, or chat.
- Worker reassignment workflow. A coordinator assigns one worker when the complaint is first assigned. Reassignment can be a later feature.
- Due-date management, SLA timers, escalation rules, or overdue analytics.
- Advanced charts or geographic analytics.
- Payment, procurement, or contractor management.
- Multi-city or external government-system integrations.
- Native Android or iOS application.
- Multiple languages in the first version.

## 2.3 Keep these decisions fixed

1. The first version supports one configured organization/municipality and four departments.
2. Department routing depends only on the selected complaint category. GPS is stored for the worker; it is not used for routing.
3. Citizens can only see their own complaints.
4. Coordinators can only see complaints for their department.
5. Workers can only see complaints currently assigned to them.
6. Staff accounts are created by the project owner using a seed script or Firebase Console plus a trusted setup script. Public registration never creates staff accounts.
7. The coordinator is the person who marks work resolved. A worker cannot close a complaint.
8. Rework stays within the same complaint and assigned worker. Do not build reassignment in this MVP.
9. Once resolved or rejected, a complaint is read-only in the MVP.
10. Store activity events as new records. Do not edit or delete old events through the application.

---

# 3. Technology Stack

Use only the following stack. Do not add another backend framework or database.

| Area | Technology | Use |
|---|---|---|
| Frontend | React + TypeScript + Vite | Web application |
| UI styling | Tailwind CSS | Layout and responsive styling |
| Page routing | React Router | Navigation and protected routes |
| Forms | React Hook Form + Zod | Form state and validation |
| Authentication | Firebase Authentication | Email/password sign-in |
| Database | Cloud Firestore | Users, departments, complaints and history |
| Image storage | Cloud Storage for Firebase | Complaint and completion images |
| Server logic | Cloud Functions for Firebase, TypeScript | Secure operations and status changes |
| Map | Leaflet + React Leaflet | Select and display complaint location |
| Map tiles | OpenStreetMap-compatible tile provider | Map display |
| Icons | Lucide React | Interface icons |
| Local testing | Firebase Emulator Suite | Test Firebase services locally |
| Hosting | Firebase Hosting or Vercel | Host the frontend |

## 3.1 Do not add these technologies

- Express or NestJS backend.
- PostgreSQL, MongoDB, or Supabase.
- Redux or a large state-management framework.
- WebSockets or a separate real-time server.
- Microservices.
- Kubernetes or Docker deployment infrastructure.
- A separate Python service.

Firestore listeners already provide real-time updates for the small number of screens that need them. Use React Context for authentication state and normal component state for local UI state.

---

# 4. Architecture

## 4.1 Simple architecture diagram

```text
                    REACT + TYPESCRIPT WEB APP
       -------------------------------------------------
       Citizen pages | Coordinator pages | Worker pages
       -------------------------------------------------
              |              |               |
              | Firebase Authentication     |
              |                              |
              +---------------+--------------+
                              |
                     FIREBASE SERVICES
       -------------------------------------------------
       |                       |                       |
       |                       |                       |
   Firestore              Cloud Storage          Cloud Functions
   Read allowed            Store images           Validate actions
   application data        securely               Update complaint state
       |                       |                       |
       +-----------------------+-----------------------+
                               |
                       FIREBASE ADMIN SDK
                  Used only inside Cloud Functions
```

## 4.2 What each part does

### React frontend

- Displays pages for the three roles.
- Validates forms before sending them.
- Uploads selected images to Cloud Storage.
- Reads authorized Firestore data.
- Calls Cloud Functions for important actions.
- Shows loading, success, and error messages.

### Firebase Authentication

- Creates citizen accounts.
- Signs in citizens and staff.
- Provides the authenticated user's UID to Firestore and Cloud Functions.

### Firestore

Stores:

- User profiles and roles.
- Department definitions.
- Complaints.
- Work submissions.
- Complaint history events.

### Cloud Storage

Stores original complaint photographs and worker completion photographs. Never store image binary data in Firestore.

### Cloud Functions

Performs all trusted writes and workflow actions, including:

- Creating and submitting complaints.
- Assigning workers.
- Rejecting invalid complaints.
- Starting work.
- Submitting completion evidence.
- Approving work or requesting rework.
- Writing activity history.

**Important:** The frontend must never directly update a complaint's `status`, `assignedWorkerId`, or approval fields. Those writes happen in Cloud Functions after authorization and validation.

## 4.3 Example: citizen submits a complaint

1. Citizen signs in.
2. Citizen fills the complaint form and chooses one to three images.
3. The frontend validates the form.
4. Frontend calls `createComplaintDraft`.
5. Cloud Function creates a draft complaint and returns its ID.
6. Frontend uploads images to the complaint's original-image folder in Cloud Storage.
7. Frontend calls `submitComplaint` with the complaint ID and uploaded Storage paths.
8. Cloud Function checks ownership, category, location, image count, file paths, and file types.
9. Function chooses the department using the category mapping.
10. Function changes status to `SUBMITTED` and creates a history event.
11. The citizen sees the complaint confirmation page. The department coordinator can now see the complaint.

If an image upload fails, do not submit the complaint. Keep the draft so the citizen can retry the upload.

## 4.4 Example: worker submits completed work

1. Worker opens a task assigned to them.
2. Worker clicks **Start work**.
3. Frontend calls `startWork`.
4. Function checks worker identity and complaint assignment, then changes status to `IN_PROGRESS`.
5. Worker enters a completion description and creates a work-update draft.
6. Worker uploads one to three completion photographs.
7. Worker clicks **Submit for review**.
8. Function validates the draft and uploaded files.
9. Function changes the complaint status to `COMPLETION_SUBMITTED` and creates a history event.
10. Coordinator can review the completion submission.

---

# 5. Roles and Permissions

There are exactly three roles in this version.

## 5.1 Citizen — `CITIZEN`

Can:

- Register and log in.
- Create a complaint.
- View their own complaints.
- View original and completion photographs for their own complaints.
- View complaint status and activity history.

Cannot:

- View another citizen's complaint.
- Assign workers.
- Change complaint status directly.
- Upload worker completion evidence.
- Access staff dashboards.

## 5.2 Department Coordinator — `COORDINATOR`

Each coordinator belongs to exactly one department.

Can:

- View complaints for their department.
- View original complaint photographs and location.
- Assign a worker from their own department.
- Reject an invalid or out-of-scope complaint with a reason.
- View completion descriptions and photographs.
- Approve submitted work.
- Request rework with a reason.
- View the history of complaints in their department.
- View simple counts for their department.

Cannot:

- View another department's complaints.
- Assign a worker from another department.
- Approve work that has not been submitted.
- Delete complaint history or submitted evidence.
- Create or promote staff accounts from the normal frontend.

## 5.3 Field Worker — `WORKER`

Each worker belongs to exactly one department.

Can:

- View complaints assigned to them.
- View the complaint description, category, location, and original photographs.
- Start assigned work.
- View rework instructions.
- Submit a work description and completion photographs.
- View whether the coordinator approved the work or requested rework.

Cannot:

- View all department complaints.
- Assign tasks to themselves or other workers.
- Approve their own work.
- Close complaints.
- Change the department or category.
- Edit original complaint photographs or old work submissions.

## 5.4 Permission table

| Action | Citizen | Coordinator | Worker |
|---|---:|---:|---:|
| Register | Yes | No | No |
| View own complaints | Yes | Yes, department only | Assigned only |
| Create complaint | Yes | No | No |
| Assign worker | No | Yes | No |
| Reject incoming complaint | No | Yes | No |
| Start work | No | No | Yes, assigned only |
| Submit completion evidence | No | No | Yes, assigned only |
| Approve completion | No | Yes | No |
| Request rework | No | Yes | No |
| Read complaint history | Own only | Own department | Assigned complaint |

## 5.5 Staff account setup

Do not place a role selector on the public registration form.

For the demo:

1. Create staff email/password accounts in Firebase Authentication.
2. Run a local seed script using the Firebase Admin SDK.
3. Create each staff profile in `users/{uid}` with the correct role and department.
4. Check that each staff account can sign in and is redirected to the correct dashboard.

Only the project owner should run the seed script. Never put Firebase Admin credentials or service-account JSON in the frontend or commit them to Git.

---

# 6. Complaint Categories and Department Routing

Use these four fixed categories in the first version.

| Stored category | Display label | Department ID |
|---|---|---|
| `GARBAGE` | Garbage and waste | `SANITATION` |
| `ROAD_DAMAGE` | Road damage and potholes | `ROAD_INFRASTRUCTURE` |
| `DRAINAGE` | Drainage blockage | `DRAINAGE` |
| `WATER_LEAKAGE` | Water leakage | `WATER_MANAGEMENT` |

The mapping is fixed in a shared server-side TypeScript configuration file for the MVP:

```ts
export const CATEGORY_TO_DEPARTMENT = {
  GARBAGE: "SANITATION",
  ROAD_DAMAGE: "ROAD_INFRASTRUCTURE",
  DRAINAGE: "DRAINAGE",
  WATER_LEAKAGE: "WATER_MANAGEMENT",
} as const;
```

The mapping must be used inside `submitComplaint`. Do not accept `departmentId` from the citizen form. The server decides the department.

If the category is not one of the four supported keys, reject the request with `invalid-argument`.

---

# 7. Complaint Statuses

Use only these status values. Do not add new statuses without changing this specification.

| Status | Meaning |
|---|---|
| `DRAFT` | Citizen is preparing the complaint; it is not visible to the department yet |
| `SUBMITTED` | Complaint has been submitted and is waiting for coordinator action |
| `ASSIGNED` | Coordinator assigned the complaint to a worker |
| `IN_PROGRESS` | Worker has started the task |
| `COMPLETION_SUBMITTED` | Worker submitted completion details and photographs |
| `REWORK_REQUIRED` | Coordinator wants the worker to correct or finish the work |
| `RESOLVED` | Coordinator approved the work |
| `REJECTED` | Coordinator rejected the complaint with a reason |

## 7.1 Valid transitions

| Current status | User action | New status | Allowed role |
|---|---|---|---|
| `DRAFT` | Submit complaint | `SUBMITTED` | Complaint owner, citizen |
| `SUBMITTED` | Assign worker | `ASSIGNED` | Coordinator in the complaint department |
| `SUBMITTED` | Reject complaint | `REJECTED` | Coordinator in the complaint department |
| `ASSIGNED` | Start work | `IN_PROGRESS` | Assigned worker |
| `REWORK_REQUIRED` | Start rework | `IN_PROGRESS` | Assigned worker |
| `IN_PROGRESS` | Submit completion evidence | `COMPLETION_SUBMITTED` | Assigned worker |
| `COMPLETION_SUBMITTED` | Approve work | `RESOLVED` | Coordinator in the complaint department |
| `COMPLETION_SUBMITTED` | Request rework | `REWORK_REQUIRED` | Coordinator in the complaint department |

No other status transition is valid.

## 7.2 Status rules

- The current status must be checked inside the Cloud Function before every transition.
- The caller's role and department must be checked inside the Cloud Function.
- The worker must match `assignedWorkerId` before starting work or submitting evidence.
- Rejection and rework requests require a reason.
- Every status transition must create a complaint event.
- Update the complaint document and create its event in the same Firestore transaction.
- Use server timestamps. Never trust a timestamp sent by the browser.
- `RESOLVED` and `REJECTED` are final states for this MVP.
- A resolved or rejected complaint cannot be edited through the normal application.

---

# 8. Main User Workflows

## 8.1 Citizen registration

Registration form:

- Full name: required, 2–80 characters.
- Email: required, valid email.
- Password: required, minimum 8 characters.
- Confirm password: must match.

Steps:

1. Create the Firebase Authentication email/password account.
2. An authentication creation trigger creates a user profile with role `CITIZEN`.
3. The profile uses the Auth UID as its document ID.
4. Redirect to `/citizen/dashboard` after the profile exists.
5. If profile creation is delayed, show a loading state and retry reading the profile. Do not allow the user into a protected dashboard without a valid profile.

Do not ask the user to choose a role during registration.

## 8.2 Citizen creates a complaint

Form fields:

| Field | Required | Validation |
|---|---|---|
| Title | Yes | 5–100 characters |
| Description | Yes | 20–500 characters |
| Category | Yes | One of the four fixed categories |
| Latitude and longitude | Yes | Valid geographic coordinates |
| Landmark/address description | Yes | 3–150 characters |
| Photographs | Yes | 1–3 image files |

### Location picker

The form must support:

1. A **Use current location** button using browser geolocation.
2. A Leaflet map where the citizen can click to place a pin or drag the pin.
3. A text field for a nearby landmark or address description.

Do not add reverse geocoding in the MVP. The citizen enters the landmark/address manually.

If browser location permission is denied, the user can still choose a point on the map. The coordinates are required before submission.

### Image rules

- Accept JPEG, PNG, and WebP only.
- Maximum file size: 5 MB per image.
- Minimum one image and maximum three images.
- Show local previews before upload.
- Allow removal before submission.
- Show upload progress.
- Do not accept videos or PDFs.

### Submission sequence

1. Validate form fields and image count in the browser.
2. Call `createComplaintDraft` with title, description, category, and location.
3. Receive `complaintId` from the function.
4. Upload images to `complaints/{complaintId}/original/{citizenUid}/{imageId}`.
5. Call `submitComplaint` with `complaintId` and the uploaded Storage paths.
6. Function verifies the draft belongs to the caller and is still `DRAFT`.
7. Function verifies one to three uploaded image files exist and are valid.
8. Function resolves the department from the category mapping.
9. Function saves image path metadata, changes status to `SUBMITTED`, and adds a `COMPLAINT_SUBMITTED` event in a transaction.
10. Show the complaint ID and success page.

If uploading fails, show which image failed and allow retry. Do not change the complaint to `SUBMITTED` until every required image is validated.

## 8.3 Coordinator views and assigns complaints

Coordinator dashboard has only these sections:

- **New:** `SUBMITTED` complaints.
- **Assigned:** `ASSIGNED` complaints.
- **In progress:** `IN_PROGRESS` complaints.
- **Waiting for review:** `COMPLETION_SUBMITTED` complaints.
- **Rework:** `REWORK_REQUIRED` complaints.
- **Resolved:** `RESOLVED` complaints.

The dashboard can also show simple counts for each section. Do not build charts.

Complaint detail page displays:

- Complaint ID.
- Title and description.
- Category.
- Original photographs.
- Location map and landmark text.
- Submission date.
- Current status.
- Activity timeline.
- Available coordinator actions.

### Assign worker

The assignment form contains:

- Worker dropdown, populated only with active workers from the coordinator's department.
- Optional work instructions, maximum 300 characters.

When submitted, call `assignComplaint`.

The function must verify:

- Caller is an active coordinator.
- Complaint exists and belongs to the coordinator's department.
- Complaint status is `SUBMITTED`.
- Selected user exists, is active, has role `WORKER`, and belongs to the same department.

Then the function sets `assignedWorkerId`, `assignedBy`, `assignedAt`, and `workerInstructions`, changes status to `ASSIGNED`, and writes an event.

### Reject complaint

The coordinator can reject only a `SUBMITTED` complaint. A reason is required (10–300 characters). Call `rejectComplaint`. The function changes status to `REJECTED` and records the reason in the event.

Do not provide a generic edit button for submitted complaints.

## 8.4 Worker handles a task

Worker dashboard contains:

- Assigned tasks (`ASSIGNED`).
- Tasks in progress (`IN_PROGRESS`).
- Rework required (`REWORK_REQUIRED`).
- Submitted for review (`COMPLETION_SUBMITTED`, read-only).

Worker task detail displays:

- Complaint ID, title, description, and category.
- Original photographs.
- Location map and landmark.
- Coordinator instructions.
- Current status.
- Previous rework reason, if any.

### Start work

The **Start work** button appears only for `ASSIGNED` and `REWORK_REQUIRED` complaints. It calls `startWork`.

The function verifies that:

- Caller role is `WORKER`.
- Caller UID equals `assignedWorkerId`.
- Complaint status is `ASSIGNED` or `REWORK_REQUIRED`.

Then status becomes `IN_PROGRESS` and an event is created.

### Submit completed work

The completion form contains:

- Work description: required, 20–500 characters.
- Completion photographs: one to three images.

Use the same image type and 5 MB file-size rules as complaint photographs.

Sequence:

1. Worker fills the description and chooses images.
2. Frontend calls `createWorkUpdateDraft` with the complaint ID and description.
3. Function checks that the worker is assigned and complaint status is `IN_PROGRESS`.
4. Function creates a work-update draft and returns `workUpdateId`.
5. Frontend uploads photographs to `complaints/{complaintId}/workUpdates/{workUpdateId}/{workerUid}/{imageId}`.
6. Frontend calls `submitWorkUpdate` with complaint ID, work-update ID, and Storage paths.
7. Function verifies the draft owner, current assignment, image count, file paths, file types, and file sizes.
8. Function saves image metadata, marks the work update as submitted, changes complaint status to `COMPLETION_SUBMITTED`, and creates an event.
9. Worker sees a confirmation that the work is waiting for coordinator review.

The worker cannot edit a submitted work update. If rework is requested, create a new work-update draft for the next attempt.

## 8.5 Coordinator reviews completion

When a complaint is `COMPLETION_SUBMITTED`, the coordinator detail page shows:

- Original complaint photographs.
- Worker's completion photographs.
- Worker's description.
- Worker name.
- Submission date and time.

The coordinator has two actions.

### Approve work

- Button label: **Approve and mark resolved**.
- Calls `approveWork`.
- Function checks coordinator department, complaint status, and latest submitted work update.
- Function changes complaint status to `RESOLVED` and sets `resolvedAt`.
- Function marks the work update as approved.
- Function creates a `WORK_APPROVED` event.

### Request rework

- Button label: **Request rework**.
- Requires a reason of 10–300 characters.
- Calls `requestRework`.
- Function changes complaint status to `REWORK_REQUIRED`.
- Function records the reason and coordinator UID on the work update.
- Function creates a `REWORK_REQUESTED` event.
- The worker sees the reason and can start work again.

Do not allow the coordinator to approve or request rework twice for the same work update.

## 8.6 Citizen tracks a complaint

Citizen dashboard shows:

- Total complaints submitted.
- Number currently being handled.
- Number resolved.
- Recent complaints.

Citizen complaint detail page shows:

- Complaint ID.
- Original complaint details and photographs.
- Category and department display name.
- Current status.
- Completion description and photographs when available.
- Activity timeline.

The citizen cannot change the complaint status, assign workers, or submit disputes in the MVP.

---

# 9. Frontend Pages

Use these routes. Do not create extra pages unless needed for the listed workflows.

| Route | Page | Access |
|---|---|---|
| `/` | Simple landing page | Public |
| `/login` | Login | Public |
| `/register` | Citizen registration | Public |
| `/citizen/dashboard` | Citizen complaint list and counts | Citizen |
| `/citizen/complaints/new` | Create complaint | Citizen |
| `/citizen/complaints/:id` | Complaint details and history | Citizen, owner only |
| `/coordinator/dashboard` | Department complaint queues | Coordinator |
| `/coordinator/complaints/:id` | Complaint details, assignment and review | Coordinator, same department |
| `/worker/dashboard` | Assigned task list | Worker |
| `/worker/complaints/:id` | Task details and completion form | Worker, assigned only |

## 9.1 Shared components

Build reusable components:

- `AppShell`
- `Sidebar`
- `Topbar`
- `ProtectedRoute`
- `RoleRedirect`
- `StatusBadge`
- `ComplaintCard`
- `ComplaintList`
- `ComplaintTimeline`
- `ImageUploader`
- `ImageGallery`
- `LocationPicker`
- `LocationMap`
- `LoadingState`
- `EmptyState`
- `ErrorState`
- `ConfirmDialog`
- `ReasonDialog`

Do not build a large generic component library. These components are enough for the MVP.

## 9.2 Interface requirements

- Use one consistent layout and typography system.
- Use readable status labels, not enum strings alone.
- Every page must have loading, empty, and error states.
- Disable action buttons while a request is running.
- Prevent double submissions.
- Show a confirmation dialog before rejecting a complaint or approving work.
- Keep image previews responsive and avoid stretching images.
- Ensure the complaint form works on mobile screens.
- Do not rely on colour alone to communicate status.
- Keep forms short and avoid unnecessary fields.

Suggested status labels:

| Stored status | Display label |
|---|---|
| `DRAFT` | Draft |
| `SUBMITTED` | Submitted |
| `ASSIGNED` | Assigned |
| `IN_PROGRESS` | In progress |
| `COMPLETION_SUBMITTED` | Waiting for coordinator review |
| `REWORK_REQUIRED` | Rework required |
| `RESOLVED` | Resolved |
| `REJECTED` | Rejected |

---

# 10. Firestore Data Model

Keep the data model small. Use only the collections listed here.

```text
users/{uid}
departments/{departmentId}
complaints/{complaintId}
complaints/{complaintId}/workUpdates/{workUpdateId}
complaints/{complaintId}/events/{eventId}
```

Do not create separate collections for assignments, disputes, comments, notifications, or analytics in this version.

## 10.1 `users/{uid}`

Example:

```json
{
  "uid": "firebase-auth-uid",
  "fullName": "Example User",
  "email": "person@example.com",
  "role": "CITIZEN",
  "departmentId": null,
  "isActive": true,
  "createdAt": "server timestamp"
}
```

Fields:

| Field | Type | Notes |
|---|---|---|
| `uid` | string | Must equal document ID |
| `fullName` | string | Required |
| `email` | string | Required, lowercase |
| `role` | string | `CITIZEN`, `COORDINATOR`, or `WORKER` |
| `departmentId` | string or null | Required for staff; null for citizen |
| `isActive` | boolean | Inactive users cannot use protected features |
| `createdAt` | timestamp | Set by server |

Only the Auth account creation trigger or trusted staff seed script creates user profiles. Users cannot change `role`, `departmentId`, or `isActive`.

## 10.2 `departments/{departmentId}`

Create these four documents using the IDs from Section 6.

Example:

```json
{
  "name": "Road Infrastructure",
  "code": "ROAD_INFRASTRUCTURE",
  "isActive": true
}
```

## 10.3 `complaints/{complaintId}`

Example:

```json
{
  "complaintId": "generated-document-id",
  "citizenId": "citizen-uid",
  "title": "Large pothole near the bus stop",
  "description": "The road surface is damaged and difficult to cross.",
  "category": "ROAD_DAMAGE",
  "departmentId": "ROAD_INFRASTRUCTURE",
  "status": "SUBMITTED",
  "location": {
    "latitude": 11.0168,
    "longitude": 76.9558,
    "addressDescription": "Near the main bus stop"
  },
  "originalImagePaths": [
    "complaints/abc/original/citizen-uid/image-1"
  ],
  "assignedWorkerId": null,
  "assignedBy": null,
  "assignedAt": null,
  "workerInstructions": null,
  "latestWorkUpdateId": null,
  "createdAt": "server timestamp",
  "submittedAt": "server timestamp",
  "updatedAt": "server timestamp",
  "resolvedAt": null
}
```

Fields:

| Field | Type | Notes |
|---|---|---|
| `complaintId` | string | Same as document ID |
| `citizenId` | string | Auth UID of citizen who created it |
| `title` | string | 5–100 characters |
| `description` | string | 20–500 characters |
| `category` | string | One of the four fixed categories |
| `departmentId` | string or null | Set by server on submission |
| `status` | string | One of the eight statuses in Section 7 |
| `location.latitude` | number | -90 to 90 |
| `location.longitude` | number | -180 to 180 |
| `location.addressDescription` | string | Citizen-entered location description |
| `originalImagePaths` | string array | One to three Storage paths after submission |
| `assignedWorkerId` | string or null | Current worker |
| `assignedBy` | string or null | Coordinator UID |
| `assignedAt` | timestamp or null | Server timestamp |
| `workerInstructions` | string or null | Optional coordinator instructions |
| `latestWorkUpdateId` | string or null | Latest submitted work update |
| `createdAt` | timestamp | Server timestamp |
| `submittedAt` | timestamp or null | Set on submission |
| `updatedAt` | timestamp | Updated by functions |
| `resolvedAt` | timestamp or null | Set when approved |

Do not put image binary data in this document. Image paths are strings; images are in Cloud Storage.

## 10.4 `complaints/{complaintId}/workUpdates/{workUpdateId}`

Example:

```json
{
  "workUpdateId": "generated-id",
  "workerId": "worker-uid",
  "description": "The damaged road surface was repaired.",
  "status": "SUBMITTED",
  "imagePaths": [
    "complaints/abc/workUpdates/update-1/worker-uid/image-1"
  ],
  "createdAt": "server timestamp",
  "submittedAt": "server timestamp",
  "reviewedAt": null,
  "reviewedBy": null,
  "reviewDecision": null,
  "reviewReason": null
}
```

Fields:

| Field | Type | Notes |
|---|---|---|
| `workUpdateId` | string | Same as document ID |
| `workerId` | string | Worker who submitted the work |
| `description` | string | 20–500 characters |
| `status` | string | `DRAFT`, `SUBMITTED`, `APPROVED`, or `REWORK_REQUESTED` |
| `imagePaths` | string array | One to three image paths after submission |
| `createdAt` | timestamp | Server timestamp |
| `submittedAt` | timestamp or null | Set on submission |
| `reviewedAt` | timestamp or null | Set by coordinator |
| `reviewedBy` | string or null | Coordinator UID |
| `reviewDecision` | string or null | `APPROVED` or `REWORK_REQUESTED` |
| `reviewReason` | string or null | Required for rework request |

Create a new work-update document for each rework attempt. Never replace the previous work submission or its photographs.

## 10.5 `complaints/{complaintId}/events/{eventId}`

Example:

```json
{
  "eventId": "generated-id",
  "type": "WORKER_ASSIGNED",
  "actorId": "coordinator-uid",
  "actorRole": "COORDINATOR",
  "message": "A field worker was assigned to this complaint.",
  "createdAt": "server timestamp"
}
```

Required fields:

- `eventId`
- `type`
- `actorId`
- `actorRole`
- `message`
- `createdAt`

Suggested event types:

- `COMPLAINT_SUBMITTED`
- `COMPLAINT_REJECTED`
- `WORKER_ASSIGNED`
- `WORK_STARTED`
- `WORK_UPDATE_SUBMITTED`
- `WORK_APPROVED`
- `REWORK_REQUESTED`
- `REWORK_STARTED`

Events are created only by Cloud Functions. Normal users cannot create, edit, or delete them.

---

# 11. Cloud Functions — Required Backend Operations

Use callable Cloud Functions written in TypeScript. Every function must authenticate the caller and check their role before changing data.

Keep shared validation helpers in one file. Do not repeat different versions of authorization logic across functions.

## 11.1 `onUserCreated`

Trigger: Firebase Authentication user created.

Input: Auth user record.

Behaviour:

1. Create `users/{uid}`.
2. Set `uid`, `fullName` (use display name or a safe default), `email`, `role: CITIZEN`, `departmentId: null`, `isActive: true`, and server `createdAt`.
3. Never accept a role from client registration metadata.

Staff profiles are created by the separate trusted seed script after their Auth accounts exist.

## 11.2 `createComplaintDraft`

Input:

```ts
{
  title: string;
  description: string;
  category: "GARBAGE" | "ROAD_DAMAGE" | "DRAINAGE" | "WATER_LEAKAGE";
  location: {
    latitude: number;
    longitude: number;
    addressDescription: string;
  };
}
```

Checks:

- Caller is authenticated, active, and has role `CITIZEN`.
- Title length is 5–100.
- Description length is 20–500.
- Category is allowed.
- Latitude and longitude are within valid ranges.
- Address description length is 3–150.

Actions:

- Generate complaint ID on the server.
- Create complaint with `status: DRAFT` and `citizenId` from the authenticated UID.
- Do not accept `citizenId`, `departmentId`, or `status` from the client.
- Return `{ complaintId }`.

## 11.3 `submitComplaint`

Input:

```ts
{
  complaintId: string;
  imagePaths: string[];
}
```

Checks:

- Caller is the complaint owner and an active citizen.
- Complaint status is `DRAFT`.
- There are one to three image paths.
- Every path starts with `complaints/{complaintId}/original/{callerUid}/`.
- Every file exists, is JPEG/PNG/WebP, and is no larger than 5 MB.
- Category is supported and has a department mapping.

Actions:

- Resolve `departmentId` from the server-side category mapping.
- Save `originalImagePaths`.
- Set status to `SUBMITTED` and set `submittedAt`/`updatedAt`.
- Create `COMPLAINT_SUBMITTED` event.
- Perform Firestore writes in a transaction.
- Return `{ complaintId, status: "SUBMITTED" }`.

## 11.4 `assignComplaint`

Input:

```ts
{
  complaintId: string;
  workerId: string;
  workerInstructions?: string;
}
```

Checks:

- Caller is an active `COORDINATOR`.
- Complaint exists and status is `SUBMITTED`.
- Complaint department matches coordinator department.
- Selected user is an active `WORKER` in the same department.

Actions:

- Set `assignedWorkerId`, `assignedBy`, `assignedAt`, and `workerInstructions`.
- Change status to `ASSIGNED`.
- Create `WORKER_ASSIGNED` event.
- Return success.

Do not implement reassignment.

## 11.5 `rejectComplaint`

Input:

```ts
{
  complaintId: string;
  reason: string;
}
```

Checks:

- Caller is an active coordinator for the complaint's department.
- Complaint status is `SUBMITTED`.
- Reason is 10–300 characters.

Actions:

- Change status to `REJECTED`.
- Update `updatedAt`.
- Create `COMPLAINT_REJECTED` event with the reason.

## 11.6 `startWork`

Input:

```ts
{ complaintId: string }
```

Checks:

- Caller is an active worker.
- Caller UID equals `assignedWorkerId`.
- Complaint status is `ASSIGNED` or `REWORK_REQUIRED`.

Actions:

- Change status to `IN_PROGRESS`.
- Create `WORK_STARTED` or `REWORK_STARTED` event.

## 11.7 `createWorkUpdateDraft`

Input:

```ts
{
  complaintId: string;
  description: string;
}
```

Checks:

- Caller is an active worker assigned to the complaint.
- Complaint status is `IN_PROGRESS`.
- Description length is 20–500 characters.

Actions:

- Create a work-update document with `status: DRAFT`, worker UID, description, empty `imagePaths`, and server `createdAt`.
- Return `{ workUpdateId }`.

## 11.8 `submitWorkUpdate`

Input:

```ts
{
  complaintId: string;
  workUpdateId: string;
  imagePaths: string[];
}
```

Checks:

- Caller is the current assigned worker.
- Complaint status is `IN_PROGRESS`.
- Work-update draft exists and belongs to caller.
- Work-update status is `DRAFT`.
- There are one to three image paths.
- Every path starts with `complaints/{complaintId}/workUpdates/{workUpdateId}/{callerUid}/`.
- Every file exists, is JPEG/PNG/WebP, and is no larger than 5 MB.

Actions:

- Save `imagePaths` and set work update status to `SUBMITTED`.
- Set work update `submittedAt`.
- Set complaint `latestWorkUpdateId`.
- Change complaint status to `COMPLETION_SUBMITTED`.
- Create `WORK_UPDATE_SUBMITTED` event.

## 11.9 `approveWork`

Input:

```ts
{ complaintId: string }
```

Checks:

- Caller is an active coordinator for the complaint's department.
- Complaint status is `COMPLETION_SUBMITTED`.
- `latestWorkUpdateId` exists and points to a submitted work update.

Actions:

- Set work update status to `APPROVED`.
- Set `reviewedAt`, `reviewedBy`, and `reviewDecision: APPROVED`.
- Change complaint status to `RESOLVED`.
- Set `resolvedAt` and `updatedAt`.
- Create `WORK_APPROVED` event.

## 11.10 `requestRework`

Input:

```ts
{
  complaintId: string;
  reason: string;
}
```

Checks:

- Caller is an active coordinator for the complaint's department.
- Complaint status is `COMPLETION_SUBMITTED`.
- Latest work update exists and is submitted.
- Reason is 10–300 characters.

Actions:

- Set work update status to `REWORK_REQUESTED`.
- Set `reviewedAt`, `reviewedBy`, `reviewDecision: REWORK_REQUESTED`, and `reviewReason`.
- Change complaint status to `REWORK_REQUIRED`.
- Create `REWORK_REQUESTED` event.

## 11.11 Function implementation rules

Every function must:

1. Reject unauthenticated calls.
2. Load the user's profile from Firestore.
3. Reject missing or inactive profiles.
4. Check the user's exact role.
5. Check complaint ownership, department, or assignment as applicable.
6. Validate all input on the server. Frontend validation is not a security boundary.
7. Check current complaint status before changing it.
8. Use a Firestore transaction for complaint, work-update, and event writes that must succeed together.
9. Use `FieldValue.serverTimestamp()` for server timestamps.
10. Return a small, predictable response object.

Use Firebase `HttpsError` codes such as `unauthenticated`, `permission-denied`, `invalid-argument`, `not-found`, `failed-precondition`, and `internal`.

Response example:

```ts
{
  success: true,
  data: {
    complaintId: "..."
  }
}
```

Do not return internal stack traces to the frontend.

---

# 12. Cloud Storage Design

## 12.1 Exact storage paths

```text
complaints/{complaintId}/original/{citizenUid}/{imageId}
complaints/{complaintId}/workUpdates/{workUpdateId}/{workerUid}/{imageId}
```

## 12.2 File restrictions

- JPEG, PNG, or WebP.
- Maximum 5 MB per image.
- One to three original complaint images.
- One to three completion images per work update.
- No other file types.

Use generated IDs for files. Do not rely on the user's original file name as a unique identifier.

## 12.3 Access rules

- Citizen can upload original images only to their own complaint while it is `DRAFT`.
- Worker can upload completion images only to their own work-update draft while assigned to the complaint and while complaint status is `IN_PROGRESS`.
- Citizen can read images for their own complaints.
- Coordinator can read images for complaints in their department.
- Worker can read images for complaints assigned to them.
- Normal users cannot overwrite or delete submitted evidence.
- Reject any Storage path that does not match one of the two approved path patterns.

Cloud Storage Rules must verify the signed-in user's profile and access to the related complaint. Test rules with the Firebase Emulator Suite before deployment.

---

# 13. Firestore Security Rules

Security rules must be deny-by-default.

## 13.1 General requirements

- Require authentication for all application data.
- A user can read their own profile.
- A coordinator can read worker profile documents only when the worker's `departmentId` matches the coordinator's `departmentId`. This is required to populate the assignment dropdown. Do not expose profiles from other departments. The coordinator query must filter by `role == WORKER`, matching `departmentId`, and `isActive == true`.
- A citizen can read only complaints where `citizenId` equals their UID.
- A coordinator can read complaints where `departmentId` equals their profile's `departmentId`.
- A worker can read complaints where `assignedWorkerId` equals their UID.
- A user can read the relevant work updates and events only when they can read the parent complaint.
- Clients cannot directly create, update, or delete complaints.
- Clients cannot directly create, update, or delete work updates.
- Clients cannot create, update, or delete events.
- Clients cannot change user role, department, or active status.
- Department documents may be readable by authenticated users because citizens need department names for display. No client writes are allowed.

## 13.2 Important implementation note

Firestore rules are not query filters. Every frontend query must include the same ownership or department restriction that the rules expect.

Examples:

Citizen query:

```ts
query(
  collection(db, "complaints"),
  where("citizenId", "==", currentUser.uid),
  orderBy("createdAt", "desc"),
  limit(25)
)
```

Coordinator worker dropdown query:

```ts
query(
  collection(db, "users"),
  where("role", "==", "WORKER"),
  where("departmentId", "==", profile.departmentId),
  where("isActive", "==", true)
)
```

Coordinator complaint query:

```ts
query(
  collection(db, "complaints"),
  where("departmentId", "==", profile.departmentId),
  orderBy("createdAt", "desc"),
  limit(25)
)
```

Worker query:

```ts
query(
  collection(db, "complaints"),
  where("assignedWorkerId", "==", currentUser.uid),
  orderBy("createdAt", "desc"),
  limit(25)
)
```

Create Firestore composite indexes when Firebase reports that a query requires one. Do not disable rules to make a query work.

## 13.3 Important security distinction

Cloud Functions use the Firebase Admin SDK, which bypasses Firestore Security Rules. Therefore, every Cloud Function must perform its own role, department, ownership, assignment, and status checks. Do not assume Firestore rules protect Admin SDK writes.

---

# 14. Frontend Project Structure

Use a straightforward structure. Do not create empty folders for features that are not in the MVP.

```text
civicloop/
├── public/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── components/
│   │   ├── layout/
│   │   ├── common/
│   │   ├── complaints/
│   │   └── maps/
│   ├── features/
│   │   ├── auth/
│   │   ├── citizen/
│   │   ├── coordinator/
│   │   └── worker/
│   ├── hooks/
│   ├── lib/
│   │   ├── firebase.ts
│   │   └── constants.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── complaint.service.ts
│   │   ├── worker.service.ts
│   │   └── upload.service.ts
│   ├── types/
│   │   ├── user.ts
│   │   ├── complaint.ts
│   │   └── work-update.ts
│   ├── utils/
│   ├── App.tsx
│   └── main.tsx
├── functions/
│   ├── src/
│   │   ├── index.ts
│   │   ├── auth/
│   │   ├── complaints/
│   │   ├── work/
│   │   ├── shared/
│   │   └── types/
│   ├── package.json
│   └── tsconfig.json
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
├── firebase.json
├── .env.example
├── .gitignore
└── README.md
```

## 14.1 Frontend coding rules

- Use TypeScript. Do not use `any` unless there is a documented reason.
- Put Firebase initialization in `src/lib/firebase.ts`.
- Do not initialize Firebase separately in every page.
- Put Firebase callable-function calls in service files.
- Keep page components focused on UI and user interaction.
- Put shared data shapes in `src/types`.
- Use React Context only for authentication/profile state.
- Use Firestore `onSnapshot` only where live updates are useful, such as dashboards and complaint detail pages.
- Unsubscribe from Firestore listeners when components unmount.
- Use Zod for frontend form validation and repeat important validation in Cloud Functions.
- Never import Firebase Admin SDK into the browser application.

## 14.2 Firebase initialization

Create one Firebase app instance and export:

- `auth`
- `db`
- `storage`
- `functions`

Read the Firebase web configuration from environment variables. Use `.env.local` for local configuration and do not commit secrets.

The Firebase web configuration is not an Admin credential. Security must come from Auth, Firestore Rules, Storage Rules, and Cloud Function validation.

---

# 15. Basic Dashboards and Queries

Do not build advanced analytics. Use simple counts and complaint lists.

## 15.1 Citizen dashboard

Show:

- Total complaints.
- Active complaints (not `RESOLVED` or `REJECTED`).
- Resolved complaints.
- Recent complaint list.

Query only the signed-in citizen's complaints.

## 15.2 Coordinator dashboard

Show counts for:

- `SUBMITTED`
- `ASSIGNED`
- `IN_PROGRESS`
- `COMPLETION_SUBMITTED`
- `REWORK_REQUIRED`
- `RESOLVED`

Show a list of department complaints, newest first. Add a status filter. Do not add charts or date-range reporting.

## 15.3 Worker dashboard

Show the worker's assigned complaints grouped by:

- Assigned.
- In progress.
- Rework required.
- Waiting for coordinator review.

Query only complaints where `assignedWorkerId` equals the signed-in worker UID.

## 15.4 Query limits

- Start with a page size of 25.
- Use Firestore `limit()` and pagination when needed.
- Do not fetch every complaint in the database.
- Add only the indexes required by the queries actually implemented.

---

# 16. Firebase Setup and Local Development

## 16.1 Create Firebase project

1. Create a Firebase project.
2. Register a Web App in the project.
3. Enable Email/Password in Firebase Authentication.
4. Create a Cloud Firestore database.
5. Enable Cloud Storage.
6. Set up Cloud Functions with TypeScript.
7. Install and configure Firebase CLI.
8. Initialize the Firebase Emulator Suite.

Follow the current official Firebase setup instructions rather than copying old setup commands from an unrelated project.

## 16.2 Environment variables

Create `.env.example` with placeholder names:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Create `.env.local` with the actual web configuration. Do not commit `.env.local`.

Do not put service-account JSON, Admin SDK private keys, or other server credentials in any `VITE_` variable.

## 16.3 Local emulators

Use Firebase Emulator Suite for:

- Authentication.
- Firestore.
- Storage.
- Cloud Functions.

Run the app against emulators during development. Test Firestore and Storage rules before using production data.

## 16.4 Seed data

Create four department documents:

- Sanitation.
- Road Infrastructure.
- Drainage.
- Water Management.

Create demo users:

- One coordinator for each department, or at least two coordinators for the demo.
- At least one worker in each demo department.
- One citizen account.

Use a local Admin SDK seed script for staff profile documents. Keep seed credentials out of source control.

---

# 17. Implementation Milestones

Build in this order. Finish and test each milestone before starting the next.

## Milestone 0 — Project foundation

Tasks:

1. Create the React + TypeScript + Vite project.
2. Install Tailwind CSS, React Router, React Hook Form, Zod, Leaflet, React Leaflet, and Lucide React.
3. Create the Firebase project and enable required services.
4. Initialize Firebase client configuration.
5. Initialize Cloud Functions with TypeScript.
6. Configure Firebase emulators.
7. Create the folder structure.
8. Create shared TypeScript types and fixed category/status constants.

Done when:

- Frontend starts locally.
- Cloud Functions compile.
- Firebase emulators start.
- Firebase client connects to emulators.

## Milestone 1 — Authentication and roles

Tasks:

1. Build registration and login pages.
2. Implement sign-out.
3. Add `onUserCreated` profile creation trigger.
4. Build authentication context.
5. Build protected routes.
6. Redirect users based on their role.
7. Create a staff seed script.
8. Test a citizen, coordinator, and worker account.

Done when:

- A public registration creates only a citizen.
- Staff accounts can sign in with their pre-created profiles.
- Each role sees only its own dashboard route.
- A user with no valid profile cannot access protected pages.

## Milestone 2 — Citizen complaint reporting

Tasks:

1. Build the citizen dashboard.
2. Build the complaint creation form.
3. Add category selection.
4. Add current-location button.
5. Add manual Leaflet map pin selection.
6. Add address/landmark field.
7. Add one-to-three image selection and previews.
8. Implement `createComplaintDraft`.
9. Implement Storage upload with progress.
10. Implement `submitComplaint`.
11. Build citizen complaint detail page.
12. Add Firestore rules for citizen reads.

Done when:

- Citizen can submit a complaint with valid location and photographs.
- Department is set by the server.
- Complaint receives a unique ID.
- Citizen sees the complaint in their dashboard.
- Citizen cannot read another citizen's complaint.

## Milestone 3 — Coordinator assignment

Tasks:

1. Build coordinator dashboard.
2. Query only the coordinator's department complaints.
3. Build complaint detail page.
4. Show original photographs and location.
5. Build worker dropdown filtered by coordinator department.
6. Implement `assignComplaint`.
7. Implement `rejectComplaint`.
8. Add status filters and basic counts.

Done when:

- Coordinator sees only their department's complaints.
- Coordinator can assign a valid worker from the same department.
- Coordinator can reject a submitted complaint with a reason.
- Invalid assignment attempts are rejected by Cloud Functions.

## Milestone 4 — Worker task and completion

Tasks:

1. Build worker dashboard.
2. Query only complaints assigned to the signed-in worker.
3. Build worker task detail page.
4. Implement `startWork`.
5. Build completion form.
6. Implement `createWorkUpdateDraft`.
7. Upload completion photographs.
8. Implement `submitWorkUpdate`.
9. Display coordinator instructions and rework reason.

Done when:

- Worker sees only their own assigned tasks.
- Worker can start work.
- Worker can submit a description and valid completion photographs.
- Complaint moves to `COMPLETION_SUBMITTED`.
- Worker cannot approve or close the complaint.

## Milestone 5 — Coordinator review and history

Tasks:

1. Show completion descriptions and photographs to coordinator.
2. Implement `approveWork`.
3. Implement `requestRework`.
4. Show rework reason to worker.
5. Allow worker to start rework and submit a new work-update document.
6. Build a reusable complaint activity timeline.
7. Show completion information and history to citizen.

Done when:

- Coordinator can approve submitted work and mark complaint resolved.
- Coordinator can request rework with a reason.
- Worker can perform another attempt without overwriting old evidence.
- Citizen can see status, completion photographs, and history.
- Every workflow action creates an event.

## Milestone 6 — Security, testing, and deployment

Tasks:

1. Finish Firestore rules.
2. Finish Storage rules.
3. Test all three roles with separate accounts.
4. Test invalid status transitions.
5. Test wrong-department access.
6. Test invalid image types and sizes.
7. Test failed uploads and retries.
8. Add Firestore indexes required by implemented queries.
9. Add empty, loading, and error states.
10. Deploy Functions and rules.
11. Deploy frontend.
12. Run the complete demo workflow on the deployed application.

Done when:

- All acceptance tests in Section 18 pass.
- No user can perform another role's actions.
- The complete complaint lifecycle works in the deployed environment.

---

# 18. Minimum Testing Checklist

Test with separate accounts for citizen, coordinator, and worker.

## 18.1 Authentication

- [ ] Citizen can register and log in.
- [ ] Public registration always creates `CITIZEN`.
- [ ] Coordinator can log in with a seeded account.
- [ ] Worker can log in with a seeded account.
- [ ] Logged-out users cannot open protected pages.
- [ ] Inactive users are blocked.

## 18.2 Citizen complaint

- [ ] Citizen can submit a complaint with one image.
- [ ] Citizen can submit a complaint with three images.
- [ ] Zero images is rejected.
- [ ] More than three images is rejected.
- [ ] Invalid file types are rejected.
- [ ] Image larger than 5 MB is rejected.
- [ ] Invalid latitude or longitude is rejected.
- [ ] Department is derived from category by the server.
- [ ] Citizen cannot set the complaint status or department.
- [ ] Citizen cannot read another citizen's complaint.

## 18.3 Coordinator

- [ ] Coordinator sees only complaints from their department.
- [ ] Coordinator can assign a worker from their department.
- [ ] Coordinator cannot assign a worker from another department.
- [ ] Coordinator can reject a submitted complaint with a reason.
- [ ] Coordinator cannot assign a complaint that is not `SUBMITTED`.
- [ ] Coordinator cannot approve work before completion is submitted.

## 18.4 Worker

- [ ] Worker sees only complaints assigned to them.
- [ ] Worker cannot start another worker's task.
- [ ] Worker can start assigned work.
- [ ] Worker can submit completion description and photographs.
- [ ] Worker cannot submit completion evidence unless status is `IN_PROGRESS`.
- [ ] Worker cannot change the complaint status directly.

## 18.5 Review and history

- [ ] Coordinator can approve submitted work.
- [ ] Approval changes complaint status to `RESOLVED`.
- [ ] Coordinator can request rework with a reason.
- [ ] Rework changes complaint status to `REWORK_REQUIRED`.
- [ ] Worker can start rework and submit a new work update.
- [ ] Previous work update and images remain available.
- [ ] Every status change creates one history event.
- [ ] Client cannot edit or delete an event.
- [ ] Resolved and rejected complaints cannot be changed through normal actions.

---

# 19. Common Implementation Mistakes to Avoid

## Mistake 1 — Updating status from the browser

Incorrect:

```ts
await updateDoc(complaintRef, { status: "RESOLVED" });
```

Correct: call `approveWork`. The Cloud Function verifies the coordinator, department, current status, and work submission before writing the result.

## Mistake 2 — Trusting role data sent by the frontend

Never accept `role`, `departmentId`, `citizenId`, or `assignedWorkerId` as trusted identity information from a request. Load the caller's profile using the authenticated UID.

## Mistake 3 — Allowing a citizen to select a department

The citizen selects a category only. The server maps the category to a department.

## Mistake 4 — Using a hidden button as security

Hiding a button does not protect the backend. Every Cloud Function must independently validate role and access.

## Mistake 5 — Storing images in Firestore

Store images in Cloud Storage. Firestore stores only their Storage paths and basic metadata.

## Mistake 6 — Overwriting previous completion evidence

Every work attempt gets a new `workUpdates` document and a new image folder. Never replace the previous submission.

## Mistake 7 — Building dashboards before the workflow

First make one complaint travel from citizen submission to coordinator assignment to worker completion and coordinator approval. Then improve the dashboards.

## Mistake 8 — Adding features outside the MVP

Do not add disputes, supervisors, notifications, AI, live tracking, charts, or extra roles during the first implementation.

---

# 20. Final Demo Script

Use the following fixed demo sequence:

1. Sign in as a citizen.
2. Create a road-damage complaint with a location and two photographs.
3. Show the generated complaint ID and citizen dashboard.
4. Sign out and sign in as the Road Infrastructure coordinator.
5. Open the new complaint and assign a Road Infrastructure worker.
6. Sign out and sign in as that worker.
7. Open the task and start work.
8. Submit a completion description and two completion photographs.
9. Sign out and sign in as the coordinator.
10. Compare original and completion photographs manually.
11. Request rework once, with a clear reason.
12. Sign in as the worker, read the reason, start rework, and submit a second work update with new photographs.
13. Sign in as the coordinator and approve the second submission.
14. Sign in as the citizen and show the final `RESOLVED` status, completion photographs, and activity timeline.

This demonstrates the complete MVP without relying on AI or external integrations.

---

# 21. Instructions for the Implementing Coding Agent

Treat this document as the product and technical specification.

## 21.1 Before writing code

1. Inspect the existing repository before changing files.
2. If the repository is empty, create the project structure from Section 14.
3. Summarize the current project structure and identify what already exists.
4. Do not replace working code without a reason.
5. Do not add technologies outside Section 3.

## 21.2 Implementation behaviour

1. Work milestone by milestone in the order in Section 17.
2. Do not start a later milestone until the current milestone passes its done conditions.
3. Before implementing a feature, identify the page, service, Cloud Function, Firestore documents, and rules it needs.
4. Define TypeScript types before using a data shape in multiple files.
5. Implement server-side validation and authorization for every sensitive action.
6. Keep the UI simple and consistent. Prefer a working form and clear table over decorative complexity.
7. Reuse existing components and services rather than creating duplicate versions.
8. Do not invent extra user roles, complaint statuses, collections, fields, or workflows.
9. Do not use fake hard-coded complaint data in the finished application. Seed data may be used only for local development and demonstrations.
10. Do not claim a feature is complete until it has been exercised in the local application or emulator.

## 21.3 After each milestone

Report:

- What was implemented.
- Files created or changed.
- Commands needed to run it.
- Tests performed and their results.
- Known issues that remain.
- The next milestone, without starting it until the current milestone is verified.

## 21.4 Definition of done

A milestone is complete only when:

- The application compiles.
- The relevant page can be opened.
- The main user action works end-to-end.
- Loading and error states exist.
- Role permissions are enforced by Cloud Functions and Firebase rules where applicable.
- No unrelated feature was added.

---

# 22. Final Product Definition

**CivicLoop is a public complaint reporting and work-tracking platform. Citizens submit location-based complaints with photographs. Department coordinators assign complaints to field workers. Workers submit completion details and photographs. Coordinators review the work and either approve it or request rework. Citizens can track the complaint and view its recorded progress.**

The MVP has three roles, one complaint workflow, four complaint categories, Firebase as its backend platform, and no AI features. Build this complete workflow reliably before considering any expansion.
