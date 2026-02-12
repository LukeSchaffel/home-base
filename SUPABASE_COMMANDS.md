# Supabase CLI – Common Commands

Quick reference for the Supabase commands you’ll use most.

---

## Project setup

| Command | What it does |
|--------|----------------|
| `supabase login` | Log in to Supabase (opens browser). |
| `supabase link --project-ref <ref>` | Link this repo to a remote project. Get `<ref>` from the dashboard URL or **Project Settings → General**. |
| `supabase init` | Create `supabase/` in the current directory (already done if you have this folder). |

---

## Local development

| Command | What it does |
|--------|----------------|
| `supabase start` | Start local Supabase (Postgres, Auth, Studio, etc.). |
| `supabase stop` | Stop local Supabase. |
| `supabase status` | Show local URLs (API, Studio, DB, etc.). |

---

## Database (migrations)

| Command | What it does |
|--------|----------------|
| `supabase db push` | Apply **pending** migrations to the **remote** database (does not wipe data). |
| `supabase db push --local` | Apply **pending** migrations to the **local** database. Keeps existing data; only runs migrations that haven’t been applied yet. |
| `supabase db pull` | Dump the **remote** schema into a new migration file (capture current state). |
| `supabase db diff` | Generate a **new migration** from the difference between your current DB schema and the state defined by existing migrations. Use after changing the DB in Studio or via SQL so those changes become a migration file. |
| `supabase db diff -f <name>` | Same as above, but write the migration to a file named `<name>`. |
| `supabase db reset` | **Local only.** Wipe the local DB and re-run all migrations from scratch (all local data is lost). |
| `supabase migration new <name>` | Create a new empty migration file in `supabase/migrations/`. |

---

## Generate TypeScript types

| Command | What it does |
|--------|----------------|
| `supabase gen types typescript --local > src/types/database.ts` | Generate TypeScript types from your **local** database and write them to a file. |
| `supabase gen types typescript --project-id <ref> > src/types/database.ts` | Generate types from the **remote** project (use when local isn’t running or you want to match production). |

Requires the DB to be reachable (local stack running for `--local`, or linked project for `--project-id`). Run after schema changes. Output goes to `src/types/database.ts`; app code uses derived types from `@/types/logs` (ApiLog, ApiLogSummary, ApiLogInsert).

---

## Edge Functions

| Command | What it does |
|--------|----------------|
| `supabase functions serve [name]` | Run function(s) **locally** (e.g. `http://localhost:54321/functions/v1/<name>`). |
| `supabase functions serve capture-log --no-verify-jwt` | Serve `capture-log` locally and skip JWT verification. |
| `supabase functions deploy [name]` | Deploy function(s) to the **remote** project. |
| `supabase functions deploy capture-log --no-verify-jwt` | Deploy and disable JWT verification for that function. |

---

## Typical workflows

**First time / new machine**

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

**Change DB schema (remote)**

1. Edit or add files in `supabase/migrations/`.
2. Push to remote:
   ```bash
   supabase db push
   ```

**Work on a function locally**

```bash
supabase functions serve capture-log --no-verify-jwt
# Call http://localhost:54321/functions/v1/capture-log to test
```

**Ship function to production**

```bash
supabase functions deploy capture-log --no-verify-jwt
```

**Apply new migrations to local without losing data**

```bash
# With local Supabase running (supabase start):
supabase db push --local
```

**Reset local DB and re-apply all migrations** (wipes local data)

```bash
supabase db reset
```

**Capture DB changes you made in Studio as a migration**

```bash
# With local Supabase running and after editing schema in Studio or running SQL:
supabase db diff -f describe_your_change
# Then review the new file in supabase/migrations/ and run supabase db push if needed
```

**Regenerate TypeScript types after schema changes**

```bash
# From local DB (supabase start must be running):
supabase gen types typescript --local > src/types/database.ts

# From remote project:
supabase gen types typescript --project-id YOUR_PROJECT_REF > src/types/database.ts
```

---

## Where to find your project ref

- **Dashboard:** Project Settings → General → **Reference ID**
- **Or:** `supabase/.temp/project-ref` (after linking)
