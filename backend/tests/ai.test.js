import { AiError, buildPrompt, generateWeeklySummary } from '../src/ai.js'

const records = [
  { type: 'event', id: 4, date: '2026-12-07', title: 'Speech therapy', details: '10:00–11:00' },
  { type: 'task', id: 1, date: '2026-12-08', title: 'Read for 20 minutes', details: 'Language, done' },
]

// Every test starts in the mock mode from tests/setup.js; tests that switch to Gemini
// get the environment, fetch and console.error restored afterwards.
const ENV_KEYS = ['AI_MODE', 'AI_API_KEY', 'GEMINI_MODEL']
const realFetch = globalThis.fetch
const realConsoleError = console.error
let savedEnv

beforeEach(() => {
  savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]))
})

afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
  globalThis.fetch = realFetch
  console.error = realConsoleError
})

function useGemini(key = 'test-key') {
  process.env.AI_MODE = 'gemini'
  if (key) process.env.AI_API_KEY = key
  else delete process.env.AI_API_KEY
}

// Replaces fetch with a fake Gemini API; returns the list of calls it received.
function fakeGemini(answer) {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) })
    if (answer instanceof Error) throw answer
    return answer
  }
  return calls
}

const geminiText = (text) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
})
const geminiHttpError = (status) => ({ ok: false, status, text: async () => 'quota exceeded' })

describe('mock mode (FR-M8-04, FR-M8-06)', () => {
  test('labels the summary "AI-generated" and never calls a provider', async () => {
    const calls = fakeGemini(new Error('must not be called'))
    const res = await generateWeeklySummary({ role: 'parent', records })

    expect(res.label).toBe('AI-generated')
    expect(res.text).toContain('Mock summary for the parent')
    expect(calls).toHaveLength(0)
  })

  test('returns every source record so the UI can link to it', async () => {
    const res = await generateWeeklySummary({ role: 'parent', records })
    expect(res.sources).toEqual([
      { type: 'event', id: 4, date: '2026-12-07', title: 'Speech therapy' },
      { type: 'task', id: 1, date: '2026-12-08', title: 'Read for 20 minutes' },
    ])
  })

  test('counts the events, tasks and specialist observations it got (M5 entries included)', async () => {
    const observation = { type: 'entry', id: 9, date: '2026-12-09', title: 'Used two-word phrases', details: 'observation by Spec' }
    const res = await generateWeeklySummary({ role: 'specialist', records: [...records, observation] })

    expect(res.text).toContain('1 event(s), 1 task(s) and 1 specialist observation(s)')
    expect(res.sources).toContainEqual({ type: 'entry', id: 9, date: '2026-12-09', title: 'Used two-word phrases' })
  })

  test('a week without records is answered without any model, even in Gemini mode', async () => {
    useGemini()
    const calls = fakeGemini(new Error('must not be called'))
    const res = await generateWeeklySummary({ role: 'specialist', records: [] })

    expect(res.sources).toEqual([])
    expect(res.text).toContain('nothing to summarize')
    expect(calls).toHaveLength(0)
  })
})

describe('buildPrompt (FR-M8-02, FR-M8-05)', () => {
  test('the parent and the specialist get a different prompt for the same records', () => {
    const parent = buildPrompt('parent', records)
    const specialist = buildPrompt('specialist', records)
    expect(parent.system).not.toEqual(specialist.system)
    expect(parent.user).toEqual(specialist.user)
  })

  test('every prompt forbids diagnosis, decisions and treatment and asks for a suggestion', () => {
    for (const role of ['parent', 'specialist']) {
      const { system } = buildPrompt(role, records)
      expect(system).toMatch(/do not diagnose/i)
      expect(system).toMatch(/do not make decisions/i)
      expect(system).toMatch(/do not suggest any treatment/i)
      expect(system).toMatch(/suggestion/i)
    }
  })

  test('the records are listed with their ids, so the model can cite them', () => {
    const { user } = buildPrompt('parent', records)
    expect(user).toContain('[event#4] 2026-12-07: Speech therapy')
    expect(user).toContain('[task#1] 2026-12-08: Read for 20 minutes')
  })
})

describe('Gemini provider (C-2, FR-M8-07, FR-M8-08)', () => {
  test('sends the role prompt to generateContent with the key in a header and returns the text', async () => {
    useGemini('secret-key')
    const calls = fakeGemini(geminiText('A calm week with one session [event#4].'))
    const res = await generateWeeklySummary({ role: 'specialist', records })

    expect(res).toMatchObject({ label: 'AI-generated', text: 'A calm week with one session [event#4].' })
    expect(res.sources).toHaveLength(2)

    const [call] = calls
    expect(call.url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    )
    expect(call.headers['x-goog-api-key']).toBe('secret-key')
    expect(call.url).not.toContain('secret-key')
    expect(call.body.systemInstruction.parts[0].text).toBe(buildPrompt('specialist', records).system)
    expect(call.body.contents[0]).toEqual({ role: 'user', parts: [{ text: buildPrompt('specialist', records).user }] })
  })

  test('GEMINI_MODEL picks another model', async () => {
    useGemini()
    process.env.GEMINI_MODEL = 'gemini-3.8-flash'
    const calls = fakeGemini(geminiText('ok'))
    await generateWeeklySummary({ role: 'parent', records })
    expect(calls[0].url).toContain('/models/gemini-3.8-flash:generateContent')
  })

  test('without AI_API_KEY it fails with a 503 AiError and makes no request', async () => {
    useGemini(null)
    const calls = fakeGemini(new Error('must not be called'))

    const error = await generateWeeklySummary({ role: 'parent', records }).catch((e) => e)
    expect(error).toBeInstanceOf(AiError)
    expect(error.status).toBe(503)
    expect(calls).toHaveLength(0)
  })

  test.each([
    ['an HTTP error', geminiHttpError(429)],
    ['a network error', new Error('ECONNRESET')],
    ['an empty answer', geminiText('')],
  ])('%s from Gemini becomes a 502 AiError, not a crash', async (_, answer) => {
    useGemini()
    console.error = () => {} // the module logs the provider error; keep the test output clean
    fakeGemini(answer)

    const error = await generateWeeklySummary({ role: 'parent', records }).catch((e) => e)
    expect(error).toBeInstanceOf(AiError)
    expect(error.status).toBe(502)
  })
})
