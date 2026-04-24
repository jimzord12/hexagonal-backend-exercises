# Tightly Coupled Express Todo Backend

This project is intentionally structured in the classic layered way:

`req -> routes -> middleware -> controller -> service -> repository`

It is **deliberately tightly coupled** so you can later refactor it into dependency inversion and hexagonal architecture.

## Stack

- Express.js
- TypeScript
- Drizzle ORM
- PostgreSQL
- Supabase Auth

## Domain

- Users
- Todo Lists
- Todos

## Why this is tightly coupled

Examples of coupling in this version:

- Controllers instantiate nothing but depend on module-level service singletons.
- Services directly instantiate repositories with `new`.
- Auth middleware directly depends on Supabase and Drizzle.
- Domain logic and infrastructure concerns are mixed.
- No ports/interfaces for repositories or auth providers.
- No dependency injection container or composition root.

That is useful for learning because the pain points become obvious before introducing inversion.

## Folder structure

```txt
src/
  config/
  db/
  middleware/
  routes/
  controllers/
  services/
  repositories/
  types/
  app.ts
  server.ts
```

## Main flows

### Auth

- `POST /auth/sign-up`

2. Fill Postgres values and set `USE_MOCK_AUTH=true` if you want to bypass Supabase locally
3. Only fill `SUPABASE_URL` and `SUPABASE_ANON_KEY` when `USE_MOCK_AUTH=false`
4. Install packages
5. Generate/push schema
6. Start the app

```bash
npm install
npm run db:generate
npm run db:push
npm run dev
```

## Local Postgres and DBHub

Use Docker Compose to run PostgreSQL 17 and DBHub locally:

```bash
docker compose up -d
```

Recommended local `.env` values for testing without Supabase:

```bash
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@localhost:5433/todo_app
USE_MOCK_AUTH=true
```

Then apply the schema and start the server:

```bash
npm run db:push
npm run dev
```

DBHub is exposed at `http://localhost:8081/mcp` and the workspace MCP configuration in `.vscode/mcp.json` points VS Code/Copilot at that endpoint.

- `POST /todo-lists`
- `GET /todo-lists`
- `GET /todo-lists/:id`
- `PATCH /todo-lists/:id`
- `DELETE /todo-lists/:id`

### Todos

- `POST /todo-lists/:todoListId/todos`
- `GET /todo-lists/:todoListId/todos`
- `GET /todo-lists/:todoListId/todos/:id`
- `PATCH /todo-lists/:todoListId/todos/:id`
- `DELETE /todo-lists/:todoListId/todos/:id`

## Setup

1. Copy `.env.example` to `.env`
2. Fill Supabase and Postgres values
3. Install packages
4. Generate/push schema
5. Start the app

```bash
npm install
npm run db:generate
npm run db:push
npm run dev
```

## Example schema notes

- `users` maps your app user to `supabase.auth.users` through `supabaseUserId`
- `todo_lists` belongs to one user
- `todos` belongs to one todo list
- todo status: `pending | in_progress | done`

## Good next step for learning

When you are ready, the next refactor should be:

1. Introduce `ports` interfaces for repositories and auth
2. Move service logic to application/use-case layer
3. Move Drizzle/Supabase to adapters
4. Stop instantiating dependencies inside classes
5. Build a composition root
6. Make Express only an inbound adapter

That transition is exactly where dependency inversion and hexagonal architecture start to click.

