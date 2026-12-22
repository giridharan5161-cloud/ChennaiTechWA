import { ensureDatabaseSchema, getPool, isDatabaseEnabled } from '@/lib/db'
import { loadInstancesFromDisk, saveInstancesToDisk } from '@/lib/instance-store'
import {
  DEMO_INSTANCE_IDS,
  mockChats,
  mockGroups,
  mockInstances,
  mockMessages,
  mockUsers,
  mockWebhookQueue,
} from '@/lib/mock-data'
import type { Chat, Group, Instance, Message, User, WebhookQueueItem } from '@/types'

type StoredUser = User & { password: string }

const globalForHydrate = globalThis as typeof globalThis & {
  __chennaiTechWaHydratePromise?: Promise<void>
}

function mergeById<T extends { id: string }>(target: T[], incoming: T[]) {
  for (const item of incoming) {
    if (!item?.id) continue
    const idx = target.findIndex((existing) => existing.id === item.id)
    if (idx === -1) {
      target.push(item)
    } else {
      target[idx] = { ...target[idx], ...item }
    }
  }
}

export async function ensureStoreHydrated(): Promise<void> {
  loadInstancesFromDisk()

  if (!isDatabaseEnabled()) return

  if (!globalForHydrate.__chennaiTechWaHydratePromise) {
    globalForHydrate.__chennaiTechWaHydratePromise = (async () => {
      await ensureDatabaseSchema()
      const pool = getPool()
      if (!pool) return

      // Safely remove only the 3 old sample/demo instances; real instances (inst-<timestamp>) stay untouched
      const demoIds = Array.from(DEMO_INSTANCE_IDS)
      await Promise.all([
        pool.query('DELETE FROM ctwa_messages WHERE instance_id = ANY($1::text[])', [demoIds]),
        pool.query('DELETE FROM ctwa_chats WHERE instance_id = ANY($1::text[])', [demoIds]),
        pool.query('DELETE FROM ctwa_groups WHERE instance_id = ANY($1::text[])', [demoIds]),
        pool.query('DELETE FROM ctwa_webhooks WHERE instance_id = ANY($1::text[])', [demoIds]),
        pool.query('DELETE FROM ctwa_instances WHERE id = ANY($1::text[])', [demoIds]),
      ])

      const [usersRes, instancesRes, chatsRes, msgsRes, groupsRes, webhooksRes] = await Promise.all([
        pool.query<{ data: StoredUser }>('SELECT data FROM ctwa_users'),
        pool.query<{ data: Instance }>('SELECT data FROM ctwa_instances ORDER BY updated_at DESC'),
        pool.query<{ data: Chat }>('SELECT data FROM ctwa_chats ORDER BY updated_at DESC LIMIT 500'),
        pool.query<{ data: Message }>('SELECT data FROM ctwa_messages ORDER BY timestamp DESC LIMIT 1000'),
        pool.query<{ data: Group }>('SELECT data FROM ctwa_groups ORDER BY updated_at DESC LIMIT 500'),
        pool.query<{ data: WebhookQueueItem }>('SELECT data FROM ctwa_webhooks ORDER BY received_at DESC LIMIT 200'),
      ])

      const dbUsers = usersRes.rows.map((r) => r.data)
      if (dbUsers.length === 0) {
        for (const u of mockUsers) {
          await persistUser(u)
        }
      } else {
        // Preserve DB passwords/edits while keeping primary admin env fallback if DB password empty
        const mergedUsers = dbUsers.map((u) => {
          if (u.is_primary_admin && !u.password && process.env.ADMIN_PASSWORD) {
            return { ...u, password: process.env.ADMIN_PASSWORD }
          }
          return u
        })
        mergeById(mockUsers, mergedUsers)
      }

      const dbInstances = instancesRes.rows
        .map((r) => r.data)
        .filter((inst) => inst?.id && !DEMO_INSTANCE_IDS.has(inst.id))
      mockInstances.splice(0, mockInstances.length, ...dbInstances)

      mergeById(mockChats, chatsRes.rows.map((r) => r.data))
      // messages come DESC from query; reverse so ascending timeline order stays intact
      mergeById(mockMessages, msgsRes.rows.map((r) => r.data).reverse())
      mergeById(mockGroups, groupsRes.rows.map((r) => r.data))
      mergeById(mockWebhookQueue, webhooksRes.rows.map((r) => r.data))
    })().catch((err) => {
      globalForHydrate.__chennaiTechWaHydratePromise = undefined
      console.error('Database hydration error:', err)
    })
  }

  await globalForHydrate.__chennaiTechWaHydratePromise
}

export async function persistUser(user: StoredUser): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query(
      `INSERT INTO ctwa_users (id, email, data, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, data = EXCLUDED.data, updated_at = NOW()`,
      [user.id, user.email.toLowerCase(), JSON.stringify(user)]
    )
  } catch {
    // non-fatal fallback
  }
}

export async function deleteUserFromDb(userId: string): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query('DELETE FROM ctwa_users WHERE id = $1', [userId])
  } catch {
    // ignore
  }
}

export async function persistInstance(instance: Instance): Promise<void> {
  saveInstancesToDisk()
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query(
      `INSERT INTO ctwa_instances (id, id_instance, token, data, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET id_instance = EXCLUDED.id_instance, token = EXCLUDED.token, data = EXCLUDED.data, updated_at = NOW()`,
      [instance.id, instance.id_instance, instance.token, JSON.stringify(instance)]
    )
  } catch {
    // ignore
  }
}

export async function deleteInstanceFromDb(instanceId: string): Promise<void> {
  saveInstancesToDisk()
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await Promise.all([
      pool.query('DELETE FROM ctwa_messages WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_chats WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_groups WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_webhooks WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_baileys_auth WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_instances WHERE id = $1', [instanceId]),
    ])
  } catch {
    // ignore
  }
}

export async function clearInstanceRuntimeDataFromDb(instanceId: string): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await Promise.all([
      pool.query('DELETE FROM ctwa_messages WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_chats WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_groups WHERE instance_id = $1', [instanceId]),
      pool.query('DELETE FROM ctwa_webhooks WHERE instance_id = $1', [instanceId]),
    ])
  } catch {
    // ignore
  }
}

export async function pruneStaleGroupsInDb(
  instanceId: string,
  activeGroupJids: string[]
): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    if (activeGroupJids.length === 0) {
      await Promise.all([
        pool.query('DELETE FROM ctwa_groups WHERE instance_id = $1', [instanceId]),
        pool.query("DELETE FROM ctwa_chats WHERE instance_id = $1 AND jid LIKE '%@g.us'", [instanceId]),
      ])
    } else {
      await Promise.all([
        pool.query(
          'DELETE FROM ctwa_groups WHERE instance_id = $1 AND NOT (jid = ANY($2::text[]))',
          [instanceId, activeGroupJids]
        ),
        pool.query(
          "DELETE FROM ctwa_chats WHERE instance_id = $1 AND jid LIKE '%@g.us' AND NOT (jid = ANY($2::text[]))",
          [instanceId, activeGroupJids]
        ),
      ])
    }
  } catch {
    // ignore
  }
}

export async function persistChat(chat: Chat): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    const key = `${chat.instance_id}::${chat.id}`
    await pool.query(
      `INSERT INTO ctwa_chats (id, instance_id, jid, data, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, $5::timestamptz)
       ON CONFLICT (id) DO UPDATE SET jid = EXCLUDED.jid, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
      [key, chat.instance_id, chat.jid, JSON.stringify(chat), chat.updated_at || new Date().toISOString()]
    )
  } catch {
    // ignore
  }
}

export async function persistMessage(message: Message): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query(
      `INSERT INTO ctwa_messages (id, instance_id, chat_id, timestamp, data)
       VALUES ($1, $2, $3, $4::timestamptz, $5::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [
        message.id,
        message.instance_id,
        message.chat_id,
        message.timestamp || new Date().toISOString(),
        JSON.stringify(message),
      ]
    )
  } catch {
    // ignore
  }
}

export async function persistGroup(group: Group): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    const key = `${group.instance_id}::${group.id}`
    await pool.query(
      `INSERT INTO ctwa_groups (id, instance_id, jid, data, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [key, group.instance_id, group.jid, JSON.stringify(group)]
    )
  } catch {
    // ignore
  }
}

export async function persistWebhookItem(item: WebhookQueueItem): Promise<void> {
  const pool = getPool()
  if (!pool) return
  try {
    await ensureDatabaseSchema()
    await pool.query(
      `INSERT INTO ctwa_webhooks (id, instance_id, received_at, data)
       VALUES ($1, $2, $3::timestamptz, $4::jsonb)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [item.id, item.instance_id, item.received_at || new Date().toISOString(), JSON.stringify(item)]
    )
  } catch {
    // ignore
  }
}
