import { Pool } from 'pg'

const globalForPg = globalThis as typeof globalThis & {
  __chennaiTechWaPgPool?: Pool
  __chennaiTechWaSchemaPromise?: Promise<void>
}

export function isDatabaseEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim())
}

export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL?.trim()
  if (!connectionString) return null

  if (!globalForPg.__chennaiTechWaPgPool) {
    const isLocal =
      connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
    const disableSsl = connectionString.includes('sslmode=disable')
    globalForPg.__chennaiTechWaPgPool = new Pool({
      connectionString,
      ssl: !isLocal && !disableSsl ? { rejectUnauthorized: false } : undefined,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
    })
  }

  return globalForPg.__chennaiTechWaPgPool
}

export async function ensureDatabaseSchema(): Promise<boolean> {
  const pool = getPool()
  if (!pool) return false

  if (!globalForPg.__chennaiTechWaSchemaPromise) {
    globalForPg.__chennaiTechWaSchemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ctwa_users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS ctwa_instances (
          id TEXT PRIMARY KEY,
          id_instance TEXT NOT NULL,
          token TEXT NOT NULL,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS ctwa_chats (
          id TEXT PRIMARY KEY,
          instance_id TEXT NOT NULL,
          jid TEXT NOT NULL,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_ctwa_chats_instance ON ctwa_chats (instance_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS ctwa_messages (
          id TEXT PRIMARY KEY,
          instance_id TEXT NOT NULL,
          chat_id TEXT NOT NULL,
          timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          data JSONB NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_ctwa_messages_chat ON ctwa_messages (instance_id, chat_id, timestamp DESC);

        CREATE TABLE IF NOT EXISTS ctwa_groups (
          id TEXT PRIMARY KEY,
          instance_id TEXT NOT NULL,
          jid TEXT NOT NULL,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_ctwa_groups_instance ON ctwa_groups (instance_id);

        CREATE TABLE IF NOT EXISTS ctwa_baileys_auth (
          instance_id TEXT NOT NULL,
          key_id TEXT NOT NULL,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (instance_id, key_id)
        );

        CREATE TABLE IF NOT EXISTS ctwa_webhooks (
          id TEXT PRIMARY KEY,
          instance_id TEXT NOT NULL,
          received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          data JSONB NOT NULL
        );
      `)
    })().catch((err) => {
      globalForPg.__chennaiTechWaSchemaPromise = undefined
      throw err
    })
  }

  await globalForPg.__chennaiTechWaSchemaPromise
  return true
}
