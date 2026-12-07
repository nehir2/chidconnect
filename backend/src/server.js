import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Local settings such as AI_API_KEY live in backend/.env (gitignored, FR-M8-08).
// Variables already set in the environment win, so CI and Playwright can force AI_MODE=mock.
const envFile = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

// Imported after the .env file is loaded, so every module sees its settings.
const { app } = await import('./app.js')

const PORT = process.env.PORT || 4000

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`)
  console.log(`AI mode: ${process.env.AI_MODE === 'mock' ? 'mock' : `gemini (${process.env.AI_API_KEY ? 'key set' : 'no AI_API_KEY yet'})`}`)
})
