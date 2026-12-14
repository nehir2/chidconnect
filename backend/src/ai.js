// FR-M8-06: every AI call in the app goes through this module — nothing else
// talks to an AI provider. The provider is the Google Gemini API (SRS C-2).
//
//   AI_MODE=mock    canned summary, no network, no key (tests and CI always use this)
//   AI_MODE=gemini  real call; needs AI_API_KEY (backend/.env only, never Git — FR-M8-08)
//   GEMINI_MODEL    optional model override

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const TIMEOUT_MS = 15_000

export const AI_LABEL = 'AI-generated'

// FR-M8-05: part of every prompt, whichever role it is written for.
const SAFETY_INSTRUCTION = [
  'Use only the records given to you; do not invent facts.',
  'Do not diagnose any condition, do not make decisions for the family or the specialist,',
  'and do not suggest any treatment or therapy.',
  'Write the summary as a suggestion for a human to review, not as a conclusion.',
  'When you mention a record, cite it with its id in square brackets, e.g. [task#3].',
].join(' ')

// FR-M8-02: a separate prompt for the parent and for the specialist.
const ROLE_INSTRUCTIONS = {
  parent:
    "You write a short weekly summary of a child's week for the child's parent. " +
    'Use plain, warm language without professional jargon, in at most two short paragraphs. ' +
    'Say what happened this week, what was completed and what is still open.',
  specialist:
    'You write a short weekly summary of a child\'s week for a specialist (teacher, psychologist, ' +
    'doctor, special education teacher or coach) who works with the child. ' +
    'Be concise and factual, group the points by development area, and use at most six bullet points. ' +
    'State observations only; leave every interpretation to the specialist.',
}

export class AiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function buildPrompt(role, records) {
  const lines = records.map((r) => `- [${r.type}#${r.id}] ${r.date}: ${r.title}${r.details ? ` — ${r.details}` : ''}`)
  return {
    system: `${ROLE_INSTRUCTIONS[role] ?? ROLE_INSTRUCTIONS.parent}\n\n${SAFETY_INSTRUCTION}`,
    user: `Records of this week:\n${lines.join('\n')}`,
  }
}

function mockSummary(role, records) {
  const count = (type) => records.filter((r) => r.type === type).length
  return (
    `[Mock summary for the ${role}] This week has ${count('event')} event(s), ${count('task')} task(s) ` +
    `and ${count('entry')} specialist observation(s). ` +
    'This text comes from the mock AI mode, not from a real model.'
  )
}

async function callGemini({ system, user }) {
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL
  const res = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
    method: 'POST',
    // The key goes in a header, not the URL, so it never ends up in a logged URL.
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.AI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Gemini answered HTTP ${res.status} ${detail.slice(0, 300)}`)
  }
  const data = await res.json()
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim()
  if (!text) throw new Error('Gemini returned no text')
  return text
}

// FR-M8-03: `records` must already be limited to what the requesting user may see.
// Returns { label, text, sources }; sources are what the UI links to (FR-M8-04).
export async function generateWeeklySummary({ role, records }) {
  const sources = records.map(({ type, id, date, title }) => ({ type, id, date, title }))
  const result = (text) => ({ label: AI_LABEL, text, sources })

  // Nothing to summarize: answer without calling a model, so it cannot invent anything.
  if (records.length === 0) return result('Nothing was recorded for this week, so there is nothing to summarize.')

  if (process.env.AI_MODE === 'mock') return result(mockSummary(role, records))

  // FR-M8-07: no key or a failing provider becomes an AiError, never a crash.
  if (!process.env.AI_API_KEY) {
    throw new AiError(503, 'The AI summary is not set up on this server yet (no AI_API_KEY).')
  }
  try {
    return result(await callGemini(buildPrompt(role, records)))
  } catch (err) {
    console.error(`[ai] Gemini request failed: ${err.message}`)
    throw new AiError(502, 'The AI summary is not available right now. Please try again later.')
  }
}
