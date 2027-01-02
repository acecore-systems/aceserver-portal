import { decodePixels, encodePixels, validateSkin } from './skin-maker.ts'
import type { Model } from './skin-maker.ts'
import { STORE_ID } from './skin-store.ts'

export const DRAFT_KEY = 'asv-skin-maker-draft-v1'
export const DRAFT_MAX_AGE = 30 * 24 * 60 * 60 * 1000
// Server tickets last 24 hours; leave time to finish publishing.
export const TICKET_MAX_AGE = 23 * 60 * 60 * 1000

export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type SkinDraft = {
  model: Model
  pixels: Uint8Array
  uploaded: boolean
  manuallyEdited: boolean
  storeTicket?: string
  remix?: { sourceId: string; name: string; published: boolean }
}

// Only the listed fields are ever written; storage errors never escape.
export function skinDrafts(
  storage: DraftStorage | undefined,
  now: () => number = Date.now,
) {
  // A ticket keeps the time it was first seen, so saving never extends it.
  const ticketTimes = new Map<string, number>()
  let last: string | undefined
  const serialize = ({ storeTicket, remix, ...draft }: SkinDraft) => {
    if (storeTicket && !ticketTimes.has(storeTicket))
      ticketTimes.set(storeTicket, now())
    return JSON.stringify({
      model: draft.model,
      pixels: encodePixels(draft.pixels),
      uploaded: draft.uploaded,
      manuallyEdited: draft.manuallyEdited,
      ...(storeTicket
        ? { storeTicket, ticketAt: ticketTimes.get(storeTicket) }
        : {}),
      ...(remix
        ? {
            remix: {
              sourceId: remix.sourceId,
              name: remix.name,
              published: remix.published,
            },
          }
        : {}),
    })
  }
  const clear = () => {
    last = undefined
    try {
      storage?.removeItem(DRAFT_KEY)
    } catch {
      // Nothing else can be done when storage is unavailable.
    }
  }
  return {
    clear,
    // Compares with this tab's last write, so an idle tab never overwrites.
    save(draft: SkinDraft): 'saved' | 'unchanged' | 'failed' {
      const content = serialize(draft)
      if (content === last) return 'unchanged'
      try {
        storage!.setItem(
          DRAFT_KEY,
          JSON.stringify({
            version: 1,
            savedAt: now(),
            ...JSON.parse(content),
          }),
        )
      } catch {
        last = undefined
        return 'failed'
      }
      last = content
      return 'saved'
    },
    load(): SkinDraft | undefined {
      let text: string | null | undefined
      try {
        text = storage?.getItem(DRAFT_KEY)
      } catch {
        return
      }
      if (typeof text !== 'string') return
      try {
        const data = JSON.parse(text)
        const time = now()
        if (
          data.version !== 1 ||
          !Number.isFinite(data.savedAt) ||
          time - data.savedAt > DRAFT_MAX_AGE ||
          !['classic', 'slim'].includes(data.model) ||
          typeof data.pixels !== 'string' ||
          typeof data.uploaded !== 'boolean' ||
          typeof data.manuallyEdited !== 'boolean'
        )
          throw new Error('draft')
        const pixels = decodePixels(data.pixels, 64, 64)
        validateSkin(pixels, data.model)
        const draft: SkinDraft = {
          model: data.model,
          pixels,
          uploaded: data.uploaded,
          manuallyEdited: data.manuallyEdited,
        }
        if (data.storeTicket !== undefined) {
          if (
            typeof data.storeTicket !== 'string' ||
            !data.storeTicket.length ||
            data.storeTicket.length > 2048 ||
            !Number.isFinite(data.ticketAt)
          )
            throw new Error('draft')
          const age = time - data.ticketAt
          if (age >= 0 && age <= TICKET_MAX_AGE) {
            draft.storeTicket = data.storeTicket
            ticketTimes.set(data.storeTicket, data.ticketAt)
          }
        }
        if (data.remix !== undefined) {
          const { sourceId, name, published } = data.remix
          if (
            typeof sourceId !== 'string' ||
            !STORE_ID.test(sourceId) ||
            typeof name !== 'string' ||
            !name.length ||
            name.length > 40 ||
            /[\p{Cc}\p{Cf}]/u.test(name) ||
            typeof published !== 'boolean'
          )
            throw new Error('draft')
          draft.remix = { sourceId, name, published }
        }
        last = serialize(draft)
        return draft
      } catch {
        clear()
      }
    },
  }
}
