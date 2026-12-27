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
