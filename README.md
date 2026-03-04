# Taskmaster Backend API

REST API for team-based task tracking and collaboration.

## Scope

This service provides:

- Account registration, login, logout, and profile management
- Team/project creation and invite-code based joining
- Task creation, assignment, status tracking, filtering, sorting, and search
- Task comments and file attachments
- Request validation and consistent error responses

## Tech Stack

- Node.js (CommonJS)
- Express.js
- MongoDB + Mongoose
- JWT + bcrypt for authentication
- Multer for file uploads
- express-validator for request validation

## Project Layout

```text
src/
  app.js
  server.js
  config/
  controllers/
  middleware/
  models/
  routes/
  utils/
uploads/
```

## Prerequisites

- Node.js 20+
- MongoDB instance (local or Atlas)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

3. Update `.env` values:

```env
PORT=4000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/taskmaster
JWT_SECRET=replace-with-a-strong-secret
JWT_EXPIRES_IN=1d
CORS_ORIGIN=http://localhost:3000
```

4. Start the server:

```bash
npm run dev
```

Base URL: `http://localhost:4000/api`  
Health check: `GET /api/health`

## Scripts

- `npm run dev` - start with nodemon
- `npm start` - start in normal mode
- `npm run lint` - run ESLint

## Authentication

Protected endpoints require:

```text
Authorization: Bearer <jwt_token>
```

`POST /api/auth/logout` revokes the current token.

## Access Rules

- A user can only access teams where they are a member.
- A task can only be assigned to a member of the same team.
- Task deletion is restricted to the task creator or team owner.

## API Reference

### Auth

| Method | Endpoint             | Description                                 |
| ------ | -------------------- | ------------------------------------------- |
| POST   | `/api/auth/register` | Create account                              |
| POST   | `/api/auth/login`    | Authenticate user                           |
| POST   | `/api/auth/logout`   | Revoke current token                        |
| GET    | `/api/auth/me`       | Get logged-in user profile                  |
| PATCH  | `/api/auth/me`       | Update profile (`name`, `bio`, `avatarUrl`) |

### Teams

| Method | Endpoint                                    | Description                         |
| ------ | ------------------------------------------- | ----------------------------------- |
| POST   | `/api/teams`                                | Create team                         |
| GET    | `/api/teams`                                | List teams for current user         |
| GET    | `/api/teams/:teamId`                        | Get team details                    |
| POST   | `/api/teams/join`                           | Join via invite code                |
| POST   | `/api/teams/:teamId/invite-code/regenerate` | Regenerate invite code (owner only) |

### Tasks

| Method | Endpoint                         | Description             |
| ------ | -------------------------------- | ----------------------- |
| POST   | `/api/tasks`                     | Create task             |
| GET    | `/api/tasks`                     | List tasks with filters |
| GET    | `/api/tasks/:taskId`             | Get task details        |
| PATCH  | `/api/tasks/:taskId`             | Update task             |
| DELETE | `/api/tasks/:taskId`             | Delete task             |
| PATCH  | `/api/tasks/:taskId/assign`      | Assign task             |
| PATCH  | `/api/tasks/:taskId/complete`    | Mark task completed     |
| POST   | `/api/tasks/:taskId/attachments` | Upload task attachments |

Supported query params for `GET /api/tasks`:

- `status`: `open | in_progress | completed`
- `priority`: `low | medium | high`
- `teamId`: MongoDB ObjectId
- `assignedTo`: `me` or user ObjectId
- `search`: search in `title` and `description`
- `sortBy`: `createdAt | updatedAt | dueDate | priority | status | title`
- `sortOrder`: `asc | desc`
- `page`: page number (default `1`)
- `limit`: items per page (default `20`, max `100`)

### Comments

| Method | Endpoint                      | Description                               |
| ------ | ----------------------------- | ----------------------------------------- |
| GET    | `/api/tasks/:taskId/comments` | List task comments                        |
| POST   | `/api/tasks/:taskId/comments` | Add comment (optionally with attachments) |

## File Uploads

- Content type: `multipart/form-data`
- File field name: `attachments`
- Max files per request: `5`
- Max file size: `10MB`
- Served path format: `/uploads/<filename>`

## Sample Request

```bash
curl -X POST http://localhost:4000/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "teamId": "65f0a5f9d9f9f9f9f9f9f9f9",
    "title": "Draft sprint plan",
    "description": "Prepare backlog and estimates",
    "dueDate": "2026-03-10T18:00:00.000Z",
    "priority": "high"
  }'
```

## Error Format

```json
{
  "message": "Validation failed",
  "details": [
    {
      "type": "field",
      "value": "",
      "msg": "Title is required",
      "path": "title",
      "location": "body"
    }
  ]
}
```

## Notes

- Optional extensions (real-time notifications, AI-assisted task generation) are intentionally out of scope in this version.
- Uploaded files are stored locally under `uploads/`.

## Repository

Public GitHub repository:  
`https://github.com/goelmansi01-stack/taskmaster.git`
