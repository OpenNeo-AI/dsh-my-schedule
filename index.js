/**
 * DeepSeek Harness "My Schedule" — Host half.
 *
 * One durable calendar backs the sidebar page and the `my_schedule` tool. The
 * page uses an authenticated Fetch route, the agent calls the tool, and both
 * reach the same store methods, so an event added during a conversation is the
 * event the calendar shows. The store is a single JSON document under
 * `$DSH_HOME/my-schedule/schedule.json` and is replaced atomically on change.
 */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

/** Loader identity; the panel route is guarded separately. */
export const name = 'my-schedule'
export const inject = ['tools']

/** Authenticated Fetch route the browser panel reads and writes. */
const STATE_PATH = '/api/dsh-my-schedule/state'

const STORE_VERSION = 1
const MAX_TITLE_LENGTH = 200
const MAX_LOCATION_LENGTH = 200
const MAX_NOTES_LENGTH = 4000
const MAX_BODY_CHARS = 128 * 1024
const CATEGORIES = ['work', 'meeting', 'personal', 'reminder']
const SOURCES = ['manual', 'chat']
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/u

/** A rejected calendar operation with a stable code the route maps to HTTP 400. */
class ScheduleActionError extends Error {
  /**
   * @param {string} code - stable machine-readable reason.
   * @param {string} message - human-readable reason shown to the panel or the model.
   */
  constructor(code, message) {
    super(message)
    this.name = 'ScheduleActionError'
    this.code = code
  }
}

/**
 * Resolve the Harness home the same way `resolveDshHome` does, without importing it.
 * @returns {string} absolute home directory.
 */
function resolveDshHome() {
  const configured = process.env.DSH_HOME
  if (typeof configured === 'string' && configured.trim() !== '') return resolve(configured.trim())
  return join(homedir(), '.dsh')
}

/** @returns {string} absolute path of the calendar document. */
function storeFile() {
  return join(resolveDshHome(), 'my-schedule', 'schedule.json')
}

/**
 * Whether a string is a real calendar date in `YYYY-MM-DD` form.
 * @param {unknown} value - candidate date.
 * @returns {boolean} true for an existing Gregorian date.
 */
function isDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
}

/**
 * Validate and trim a required date.
 * @param {unknown} value - supplied date.
 * @returns {string} canonical date.
 */
function requireDate(value) {
  if (typeof value !== 'string' || !isDateString(value.trim())) {
    throw new ScheduleActionError('my-schedule/invalid-date', 'date must be a real date in YYYY-MM-DD form')
  }
  return value.trim()
}

/**
 * Validate an optional date filter.
 * @param {unknown} value - supplied date.
 * @param {string} field - field name for the failure message.
 * @returns {string | undefined} canonical date.
 */
function optionalDate(value, field) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string' || !isDateString(value.trim())) {
    throw new ScheduleActionError('my-schedule/invalid-date', `${field} must be a real date in YYYY-MM-DD form`)
  }
  return value.trim()
}

/**
 * Turn `HH:mm` into minutes after midnight.
 * @param {string} value - valid time.
 * @returns {number} minutes after midnight.
 */
function minutesOf(value) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Turn minutes after midnight into `HH:mm`.
 * @param {number} value - minutes after midnight.
 * @returns {string} zero-padded time.
 */
function timeOf(value) {
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Validate an optional time; `null`/`''` mean an all-day event.
 * @param {unknown} value - supplied time.
 * @returns {string | null | undefined} canonical time, null, or undefined when absent.
 */
function optionalTime(value) {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (typeof value !== 'string' || !TIME_PATTERN.test(value.trim())) {
    throw new ScheduleActionError('my-schedule/invalid-time', 'time must use 24-hour HH:mm form')
  }
  return value.trim()
}

/**
 * Validate a required non-empty string field and cap its length.
 * @param {unknown} value - supplied value.
 * @param {string} field - field name for the failure message.
 * @param {number} maxLength - maximum accepted characters.
 * @returns {string} trimmed value.
 */
function requireText(value, field, maxLength) {
  if (typeof value !== 'string') {
    throw new ScheduleActionError('my-schedule/invalid-field', `${field} must be a string`)
  }
  const text = value.trim()
  if (text === '') throw new ScheduleActionError('my-schedule/invalid-field', `${field} must not be empty`)
  if (text.length > maxLength) {
    throw new ScheduleActionError('my-schedule/invalid-field', `${field} exceeds ${String(maxLength)} characters`)
  }
  return text
}

/**
 * Validate an optional text field and cap its length.
 * @param {unknown} value - supplied value.
 * @param {string} field - field name for the failure message.
 * @param {number} maxLength - maximum accepted characters.
 * @returns {string} trimmed value.
 */
function optionalText(value, field, maxLength) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') {
    throw new ScheduleActionError('my-schedule/invalid-field', `${field} must be a string`)
  }
  const text = value.trim()
  if (text.length > maxLength) {
    throw new ScheduleActionError('my-schedule/invalid-field', `${field} exceeds ${String(maxLength)} characters`)
  }
  return text
}

/**
 * Validate one category.
 * @param {unknown} value - supplied category.
 * @returns {string} category key.
 */
function optionalCategory(value) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string' || !CATEGORIES.includes(value)) {
    throw new ScheduleActionError('my-schedule/invalid-category', `category must be one of ${CATEGORIES.join(', ')}`)
  }
  return value
}

/**
 * Validate one source.
 * @param {unknown} value - supplied source.
 * @returns {string} source key.
 */
function optionalSource(value) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string' || !SOURCES.includes(value)) {
    throw new ScheduleActionError('my-schedule/invalid-source', `source must be one of ${SOURCES.join(', ')}`)
  }
  return value
}

/**
 * Check a start/end pair and fill the default one-hour end.
 * @param {string | null} startTime - start time, or null for all-day.
 * @param {string | null} endTime - end time, or null.
 * @returns {{ startTime: string | null, endTime: string | null }} normalized pair.
 */
function normalizeTimePair(startTime, endTime) {
  if (startTime === null) {
    if (endTime !== null && endTime !== undefined) {
      throw new ScheduleActionError('my-schedule/invalid-time', 'an end time requires a start time')
    }
    return { startTime: null, endTime: null }
  }
  if (endTime === null || endTime === undefined) {
    const startMinutes = minutesOf(startTime)
    const capped = Math.min(23 * 60 + 59, startMinutes + 60)
    if (capped <= startMinutes) {
      throw new ScheduleActionError('my-schedule/invalid-time', 'a start time at 23:59 needs an earlier start time')
    }
    return { startTime, endTime: timeOf(capped) }
  }
  if (minutesOf(endTime) <= minutesOf(startTime)) {
    throw new ScheduleActionError('my-schedule/invalid-time', 'end time must be later than start time')
  }
  return { startTime, endTime }
}

/**
 * Project one stored record onto its public shape.
 * @param {object} event - stored record.
 * @returns {object} public event.
 */
function publicEvent(event) {
  return {
    id: event.id,
    title: event.title,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    category: event.category,
    location: event.location,
    notes: event.notes,
    source: event.source,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  }
}

/**
 * Repair one stored record from disk; unusable records are dropped.
 * @param {unknown} value - parsed record.
 * @returns {object | null} normalized record, or null when unusable.
 */
function recordFromDisk(value) {
  if (typeof value !== 'object' || value === null) return null
  const record = /** @type {Record<string, unknown>} */ (value)
  if (typeof record.id !== 'string' || record.id === '') return null
  if (typeof record.title !== 'string' || record.title.trim() === '') return null
  if (!isDateString(record.date)) return null
  const startTime = typeof record.startTime === 'string' && TIME_PATTERN.test(record.startTime)
    ? record.startTime
    : null
  const endTime = startTime !== null && typeof record.endTime === 'string' && TIME_PATTERN.test(record.endTime)
    ? record.endTime
    : null
  if (startTime !== null && endTime !== null && minutesOf(endTime) <= minutesOf(startTime)) return null
  return {
    id: record.id,
    title: record.title.trim().slice(0, MAX_TITLE_LENGTH),
    date: record.date,
    startTime,
    endTime,
    category: CATEGORIES.includes(record.category) ? record.category : 'personal',
    location: typeof record.location === 'string' ? record.location.slice(0, MAX_LOCATION_LENGTH) : '',
    notes: typeof record.notes === 'string' ? record.notes.slice(0, MAX_NOTES_LENGTH) : '',
    source: SOURCES.includes(record.source) ? record.source : 'manual',
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : new Date().toISOString(),
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : new Date().toISOString(),
  }
}

/**
 * Sort events by date, all-day first, then start time.
 * @param {object} left - first event.
 * @param {object} right - second event.
 * @returns {number} ordering.
 */
function compareEvents(left, right) {
  if (left.date !== right.date) return left.date < right.date ? -1 : 1
  if (left.startTime === null && right.startTime !== null) return -1
  if (left.startTime !== null && right.startTime === null) return 1
  if (left.startTime !== right.startTime) return left.startTime < right.startTime ? -1 : 1
  return left.createdAt.localeCompare(right.createdAt)
}

/** Durable calendar backed by one JSON document. */
class ScheduleStore {
  /** @param {string} file - absolute path of the JSON document. */
  constructor(file) {
    this.file = file
    /** @type {object[]} */
    this.events = []
    /** @type {Promise<unknown>} */
    this.writes = Promise.resolve()
    /** @type {string | null} */
    this.updatedAt = null
  }

  /**
   * Read the document once at activation. A missing document is empty; malformed
   * content is moved aside so the panel still opens.
   * @returns {Promise<void>} resolution after the store is ready.
   */
  async load() {
    let text
    try {
      text = await readFile(this.file, 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') return
      console.warn(`my-schedule: cannot read ${this.file}: ${String(error)}`)
      return
    }
    try {
      const parsed = JSON.parse(text)
      const list = Array.isArray(parsed?.events) ? parsed.events : []
      this.events = list.map(recordFromDisk).filter(event => event !== null).sort(compareEvents)
      this.updatedAt = typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null
    } catch (error) {
      console.warn(`my-schedule: ${this.file} is not valid JSON, keeping it as a backup: ${String(error)}`)
      await this.backupCorrupt()
      this.events = []
      this.updatedAt = null
    }
  }

  /**
   * Move an unreadable document aside so the next write cannot destroy it.
   * @returns {Promise<void>} resolution after the attempt.
   */
  async backupCorrupt() {
    const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
    try {
      await rename(this.file, `${this.file}.corrupt-${stamp}`)
    } catch (error) {
      console.warn(`my-schedule: cannot move the corrupt store aside: ${String(error)}`)
    }
  }

  /**
   * Every event in display order.
   * @param {{ from?: string, to?: string, query?: string }} [filters] - optional range and text filter.
   * @returns {object[]} detached events.
   */
  list(filters = {}) {
    const from = optionalDate(filters.from, 'from')
    const to = optionalDate(filters.to, 'to')
    const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : ''
    return this.events
      .filter((event) => {
        if (from !== undefined && event.date < from) return false
        if (to !== undefined && event.date > to) return false
        if (query === '') return true
        return event.title.toLowerCase().includes(query)
          || event.location.toLowerCase().includes(query)
          || event.notes.toLowerCase().includes(query)
      })
      .sort(compareEvents)
      .map(publicEvent)
  }

  /**
   * Whole panel state: events plus their count and last update.
   * @returns {{ count: number, events: object[], updatedAt: string | null }} state payload.
   */
  snapshot() {
    const events = this.list()
    return { count: events.length, events, updatedAt: this.updatedAt }
  }

  /**
   * Find one stored event.
   * @param {unknown} id - event id.
   * @returns {object} the stored record.
   */
  require(id) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ScheduleActionError('my-schedule/invalid-id', 'event id is required')
    }
    const wanted = id.trim()
    const event = this.events.find(candidate => candidate.id === wanted)
    if (event === undefined) {
      throw new ScheduleActionError('my-schedule/unknown-id', `no schedule event with id ${wanted}`)
    }
    return event
  }

  /**
   * Store one new event.
   * @param {object} input - event body.
   * @param {string} [defaultSource] - source used when the input omits one.
   * @returns {Promise<object>} the new public event.
   */
  async create(input, defaultSource = 'manual') {
    const now = new Date().toISOString()
    const title = requireText(input?.title, 'title', MAX_TITLE_LENGTH)
    const date = requireDate(input?.date)
    const startInput = optionalTime(input?.startTime)
    const endInput = optionalTime(input?.endTime)
    const times = normalizeTimePair(startInput ?? null, endInput)
    const event = {
      id: randomUUID(),
      title,
      date,
      startTime: times.startTime,
      endTime: times.endTime,
      category: optionalCategory(input?.category) ?? 'personal',
      location: optionalText(input?.location, 'location', MAX_LOCATION_LENGTH),
      notes: optionalText(input?.notes, 'notes', MAX_NOTES_LENGTH),
      source: optionalSource(input?.source) ?? defaultSource,
      createdAt: now,
      updatedAt: now,
    }
    await this.commit([...this.events, event])
    return publicEvent(event)
  }

  /**
   * Update one event. An absent field keeps its stored value; sending both
   * startTime and endTime as null/empty converts the event to all-day.
   * @param {unknown} id - event id.
   * @param {object} patch - supplied fields.
   * @returns {Promise<object>} the updated public event.
   */
  async update(id, patch) {
    const current = this.require(id)
    const title = patch?.title === undefined
      ? current.title
      : requireText(patch.title, 'title', MAX_TITLE_LENGTH)
    const date = patch?.date === undefined ? current.date : requireDate(patch.date)
    const startInput = optionalTime(patch?.startTime)
    const endInput = optionalTime(patch?.endTime)
    const nextStart = startInput === undefined ? current.startTime : startInput
    let nextEnd = endInput === undefined ? current.endTime : endInput
    if (nextStart === null) nextEnd = null
    const times = normalizeTimePair(nextStart, nextEnd)
    const next = {
      ...current,
      title,
      date,
      startTime: times.startTime,
      endTime: times.endTime,
      category: patch?.category === undefined ? current.category : (optionalCategory(patch.category) ?? 'personal'),
      location: patch?.location === undefined
        ? current.location
        : optionalText(patch.location, 'location', MAX_LOCATION_LENGTH),
      notes: patch?.notes === undefined
        ? current.notes
        : optionalText(patch.notes, 'notes', MAX_NOTES_LENGTH),
      updatedAt: new Date().toISOString(),
    }
    await this.commit(this.events.map(candidate => (candidate.id === current.id ? next : candidate)))
    return publicEvent(next)
  }

  /**
   * Delete one event.
   * @param {unknown} id - event id.
   * @returns {Promise<string>} the removed id.
   */
  async remove(id) {
    const event = this.require(id)
    await this.commit(this.events.filter(candidate => candidate.id !== event.id))
    return event.id
  }

  /**
   * Serialize one event array and replace the document atomically, one write at a time.
   * @param {object[]} events - events to publish.
   * @returns {Promise<void>} resolution after the new document is published.
   */
  persist(events) {
    const updatedAt = new Date().toISOString()
    const document = JSON.stringify({
      version: STORE_VERSION,
      updatedAt,
      events,
    }, null, 2)
    const write = async () => {
      await mkdir(dirname(this.file), { recursive: true })
      const temporary = `${this.file}.${String(process.pid)}.tmp`
      await writeFile(temporary, `${document}\n`, 'utf8')
      await rename(temporary, this.file)
      this.updatedAt = updatedAt
    }
    const next = this.writes.then(write, write)
    this.writes = next.catch(() => {})
    return next
  }

  /**
   * Publish a new event array: write first, then adopt it in memory.
   * @param {object[]} events - next events.
   * @returns {Promise<void>} resolution after the events are durable.
   */
  async commit(events) {
    await this.persist(events)
    this.events = [...events].sort(compareEvents)
  }
}

/**
 * Apply one panel action to the store.
 * @param {ScheduleStore} store - calendar store.
 * @param {unknown} payload - decoded request body with an `action` discriminator.
 * @returns {Promise<object>} state payload with the action outcome.
 */
async function applyPanelAction(store, payload) {
  const body = typeof payload === 'object' && payload !== null ? payload : {}
  const action = typeof body.action === 'string' ? body.action : ''
  const event = typeof body.event === 'object' && body.event !== null ? body.event : {}
  switch (action) {
    case 'create':
      return { event: await store.create(event, 'manual'), ...store.snapshot() }
    case 'update':
      return {
        event: await store.update(body.id ?? event.id, event),
        ...store.snapshot(),
      }
    case 'delete': {
      const removedId = await store.remove(body.id)
      return { removedId, ...store.snapshot() }
    }
    default:
      throw new ScheduleActionError('my-schedule/unknown-action', `unknown action "${action}"`)
  }
}

/**
 * Build one JSON response.
 * @param {number} status - HTTP status.
 * @param {unknown} value - JSON-serializable body.
 * @returns {Response} the response.
 */
function jsonResponse(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/**
 * Serve one authenticated panel request.
 * @param {ScheduleStore} store - calendar store.
 * @param {Request} request - request admitted by Connection.
 * @returns {Promise<Response>} the JSON response.
 */
async function handleStateRequest(store, request) {
  if (request.method === 'GET') {
    return jsonResponse(200, { ok: true, ...store.snapshot() })
  }
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'GET, POST' } })
  }
  let payload
  try {
    const text = await request.text()
    if (text.length > MAX_BODY_CHARS) {
      return jsonResponse(413, {
        ok: false,
        error: { code: 'my-schedule/body-too-large', message: 'request body is too large' },
      })
    }
    payload = JSON.parse(text)
  } catch {
    return jsonResponse(400, {
      ok: false,
      error: { code: 'my-schedule/bad-request', message: 'request body must be JSON' },
    })
  }
  try {
    return jsonResponse(200, { ok: true, ...await applyPanelAction(store, payload) })
  } catch (error) {
    const known = error instanceof ScheduleActionError
    return jsonResponse(known ? 400 : 500, {
      ok: false,
      error: {
        code: known ? error.code : 'my-schedule/internal',
        message: error instanceof Error ? error.message : String(error),
      },
    })
  }
}

/** Canonical JSON Schema of one public schedule event, shared by tool outputs. */
const EVENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'title', 'date', 'startTime', 'endTime', 'category', 'location', 'notes', 'source', 'createdAt', 'updatedAt'],
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    date: { type: 'string' },
    startTime: { oneOf: [{ type: 'string' }, { type: 'null' }] },
    endTime: { oneOf: [{ type: 'string' }, { type: 'null' }] },
    category: { type: 'string', enum: CATEGORIES },
    location: { type: 'string' },
    notes: { type: 'string' },
    source: { type: 'string', enum: SOURCES },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' },
  },
}

/**
 * One model-facing content block for a tool result.
 * @param {string} text - result summary.
 * @returns {object[]} content blocks.
 */
function textContent(text) {
  return [{ type: 'text', text }]
}

/**
 * Human-readable time span for tool results.
 * @param {object} event - public event.
 * @returns {string} time span.
 */
function renderTime(event) {
  if (event.startTime === null) return 'all day'
  return event.endTime === null ? event.startTime : `${event.startTime}-${event.endTime}`
}

/**
 * Register the calendar store, the panel route, and the `my_schedule` tool.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
 * @returns {Promise<void>} resolution when the plugin is ready.
 */
export async function apply(ctx) {
  const store = new ScheduleStore(storeFile())
  await store.load()

  ctx.tools.register({
    name: 'my_schedule',
    description:
      'Manage the user\'s personal calendar, which appears as the "My Schedule" (我的日程) page in the left sidebar. '
      + 'Use action=list to read the calendar, and action=create to record any concrete appointment, meeting, '
      + 'deadline, trip, or reminder the user mentions in conversation. Store dates exactly as YYYY-MM-DD and '
      + 'times as 24-hour HH:mm in the user\'s local time; omit both times for an all-day event. Resolve relative '
      + 'dates ("tomorrow", "next Friday") from the current date before calling. Never invent a date the user did '
      + 'not supply or imply. Events created here are marked as coming from the conversation. Use action=update or '
      + 'delete only with an id returned by this tool.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'create', 'update', 'delete'],
          description: 'list reads events; create adds one; update changes fields of one; delete removes one.',
        },
        id: { type: 'string', description: 'Event id for update or delete, as returned by action=list.' },
        from: { type: 'string', description: 'For list: inclusive first date, YYYY-MM-DD.' },
        to: { type: 'string', description: 'For list: inclusive last date, YYYY-MM-DD.' },
        query: { type: 'string', description: 'For list: case-insensitive text matched against title, location, and notes.' },
        title: { type: 'string', description: 'Event title. Required for create.' },
        date: { type: 'string', description: 'Event date in YYYY-MM-DD. Required for create.' },
        startTime: { type: 'string', description: 'Start time in 24-hour HH:mm. Omit for an all-day event.' },
        endTime: { type: 'string', description: 'End time in 24-hour HH:mm. Defaults to one hour after the start.' },
        category: {
          type: 'string',
          enum: CATEGORIES,
          description: 'work, meeting, personal, or reminder. Defaults to personal.',
        },
        location: { type: 'string', description: 'Optional place or link.' },
        notes: { type: 'string', description: 'Optional details.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['ok', 'action', 'count', 'events'],
        properties: {
          ok: { type: 'boolean' },
          action: { type: 'string' },
          count: { type: 'integer' },
          events: { type: 'array', items: EVENT_SCHEMA },
          event: EVENT_SCHEMA,
          removedId: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.action === 'delete') {
          return textContent(`Deleted schedule event ${value.removedId ?? ''}. The calendar now has ${String(value.count)} events.`)
        }
        if (value.action === 'list') {
          if (value.count === 0) return textContent('The personal calendar has no matching events.')
          const lines = value.events.slice(0, 60).map((event) => {
            const place = event.location === '' ? '' : ` @ ${event.location}`
            return `- ${event.date} ${renderTime(event)} — ${event.title}${place} (id: ${event.id})`
          })
          const suffix = value.count > 60 ? `\n(Showing 60 of ${String(value.count)} matching events.)` : ''
          return textContent(`${String(value.count)} event(s) on the personal calendar:\n${lines.join('\n')}${suffix}`)
        }
        const event = value.event
        return textContent(`Saved "${event?.title ?? ''}" on ${event?.date ?? ''} (${event === undefined ? '' : renderTime(event)}). Calendar now has ${String(value.count)} events.`)
      },
    },
    async execute(args, exec) {
      exec.signal?.throwIfAborted()
      const action = args?.action
      if (action === 'list') {
        const events = store.list({ from: args?.from, to: args?.to, query: args?.query })
        return { ok: true, action, count: events.length, events }
      }
      if (action === 'create') {
        const event = await store.create(args ?? {}, 'chat')
        return { ok: true, action, count: store.snapshot().count, events: [event], event }
      }
      if (action === 'update') {
        const event = await store.update(args?.id, {
          title: args?.title,
          date: args?.date,
          startTime: args?.startTime,
          endTime: args?.endTime,
          category: args?.category,
          location: args?.location,
          notes: args?.notes,
        })
        return { ok: true, action, count: store.snapshot().count, events: [event], event }
      }
      if (action === 'delete') {
        const removedId = await store.remove(args?.id)
        return { ok: true, action, count: store.snapshot().count, events: [], removedId }
      }
      throw new ScheduleActionError('my-schedule/unknown-action', `unsupported action "${String(action)}"`)
    },
  })

  ctx.inject(['connection'], (connectionCtx) => {
    connectionCtx.effect(
      () => connectionCtx.connection.fetch.register({
        path: STATE_PATH,
        methods: ['GET', 'POST'],
        requestBody: 'buffered',
        fetch: request => handleStateRequest(store, request),
      }),
      'my-schedule: panel state route',
    )
  })
}
