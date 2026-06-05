# NexusHR — Next-Generation AI-HRMS Platform

Production-grade, AI-powered Human Resource Management System (HRMS) built for the FWC IT Services Hackathon. Integrates automated payroll compliance, smart leave workflows, semantic RAG chatbot interfaces, and predictive attrition models.

---

## 1. System Architecture

The project is structured as a microservices-inspired monorepo:

```text
/ (c:/Users/pushp/OneDrive/Desktop/NexusHR)
  ├── backend/               # Node.js + Express (REST + GraphQL hybrid)
  ├── frontend/              # Next.js 14 (App Router) + TailwindCSS
  ├── ai-service/            # Python FastAPI (Predictive ML & RAG)
  ├── docs/                  # System specs & blueprints
  └── docker-compose.yml     # Infrastructure services
```

### Stack Components:
- **Relational Data**: Neon PostgreSQL (mapped via Prisma ORM) for leaves, payroll transactions, and credentials.
- **Unstructured Data**: MongoDB Atlas (mapped via Mongoose) for flexible employee lifecycle profiles, resumes, and OKRs.
- **Caching & Locks**: Redis for API rate limiting, active session blacklisting (deleted users), and payroll execution mutex locks.
- **Vector Indexing**: ChromaDB for Retrieval-Augmented Generation (RAG) policy lookup.
- **AI Processing Queue**: Bull queue for asynchronous chunk-based payroll processing (chunks of 100).

---

## 2. Quick Local Setup

Follow these steps to spin up the local development stack:

### Step 1: Start Databases & Services
Ensure you have Docker installed, then run at the root:
```bash
docker-compose up -d
```
This spins up PostgreSQL (`5432`), MongoDB (`27017`), Redis (`6379`), and Chroma DB (`8000`).

### Step 2: Configure & Start Express Backend
1. Navigate to `/backend` and create your `.env` file (pre-configured default values are provided in `.env.example`).
2. Run database migrations and start the dev server:
   ```bash
   cd backend
   npm install
   npx prisma db push --schema=src/prisma/schema.prisma
   npm run dev
   ```

### Step 3: Configure & Start FastAPI AI Service
1. Navigate to `/ai-service` and set up the virtual environment:
   ```bash
   cd ai-service
   python -m venv venv
   source venv/bin/activate  # On Windows use: venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```

### Step 4: Configure & Start Next.js Frontend
1. Navigate to `/frontend` and run:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open [http://localhost:3000](http://localhost:3000) to view the executive dashboard.

---

## 3. Environment Variables Reference

### Backend `.env` Keys:
- `DATABASE_URL`: PostgreSQL connection string.
- `MONGODB_URI`: MongoDB connection string.
- `REDIS_URL`: Redis connection URL.
- `JWT_SECRET`: HS256 sign secret.
- `AI_SERVICE_URL`: Port target for Python FastAPI (`http://localhost:8000`).

### AI-Service `.env` Keys:
- `GEMINI_API_KEY`: Google Generative Language API token.
- `HUGGINGFACE_API_KEY`: HuggingFace embeddings extraction token.
- `CHROMA_PERSIST_DIR`: Local persistent directory for ChromaDB embeddings.

---

## 4. REST + GraphQL Hybrid Usage

The system leverages REST endpoints for state-changing operations and GraphQL for rich relational fetches joining SQL & NoSQL data:

### Sample GraphQL Query (Query User Profiles and Relational Payroll History)
Endpoint: `http://localhost:5000/graphql`
```graphql
query GetEmployeeDetails($id: ID!) {
  employee(id: $id) {
    firstName
    lastName
    department
    email
    bankDetails {
      accountNumber
      bankName
    }
    payrolls {
      month
      year
      netPay
      status
    }
    leaveBalances {
      leaveType
      allocated
      used
    }
  }
}
```

---

## 5. Security & Edge Case Handling Summary
- **Session Revocation**: JWT carries a `tokenVersion` validated against Redis/Postgres on every route. Password change or role elevation triggers immediate lockout on all active devices.
- **Theft Detection**: Refresh token hashes, IPs, and User-Agents are monitored in Redis. Mismatches trigger immediate lockouts.
- **Double Processing Protection**: Idempotency constraints on payroll `(employeeId, month, year)` combined with Redis locks prevent double salary payouts.
- **EPFO & Professional Tax Rules**: Dynamic Indian tax slabs, state-wise PT tables, and 12% PF splits are computed directly inside `/backend/src/utils/hrMath.js`.
