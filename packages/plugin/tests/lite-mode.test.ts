import { describe, expect, it } from 'vitest'
import { resolveConfig } from '../src/config.js'
import {
  LITE_HISTORY_RECORDS,
  LITE_HISTORY_RECORDS_MAX,
  LITE_PROJECTION_BUDGET_BYTES,
  LITE_PROJECTION_MAX_BYTES,
  applyLiteMode,
  filterLiteProjections,
} from '../src/lite-mode.js'

const snapshot = (records: number, projections: Record<string, unknown> = {}) => ({
  streamId: 'stream',
  hasValue: true,
  value: { type: 'snapshot', records: Array.from({ length: records }, (_, index) => ({ seq: index })), projections },
})

describe('lite mode', () => {
  it('is on by default and can be turned off explicitly', () => {
    expect(resolveConfig({}).liteMode).toBe(true)
    expect(resolveConfig({ liteMode: false }).liteMode).toBe(false)
    expect(resolveConfig({ liteMode: true }).liteMode).toBe(true)
  })

  it('keeps only the newest history page and reports hasMore', () => {
    const shaped = applyLiteMode(snapshot(40)) as { value: { records: unknown[], hasMore: boolean } }
    expect(shaped.value.records).toHaveLength(LITE_HISTORY_RECORDS)
    expect(shaped.value.records.at(-1)).toEqual({ seq: 39 })
    expect(shaped.value.hasMore).toBe(true)
  })

  it('keeps the tool/call a kept tool/result answers', () => {
    const records: Array<Record<string, unknown>> = Array.from({ length: 45 }, (_, index) => ({ seq: index }))
    // The call sits before the plain window; its result is the newest record.
    records[5] = { seq: 5, type: 'event', event: { type: 'tool/call', seq: 5, time: 1, data: { callId: 'call-1', name: 'ui_render', turn: 'turn-1' } } }
    records[44] = {
      seq: 44,
      type: 'event',
      event: {
        type: 'tool/result',
        seq: 44,
        time: 2,
        data: { turn: 'turn-1', message: { source: { callId: 'call-1' }, content: [] } },
      },
    }
    const shaped = applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'snapshot', records, projections: {} } }) as {
      value: { records: Array<{ seq: number }>, hasMore: boolean }
    }
    const seqs = shaped.value.records.map(record => record.seq)
    expect(seqs).toContain(5)
    expect(seqs).toContain(44)
    expect(shaped.value.hasMore).toBe(true)
  })

  it('keeps turn/start for turns that survive the window', () => {
    const records: Array<Record<string, unknown>> = Array.from({ length: 45 }, (_, index) => ({ seq: index }))
    records[0] = { seq: 0, type: 'event', event: { type: 'turn/start', seq: 0, time: 0, data: { turn: 'turn-9' } } }
    records[44] = { seq: 44, type: 'event', event: { type: 'turn/end', seq: 44, time: 3, data: { turn: 'turn-9' } } }
    const shaped = applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'snapshot', records, projections: {} } }) as {
      value: { records: Array<{ seq: number }> }
    }
    expect(shaped.value.records.map(record => record.seq)).toContain(0)
  })

  it('caps structural expansion so the page stays bounded', () => {
    const records: Array<Record<string, unknown>> = Array.from({ length: 400 }, (_, index) => ({ seq: index }))
    for (let index = 0; index < 400; index += 2) {
      records[index] = { seq: index, type: 'event', event: { type: 'tool/call', seq: index, time: index, data: { callId: `call-${index}`, name: 'x' } } }
      records[index + 1] = {
        seq: index + 1,
        type: 'event',
        event: {
          type: 'tool/result',
          seq: index + 1,
          time: index,
          data: { message: { source: { callId: `call-${index}` }, content: [] } },
        },
      }
    }
    const shaped = applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'snapshot', records, projections: {} } }) as {
      value: { records: unknown[] }
    }
    expect(shaped.value.records.length).toBeLessThanOrEqual(LITE_HISTORY_RECORDS_MAX)
    expect(shaped.value.records.length).toBeGreaterThanOrEqual(LITE_HISTORY_RECORDS)
  })

  it('keeps plugin-owned intelligent-ui projections for remote rendering', () => {
    const catalog = { uis: Array.from({ length: 400 }, (_, index) => ({ id: `ui-${index}`, title: 'x'.repeat(48) })) }
    const projections = filterLiteProjections({
      'intelligent-ui.catalog-uis': catalog,
      contextLens: { requests: Array.from({ length: 500 }, () => 'y'.repeat(64)) },
    }) as Record<string, unknown>
    expect(projections['intelligent-ui.catalog-uis']).toEqual(catalog)
    expect(Object.keys(projections)).not.toContain('contextLens')
    const frame = { streamId: 's', hasValue: true, value: { type: 'projection', key: 'intelligent-ui.catalog-uis', seq: 7, value: catalog } }
    expect(applyLiteMode(frame)).toEqual(frame)
  })

  it('drops oversized projections but keeps the render-critical ones', () => {
    const projections = filterLiteProjections({
      title: { text: 'x'.repeat(LITE_PROJECTION_MAX_BYTES * 2) },
      contextLens: { requests: Array.from({ length: 500 }, () => 'y'.repeat(64)) },
      smallPanel: { ok: true },
    }) as Record<string, unknown>
    expect(Object.keys(projections).sort()).toEqual(['smallPanel', 'title'])
  })

  it('bounds the total projection payload even when every entry is small', () => {
    const projections = Object.fromEntries(Array.from({ length: 64 }, (_, index) => [`panel${index}`, 'z'.repeat(12 * 1024)]))
    const kept = filterLiteProjections(projections) as Record<string, unknown>
    const total = Buffer.byteLength(JSON.stringify(kept))
    expect(Object.keys(kept).length).toBeLessThan(64)
    expect(total).toBeLessThanOrEqual(LITE_PROJECTION_BUDGET_BYTES)
  })

  it('filters the baseline projection values, not the enclosing block', () => {
    const heavy = 'x'.repeat(20 * 1024)
    const frame = {
      streamId: 's',
      hasValue: true,
      value: {
        type: 'baseline',
        value: {
          projections: {
            'session-1': {
              asOfSeq: 42,
              values: {
                permissions: { currentValue: 'read-only', rules: heavy },
                userQuestions: [{ id: 'q1', prompt: heavy.slice(0, 100) }],
                contextLens: { requests: [heavy, heavy] },
              },
            },
          },
        },
      },
    }
    const shaped = applyLiteMode(frame) as {
      value: { value: { projections: Record<string, { asOfSeq: number, values: Record<string, unknown> }> } }
    }
    const block = shaped.value.value.projections['session-1']!
    expect(block.asOfSeq).toBe(42)
    expect(Object.keys(block.values).sort()).toEqual(['permissions', 'userQuestions'])
  })

  it('never drops a live projection that carries user-facing state', () => {
    const big = 'x'.repeat(64 * 1024)
    for (const key of ['permissions', 'userQuestions', 'inbox', 'turnState', 'status']) {
      const frame = { streamId: 's', hasValue: true, value: { type: 'projection', key, seq: 3, value: { payload: big } } }
      expect(applyLiteMode(frame)).toBeDefined()
    }
    // Cosmetic/plugin projections are still dropped when oversized.
    expect(applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'projection', key: 'contextLens', seq: 3, value: { payload: big } } })).toBeUndefined()
  })

  it('skips a projection frame that would only carry dropped data', () => {
    expect(applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'projection', value: 'q'.repeat(LITE_PROJECTION_MAX_BYTES * 2) } })).toBeUndefined()
    expect(applyLiteMode({ streamId: 's', hasValue: true, value: { type: 'projection', value: { ok: true } } })).toBeDefined()
  })
})
