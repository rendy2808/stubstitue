# [Stub]stitute

A self-hosted mock API service built with Nuxt 4 and MongoDB. Create projects, define routes, configure multi-scenario responses, and simulate real-world API conditions — no login required.

---

## Features

- **Projects** — organize routes under a named project with a unique slug
- **Routes** — define any HTTP method + path, including `:param` path segments
- **Multi-scenario responses** — multiple response variants per route, one active at a time
- **Response config** — status code, Content-Type, custom headers, body, per-response delay
- **Query params & request headers** — document expected inputs per route
- **File upload support** — mark routes as accepting `multipart/form-data`; files are received but not stored
- **Load test simulation** — per-route controls for random delay, error injection rate, timeout, and rate limiting
- **Hit counter** — tracks how many times each mock endpoint has been called

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Nuxt 4 (full-stack with `server/` API) |
| Database | MongoDB via Mongoose |
| UI | Nuxt UI v3 (Tailwind CSS v4 + Reka UI) |
| State | Pinia |
| Utilities | VueUse |
| Typography | IBM Plex Mono + Space Grotesk |

---

## Prerequisites

- Node.js 18+
- MongoDB 6+ (local or remote)

---

## Setup

### 1. Clone & install

```bash
git clone git@github.com:rendy2808/stubstitue.git
cd stubstitue
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your MongoDB connection:

```env
MONGODB_URI=mongodb://<user>:<password>@localhost:27017/stubstitute?authSource=<authDb>
APP_URL=http://localhost:3000
```

### 3. Create MongoDB user (if using auth)

Connect as admin in `mongosh` and run:

```js
db.getSiblingDB("yourAuthDb").grantRolesToUser("<user>", [
  { role: "readWrite", db: "stubstitute" }
])
```

### 4. Seed sample data (optional)

Loads 3 sample projects (E-Commerce API, Auth Service, Notification Hub) with 15 pre-configured routes:

```bash
npm run seed
```

### 5. Start dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Mock URL Format

Every route you create is served at:

```
/api/mock/{project-slug}/{your-path}
```

**Example** — project slug `ecommerce-api`, route `GET /products/:id`:

```bash
curl http://localhost:3000/api/mock/ecommerce-api/products/prod_001
```

The response, status code, headers, and delay are all pulled from the active response scenario configured in the dashboard.

---

## Load Test Simulation

Enable per route under the **Load Test** tab:

| Setting | Effect |
|---|---|
| Random Delay (min–max ms) | Adds variable latency to every response |
| Error Rate (%) | Randomly returns 500 at the given percentage |
| Timeout After (ms) | Forces a 504 after the specified time |
| Rate Limit (N req / window) | Returns 429 once the limit is exceeded |

---

## Project Structure

```
/
├── app/                     # Nuxt frontend (pages, components, stores)
│   ├── pages/
│   │   ├── index.vue        # Projects dashboard
│   │   └── project/[id]/
│   │       ├── index.vue    # Route list + editor
│   │       └── settings.vue
│   ├── components/
│   │   └── RouteEditor.vue  # 5-tab route editor
│   ├── stores/
│   │   └── project.ts       # Pinia store
│   └── assets/css/
│       └── global.css       # Design system (CSS variables, tokens)
├── server/
│   ├── api/
│   │   ├── projects/        # CRUD endpoints
│   │   ├── routes/          # CRUD endpoints
│   │   └── mock/            # Mock dispatcher
│   │       └── [projectSlug]/[...path].ts
│   ├── models/
│   │   ├── Project.ts
│   │   └── Route.ts
│   └── utils/
│       └── mongodb.ts       # Mongoose singleton connection
└── scripts/
    └── seed.ts              # Sample data seeder
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run seed` | Seed sample projects and routes |
