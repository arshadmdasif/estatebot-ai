# EstateBot AI 🏡

### AI-Powered Real Estate Assistant & Lead Qualification Platform

EstateBot AI is a full-stack AI-powered real estate assistant designed to help property agencies automate buyer enquiries, search property listings, answer questions from agency knowledge documents, and capture and qualify potential leads.

The platform combines **FastAPI, React, PostgreSQL, pgvector, and Groq LLMs** to deliver a conversational property-search experience with an integrated lead management dashboard.

> **Portfolio Project:** This repository contains a working demonstration with sample properties and sample agency knowledge documents. It is not a live real estate agency or production deployment.

---

## ✨ Key Features

### 🤖 AI Property Assistant
- Natural-language conversations powered by Groq.
- Searches verified property records stored in PostgreSQL.
- Answers property questions using actual database information.
- Avoids inventing property prices, availability, and specifications.
- Provides clear responses when matching properties are unavailable.

### 📚 Retrieval-Augmented Generation (RAG)
- Upload agency knowledge documents in PDF and TXT formats.
- Extract and split documents into searchable chunks.
- Generate embeddings using Sentence Transformers.
- Store and retrieve vectors using PostgreSQL and pgvector.
- Answer agency-specific questions using retrieved document context.
- Display relevant source citations.

### 🎯 Lead Capture & Qualification
- Capture buyer enquiries through a dedicated form.
- Collect contact details, budget, preferred location, property type, and requirements.
- Automatically calculate a lead score from 0–100.
- Classify leads into three categories:

| Classification | Score |
|---|---:|
| 🔥 HOT | 70–100 |
| 🟡 WARM | 40–69 |
| ❄️ COLD | 0–39 |

Lead scoring uses transparent rules based on contactability, requirement clarity, budget readiness, and purchase intent.

### 📊 Admin Dashboard
- Dashboard overview and key metrics.
- Property management (CRUD).
- Lead CRM and qualification score breakdown.
- Lead pipeline management.
- Knowledge base document management.
- Conversation history.
- Settings and chat widget diagnostics.
- JWT-protected admin access.

### 💬 Embeddable Website Chat Widget
- Floating chat interface for websites.
- Expandable conversational window.
- Property enquiry and lead capture form.
- Standalone widget script for website integration.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Python 3.11+, FastAPI, Pydantic v2 |
| ORM & Migrations | SQLAlchemy 2.0, Alembic |
| Database | PostgreSQL 16, pgvector |
| LLM | Groq API |
| Embeddings | Sentence Transformers, all-MiniLM-L6-v2 |
| Document Processing | pypdf |
| Authentication | JWT |
| Infrastructure | Docker Compose |

---

## 🏗️ Architecture

```text
              USER / WEBSITE VISITOR
                       |
                       v
             React Frontend / Chat Widget
                       |
                       v
                FastAPI Backend
                       |
          +------------+------------+
          |            |            |
          v            v            v
     Property       RAG Engine    Lead Service
      Search            |            |
          |             v            v
          |         Embeddings    Lead Scoring
          |             |
          v             v            |
       PostgreSQL + pgvector <--------+
          |
          v
       Groq LLM
          |
          v
   Context-Aware AI Response
```

**Core workflow:**

1. A visitor sends a property-related question.
2. FastAPI processes the request.
3. Property searches retrieve matching database records.
4. Knowledge-related questions use the RAG retrieval pipeline.
5. Relevant context is passed to Groq for response generation.
6. Visitors can submit an enquiry through the lead capture form.
7. The backend calculates a qualification score.
8. Admins manage leads, properties, documents, and conversations through the dashboard.

---

## 📂 Project Structure

```text
estatebot_ai/
│
├── backend/
│   ├── alembic/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── rag/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── utils/
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   │   └── widget.js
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
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16
- pgvector extension
- Groq API key for live LLM responses

### 1. Clone the Repository

```bash
git clone https://github.com/arshadmdasif/estatebot-ai.git
cd estatebot-ai
```

### 2. Backend Setup

```bash
cd backend

python3.11 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
```

Configure the backend `.env` file with your own database URL, Groq API key, JWT secret, and admin credentials.

### 3. Database Setup

Install PostgreSQL 16 and pgvector, then create your application database and enable the vector extension.

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Run migrations:

```bash
cd backend
alembic upgrade head
```

Initialize sample data:

```bash
python -m app.utils.seed
```

### 4. Start Backend

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend API documentation:

http://localhost:8000/docs

### 5. Frontend Setup

Open a separate terminal:

```bash
cd frontend

cp .env.example .env

npm install
npm run dev
```

Frontend:

http://localhost:5173

---

## 🖥️ Application Pages

| Page | URL |
|---|---|
| Landing Page | `/` |
| AI Chat | `/chat` |
| Admin Login | `/login` |
| Admin Dashboard | `/dashboard` |
| API Documentation | `http://localhost:8000/docs` |

Admin access uses the credentials configured in your backend environment and seed setup. Never use publicly shared demo credentials for a real deployment.

---

## 📸 Screenshots

Screenshots of the working application will be added here.

| Application Area | Preview |
|---|---|
| Landing Page | Coming soon |
| AI Property Search | Coming soon |
| RAG Knowledge Assistant | Coming soon |
| Lead Capture Form | Coming soon |
| Lead Management Dashboard | Coming soon |
| Lead Qualification Breakdown | Coming soon |
| Knowledge Base Manager | Coming soon |

---

## 🧪 Testing

### Backend Tests

```bash
cd backend
source .venv/bin/activate
pytest -q
```

Latest local verification: **9 tests passed**.

### Frontend Production Build

```bash
cd frontend
npm run build
```

Latest local verification: frontend TypeScript compilation and Vite production build successful.

---

## 🔐 Security Notes

- Never commit `.env` files or API keys.
- Keep JWT secrets private and use strong random values.
- Do not expose admin credentials in public documentation.
- Do not upload real customer information or confidential agency documents.
- Configure appropriate CORS origins before deployment.
- The included properties and agency documents are sample demonstration data.

---

## 🔮 Potential Future Improvements

- WhatsApp integration.
- Calendar-based property viewing appointments.
- Email notifications and automated follow-ups.
- Multi-agency tenant onboarding.
- Cloud deployment and production monitoring.
- Analytics and advanced lead conversion reporting.

These are potential extensions, not claims of currently implemented functionality.

---

## 👨‍💻 Developer

**Md Arshad**

Full-Stack Developer | AI Applications | Backend Development

- GitHub: [@arshadmdasif](https://github.com/arshadmdasif)
- Project: [EstateBot AI](https://github.com/arshadmdasif/estatebot-ai)

---

*Built as a portfolio project to demonstrate full-stack development, AI integration, RAG pipelines, database-backed property search, and lead qualification.*