// A branch-scoped commit SHA opts one Vercel Preview build into database setup.
const requestedCommit = process.env.COMP_PREVIEW_INIT_COMMIT;
if (process.env.VERCEL_ENV === 'preview' && requestedCommit && requestedCommit === process.env.VERCEL_GIT_COMMIT_SHA) {
  initialize().catch((error) => {
    console.error('Preview database initialization failed.', error.code || 'Check the database connection and migration history.');
    process.exitCode = 1;
  });
}

async function initialize() {
  const { execFileSync } = require('node:child_process');
  const { resolve } = require('node:path');
  const { Client } = require('pg');
  const url = new URL(process.env.DATABASE_URL_UNPOOLED);
  if (!url.hostname.endsWith('.neon.tech') || url.hostname !== process.env.PGHOST_UNPOOLED) {
    throw new Error('Expected the direct connection from the Neon integration.');
  }
  url.searchParams.set('sslmode', 'verify-full');

  const client = new Client({ connectionString: url.href });
  await client.connect();
  let empty;
  try {
    const tables = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    empty = tables.rowCount === 0;
  } finally {
    await client.end();
  }

  const options = {
    cwd: resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: url.href },
    stdio: 'inherit',
  };
  if (empty) execFileSync('bunx', ['prisma', 'migrate', 'deploy'], options);
  // An already-initialized database must have the complete repository history.
  execFileSync('bunx', ['prisma', 'migrate', 'status'], options);
}
