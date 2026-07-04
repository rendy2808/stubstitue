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
- **Manual Test** — AI-assisted manual testing for branch changes
  - Select any git repository and branch to test
  - AI analyzes code diff and generates comprehensive test plans
  - Covers functional testing, regression, security, API testing, and data seeding
  - Executes tests via opencode CLI with real-time terminal output
  - Generates markdown test reports with curl commands and seed data
  - Maintains test history for tracking progress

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

## Manual Test (AI-Assisted)

Access via the **Manual Test** page in the navigation. This feature helps ensure branch changes are thoroughly tested, addressing the problem of false positives from mocked unit tests.

### How It Works

1. **Select Repository**
   - Enter the absolute path to a git repository, or use the Browse button to navigate
   - The system validates it's a git repo and fetches available branches

2. **Choose Branches**
   - Select the target branch to test (your feature branch)
   - Select the base branch to compare against (typically `main` or `develop`)
   - View uncommitted changes (staged/unstaged files)

3. **Configure AI Model**
   - Select an AI model from the dropdown (requires opencode CLI)
   - The AI will analyze the diff and generate test plans

4. **Run Manual Test**
   - Click "Run Manual Test" to start
   - Watch the terminal as AI:
     - Analyzes repository changes
     - Generates comprehensive test plan
     - Executes test cases (API calls, data seeding, code analysis)
     - Performs security and query analysis

5. **Review Results**
   - **Test Plan**: View all generated test cases with categories and priorities
   - **Results**: See pass/fail metrics, security findings, query analysis
   - **Report**: Download markdown report with:
     - Step-by-step test instructions
     - Curl commands for API testing
     - SQL/NoSQL seed data for database setup
     - Security recommendations

### Test Coverage

The AI generates test cases covering:

- **Functional Testing**: New/modified functionality
- **Regression Testing**: Existing features affected by changes
- **API Testing**: Curl commands for endpoint validation
- **Data Requirements**: Seed data for local database testing
- **Security Analysis**: Authentication, input validation, vulnerabilities
- **Query Analysis**: Database query efficiency and optimization

### Test History

All completed tests are saved and can be:
- Reviewed later with full results
- Compared across different branches
- Deleted when no longer needed

### Requirements

- Git repository with commits
- OpenCode CLI installed and configured
- AI model access (via opencode providers)
- MongoDB connection (for saving test history)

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
│   │   ├── loadtest.vue     # Load Test Runner
│   │   └── manualtest.vue   # Manual Test (AI-assisted)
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
│   │   ├── loadtest/        # Load Test Runner endpoints
│   │   │   ├── index.get.ts # List saved configs
│   │   │   ├── index.post.ts # Save config
│   │   │   ├── execute.post.ts # Run k6 test
│   │   │   ├── ai.post.ts   # AI-assisted test (SSE)
│   │   │   ├── models.get.ts # List AI models
│   │   │   ├── kill.post.ts # Stop AI process
│   │   │   └── [id].*.ts    # Config CRUD
│   │   └── manualtest/      # Manual Test endpoints
│   │       ├── index.get.ts # List test history
│   │       ├── index.post.ts # Create test record
│   │       ├── ai.post.ts   # AI test execution (SSE)
│   │       ├── branches.get.ts # Fetch git branches
│   │       ├── changes.get.ts  # Fetch git changes
│   │       ├── browse.get.ts   # Folder browser
│   │       ├── models.get.ts   # List AI models
│   │       ├── kill.post.ts    # Stop AI process
│   │       └── [id].*.ts       # Test CRUD
│   ├── models/
│   │   ├── Project.ts
│   │   ├── Route.ts
│   │   ├── LoadTestConfig.ts
│   │   └── ManualTest.ts
│   └── utils/
│       ├── mongodb.ts       # Mongoose singleton connection
│       ├── loadtest.ts      # k6 script generation & execution
│       └── manualtest.ts    # Git operations & AI prompts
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
