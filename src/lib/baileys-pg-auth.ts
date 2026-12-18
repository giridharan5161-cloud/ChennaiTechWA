import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type AuthenticationState,
  type SignalDataSet,
  type SignalDataTypeMap,
} from '@whiskeysockets/baileys'
import { ensureDatabaseSchema, getPool } from '@/lib/db'

export async function hasPostgresAuthCreds(instanceId: string): Promise<boolean> {
  const pool = getPool()
  if (!pool) return false
  try {
    await ensureDatabaseSchema()
    const res = await pool.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM ctwa_baileys_auth WHERE instance_id = $1 AND key_id = 'creds') AS exists`,
      [instanceId]
    )
    return Boolean(res.rows[0]?.exists)
  } catch {
    return false
  }
}

export async function clearPostgresAuthState(instanceId: string): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query('DELETE FROM ctwa_baileys_auth WHERE instance_id = $1', [instanceId])
  } catch {
    // ignore
  }
}

export async function usePostgresAuthState(
  instanceId: string
): Promise<{ state: AuthenticationState; saveCreds: () => Promise<void> }> {
  await ensureDatabaseSchema()
  const pool = getPool()
  if (!pool) {
    throw new Error('PostgreSQL pool unavailable')
  }

  const readKey = async (keyId: string): Promise<unknown | null> => {
    const res = await pool.query<{ value: string }>(
      'SELECT value FROM ctwa_baileys_auth WHERE instance_id = $1 AND key_id = $2',
      [instanceId, keyId]
    )
    const raw = res.rows[0]?.value
    if (!raw) return null
    return JSON.parse(raw, BufferJSON.reviver)
  }

  const writeKey = async (keyId: string, data: unknown): Promise<void> => {
    const serialized = JSON.stringify(data, BufferJSON.replacer)
    await pool.query(
      `INSERT INTO ctwa_baileys_auth (instance_id, key_id, value, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (instance_id, key_id) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [instanceId, keyId, serialized]
    )
  }

  const removeKey = async (keyId: string): Promise<void> => {
    await pool.query(
      'DELETE FROM ctwa_baileys_auth WHERE instance_id = $1 AND key_id = $2',
      [instanceId, keyId]
    )
  }

  const creds = ((await readKey('creds')) as AuthenticationCreds | null) || initAuthCreds()

  return {
    state: {
      creds,
      keys: {
        get: async <T extends keyof SignalDataTypeMap>(type: T, ids: string[]) => {
          const data: { [id: string]: SignalDataTypeMap[T] } = {}
          if (ids.length === 0) return data

          const keyIds = ids.map((id) => `${type}-${id}`)
          const res = await pool.query<{ key_id: string; value: string }>(
            'SELECT key_id, value FROM ctwa_baileys_auth WHERE instance_id = $1 AND key_id = ANY($2::text[])',
            [instanceId, keyIds]
          )
          const rowMap = new Map<string, string>()
          for (const row of res.rows) {
            rowMap.set(row.key_id, row.value)
          }

          for (const id of ids) {
            const raw = rowMap.get(`${type}-${id}`)
            if (!raw) continue
            let parsed = JSON.parse(raw, BufferJSON.reviver)
            if (type === 'app-state-sync-key' && parsed) {
              parsed = proto.Message.AppStateSyncKeyData.fromObject(parsed)
            }
            data[id] = parsed as SignalDataTypeMap[T]
          }
          return data
        },
        set: async (data: SignalDataSet) => {
          const tasks: Promise<void>[] = []
          for (const category of Object.keys(data) as Array<keyof SignalDataTypeMap>) {
            const entries = data[category]
            if (!entries) continue
            for (const id of Object.keys(entries)) {
              const value = entries[id]
              const keyId = `${category}-${id}`
              if (value) {
                tasks.push(writeKey(keyId, value))
              } else {
                tasks.push(removeKey(keyId))
              }
            }
          }
          await Promise.all(tasks)
        },
      },
    },
    saveCreds: () => writeKey('creds', creds),
  }
}
