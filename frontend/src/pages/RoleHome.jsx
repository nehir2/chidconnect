import { useState } from 'react'
import AiSummaryCard from './AiSummaryCard.jsx'
import AssignedTasks from './AssignedTasks.jsx'
import AssignTaskForm from './AssignTaskForm.jsx'
import DocumentList from './DocumentList.jsx'
import DocumentUpload from './DocumentUpload.jsx'
import EntryForm from './EntryForm.jsx'
import EntryList from './EntryList.jsx'
import LinkedSpecialists from './LinkedSpecialists.jsx'
import TaskList from './TaskList.jsx'
import WeeklySchedule from './WeeklySchedule.jsx'
import { useMyChildren } from './useMyChildren.js'
import WeeklyStatsCard from './WeeklyStatsCard.jsx'

// Each role gets its own home screen (FR-M1-07).
// M2 adds linked specialists (parent) and linked children (specialist).
// M3 adds the weekly schedule; M4 adds task assignment, the child's own task list, and the assigner's status list.
// M7 adds the weekly statistics card (parent and specialist only, never the child).
// M8 adds the AI weekly summary card, again for the parent and specialist only.
// M5 adds the specialist observations: written by a linked specialist, read-only for the parent, never shown to the child.
// M6 adds the documents: uploaded and downloaded by the parent and linked specialists, never shown to the child.
// One child's task list plus the form to assign them a new task.
// onAssigned tells the home screen, so the statistics card and "Tasks I've assigned" refresh too.
function ChildTasks({ child, token, onAssigned }) {
  const [refreshKey, setRefreshKey] = useState(0)
  return (
    <div className="panel">
      <h3>Tasks for {child.name}</h3>
      <TaskList key={refreshKey} childId={child.id} token={token} />
      <AssignTaskForm
        childId={child.id}
        token={token}
        onAssigned={() => {
          setRefreshKey((k) => k + 1)
          onAssigned?.()
        }}
      />
    </div>
  )
}

// One child's weekly schedule; the parent and linked specialists can add events (M3).
function ChildSchedule({ child, user, token }) {
  return (
    <div className="panel">
      <h3>Weekly schedule for {child.name}</h3>
      <WeeklySchedule childId={child.id} token={token} userId={user.id} canEdit />
    </div>
  )
}
// One child's specialist observations (M5). A linked specialist adds and edits their
// own entries; the parent only reads (FR-M5-01, FR-M5-04).
function ChildEntries({ child, user, token, canAdd }) {
  const [refreshKey, setRefreshKey] = useState(0)
  return (
    <div className="panel">
      <h3>Specialist observations for {child.name}</h3>
      <EntryList
        key={refreshKey}
        childId={child.id}
        token={token}
        userId={user.id}
        canEdit={canAdd}
      />
      {canAdd && (
        <EntryForm childId={child.id} token={token} onAdded={() => setRefreshKey((k) => k + 1)} />
      )}
    </div>
  )
}

// One child's documents (M6). A parent and a linked specialist both upload and
// download; the child never sees them (FR-M6-01, FR-M6-03, FR-M6-05).
function ChildDocuments({ child, token }) {
  const [refreshKey, setRefreshKey] = useState(0)
  return (
    <div className="panel">
      <h3>Documents for {child.name}</h3>
      <DocumentList key={refreshKey} childId={child.id} token={token} />
      <DocumentUpload
        childId={child.id}
        token={token}
        onUploaded={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  )
}

export function ParentHome({ user, token }) {
  const { children, loading, error } = useMyChildren(token)
  const [tasksVersion, setTasksVersion] = useState(0)
  const tasksChanged = () => setTasksVersion((v) => v + 1)
  return (
    <section data-testid="parent-home">
      <p className="subtitle">Parent dashboard</p>
      <p>Welcome, {user.name}.</p>

      {loading && <p>Loading…</p>}
      {error && <p className="error">{error}</p>}
      {children.map((child) => (
        <WeeklyStatsCard key={child.id} child={child} token={token} refreshKey={tasksVersion} />
      ))}
      {children.map((child) => (
        <AiSummaryCard key={child.id} child={child} token={token} />
      ))}
      {children.map((child) => (
        <LinkedSpecialists key={child.id} child={child} token={token} />
      ))}

      <h2 className="section-title">Weekly schedule</h2>
      {children.map((child) => (
        <ChildSchedule key={child.id} child={child} user={user} token={token} />
      ))}

      <h2 className="section-title">Tasks</h2>
      {children.map((child) => (
        <ChildTasks key={child.id} child={child} token={token} onAssigned={tasksChanged} />
      ))}
      <h2 className="section-title">Specialist observations</h2>
      {children.map((child) => (
        <ChildEntries key={child.id} child={child} user={user} token={token} />
      ))}
      <h2 className="section-title">Documents</h2>
      {children.map((child) => (
        <ChildDocuments key={child.id} child={child} token={token} />
      ))}
      <h2 className="section-title">Tasks I've assigned</h2>
      <AssignedTasks key={tasksVersion} token={token} />
    </section>
  )
}

export function SpecialistHome({ user, token }) {
  const { children, loading, error } = useMyChildren(token)
  const [tasksVersion, setTasksVersion] = useState(0)
  const tasksChanged = () => setTasksVersion((v) => v + 1)
  return (
    <section data-testid="specialist-home">
      <p className="subtitle">Specialist home</p>
      <p>Welcome, {user.name}.</p>

      <h2 className="section-title">My children</h2>
      {loading && <p>Loading…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && children.length === 0 && (
        <p>You are not linked to any child yet. A parent can link you with your email.</p>
      )}
      {children.length > 0 && (
        <ul className="plain-list" data-testid="my-children">
          {children.map((child) => (
            <li key={child.id} className="list-row panel">
              <strong>{child.name}</strong>
              <span className="muted">{child.type}</span>
            </li>
          ))}
        </ul>
      )}
      {children.map((child) => (
        <WeeklyStatsCard key={child.id} child={child} token={token} refreshKey={tasksVersion} />
      ))}
      {children.map((child) => (
        <AiSummaryCard key={child.id} child={child} token={token} />
      ))}

      <h2 className="section-title">Weekly schedule</h2>
      {children.map((child) => (
        <ChildSchedule key={child.id} child={child} user={user} token={token} />
      ))}

      <h2 className="section-title">Tasks</h2>
      {children.map((child) => (
        <ChildTasks key={child.id} child={child} token={token} onAssigned={tasksChanged} />
      ))}
      <h2 className="section-title">Observations</h2>
      {children.map((child) => (
        <ChildEntries key={child.id} child={child} user={user} token={token} canAdd />
      ))}
      <h2 className="section-title">Documents</h2>
      {children.map((child) => (
        <ChildDocuments key={child.id} child={child} token={token} />
      ))}
      <h2 className="section-title">Tasks I've assigned</h2>
      <AssignedTasks key={tasksVersion} token={token} />
    </section>
  )
}

export function ChildHome({ user, token }) {
  return (
    <section data-testid="child-home">
      <p className="subtitle">My tasks</p>
      <p>Hi {user.name}! Here is what to do this week.</p>
      <h2 className="section-title">My week</h2>
      <WeeklySchedule childId={user.id} token={token} userId={user.id} />
      <h2 className="section-title">My tasks</h2>
      <TaskList childId={user.id} token={token} canComplete />
    </section>
  )
}

const HOMES = {
  parent: ParentHome,
  specialist: SpecialistHome,
  child: ChildHome,
}

export function RoleHome({ user, token }) {
  const Home = HOMES[user.role]
  if (!Home) return <p className="error">Unknown role: {user.role}</p>
  return <Home user={user} token={token} />
}
