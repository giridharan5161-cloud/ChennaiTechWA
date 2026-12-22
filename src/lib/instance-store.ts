import fs from 'node:fs'
import path from 'node:path'
import { DEMO_INSTANCE_IDS, mockInstances } from '@/lib/mock-data'
import type { Instance } from '@/types'

const STORE_DIR = path.join(process.cwd(), '.wa-sessions')
const INSTANCES_FILE = path.join(STORE_DIR, 'instances.json')

const globalForStore = globalThis as typeof globalThis & {
  __chennaiTechWaDiskLoaded?: boolean
}

export function loadInstancesFromDisk(): void {
  if (globalForStore.__chennaiTechWaDiskLoaded) return
  globalForStore.__chennaiTechWaDiskLoaded = true

  try {
    if (!fs.existsSync(INSTANCES_FILE)) return
    const raw = fs.readFileSync(INSTANCES_FILE, 'utf8')
    const saved = JSON.parse(raw)
    if (!Array.isArray(saved)) return

    for (const item of saved as Instance[]) {
      if (!item?.id || !item?.id_instance || !item?.token) continue
      if (DEMO_INSTANCE_IDS.has(item.id)) continue
      const existingIdx = mockInstances.findIndex((i) => i.id === item.id)
      if (existingIdx === -1) {
        mockInstances.unshift(item)
      } else {
        mockInstances[existingIdx] = { ...mockInstances[existingIdx], ...item }
      }
    }
  } catch {
    // ignore corrupt/unreadable snapshot
  }
}

export function saveInstancesToDisk(): void {
  try {
    fs.mkdirSync(STORE_DIR, { recursive: true })
    fs.writeFileSync(INSTANCES_FILE, JSON.stringify(mockInstances, null, 2), 'utf8')
  } catch {
    // ignore write failures in read-only filesystems
  }
}

export function findInstanceByCredentials(idInstance: string, token: string): Instance | undefined {
  loadInstancesFromDisk()
  return mockInstances.find((inst) => inst.id_instance === idInstance && inst.token === token)
}
