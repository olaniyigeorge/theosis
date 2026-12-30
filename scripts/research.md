# PostgreSQL Scripture catalog

In apps/api, set DATABASE_URL in the environment or .env and run
`python -m app.scripts.import_catalog` using the API environment before
starting a fresh install. It creates the core tables if missing and inserts
seed rows transactionally. Stable IDs keep repeated imports from replacing
edited records or creating duplicate links. The importer is additive.
Correct already imported records in PostgreSQL through a separate migration.

The web server loads published profiles, stories, citations and relationships
from GET /catalog on BACKEND_URL (default http://127.0.0.1:8000).
Search text stays on the device. The web runtime never reads the seed files.

## Research

From the repository root, run `node scripts/research.mjs` with Node 24 and curl,
then `npm test --prefix apps/web` and the import command above. The JSON files in
apps/api/app/seed are reproducible import inputs and track research progress.
Each successful run reads one KJV chapter from Bible API and processes one batch.

GitHub Actions schedules the same sequence at minute 17 every two hours UTC
on the default branch. Configure the DATABASE_URL repository secret with
a PostgreSQL URL reachable from the runner, and allow the workflow to push
the seed checkpoint. Use a dedicated account with access to the catalog tables.
Database inserts precede the checkpoint so a failed push is safe to retry.
After all 53 batches the job rechecks the passages in rotation. To expand,
inspect the KJV wording and namesakes, add the normalized chapter fingerprint
and extraction rule, and test it before adding the batch to the plan.
The test fixture is public-domain KJV from https://bible-api.com/data/kjv/GEN/35.

## Backfill and verify

Use `node scripts/research.mjs --all` to fill all missing batches in one pass.
This fetches each required chapter once and replaces the local checkpoint only
after all missing batches pass validation. With a full checkpoint, omit
`--all` to recheck a rotating batch. Run `npm test --prefix apps/web` before
importing. A repeat import should report zero new rows on an unchanged database.

For a hosted import, set the repository Actions secret `DATABASE_URL` to a
PostgreSQL URL accessible from the runner. A local development URL cannot
reach a database on your laptop from GitHub. Run **Research biblical lineages**
manually on the default branch and inspect the import counts. Scheduled runs
can start later than their configured time. A missing secret fails the job
before any external lookups.

## Deployment checks

- Run the API tests from `apps/api` with `python -m pytest -q`. The integration
  test requires `TEST_CATALOG_DATABASE=1`, a disposable PostgreSQL database in
  `DATABASE_URL` and test Redis in `REDIS_URL`. It writes the seed twice,
  exercises the public catalog, checks a simulated outage and sends an Ask
  request with mocked providers. API CI provides these services.
- Set `BACKEND_URL` on the web app and configure `CRON_SECRET` for its scheduled
  probe. The API's `/health` checks process liveness. Render and the web
  `/api/ping` probe use `/ready`, which checks PostgreSQL and Redis and returns
  HTTP 503 on failure. Check `/catalog` separately after importing.
- Ask uses published, cited connections and ranks stories by text overlap
  and cosine similarity. Configure `EMBEDDING_PROVIDER` and the matching
  `OPENAI_API_KEY` or `GEMINI_API_KEY` to enable vector ranking. This sends
  the question and public story text to the selected provider. Only public
  story vectors are cached in Redis for 24 hours. Without embeddings, Ask
  uses graph and keyword matches. Answer generation still requires the LLM
  provider and a reachable Bible API. Verse validation checks passage identity
  and completeness. Review the interpretation separately.
