# EstateBot AI — Full-Stack AI Real Estate Assistant & Lead Qualification SaaS

EstateBot AI is a commercial-grade, full-stack SaaS platform built for real estate agencies to automate buyer support, recommend live inventory from PostgreSQL, answer agency policy/financing questions via a `pgvector` RAG pipeline, and qualify incoming leads with transparent rule-based scoring.

---

## Key Capabilities

- **AI Property Assistant (`Groq` + `PostgreSQL` + `pgvector` RAG)**:
  - Answers buyer questions in natural language using Groq LLM inference (`llama-3.3-70b-versatile` configurable via `.env`).
  - Retrieves real property records directly from PostgreSQL (never fabricates prices or availability).
  - Retrieves relevant excerpts from uploaded PDF/TXT agency documents via local Sentence Transformer embeddings (`all-MiniLM-L6-v2`, 384 dims) and `pgvector` cosine similarity, displaying real document citations.
  - Displays a clear configuration notice if `GROQ_API_KEY` is missing rather than faking AI completions.
- **Transparent Rule-Based Lead Qualification**:
  - Evaluates leads on a 0–100 scale across **Contactability** (25 pts), **Requirement Clarity** (35 pts), **Budget Readiness** (25 pts), and **Purchase Intent Signals** (15 pts).
  - Classifies leads as **HOT** (`>= 70`), **WARM** (`40–69`), or **COLD** (`< 40`) with a per-rule breakdown inspectable in the admin dashboard.
- **Admin SaaS Console (JWT Protected)**:
  - Dashboard Overview with KPIs, qualification bar chart, recent enquiries, and activity feed.
  - Properties CRUD with search, filtering, and 9 clearly labelled `[DEMO]` listings.
  - Leads CRM with filtering, pipeline stage updates, and score breakdowns.
  - Knowledge Base manager for uploading PDF/TXT files, inspecting chunks, testing vector search, re-indexing, and deletion.
  - Conversation History viewer across web chat and widget sessions.
  - Settings & Embed diagnostics page.
- **Embeddable Website Chat Widget**:
  - Floating chat button + expandable window + in-chat tour/enquiry capture + standalone `/widget.js` embed script.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic
- **Database**: PostgreSQL 16 + `pgvector` (HNSW cosine similarity index)
- **AI / Embeddings**: Groq SDK + `sentence-transformers` (`all-MiniLM-L6-v2`) + `pypdf`
- **Infrastructure**: Docker Compose + `.env` configuration

---

## Project Structure

```text
estatebot_ai/
├── backend/
│   ├── alembic/
│   │   ├── versions/0001_initial_schema.py
│   │   └── env.py
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py
│   │   │   └── routes/ (auth, chat, dashboard, health, knowledge, leads, properties, settings)
│   │   ├── core/ (config, logging, security)
│   │   ├── db/ (base, session)
│   │   ├── models/ (admin, conversation, knowledge, lead, property)
│   │   ├── rag/ (chunker, embeddings, extractor, retriever)
│   │   ├── schemas/
│   │   ├── services/ (auth, chat, dashboard, groq_client, knowledge, lead, lead_scoring, property)
│   │   ├── utils/ (seed.py + demo_docs/)
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   ├── alembic.ini
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── public/widget.js
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Quick Start on macOS

### Option A: Docker Compose (Recommended if Docker Desktop / OrbStack is installed)

1. Copy environment files:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```
2. Edit `backend/.env` and set a strong `JWT_SECRET` and your `GROQ_API_KEY` (optional for initial boot; required for live LLM replies).
3. Start the full stack:
   ```bash
   docker compose up --build
   ```
4. Open:
   - Frontend: `http://localhost:5173`
   - Backend API Docs: `http://localhost:8000/docs`

---

### Option B: Native macOS Local Development (Homebrew PostgreSQL 16 + Python 3.11 + Node)

#### 1. Start PostgreSQL 16 & Enable `pgvector`

```bash
brew install postgresql@16 pgvector
brew services start postgresql@16

# Create database role, databases, and vector extension
psql -h localhost -d postgres -c "CREATE ROLE estatebot WITH LOGIN PASSWORD 'estatebot_dev_password' CREATEDB SUPERUSER;"
createdb -h localhost -O estatebot estatebot_db
createdb -h localhost -O estatebot estatebot_test_db
psql -h localhost -d estatebot_db -c "CREATE EXTENSION IF NOT EXISTS vector;"
psql -h localhost -d estatebot_test_db -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

#### 2. Setup Backend (Python 3.11+)

```bash
cd backend
cp .env.example .env
# Edit .env to set JWT_SECRET and GROQ_API_KEY

python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run Alembic database migrations
alembic upgrade head

# Initialize default admin, demo properties, demo leads, and RAG knowledge docs
python -m app.utils.seed

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

#### 3. Setup Frontend (Node 20+)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Visit:
- **Landing Page & Floating Widget**: `http://localhost:5173/`
- **Standalone AI Chat**: `http://localhost:5173/chat`
- **Admin Login**: `http://localhost:5173/login`
  - Default seeded credentials (configurable via `.env`): `admin@estatebot.ai` / `EstateBotDemo2026!`
- **Swagger API Docs**: `http://localhost:8000/docs`

---

## Environment Variables

| Variable | Location | Description |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL SQLAlchemy URI (e.g., `postgresql+psycopg2://estatebot:estatebot_dev_password@localhost:5432/estatebot_db`) |
| `GROQ_API_KEY` | `backend/.env` | Groq Cloud API key for LLM inference. Leave blank to test non-LLM DB/RAG behavior with explicit config notice. |
| `GROQ_MODEL` | `backend/.env` | Groq model name (default: `llama-3.3-70b-versatile`) |
| `EMBEDDING_MODEL` | `backend/.env` | SentenceTransformer model (default: `all-MiniLM-L6-v2`) |
| `JWT_SECRET` | `backend/.env` | Secret key for signing admin JWT tokens |
| `CORS_ORIGINS` | `backend/.env` | Comma-separated frontend origins allowed by CORS |
| `DEFAULT_ADMIN_EMAIL` | `backend/.env` | Initial admin email created by `app.utils.seed` |
| `DEFAULT_ADMIN_PASSWORD` | `backend/.env` | Initial admin password created by `app.utils.seed` |
| `VITE_API_BASE_URL` | `frontend/.env` | FastAPI backend URL (default: `http://localhost:8000`) |

---

## Embeddable Chat Widget Integration

Add the following `<script>` snippet before `</body>` on any client website:

```html
<script src="http://localhost:5173/widget.js" data-widget-origin="http://localhost:5173" defer></script>
```

Or embed directly via iframe at `/widget`.

---

## Automated Testing

### Backend Tests (`pytest`)
```bash
cd backend
source .venv/bin/activate
pytest -v
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run build
```

---

## Troubleshooting

- **`GROQ_API_KEY` missing notice in chat**: Expected behavior when no key is set. Add a valid key to `backend/.env` and restart `uvicorn`.
- **PyTorch / NumPy warning on macOS**: `requirements.txt` pins `numpy==1.26.4` for compatibility with `torch==2.2.2` on macOS x86_64. Always install from `requirements.txt` inside a Python 3.11 virtual environment.
- **`pgvector` extension error (`type "vector" does not exist`)**: Ensure `CREATE EXTENSION IF NOT EXISTS vector;` has been run on both `estatebot_db` and `estatebot_test_db`, and that `pgvector` is installed for your active PostgreSQL 16 binary.
- **First-run SentenceTransformer download**: Initial seeding downloads `all-MiniLM-L6-v2` (~90 MB) from Hugging Face Hub and caches it locally in `~/.cache/huggingface/`.
