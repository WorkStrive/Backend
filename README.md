# 🚀 WorkStrive Backend

WorkStrive Backend is a high-performance, production-grade Node.js API designed for seamless project management. It features robust Role-Based Access Control (RBAC), intelligent AI-powered task suggestions, and a comprehensive task lifecycle management system.

---

## ✨ Features

- **🛡️ Advanced Security**:
  - JWT-based Authentication & Authorization.
  - Rate Limiting (via `express-rate-limit`) to prevent abuse.
  - Security headers with `helmet`.
- **👑 Role-Based Access Control (RBAC)**:
  - **OWNER**: Full control over projects, members, and tasks.
  - **ADMIN**: Manage members and tasks within a project.
  - **MEMBER**: Create and update tasks.
- **✅ Task Management**:
  - Full lifecycle: `TODO` → `IN_PROGRESS` → `DONE`.
  - Assignment and progress tracking.
- **🤖 AI Task Suggestions**:
  - Powered by GPT-4 to suggest relevant tasks based on project context.
  - Accept/Reject lifecycle for AI-generated suggestions.
- **🗑️ Soft Delete Strategy**:
  - Projects and Tasks use `deletedAt` timestamps to ensure data safety.
- **📄 Pagination & Performance**:
  - Optimized list retrieval for projects, tasks, and members.
- **🔍 Documentation**:
  - Ready-to-use Swagger UI documentation.

---

## 🛠️ Installation

### Prerequisites

- Node.js (v18+)
- SQLite (default) or any Prisma-supported database.

### Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/WorkStrive/Backend.git
   cd Backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment Setup**:
   Create a `.env` file in the root directory and configure it based on `.env.example`.
   ```bash
   cp .env.example .env
   ```

4. **Database Migration**:
   ```bash
   npx prisma migrate dev --name init
   ```

---

## 🚀 Scripts

- `npm install`: Install project dependencies.
- `npm start`: Launch the production server.
- `npm run dev`: Start the development server with hot-reload (Node --watch).

---

## 🔑 Environment Variables

The following variables are required to run the project. Ensure you do not commit your actual `.env` file.

| Variable | Description | Default |
| :--- | :--- | :--- |
| `DATABASE_URL` | Connection string for Prisma. | `file:./db.db` |
| `PORT` | Port for the API server. | `3000` |
| `JWT_SECRET` | Secret key for JWT signing. | `supersecretkey` |
| `JWT_EXPIRES_IN` | JWT token expiration. | `24h` |
| `RAPIDAPI_KEY` | API Key for AI suggestions. | - |
| `RAPIDAPI_HOST` | RapidAPI host for AI services. | `chatgpt-42.p.rapidapi.com` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms. | `900000` |
| `RATE_LIMIT_MAX` | Max requests per window. | `100` |

---

## 📖 API Documentation

The complete API documentation is available via Swagger at:
`http://localhost:3000/api-docs`

### Main Endpoints

#### Authentication
- `POST /api/v1/auth/register`: Register a new user.
- `POST /api/v1/auth/login`: Login and receive a JWT.

#### Projects
- `GET /api/v1/projects`: List paginated projects.
- `POST /api/v1/projects`: Create a new project (Auto-assigned OWNER).
- `GET /api/v1/projects/:id`: Get detailed metrics (progress, tasks).

#### AI Suggestions
- `GET /api/v1/projects/:id/suggestions`: Fetch AI-powered task ideas.
- `POST /api/v1/projects/:id/suggestions/:suggestionId/accept`: Convert suggestion to task.

---

## 🤝 Git Workflow & Collaboration

To ensure smooth collaboration between Frontend and Backend teams:

1. **Feature Branches**: Create a new branch for every feature (`feature/task-ai`).
2. **Pull Requests**: Submit PRs for review. Ensure `package-lock.json` is updated.
3. **API Contracts**: Coordinate changes to the Swagger specification before implementing.
4. **Commits**: Use descriptive commit messages (e.g., `feat: implement soft delete for tasks`).

---

## 📝 Contribution Guide

1. Fork the repository.
2. Create your branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## 📄 License

Distributed under the MIT License.
