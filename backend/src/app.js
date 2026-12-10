import cors from 'cors'
import express from 'express'
import { aiRouter } from './routes/ai.js'
import { authRouter } from './routes/auth.js'
import { documentsRouter } from './routes/documents.js'
import { entriesRouter } from './routes/entries.js'
import { eventsRouter } from './routes/events.js'
import { linksRouter } from './routes/links.js'
import { statsRouter } from './routes/stats.js'
import { tasksRouter } from './routes/tasks.js'

// The Express app is defined here without app.listen(),
// so the tests can import it and call the API with Supertest.
export const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api', linksRouter)
app.use('/api', tasksRouter)
app.use('/api', eventsRouter)
app.use('/api', entriesRouter)
app.use('/api', documentsRouter)
app.use('/api', statsRouter)
app.use('/api', aiRouter)
