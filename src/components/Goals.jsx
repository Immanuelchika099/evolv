import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Check, ChevronDown, ChevronLeft, Plus, Sparkles,
  Target, BriefcaseBusiness, Sprout, X, Pencil, Trash2, CheckCircle2
} from 'lucide-react'
import './Goals.css'

const PALETTE = [
  { key: 'orange', main: '#ff7a2f', light: '#ffb074', ink: '#c2410c' },
  { key: 'blue', main: '#3b82f6', light: '#8db8ff', ink: '#1d4ed8' },
  { key: 'green', main: '#22b573', light: '#7dddb0', ink: '#15803d' },
  { key: 'purple', main: '#8b5cf6', light: '#bba2ff', ink: '#6d28d9' },
  { key: 'pink', main: '#f0568c', light: '#ffa0c0', ink: '#be185d' },
  { key: 'teal', main: '#14b8c4', light: '#7be0e6', ink: '#0e7490' },
]

function Ring({ value, color, size = 54 }) {
  const radius = 23
  const circumference = 2 * Math.PI * radius
  return <span className="gl-ring" style={{ width: size, height: size, '--ring-color': color }}>
    <svg viewBox="0 0 54 54" aria-hidden="true">
      <circle className="gl-ring__track" cx="27" cy="27" r={radius} />
      <circle className="gl-ring__value" cx="27" cy="27" r={radius} style={{ strokeDasharray: circumference, strokeDashoffset: circumference * (1 - value / 100) }} />
    </svg>
    <b>{value}%</b>
  </span>
}

function NewGoalSheet({ initialGoal, defaultColor, onClose, onSubmit }) {
  const [kind, setKind] = useState(initialGoal?.goal_type || 'project')
  const [color, setColor] = useState(initialGoal?.color || defaultColor)
  const [title, setTitle] = useState(initialGoal?.title || '')
  const [why, setWhy] = useState(initialGoal?.description || '')
  const [nextAction, setNextAction] = useState(initialGoal?.next_action || '')
  const [dueDate, setDueDate] = useState(initialGoal?.due_date || '')
  const [busy, setBusy] = useState(false)
  const chosen = PALETTE.find(item => item.key === color) || PALETTE[0]

  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, busy])

  const submit = async event => {
    event.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    try {
      const result = await onSubmit({ kind, title: title.trim(), why: why.trim(), color, nextAction: nextAction.trim(), dueDate })
      if (result) onClose()
      else setBusy(false)
    } catch {
      setBusy(false)
    }
  }

  return createPortal(
    <div className="gl-sheet-root" role="dialog" aria-modal="true" aria-label={initialGoal ? 'Edit goal' : 'New goal'}>
      <button type="button" className="gl-scrim" onClick={busy ? undefined : onClose} aria-label="Close goal form" />
      <form className="gl-sheet" style={{ '--c': chosen.main, '--c-light': chosen.light, '--c-ink': chosen.ink }} onSubmit={submit}>
        <div className="gl-grab" />
        <div className="gl-sheet__head">
          <div>
            <span className="gl-kicker">{initialGoal ? 'REFINE YOUR DIRECTION' : 'A NEW BEGINNING'}</span>
            <h2>{initialGoal ? 'Shape your goal.' : 'Start something meaningful.'}</h2>
            <p>One clear direction is enough.</p>
          </div>
          <button type="button" className="gl-x" onClick={onClose} aria-label="Close"><X size={18}/></button>
        </div>

        <div className="gl-seg" data-kind={kind} role="group" aria-label="Goal type">
          <span className="gl-seg__thumb"/>
          <button type="button" aria-pressed={kind === 'project'} onClick={() => setKind('project')}><BriefcaseBusiness size={17}/>Project</button>
          <button type="button" aria-pressed={kind === 'habit'} onClick={() => setKind('habit')}><Sprout size={17}/>Habit</button>
        </div>

        <label className="gl-field">
          <span>{kind === 'habit' ? 'The habit' : 'What do you want to accomplish?'}</span>
          <input className="gl-input gl-input--title" value={title} onChange={event => setTitle(event.target.value)} placeholder={kind === 'habit' ? 'e.g. Read every morning' : 'e.g. Launch my portfolio'} maxLength={120} required/>
        </label>
        <label className="gl-field">
          <span>Why it matters <i>Optional</i></span>
          <textarea className="gl-input" value={why} onChange={event => setWhy(event.target.value)} placeholder="Give this goal a reason to exist." rows="2"/>
        </label>
        <label className="gl-field">
          <span>Your first small step <i>Optional</i></span>
          <input className="gl-input" value={nextAction} onChange={event => setNextAction(event.target.value)} placeholder="What could you do first?"/>
        </label>
        <label className="gl-field gl-date-field">
          <span>Target date <i>Optional</i></span>
          <input className="gl-input" type="date" value={dueDate} onChange={event => setDueDate(event.target.value)}/>
        </label>
        <div className="gl-field">
          <span>Choose a colour</span>
          <div className="gl-swatches" role="radiogroup" aria-label="Goal colour">
            {PALETTE.map(item => <button key={item.key} type="button" role="radio" aria-checked={color === item.key} aria-label={item.key} className={'gl-swatch' + (color === item.key ? ' is-on' : '')} style={{ '--c': item.main, '--c-light': item.light }} onClick={() => setColor(item.key)}>{color === item.key && <Check size={15}/>}</button>)}
          </div>
        </div>
        <button type="submit" className="gl-cta" disabled={!title.trim() || busy}><Sparkles size={17}/>{busy ? 'Saving your goal…' : initialGoal ? 'Save changes' : 'Create my goal'}</button>
      </form>
    </div>,
    document.body
  )
}

function GoalCard({ goal, index, open, onToggle, onToggleMilestone, onDeleteMilestone, onAddMilestone, onEdit, onDelete, onStatusChange, onBuildPlan, plan, planLoading, onApplyPlan, checkins, onCheckin }) {
  const palette = PALETTE.find(item => item.key === goal.color) || PALETTE[index % PALETTE.length]
  const vars = { '--c': palette.main, '--c-light': palette.light, '--c-ink': palette.ink, '--c-wash': palette.main + '1b', '--c-track': palette.main + '30' }
  const completed = goal.status === 'completed' || goal.progress >= 100
  const doneCount = goal.milestones.filter(item => item.done).length
  const [milestoneDraft, setMilestoneDraft] = useState('')
  const [checkinNote, setCheckinNote] = useState('')
  const today = new Date()
  const todayKey = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(today)
  const lastSeven = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(12, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const key = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
    return { date, key, done: checkins.some(item => item.checkin_date === key) }
  })
  const checkedToday = checkins.some(item => item.checkin_date === todayKey)
  const progress = goal.kind === 'habit' ? Math.round(lastSeven.filter(item => item.done).length / 7 * 100) : goal.progress

  return <li className={'gl-card' + (open ? ' is-open' : '')} style={vars}>
    <button type="button" className="gl-card__head" aria-expanded={open} onClick={onToggle}>
      <span className="gl-tile">{goal.kind === 'habit' ? <Sprout size={22}/> : <BriefcaseBusiness size={21}/>}</span>
      <span className="gl-card__text">
        <span className={'gl-status' + (completed ? ' is-done' : '')}>{completed ? 'Completed' : goal.kind === 'habit' ? 'Habit' : 'In progress'}</span>
        <span className="gl-card__title">{goal.title}</span>
        <span className="gl-card__meta">{goal.kind === 'habit' ? lastSeven.filter(item => item.done).length + ' of 7 days this week' : goal.milestones.length ? doneCount + ' of ' + goal.milestones.length + ' milestones' : goal.due_date ? 'Due ' + new Date(goal.due_date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Your next chapter'}</span>
      </span>
      <Ring value={progress} color={palette.main}/>
      <span className="gl-chev"><ChevronDown size={18}/></span>
    </button>

    {open && <div className="gl-panel">
      <div className="gl-panel__body">
        {goal.why && <p className="gl-why">{goal.why}</p>}
        <div className="gl-progress-track"><i style={{ width: progress + '%' }}/></div>
        {goal.next_action && <div className="gl-next"><span>NEXT STEP</span><strong>{goal.next_action}</strong></div>}

        {goal.kind === 'habit' && <div className="gl-habit">
          <div className="gl-detail-heading"><strong>This week</strong><span>{lastSeven.filter(item => item.done).length}/7</span></div>
          <div className="gl-week">{lastSeven.map(item => <span key={item.key} className={item.done ? 'is-done' : ''}><i>{item.date.toLocaleDateString(undefined, { weekday: 'narrow' })}</i><b>{item.date.getDate()}</b></span>)}</div>
          {checkedToday ? <span className="gl-checkin-done"><CheckCircle2 size={15}/>Done for today</span> : <form className="gl-checkin-form" onSubmit={event => { event.preventDefault(); onCheckin(checkinNote); setCheckinNote('') }}><input value={checkinNote} onChange={event => setCheckinNote(event.target.value)} placeholder="A quick note (optional)"/><button type="submit"><Check size={15}/>Check in</button></form>}
        </div>}

        <div className="gl-milestones">
          <div className="gl-detail-heading"><strong>{goal.kind === 'habit' ? 'Routine steps' : 'Milestones'}</strong><span>{doneCount}/{goal.milestones.length}</span></div>
          {goal.milestones.length ? <ul className="gl-ms">{goal.milestones.map(item => <li key={item.id} className="gl-ms__item"><button type="button" className={'gl-ms__row' + (item.done ? ' is-done' : '')} onClick={() => onToggleMilestone(item.raw)}><span className="gl-tick"><Check size={13}/></span><span className="gl-ms__label">{item.title}</span></button><button type="button" className="gl-ms__delete" onClick={() => onDeleteMilestone(item.raw)} aria-label={'Delete ' + item.title}><X size={14}/></button></li>)}</ul> : <p className="gl-no-milestones">No steps yet. Add one small milestone to get started.</p>}
          <form className="gl-add-milestone" onSubmit={event => { event.preventDefault(); if (milestoneDraft.trim()) { onAddMilestone(milestoneDraft); setMilestoneDraft('') } }}>
            <input value={milestoneDraft} onChange={event => setMilestoneDraft(event.target.value)} placeholder={goal.kind === 'habit' ? 'Add a routine step' : 'Add a milestone'} maxLength={180}/>
            <button type="submit" disabled={!milestoneDraft.trim()} aria-label="Add milestone"><Plus size={17}/></button>
          </form>
        </div>

        {goal.kind === 'habit' && !plan && <div className="gl-habit-coach">
          <div className="gl-habit-coach__copy">
            <span className="gl-habit-coach__icon"><Sparkles size={17}/></span>
            <div><strong>AI habit planner</strong><span>{planLoading ? 'Building a routine around your goal…' : 'Get a realistic routine and simple ways to stay consistent.'}</span></div>
          </div>
          <button type="button" onClick={onBuildPlan} disabled={planLoading}>{planLoading ? 'Planning…' : 'Build my plan'}</button>
        </div>}

        {plan && <div className="gl-ai-plan">
          <div className="gl-detail-heading"><strong><Sparkles size={15}/>{goal.kind === 'habit' ? 'Your habit plan' : 'Your roadmap'}</strong><span>{plan.milestones?.length || 0} steps</span></div>
          {plan.next_action && <p>{plan.next_action}</p>}
          {plan.milestones?.length > 0 && <ol>{plan.milestones.map((step, index) => <li key={index}>{step}</li>)}</ol>}
          <button type="button" onClick={onApplyPlan}><Check size={15}/>Add steps to my goal</button>
        </div>}

        <div className="gl-card-actions">
          {goal.kind !== 'habit' && <button type="button" onClick={onBuildPlan} disabled={planLoading}><Sparkles size={15}/>{planLoading ? 'Preparing…' : 'Build roadmap'}</button>}
          <button type="button" onClick={onEdit}><Pencil size={15}/>Edit</button>
          <select value={goal.status || 'active'} onChange={event => onStatusChange(event.target.value)} aria-label="Goal status"><option value="active">In progress</option><option value="completed">Completed</option><option value="archived">Archived</option></select>
          <button type="button" className="is-danger" onClick={onDelete} aria-label={'Delete ' + goal.title}><Trash2 size={15}/></button>
        </div>
      </div>
    </div>}
  </li>
}

export default function Goals({ pageProps }) {
  const [openId, setOpenId] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const {
    goTo, goals = [], goalMilestones = [], goalCheckins = [], goalPlans = {}, goalCoachLoading = {},
    createGoal, saveGoalEdit, setEditingGoal, updateGoal, beginGoalEdit, deleteGoal,
    addGoalMilestone, toggleGoalMilestone, deleteGoalMilestone, generateGoalPlan, applyGoalPlan, checkInGoal
  } = pageProps

  const list = useMemo(() => goals.map(goal => ({
    ...goal,
    kind: goal.goal_type || 'project',
    why: goal.description || '',
    progress: Math.max(0, Math.min(100, Math.round(Number(goal.progress) || 0))),
    milestones: goalMilestones.filter(item => item.goal_id === goal.id).map(item => ({
      id: item.id, title: item.title, done: Boolean(item.is_completed), raw: item
    }))
  })), [goals, goalMilestones])

  const stats = useMemo(() => {
    const active = list.filter(goal => goal.status === 'active')
    const completed = list.filter(goal => goal.status === 'completed')
    const average = active.length ? Math.round(active.reduce((sum, goal) => sum + goal.progress, 0) / active.length) : 0
    return [
      { label: 'Active', value: active.length, color: '#c2410c' },
      { label: 'Completed', value: completed.length, color: '#15803d' },
      { label: 'Overall', value: average + '%', color: '#1d4ed8' }
    ]
  }, [list])

  const closeSheet = () => {
    setSheetOpen(false)
    setEditing(null)
    setEditingGoal?.(null)
  }

  const handleSubmit = async values => {
    if (editing) {
      const result = await saveGoalEdit(values)
      if (result?.id) return result
      return false
    }
    const result = await createGoal(values)
    if (!result?.id) return false
    setOpenId(result.id)
    // Goal creation is complete once the database insert succeeds.
    // Generate the optional AI roadmap in the background so it cannot
    // keep the create sheet stuck in its saving state.
    if (generateGoalPlan) {
      Promise.resolve()
        .then(() => generateGoalPlan(result))
        .catch(error => console.error('Goal roadmap generation failed:', error))
    }
    return result
  }

  return <main className="gl-page">
    {createPortal(<header className="profile-v2-topbar profile-floating-header profile-floating-header-portal goals-floating-header">
      <button type="button" className="profile-v2-icon-button" onClick={() => goTo('overview')} aria-label="Back to home"><ChevronLeft size={21}/></button>
      <h1 className="profile-v2-title">Goals</h1>
      <span aria-hidden="true"/>
    </header>, document.body)}

    <section className="gl-hero">
      <h1>Make it happen.</h1>
      <div className="gl-stats">
        {stats.map(item => <div className="gl-stat" key={item.label}><b style={{ color: item.color }}>{item.value}</b><span>{item.label}</span></div>)}
      </div>
    </section>

    <div className="gl-section">
      <div><h2>Your goals</h2></div>
      <button type="button" className="gl-new" onClick={() => { setEditing(null); setEditingGoal?.(null); setSheetOpen(true) }}><Plus size={18}/>New goal</button>
    </div>

    {list.length ? <ul className="gl-list">
      {list.map((goal, index) => <GoalCard
        key={goal.id}
        goal={goal}
        index={index}
        open={openId === goal.id}
        onToggle={() => setOpenId(current => current === goal.id ? null : goal.id)}
        onToggleMilestone={toggleGoalMilestone}
        onDeleteMilestone={deleteGoalMilestone}
        onAddMilestone={title => addGoalMilestone(goal, title)}
        onEdit={() => { beginGoalEdit(goal); setEditing(goal); setSheetOpen(true) }}
        onDelete={() => deleteGoal(goal)}
        onStatusChange={status => updateGoal(goal, { status })}
        onBuildPlan={() => generateGoalPlan(goal)}
        plan={goalPlans[goal.id]}
        planLoading={Boolean(goalCoachLoading[goal.id])}
        onApplyPlan={() => applyGoalPlan(goal)}
        checkins={goalCheckins.filter(item => item.goal_id === goal.id)}
        onCheckin={note => checkInGoal(goal, note)}
      />)}
    </ul> : <div className="gl-empty">
      <div className="gl-empty-art"><Target size={34}/><span>✦</span></div>
      <h3>Your next chapter starts here.</h3>
      <p>Choose one meaningful direction. You can build the steps as you go.</p>
      <button type="button" className="gl-new" onClick={() => setSheetOpen(true)}><Plus size={17}/>Create your first goal</button>
    </div>}

    {sheetOpen && <NewGoalSheet
      key={editing?.id || 'new-goal'}
      initialGoal={editing}
      defaultColor={PALETTE[list.length % PALETTE.length].key}
      onClose={closeSheet}
      onSubmit={handleSubmit}
    />}
  </main>
}
