# ExamCraft AI — Backend API Documentation

REST API backend for **ExamCraft AI – Intelligent Question Paper Generation System**, built with Node.js, Express, TypeScript, MongoDB (Mongoose), JWT authentication, Zod validation, and Google Gemini API (`@google/genai` Interactions API).

> The existing React + TypeScript frontend files (`src/App.tsx`, `src/main.tsx`, `src/index.css`) were left untouched.

---

## Folder Structure

```text
server.ts                          # Full-stack HTTP entry point (Express + Vite dev middleware / static dist)
tsconfig.server.json               # Standalone backend TypeScript configuration
.env.example                       # Environment variable placeholders
src/
  app.ts                           # Express app factory (Helmet, CORS, rate limits, JSON limits)
  config/
    env.ts                         # Typed env loader & CORS origin allowlist
    database.ts                    # Mongoose connection & sanitizeFilter setup
    gemini.ts                      # Shared server-side GoogleGenAI client
  controllers/
    auth.controller.ts             # Teacher registration, login, profile, password update
    generate.controller.ts         # AI question paper generation + auto-validation
    validation.controller.ts       # Paper validation (inline or saved paperId)
    questionBank.controller.ts     # Question Bank CRUD, bulk save, search, stats
    paper.controller.ts            # Paper CRUD, re-validation, JSON/text export
  middleware/
    auth.middleware.ts             # JWT verification, RBAC helper, DB readiness gate
    validate.middleware.ts         # Zod body/query/ObjectId param validation
    error.middleware.ts            # Centralized error & 404 JSON responses
  models/
    Teacher.model.ts               # Teacher schema with bcrypt hashing
    Question.model.ts              # Question bank schema with text & filter indexes
    QuestionPaper.model.ts         # Saved exam paper schema with validation summary
  routes/
    index.ts                       # Master /api router & /api/health
    auth.routes.ts                 # /api/auth/*
    generate.routes.ts             # /api/questions/generate
    validation.routes.ts           # /api/validation/check
    questionBank.routes.ts         # /api/question-bank/*
    paper.routes.ts                # /api/papers/*
  services/
    gemini.service.ts              # Structured JSON Gemini Interactions API service
    validation.service.ts          # Marks, unit, difficulty, type & duplicate checker
    export.service.ts              # Sectioned JSON & plain-text export formatter
  types/
    exam.types.ts                  # Shared TypeScript enums and interfaces
  utils/
    ApiError.ts                    # Typed HTTP error class
    asyncHandler.ts                # Async route error forwarder
    jwt.ts                         # HS256 JWT sign & verify helpers
    sanitize.ts                    # Regex escape, ObjectId check, Jaccard similarity
    schemas.ts                     # Zod validation schemas for all endpoints
```

---

## Local Setup & Running

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create `.env` from `.env.example`**
   ```bash
   cp .env.example .env
   ```
   Configure:
   - `GEMINI_API_KEY` — Your Google Gemini API key (server-side only)
   - `MONGODB_URI` — Your MongoDB Atlas or local MongoDB connection string
   - `CORS_ORIGIN` — Comma-separated URL(s) of your deployed React frontend
   - `PORT` — Default `3000`
   - `JWT_EXPIRES_IN` — Default `7d`
   - Optionally set `JWT_SECRET` in your environment so tokens remain valid across server restarts. (If omitted, the server generates an ephemeral in-memory signing key at startup.)

3. **Run in development**
   ```bash
   npm run dev
   ```

4. **Type-check and compile the standalone backend**
   ```bash
   npm run lint
   npm run build:server
   ```

5. **Run the production server**
   ```bash
   npm run build
   NODE_ENV=production node dist-server/server.js
   ```
   *(Or use `npm start` in environments that execute `node server.ts`.)*

---

## Authentication

Protected endpoints require:
```http
Authorization: Bearer <JWT_TOKEN>
```

Error responses follow a consistent format:
```json
{
  "success": false,
  "message": "Human-readable description",
  "errorCode": "MACHINE_READABLE_CODE",
  "details": []
}
```

---

## API Endpoints & Examples

### 1. Health Check
- `GET /api/health` (public)

**Response (`200 OK`)**
```json
{
  "success": true,
  "service": "ExamCraft AI Backend",
  "status": "ok",
  "timestamp": "2026-12-22T14:20:00.000Z",
  "dependencies": {
    "database": "connected",
    "gemini": "configured"
  }
}
```

---

### 2. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register a teacher account |
| POST | `/api/auth/login` | Public | Authenticate and receive JWT |
| GET | `/api/auth/me` | Bearer | Get current teacher profile |
| PUT | `/api/auth/me` | Bearer | Update name, department, or institution |
| POST | `/api/auth/change-password` | Bearer | Update password and rotate token |

#### Example: `POST /api/auth/register`
**Request**
```json
{
  "name": "Dr. Anita Sharma",
  "email": "anita.sharma@university.edu",
  "password": "StrongPassword123",
  "department": "Computer Science",
  "institution": "National Institute of Technology"
}
```

**Response (`201 Created`)**
```json
{
  "success": true,
  "message": "Teacher account registered successfully.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "67681f2c9a12b34c5d6e7f80",
      "name": "Dr. Anita Sharma",
      "email": "anita.sharma@university.edu",
      "role": "teacher",
      "department": "Computer Science",
      "institution": "National Institute of Technology",
      "createdAt": "2026-12-22T14:20:00.000Z",
      "updatedAt": "2026-12-22T14:20:00.000Z"
    }
  }
}
```

#### Example: `POST /api/auth/login`
**Request**
```json
{
  "email": "anita.sharma@university.edu",
  "password": "StrongPassword123"
}
```

**Response (`200 OK`)** — Same shape as register (`data.token`, `data.user`).

---

### 3. Question Paper Generation (`/api/questions/generate`)

- `POST /api/questions/generate` (Bearer, rate-limited: 20 req / 15 min)

**Request**
```json
{
  "examTitle": "Data Structures Mid-Semester Examination",
  "courseCode": "CS201",
  "subject": "Data Structures and Algorithms",
  "syllabus": "Unit 1 covers arrays, linked lists, stacks, and queues. Unit 2 covers binary trees, BSTs, and AVL rotations.",
  "topics": ["Linked Lists", "Stacks & Queues", "Binary Search Trees", "AVL Trees"],
  "units": [
    {
      "unitNumber": 1,
      "title": "Linear Data Structures",
      "topics": ["Linked Lists", "Stacks & Queues"],
      "targetMarks": 15
    },
    {
      "unitNumber": 2,
      "title": "Trees and Balanced Trees",
      "topics": ["Binary Search Trees", "AVL Trees"],
      "targetMarks": 15
    }
  ],
  "totalMarks": 30,
  "durationMinutes": 60,
  "difficulty": "Medium",
  "difficultyDistribution": { "Easy": 20, "Medium": 50, "Hard": 30 },
  "questionTypes": ["MCQ", "Short Answer", "Long Answer"],
  "includeAnswerKey": true
}
```

**Response (`200 OK`)**
```json
{
  "success": true,
  "message": "Question paper generated and validated successfully.",
  "data": {
    "paper": {
      "examTitle": "Data Structures Mid-Semester Examination",
      "courseCode": "CS201",
      "subject": "Data Structures and Algorithms",
      "totalMarks": 30,
      "durationMinutes": 60,
      "difficulty": "Medium",
      "questionTypes": ["MCQ", "Short Answer", "Long Answer"],
      "instructions": ["Time Allowed: 60 minutes.", "Maximum Marks: 30."],
      "questions": [
        {
          "id": "b6d9f94e-4b3a-4c8f-8e1c-9c9a2e1a1234",
          "text": "Which data structure operates on the Last-In, First-Out (LIFO) principle?",
          "type": "MCQ",
          "difficulty": "Easy",
          "marks": 2,
          "unitNumber": 1,
          "unitTitle": "Linear Data Structures",
          "topic": "Stacks & Queues",
          "options": ["Queue", "Stack", "Linked List", "Heap"],
          "answer": "Stack",
          "explanation": "A stack pushes and pops elements from the same end (top).",
          "bloomLevel": "Remember",
          "tags": ["stack", "lifo"]
        }
      ],
      "generatedByModel": "gemini-helium"
    },
    "validation": {
      "isValid": true,
      "score": 100,
      "summary": "Question paper passed all validation checks with no issues.",
      "errors": [],
      "warnings": [],
      "metrics": {
        "questionCount": 8,
        "totalMarksExpected": 30,
        "totalMarksActual": 30,
        "marksDifference": 0,
        "unitCoverage": [],
        "difficultyBreakdown": {},
        "questionTypeBreakdown": {},
        "duplicatePairs": []
      }
    },
    "meta": {
      "model": "gemini-helium",
      "questionCount": 8,
      "generatedAt": "2026-12-22T14:21:00.000Z",
      "requestedBy": "67681f2c9a12b34c5d6e7f80"
    }
  }
}
```

---

### 4. Question Paper Validation (`/api/validation/check`)

- `POST /api/validation/check` (Bearer) — also aliased at `POST /api/papers/validate`
- Pass either `{ "paperId": "<mongoId>" }` or an inline payload with `totalMarks`, `units`, `difficulty`, `difficultyDistribution`, `questionTypes`, and `questions`.

**Request**
```json
{
  "totalMarks": 10,
  "units": [{ "unitNumber": 1, "title": "Linear Structures", "topics": ["Stacks"] }],
  "difficulty": "Medium",
  "questionTypes": ["MCQ", "Short Answer"],
  "questions": [
    {
      "text": "What is the time complexity of stack push?",
      "type": "MCQ",
      "difficulty": "Easy",
      "marks": 2,
      "unitNumber": 1,
      "topic": "Stacks",
      "options": ["O(1)", "O(n)", "O(log n)", "O(n^2)"],
      "answer": "O(1)"
    },
    {
      "text": "Explain how two stacks can implement a queue.",
      "type": "Short Answer",
      "difficulty": "Medium",
      "marks": 5,
      "unitNumber": 1,
      "topic": "Stacks",
      "answer": "Use an input stack for enqueue and reverse elements into an output stack when dequeueing."
    }
  ]
}
```

**Response (`200 OK`)**
```json
{
  "success": true,
  "message": "Question paper failed validation with 1 error(s) and 1 warning(s).",
  "data": {
    "validation": {
      "isValid": false,
      "score": 77,
      "errors": [
        {
          "code": "TOTAL_MARKS_MISMATCH",
          "field": "totalMarks",
          "message": "Total marks mismatch: expected 10, but questions sum to 7 (difference: -3)."
        }
      ],
      "warnings": [
        {
          "code": "DIFFICULTY_MISMATCH",
          "field": "difficulty",
          "message": "Paper requested \"Medium\" difficulty, but only 71.4%..."
        }
      ],
      "metrics": {
        "questionCount": 2,
        "totalMarksExpected": 10,
        "totalMarksActual": 7,
        "marksDifference": -3,
        "duplicatePairs": []
      }
    }
  }
}
```

---

### 5. Question Bank (`/api/question-bank`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/question-bank` | Bearer | Save a single question |
| POST | `/api/question-bank/bulk` | Bearer | Bulk-save up to 100 generated questions |
| GET | `/api/question-bank` | Bearer | Search & paginate (`subject`, `topic`, `difficulty`, `type`, `unitNumber`, `search`, `page`, `limit`, `sortBy`, `sortOrder`) |
| GET | `/api/question-bank/stats` | Bearer | Counts by subject, difficulty, and type |
| GET | `/api/question-bank/:id` | Bearer | Get one question owned by teacher |
| PUT | `/api/question-bank/:id` | Bearer | Edit a saved question |
| DELETE | `/api/question-bank/:id` | Bearer | Delete a saved question |

#### Example: `GET /api/question-bank?subject=Data+Structures&difficulty=Medium&search=stack&page=1&limit=10`
**Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "questions": [],
    "pagination": {
      "total": 12,
      "page": 1,
      "limit": 10,
      "totalPages": 2
    }
  }
}
```

---

### 6. Question Paper Management (`/api/papers`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/papers` | Bearer | Save a generated or manual paper (auto-validates) |
| GET | `/api/papers` | Bearer | List saved papers (`subject`, `difficulty`, `status`, `search`, `page`, `limit`) |
| GET | `/api/papers/:id` | Bearer | Retrieve full saved paper |
| PUT | `/api/papers/:id` | Bearer | Update paper & automatically re-validate |
| DELETE | `/api/papers/:id` | Bearer | Delete saved paper |
| GET | `/api/papers/:id/export` | Bearer | Export-ready sectioned paper (`?includeAnswers=true\|false&format=json\|text`) |

#### Example: `GET /api/papers/676821a09a12b34c5d6e7f99/export?includeAnswers=false&format=json`
**Response (`200 OK`)**
```json
{
  "success": true,
  "data": {
    "export": {
      "paperId": "676821a09a12b34c5d6e7f99",
      "header": {
        "institution": "National Institute of Technology",
        "department": "Computer Science",
        "examTitle": "Data Structures Mid-Semester Examination",
        "subject": "Data Structures and Algorithms",
        "courseCode": "CS201",
        "totalMarks": 30,
        "durationMinutes": 60,
        "difficulty": "Medium",
        "status": "finalized",
        "preparedBy": "Dr. Anita Sharma",
        "generatedAt": "2026-12-22T14:25:00.000Z"
      },
      "instructions": ["Time Allowed: 60 minutes.", "Maximum Marks: 30."],
      "sections": [
        {
          "sectionCode": "A",
          "title": "Section A — Multiple Choice Questions",
          "questionType": "MCQ",
          "instruction": "Choose the most appropriate option for each question.",
          "questionCount": 5,
          "sectionMarks": 10,
          "questions": []
        }
      ],
      "answerKeyIncluded": false,
      "totals": {
        "questionCount": 8,
        "totalMarks": 30
      }
    }
  }
}
```
