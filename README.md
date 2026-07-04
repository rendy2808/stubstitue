# [Stub]stitute

A self-hosted mock API service built with Nuxt 4 and MongoDB. Create projects, define routes, configure multi-scenario responses, simulate real-world API conditions, and run AI-powered load tests — no login required.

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
- **Load Test Runner** — k6-powered load testing with AI-assisted parameter tuning and result analysis
  - Configure RPS, duration, and virtual users (or let AI determine optimal values)
  - Real-time terminal showing AI reasoning and k6 progress
  - Automatic result parsing and AI-generated analysis
  - Save and reuse test configurations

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
| Load Testing | k6 (local or Docker) |
| AI Analysis | OpenCode CLI |

---

## Prerequisites

- Node.js 18+
- MongoDB 6+ (local or remote)
- k6 (for load testing) — install via [k6.io](https://k6.io/docs/getting-started/installation/) or Docker
- OpenCode CLI (optional, for AI-assisted load testing) — install via [opencode.ai](https://opencode.ai)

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

### 5. Install k6 (for load testing)

**Option A: Local install**

```bash
# macOS
brew install k6

# Linux (Debian/Ubuntu)
sudo apt-key adv --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys 379CE192D401AB61
echo "deb https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6

# Or download binary
curl -s https://github.com/grafana/k6/releases/download/v0.50.0/k6-v0.50.0-linux-amd64.tar.gz | tar xz
sudo cp k6 /usr/local/bin/
```

**Option B: Docker (auto-detected)**

The app will automatically use `grafana/k6:latest` if k6 is not found locally but Docker is available.

### 6. Configure OpenCode (optional, for AI features)

If OpenCode is not in your `PATH`, set the binary location:

```env
OPENCODE_BIN=/path/to/opencode
```

### 7. Start dev server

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

## Load Test Simulation (Per-Route)

Enable per route under the **Load Test** tab:

| Setting | Effect |
|---|---|
| Random Delay (min–max ms) | Adds variable latency to every response |
| Error Rate (%) | Randomly returns 500 at the given percentage |
| Timeout After (ms) | Forces a 504 after the specified time |
| Rate Limit (N req / window) | Returns 429 once the limit is exceeded |

---

## Load Test Runner (k6 + AI)

Access via the **Load Test** page in the navigation.

### Manual Mode

1. Enter target URL (e.g., `http://localhost:3000/api/mock/ecommerce-api/products`)
2. Configure RPS, duration, and VUs (or leave blank for defaults)
3. Click **Run Test**
4. View results with metrics and raw k6 output

### AI-Assisted Mode

1. Toggle **AI** on
2. Select model and optionally specify server specs
3. Click **Run with AI**
4. Watch the AI terminal as it:
   - Determines optimal parameters (RPS, duration, VUs)
   - Runs k6 with those parameters
   - Analyzes results and provides recommendations
5. View full analysis in the Results tab

### Saved Configurations

Save test configs to reuse later. Each config stores:
- Target URL, method, headers, body
- Load profile (RPS, duration, VUs)
- AI settings (if enabled)
- Last test results

---

## Project Structure

```
/
├── app/                     # Nuxt frontend (pages, components, stores)
│   ├── pages/
│   │   ├── index.vue        # Projects dashboard
│   │   ├── project/[id]/
│   │   │   ├── index.vue    # Route list + editor
│   │   │   └── settings.vue
│   │   └── loadtest.vue     # Load Test Runner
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
│   │   ├── mock/            # Mock dispatcher
│   │   │   └── [projectSlug]/[...path].ts
│   │   └── loadtest/        # Load Test Runner endpoints
│   │       ├── index.get.ts # List saved configs
│   │       ├── index.post.ts # Save config
│   │       ├── execute.post.ts # Run k6 test
│   │       ├── ai.post.ts   # AI-assisted test (SSE)
│   │       ├── models.get.ts # List AI models
│   │       ├── kill.post.ts # Stop AI process
│   │       ── [id].*.ts    # Config CRUD
│   ├── models/
│   │   ├── Project.ts
│   │   ├── Route.ts
│   │   └── LoadTestConfig.ts
│   └── utils/
│       ├── mongodb.ts       # Mongoose singleton connection
│       └── loadtest.ts      # k6 script generation & execution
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
| `npx nuxi typecheck` | Run TypeScript type checking |

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `APP_URL` | No | `http://localhost:3000` | Base URL for the app |
| `OPENCODE_BIN` | No | `opencode` | Path to OpenCode CLI binary |

---

## License

MIT
