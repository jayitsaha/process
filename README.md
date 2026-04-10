# ClaimFlow AI

AI-powered health insurance claims processing platform for Indian TPAs. Automates insurer onboarding (policy PDF → config in minutes) and claims processing through 4 AI engines: OmniOCR, DocComplete, PolicyBrain, and FraudShield.

---

## Architecture

The platform runs **3 services**:

| Service | Tech | Default Port | Description |
|---------|------|--------------|-------------|
| **Backend** | Node.js / Express / MongoDB | `5050` | REST API, auth, claims CRUD, Socket.io real-time events |
| **AI Service** | Python / Flask / Groq | `5001` | AI engines (OCR, policy check, fraud detection, onboarding chat) |
| **Frontend** | React / Vite / Tailwind | `5173` | SPA with Vite dev server; proxies `/api` and `/uploads` to Backend |

```
┌────────────┐       ┌──────────────┐       ┌──────────────┐
│  Frontend   │──────▶│   Backend    │──────▶│  AI Service  │
│  :5173      │ proxy │   :5050      │ HTTP  │  :5001       │
└────────────┘       └──────┬───────┘       └──────┬───────┘
                            │                       │
                            ▼                       ▼
                      ┌──────────┐           ┌──────────┐
                      │ MongoDB  │           │ Groq API │
                      └──────────┘           └──────────┘
```

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **Python** 3.10+
- **MongoDB** (local install or a MongoDB Atlas cluster)
- A **Groq API key** — get one free at [console.groq.com](https://console.groq.com)

---

## 1. Clone & Configure Environment

```bash
git clone <repo-url> && cd pratiksha
```

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
MONGODB_URI=mongodb://localhost:27017/claimflow   # or your Atlas connection string
JWT_SECRET=your-secure-secret-here
GROQ_API_KEY=your-groq-api-key-here
AI_SERVICE_URL=http://localhost:5001
PORT=5050
AI_PORT=5001
FRONTEND_PORT=5173
UPLOAD_DIR=./uploads
```

> Both the Backend and AI Service read from this **single root `.env` file**.

---

## 2. Install Dependencies

### All at once (from the project root)

```bash
npm run install:all
```

This installs root, frontend, and backend Node dependencies in one go.

### AI Service (Python)

```bash
cd ai-service
python -m venv venv
source venv/bin/activate        # macOS / Linux
pip install -r requirements.txt
cd ..
```

---

## 3. Seed the Database

Populates MongoDB with sample hospitals, insurers, users, members, and policy configs:

```bash
npm run seed
```

> **Default login password** for all seeded users: `ClaimFlow@2026`

---

## 4. Start the Services

You need **3 terminals** (or use a process manager).

### Terminal 1 — Backend (Node.js)

```bash
cd backend
npm run dev
```

Starts with `nodemon` on **port 5050** (hot-reload on file changes).

### Terminal 2 — AI Service (Python)

```bash
cd ai-service
source venv/bin/activate
python app.py
```

Starts Flask on **port 5001** in debug mode.

### Terminal 3 — Frontend (React)

```bash
cd frontend
npm run dev
```

Starts Vite dev server on **http://localhost:5173**.

### Shortcut — Backend + Frontend together

From the project root:

```bash
npm run dev
```

This uses `concurrently` to run both `dev:backend` and `dev:frontend`. You still need to start the AI Service separately.

---

## 5. Verify Everything Is Running

Hit the health endpoints:

```bash
# Backend
curl http://localhost:5050/api/health

# AI Service
curl http://localhost:5001/api/health
```

Then open **http://localhost:5173** in your browser.

---

## Environment Variable Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `MONGODB_URI` | `mongodb://localhost:27017/claimflow` | MongoDB connection string |
| `JWT_SECRET` | `claimflow-super-secret-key-2026` | Secret for signing JWTs |
| `GROQ_API_KEY` | — | Groq LLM API key (required for AI engines) |
| `AI_SERVICE_URL` | `http://localhost:5001` | URL the Backend uses to call the AI Service |
| `PORT` | `5000` | Backend server port |
| `AI_PORT` | `5001` | AI Service (Flask) port |
| `FRONTEND_PORT` | `5173` | Vite dev server port |
| `UPLOAD_DIR` | `./uploads` | Directory for uploaded claim documents & PDFs |

---

## Project Structure

```
pratiksha/
├── .env                  # Environment config (all services read from here)
├── package.json          # Root scripts (dev, seed, install:all)
│
├── frontend/             # React SPA (Vite + Tailwind)
│   ├── src/
│   └── vite.config.js    # Dev proxy → backend :5050
│
├── backend/              # Express API server
│   ├── server.js         # Entry point
│   ├── config/           # DB, env, socket config
│   ├── controllers/      # Route handlers
│   ├── middleware/        # Auth, RBAC, error handling
│   ├── models/           # Mongoose schemas
│   ├── routes/           # Express route definitions
│   ├── seed/             # Database seeder
│   └── services/         # Business logic & Socket emitter
│
├── ai-service/           # Flask AI microservice
│   ├── app.py            # Entry point
│   ├── config.py         # Reads .env
│   ├── engines/          # OmniOCR, DocComplete, PolicyBrain, FraudShield
│   ├── routes/           # Flask blueprints
│   └── services/         # Groq client, PDF extraction, prompt templates
│
├── seed-data/            # JSON fixtures for seeding
├── shared/               # Shared constants (statuses, roles, ICD codes)
├── uploads/              # Uploaded files (claim docs, policy PDFs)
└── sample-documents/     # Scripts to generate sample PDFs for testing
```

---

## Useful Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Backend + Frontend concurrently |
| `npm run dev:backend` | Start Backend only |
| `npm run dev:frontend` | Start Frontend only |
| `npm run dev:ai` | Start AI Service (`python app.py`) |
| `npm run seed` | Seed the database with sample data |
| `npm run install:all` | Install all Node.js dependencies |

---

## Generating Sample Documents

The `sample-documents/` folder contains Python scripts to generate test PDFs:

```bash
cd sample-documents
pip install fpdf faker
python generate_all_documents.py
```

This creates sample Aadhaar cards, discharge summaries, hospital bills, claim forms, and policy documents in the `uploads/` directory.
