import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight, Bell, Camera, Upload, Check, ChevronLeft, ChevronRight,
  Plus, Settings, Target, Pencil, Trash2, MessageCircle, HeartPulse, Apple,
  WalletCards, BriefcaseBusiness, Brain, Sprout, Moon, Droplets, Dumbbell,
  Footprints, Zap, Scale, Smile, Focus, NotebookPen, BookOpen, Receipt,
  PiggyBank, ArrowDownLeft, ArrowUpRight, Activity, Users, CheckCircle2,
  Utensils, Sparkles, Send, Sunrise, X, LineChart, ChevronDown
} from 'lucide-react'
import './DashboardPages.css'
import './styles/GoalsExperience.css'
import './styles/Notifications.css'
import { AvatarPortrait } from './AvatarStudio'
import '../styles/tokens.css'
import './styles/Profile.css'
import HoldButton from './HoldButton'
import ProfileSettingsPage from './ProfileSettingsPage'
import DailyRoutinePage from './DailyRoutinePage'
import HealthSummaryHome from './HealthSummaryHome'
import MoneyPage from './MoneyPage'
import FaithGrowthPage from './FaithGrowthPage'

export function DashboardPages({ active, pageProps }) {
  if (active === 'overview') return <HealthSummaryHome pageProps={pageProps} />
  if (active === 'routine') return <DailyRoutinePage pageProps={pageProps} />
  if (active === 'faith') return <FaithGrowthPage />
  if (active === 'money') return <MoneyPage defs={pageProps.defs} logs={pageProps.logs} />
  if (active === 'area') return <AreaPage pageProps={pageProps} />
  if (active === 'logs') return <DailyRoutinePage pageProps={pageProps} />
  if (active === 'log-detail') return <DailyRoutinePage pageProps={pageProps} />
  if (active === 'progress') return <ProgressPage pageProps={pageProps} />
  if (active === 'goals') return <GoalsPage pageProps={pageProps} />
  if (active === 'profile') return <ProfileSettingsPage pageProps={pageProps} />
  if (active === 'notifications') return <NotificationsPage pageProps={pageProps} />
  if (active === 'ai') return null
  return null
}

function AreaPage({ pageProps }) {
  const { area, areas, defs = [], logs = [], meals = [], metricArea = {}, latest = {}, icons = {}, valueText, openLog, goTo } = pageProps
  const currentArea = areas[area] ? area : 'health'
  const current = areas[currentArea]
  const AreaIcon = current?.icon || Activity
  const metricIconColors = {
    sleep:'#F5B84B',water:'var(--color-accent-blue)',steps:'#F59E0B',exercise:'#FF6B6B',energy:'#FACC15',weight:'#2DD4BF',
    mood:'#FB7185',focus:'var(--color-accent-blue)',reflection:'var(--color-accent-blue)',stress:'#F97316',
    learning:'var(--color-accent-blue)',building:'var(--color-accent-blue)',outreach:'#F472B6',applications:'#FBBF24',skills:'#34D399',
    income:'#34D399',spending:'#FB7185',savings:'#2DD4BF',bills:'#FBBF24',
    habits:'#A3E635',reading:'var(--color-accent-blue)',social:'#F472B6',personal:'#2DD4BF',meals:'#FB923C'
  }
  const trackers = defs.filter(def => metricArea[def.slug] === currentArea)
  const recentMeals = meals.length

  return (
    <section className="panel-page dashboard-panel area-detail-page area-options-page">
      <button className="area-back" onClick={() => goTo('overview')}><ChevronLeft size={16} /> Home</button>
      <header className="area-options-heading">
        <span className="life-area-icon large" style={{ '--area-color': current?.color || 'var(--color-accent-blue)' }}><AreaIcon size={20} /></span>
        <h1>{current?.title || 'Health'}</h1>
      </header>

      <div className="area-options-list">
        {currentArea === 'nutrition' && (
          <button type="button" className="area-option-row" onClick={() => openLog('nutrition', { slug: 'meals', name: 'Meal', value_type: 'meal' })}>
            <span className="metric-row-icon area-option-icon" style={{ '--metric-color': '#ffb86b' }}><Utensils size={18} /></span>
            <span className="area-option-copy"><strong>Meals</strong><small>{recentMeals ? `${recentMeals} ${recentMeals === 1 ? 'meal' : 'meals'} logged` : 'Add a meal'}</small></span>
            <Plus size={17} className="area-option-action" />
          </button>
        )}
        {trackers.map(def => {
          const Icon = icons[def.slug] || Activity
          const entry = latest[def.slug]
          return (
            <button type="button" className="area-option-row" key={def.id} onClick={() => openLog(currentArea, def)}>
              <span className="metric-row-icon area-option-icon" style={{ '--metric-color': metricIconColors[def.slug] || def.color || current?.color || 'var(--color-accent-blue)' }}><Icon size={18} /></span>
              <span className="area-option-copy"><strong>{def.name}</strong><small>{entry ? valueText(entry, def) : 'Not logged yet'}</small></span>
              <ChevronRight size={17} className="area-option-action" />
            </button>
          )
        })}
      </div>
      {currentArea === 'nutrition' && meals.length > 0 && (
        <div className="area-options-history">
          <div className="area-options-section-heading"><h2>Recent meals</h2><span>{meals.length}</span></div>
          {meals.slice(0, 5).map(meal => (
            <div className="area-options-meal-row" key={meal.id}>
              <span className="area-options-meal-dot"><Utensils size={15} /></span>
              <span><strong>{meal.description || 'Meal'}</strong><small>{meal.meal_type || 'Meal'} · {meal.logged_at ? new Date(meal.logged_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</small></span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function LogsPage({ pageProps }) {
  const {
    defs = [], logs = [], meals = [], icons = {}, openEntry = () => {},
    startEditEntry, deleteEntry, goTo = () => {}, openLog = () => {}
  } = pageProps
  return (()=>{
        const metricById=Object.fromEntries(defs.map(d=>[d.id,d]))
        const items=[...logs.map(entry=>({type:'log',entry,date:new Date(entry.logged_at)})),...meals.map(entry=>({type:'meal',entry,date:new Date(entry.logged_at)}))].sort((a,b)=>b.date-a.date)
        const formatValue=item=>{
          if(item.type==='meal') return item.entry.description||'Meal logged'
          const def=metricById[item.entry.metric_id],value=Number(item.entry.value)
          if(!def) return 'Entry logged'
          if(def.slug==='mood') return ({1:'Very low',2:'Low',3:'Okay',4:'Good',5:'Great'}[value]||String(item.entry.value))
          if(def.slug==='sleep'){const minutes=Math.max(0,Math.round(value*60)),hours=Math.floor(minutes/60),mins=minutes%60;return hours?(mins?hours+'h '+mins+'m':hours+'h'):mins+'m'}
          if(def.value_type==='scale') return value+'/5'
          if(def.unit==='NGN') return '₦'+value.toLocaleString()
          return value.toLocaleString()+(def.unit?' '+def.unit:'')
        }
        return <section className="panel-page dashboard-panel logs-page">
                <div className="logs-page-hero"><span className="section-label">YOUR HISTORY</span><h2>Previous logs.</h2></div>
          <div className="logs-page-toolbar">
            <div><strong>{items.length}</strong><span>{items.length===1?'saved entry':'saved entries'}</span></div>
            <div className="logs-page-toolbar-actions"><span>Newest first</span><button type="button" className="button button-primary" onClick={()=>openLog()}><Plus size={15}/> Log something</button></div>
          </div>
          {items.length ? <div className="logs-page-list">{items.map((item,index)=>{
            const def=item.type==='log'?metricById[item.entry.metric_id]:null,label=item.type==='meal'?(item.entry.meal_type||'Meal'):def?.name||'Entry',M=item.type==='meal'?Utensils:(icons[def?.slug]||Activity)
            return <button type="button" className="logs-page-row" key={item.type+'-'+(item.entry.id||index)} onClick={()=>openEntry(item)}><span className="logs-page-icon"><M size={18}/></span><span className="logs-page-copy"><small>{item.type==='meal'?'NUTRITION':(def?.area||'LOG').toUpperCase()}</small><strong>{label}</strong><span>{formatValue(item)}</span></span><time>{item.date.toLocaleDateString(undefined,{month:'short',day:'numeric'})}<br/>{item.date.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</time><ChevronRight size={18}/></button>
          })}</div> : <div className="logs-page-empty"><NotebookPen size={24}/><strong>No previous logs yet.</strong></div>}
        </section>
      })()
}

function LogDetailPage({ pageProps }) {
  const { selectedEntry, goTo, startEditEntry, deleteEntry, icons } = pageProps
  return selectedEntry&&(()=>{
        const {type,entry,definition}=selectedEntry,date=entry.logged_at||entry.created_at,title=type==='meal'?'Meal':definition?.name||'Entry',M=type==='meal'?Utensils:(icons[definition?.slug]||Activity)
        const value=type==='meal'?(entry.description||'Meal logged'):definition?.slug==='mood'?({1:'Very low',2:'Low',3:'Okay',4:'Good',5:'Great'}[Number(entry.value)]||String(entry.value)):definition?(Number(entry.value).toLocaleString()+(entry.unit?' '+entry.unit:'')):'Entry logged'
        return <section className="panel-page dashboard-panel log-detail-page">
          <button className="area-back" onClick={()=>goTo('logs')}><ChevronLeft size={16}/> Previous logs</button>
          <div className="log-detail-hero"><div className="log-detail-icon"><M size={22}/></div><span className="section-label">{type==='meal'?'NUTRITION':(definition?.area||'LOG').toUpperCase()}</span><h2>{title}.</h2><p>{type==='meal'?'A saved meal from your personal history.':'A saved check-in from your personal history.'}</p></div>
          <div className="log-detail-sections">
            <section className="log-detail-card log-detail-primary"><span className="section-label">WHAT YOU LOGGED</span><strong>{value}</strong><time>{date?new Date(date).toLocaleString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'—'}</time></section>
            {type==='meal'&&<section className="log-detail-card"><span className="section-label">NUTRITION DETAILS</span><div className="log-detail-stats">{[['Calories',entry.calories!=null?entry.calories+' kcal':null],['Protein',entry.protein_g!=null?entry.protein_g+' g':null],['Carbs',entry.carbs_g!=null?entry.carbs_g+' g':null],['Fat',entry.fat_g!=null?entry.fat_g+' g':null],['Water',entry.water_ml!=null?entry.water_ml+' ml':null]].filter(x=>x[1]!=null).map(([label,val])=><div key={label}><span>{label}</span><strong>{val}</strong></div>)}</div></section>}
            <section className="log-detail-card"><span className="section-label">NOTE</span><p className="log-detail-note">{entry.note||'No note was added to this entry.'}</p></section>
          </div>
          <div className="log-detail-actions"><button type="button" className="log-detail-delete" onClick={()=>deleteEntry(selectedEntry)}><Trash2 size={16}/> Delete</button><button type="button" className="button button-primary" onClick={()=>startEditEntry(selectedEntry)}><Pencil size={16}/> Edit log <ArrowRight size={15}/></button></div>
        </section>
      })()
}

function ProgressPage({ pageProps }) {
  const { progressRange, setProgressRange, progressMetric, setProgressMetric, logs, meals, defs, goals, checkins = [], momentum = 0, goTo, valueText, WeeklyProgressChart: Chart } = pageProps
  const heatmapScrollRef = useRef(null)
  const [heatmapNow, setHeatmapNow] = useState(() => new Date())
  const [goalGraphRange, setGoalGraphRange] = useState('year')
  const [expandedProgressCard, setExpandedProgressCard] = useState('goal-progress')
  useEffect(() => {
    const timer = window.setInterval(() => setHeatmapNow(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const dateKey = (date) => new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(date)
  const heatmapActivity = [
    ...((pageProps.logs || []).map(item => ({ date: item.logged_at || item.created_at }))),
    ...((pageProps.meals || []).map(item => ({ date: item.logged_at || item.created_at })))
  ].filter(item => item.date && !Number.isNaN(new Date(item.date).getTime()))
  const heatmapActivityByDay = heatmapActivity.reduce((map, item) => {
    const key = dateKey(new Date(item.date))
    map[key] = (map[key] || 0) + 1
    return map
  }, {})

  // Count real, dated goal actions: saved check-ins and completed milestones.
  // Do not infer activity from goal edits or current progress percentages.
  const goalActivityEvents = [
    ...(pageProps.goalCheckins || []).map(item => ({
      date: item.checkin_date || item.created_at
    })),
    ...(pageProps.goalMilestones || [])
      .filter(item => item.is_completed && item.completed_at)
      .map(item => ({ date: item.completed_at }))
  ].filter(item => item.date && !Number.isNaN(new Date(item.date).getTime()))
  const goalActivityByDay = goalActivityEvents.reduce((map, item) => {
    const key = /^\d{4}-\d{2}-\d{2}$/.test(item.date)
      ? item.date
      : dateKey(new Date(item.date))
    map[key] = (map[key] || 0) + 1
    return map
  }, {})
  const goalGraphDays = (() => {
    const end = new Date(heatmapNow)
    end.setHours(0, 0, 0, 0)
    const count = goalGraphRange === 'week' ? 7 : goalGraphRange === 'month' ? 30 : 365
    const start = new Date(end)
    start.setDate(start.getDate() - count + 1)
    return Array.from({ length: count }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      const key = dateKey(date)
      return { key, date, count: goalActivityByDay[key] || 0 }
    })
  })()
  const goalActiveDays = goalGraphDays.filter(day => day.count > 0).length
  const goalActionsInRange = goalGraphDays.reduce((sum, day) => sum + day.count, 0)
  const heatmapYear = heatmapNow.getFullYear()
  const heatmapYearStart = new Date(heatmapYear, 0, 1)
  const heatmapStart = new Date(heatmapYearStart)
  heatmapStart.setDate(heatmapStart.getDate() - heatmapStart.getDay())
  const heatmapEnd = new Date(heatmapYear, 11, 31)
  const heatmap = []
  for (const date = new Date(heatmapStart); date <= heatmapEnd; date.setDate(date.getDate() + 1)) {
    const day = new Date(date)
    const key = dateKey(day)
    heatmap.push({ key, count: heatmapActivityByDay[key] || 0, date: day })
  }
  const heatmapMonthLabels = Array.from({ length: 12 }, (_, month) => {
    const date = new Date(heatmapYear, month, 1)
    const dayOffset = Math.round((date - heatmapStart) / 86400000)
    return { key: dateKey(date), date, index: dayOffset }
  })
  useEffect(() => {
    const scrollToCurrentMonth = () => {
      const container = heatmapScrollRef.current
      if (!container) return
      const firstOfMonth = new Date(heatmapNow.getFullYear(), heatmapNow.getMonth(), 1)
      const dayOffset = Math.round((firstOfMonth - heatmapStart) / 86400000)
      const weekColumn = Math.floor(dayOffset / 7)
      const styles = window.getComputedStyle(container.querySelector('.home-heatmap-grid'))
      const cellWidth = parseFloat(styles.gridAutoColumns) || 16
      const columnGap = parseFloat(styles.columnGap) || 5
      container.scrollLeft = Math.max(0, weekColumn * (cellWidth + columnGap) - (cellWidth + columnGap) * 2)
    }
    const frame = window.requestAnimationFrame(scrollToCurrentMonth)
    window.addEventListener('resize', scrollToCurrentMonth)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', scrollToCurrentMonth)
    }
  }, [heatmapNow.getFullYear(), heatmapNow.getMonth()])

  return (()=>{
        const now=new Date()
        const periodStart=new Date(now)
        periodStart.setHours(0,0,0,0)
        periodStart.setDate(periodStart.getDate()-(progressRange-1))
        const periodLogs=logs.filter(l=>new Date(l.logged_at)>=periodStart&&new Date(l.logged_at)<=now)
        const periodMeals=meals.filter(m=>new Date(m.logged_at)>=periodStart&&new Date(m.logged_at)<=now)
        const activeGoals=goals.filter(g=>g.status==='active')
        const goalProgress=activeGoals.length
          ? Math.round(activeGoals.reduce((sum,g)=>sum+Math.min(100,Math.max(0,Number(g.progress)||0)),0)/activeGoals.length)
          : 0
        const activeDaySet=new Set([
          ...periodLogs.map(l=>new Date(l.logged_at).toISOString().slice(0,10)),
          ...periodMeals.map(m=>new Date(m.logged_at).toISOString().slice(0,10))
        ])
        const thingsLogged=periodLogs.length+periodMeals.length
        const activeDays=activeDaySet.size

        return <section className="panel-page dashboard-panel progress-page">
          <div className="progress-heading">
            <span className="section-label">PROGRESS</span>
            <h2>Your progress.</h2>
            <button type="button" className="manage-logs-button" onClick={()=>goTo('logs')}>
              <span className="manage-logs-button-icon"><NotebookPen size={17}/></span>
              <span className="manage-logs-button-copy"><strong>Previous logs</strong><small>View, edit or delete</small></span>
              <span className="manage-logs-button-arrow"><ChevronRight size={17}/></span>
            </button>
          </div>

          <section className="home-heatmap-card progress-heatmap-card" aria-label="Yearly activity">
            <div className="home-heatmap-heading">
              <h2>Activity</h2>
              <div className="home-heatmap-total"><strong>{heatmapActivity.length}</strong><span>check-ins</span></div>
            </div>
            <div className="home-heatmap-scroll" ref={heatmapScrollRef}>
              <div className="home-heatmap-months" aria-hidden="true">
                {heatmapMonthLabels.map(item => <span key={item.key} style={{ gridColumnStart: Math.floor(item.index / 7) + 1 }}>{item.date.toLocaleDateString(undefined, { month: 'short' })}</span>)}
              </div>
              <div className="home-heatmap-grid" role="img" aria-label={`Contribution graph across ${heatmapYear}`}>
                {heatmap.map(day => <span key={day.key} className={`home-heatmap-cell level-${day.count === 0 ? 0 : day.count === 1 ? 1 : day.count <= 3 ? 2 : day.count <= 5 ? 3 : 4}`} title={`${day.count} check-ins · ${day.date.toLocaleDateString()}`}/>)}
              </div>
            </div>
            <div className="home-heatmap-footer"><span>Less <i className="level-0"/><i className="level-1"/><i className="level-2"/><i className="level-3"/><i className="level-4"/> More</span><span>{new Set(heatmap.filter(day => day.count > 0 && day.date >= new Date(heatmapNow.getFullYear(), heatmapNow.getMonth(), heatmapNow.getDate() - 6)).map(day => day.key)).size}/7 this week</span></div>
          </section>

          <section className="home-heatmap-card goal-heatmap-card" aria-label="Goal contribution graph">
            <div className="home-heatmap-heading goal-heatmap-heading">
              <div><h2>Goal activity</h2></div>
              <div className="home-heatmap-total"><strong>{goalActiveDays}</strong><span>active days</span></div>
            </div>
            <div className="goal-heatmap-toolbar">
              <div className="goal-heatmap-summary"><strong>{goalActionsInRange}</strong><span>goal actions</span></div>
              <div className="goal-heatmap-range" role="group" aria-label="Goal activity time range">
                {['week', 'month', 'year'].map(range => <button key={range} type="button" className={goalGraphRange === range ? 'is-active' : ''} aria-pressed={goalGraphRange === range} onClick={() => setGoalGraphRange(range)}>{range.charAt(0).toUpperCase() + range.slice(1)}</button>)}
              </div>
            </div>
            <div className={`goal-heatmap-scroll ${goalGraphRange === 'year' ? 'is-year' : ''}`}>
              <div className={`goal-heatmap-grid goal-heatmap-${goalGraphRange}`} role="group" aria-label={`Goal activity over the past ${goalGraphRange === 'week' ? '7 days' : goalGraphRange === 'month' ? '30 days' : 'year'}`}>
                {goalGraphDays.map(day => <span key={day.key} className={`goal-heatmap-cell level-${day.count === 0 ? 0 : day.count === 1 ? 1 : day.count === 2 ? 2 : day.count <= 4 ? 3 : 4}`} title={`${day.count} goal action${day.count === 1 ? '' : 's'} · ${day.date.toLocaleDateString()}`} aria-label={`${day.count} goal action${day.count === 1 ? '' : 's'} on ${day.date.toLocaleDateString()}`} />)}
              </div>
            </div>
            <div className="goal-heatmap-footer"><span>{goalGraphDays[0]?.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – {goalGraphDays[goalGraphDays.length - 1]?.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className="goal-heatmap-legend">Less <i className="level-0"/><i className="level-1"/><i className="level-2"/><i className="level-3"/><i className="level-4"/> More</span></div>
            <p className="goal-heatmap-note"></p>
          </section>

          <section className="progress-section-card progress-goals-card">
            <div className="progress-section-head">
              <div><span className="section-label">GOALS</span><h3>Your direction.</h3></div>
              <button type="button" onClick={()=>goTo('goals')}>Manage <ArrowRight size={14}/></button>
            </div>

            {activeGoals.length ? (
              <div className="progress-goal-list">
                {activeGoals.slice(0,4).map(goal=>{
                  const value=Math.min(100,Math.max(0,Number(goal.progress)||0))
                  return <article className="progress-goal-row" key={goal.id}>
                    <div className="progress-goal-row-top">
                      <div><strong>{goal.title}</strong>{goal.due_date&&<span>Due {new Date(goal.due_date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span>}</div>
                      <b>{value}%</b>
                    </div>
                    <div className="progress-goal-track"><i style={{width:value+'%'}}/></div>
                  </article>
                })}
              </div>
            ) : (
              <div className="progress-empty-inline">
                <Target size={22}/>
                <div><strong>No goals yet.</strong></div>
                <button type="button" className="button button-primary" onClick={()=>goTo('goals')}><Plus size={15}/> Add goal</button>
              </div>
            )}
          </section>

          <div className="progress-overview-grid progress-simple-stats progress-accordion" aria-label="Progress details">
            {[
              { id: 'goal-progress', label: 'GOAL PROGRESS', value: activeGoals.length ? goalProgress + '%' : '—', detail: 'Across your active goals.' },
              { id: 'logged', label: 'LOGGED', value: thingsLogged, detail: `Entries in ${progressRange} days.` },
              { id: 'active-days', label: 'ACTIVE DAYS', value: activeDays, detail: 'Days you checked in.' }
            ].map((item, index) => {
              const isOpen = expandedProgressCard === item.id
              return (
                <article className={`progress-overview-card progress-accordion-card ${isOpen ? 'is-open' : 'is-closed'}`} key={item.id}>
                  <button
                    type="button"
                    className="progress-accordion-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`progress-panel-${item.id}`}
                    onClick={() => setExpandedProgressCard(isOpen ? null : item.id)}
                  >
                    <span className="section-label">{item.label}</span>
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                  <div
                    className="progress-accordion-panel"
                    id={`progress-panel-${item.id}`}
                    aria-hidden={!isOpen}
                  >
                    <div className="progress-accordion-panel-inner">
                      <strong>{item.value}</strong>
                      <p>{item.detail}</p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

        </section>
      })()
}

function GoalsPage({ pageProps }) {
  const [expandedGoalId, setExpandedGoalId] = useState(null)
  const [checkinGoalId, setCheckinGoalId] = useState(null)
  const [checkinNote, setCheckinNote] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [preparingRoadmap, setPreparingRoadmap] = useState(false)
  const [roadmapProgress, setRoadmapProgress] = useState(0)
  const {
    goTo, goalTitle, setGoalTitle, goalDescription, setGoalDescription,
    goalDueDate, setGoalDueDate, goalType, setGoalType, goalNextAction,
    setGoalNextAction, createGoal, editingGoal, setEditingGoal, saving,
    saveGoalEdit, goals = [], goalCheckins = [], goalMilestones = [],
    goalPlans = {}, goalCoachLoading = {}, goalMilestoneDrafts = {},
    setGoalMilestoneDrafts, updateGoal, beginGoalEdit, deleteGoal,
    addGoalMilestone, toggleGoalMilestone, deleteGoalMilestone,
    generateGoalPlan, applyGoalPlan, checkInGoal
  } = pageProps

  const resetForm = () => {
    setEditingGoal(null)
    setGoalTitle('')
    setGoalDescription('')
    setGoalDueDate('')
    setGoalType('project')
    setGoalNextAction('')
    setIsCreating(false)
  }

  const dateKey = date => new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(date)

  const runRoadmapAnimation = async task => {
    setPreparingRoadmap(true)
    setRoadmapProgress(0)
    let value = 0
    const animation = new Promise(resolve => {
      const timer = window.setInterval(() => {
        value = Math.min(100, value + 2)
        setRoadmapProgress(value)
        if (value >= 100) {
          window.clearInterval(timer)
          resolve()
        }
      }, 48)
    })
    try {
      await Promise.all([Promise.resolve().then(task), animation])
      await new Promise(resolve => window.setTimeout(resolve, 450))
    } catch (error) {
      // The underlying action owns its error message; the visual transition should still close.
    } finally {
      setPreparingRoadmap(false)
    }
  }

  const handleGoalSubmit = event => {
    event.preventDefault()
    const wasEditing = !!editingGoal
    runRoadmapAnimation(async () => {
      const savedGoal = await (wasEditing ? saveGoalEdit(event) : createGoal(event))
      if (savedGoal?.id) {
        if (!wasEditing) {
          await generateGoalPlan(savedGoal)
          setExpandedGoalId(savedGoal.id)
        }
        setIsCreating(false)
      }
    })
  }

  const handlePlanGeneration = goal => runRoadmapAnimation(() => generateGoalPlan(goal))

  const activeGoals = goals.filter(goal => goal.status === 'active')
  const completedGoals = goals.filter(goal => goal.status === 'completed')
  const tones = ['blue', 'violet', 'mint', 'rose', 'gold']
  const totalProgress = activeGoals.length
    ? Math.round(activeGoals.reduce((sum, goal) => sum + Math.min(100, Math.max(0, Number(goal.progress) || 0)), 0) / activeGoals.length)
    : 0

  return <section className="panel-page dashboard-panel goals-page goals-v2-page">
    {createPortal(<header className="profile-v2-topbar profile-floating-header profile-floating-header-portal">
      <button type="button" className="profile-v2-icon-button" onClick={() => goTo('overview')} aria-label="Back to home"><ChevronLeft size={21} /></button>
      <h1 className="profile-v2-title">Goals</h1>
      <span aria-hidden="true" />
    </header>, document.body)}

    <div className="goals-v2-intro">
      <div className="goals-v2-intro-copy">
        <span className="goals-v2-kicker">YOUR NEXT CHAPTER</span>
        <h2>Make it<br/><span>happen.</span></h2>
        <p>{activeGoals.length ? 'Keep moving. Your progress is adding up.' : 'Big things begin with one clear step.'}</p>
      </div>
      <div className="goals-v2-art" aria-hidden="true">
        <span className="goals-v2-art-orbit orbit-one"/><span className="goals-v2-art-orbit orbit-two"/>
        <span className="goals-v2-art-sun"/><span className="goals-v2-art-blob blob-one"/>
        <span className="goals-v2-art-blob blob-two"/><span className="goals-v2-art-star star-one">✳</span>
        <span className="goals-v2-art-star star-two">✦</span>
        <span className="goals-v2-art-core"><Target size={34}/></span>
      </div>
      <div className="goals-v2-summary">
        <div><strong>{activeGoals.length}</strong><span>ACTIVE</span></div>
        <i/>
        <div><strong>{completedGoals.length}</strong><span>COMPLETED</span></div>
        <i/>
        <div><strong>{totalProgress}%</strong><span>AVG. PROGRESS</span></div>
      </div>
    </div>

    <div className="goals-v2-section-head">
      <div><span className="goals-v2-kicker">A LITTLE PROGRESS, OFTEN</span><h3>Your journey</h3></div>
      <button type="button" className="goals-v2-add-button" onClick={() => { setEditingGoal(null); setIsCreating(value => !value) }} aria-expanded={isCreating}>
        {isCreating ? <X size={17}/> : <Plus size={17}/>}<span>{isCreating ? 'Close' : 'New goal'}</span>
      </button>
    </div>

    {isCreating && <form className="goals-v2-create" onSubmit={handleGoalSubmit}>
      <div className="goals-v2-create-top"><span className="goals-v2-create-icon"><Sparkles size={20}/></span><div><strong>{editingGoal ? 'Shape your goal' : 'Start something meaningful'}</strong><small>One clear direction is enough.</small></div></div>
      <div className="goals-v2-type-choice" role="group" aria-label="Goal type">
        <button type="button" className={goalType === 'project' ? 'is-active' : ''} aria-pressed={goalType === 'project'} onClick={() => setGoalType('project')}><BriefcaseBusiness size={17}/>Project</button>
        <button type="button" className={goalType === 'habit' ? 'is-active' : ''} aria-pressed={goalType === 'habit'} onClick={() => setGoalType('habit')}><Sprout size={17}/>Habit</button>
      </div>
      <input className="goals-v2-title-input" value={goalTitle} onChange={event => setGoalTitle(event.target.value)} placeholder={goalType === 'habit' ? 'What do you want to practise?' : 'What do you want to accomplish?'} required/>
      <textarea value={goalDescription} onChange={event => setGoalDescription(event.target.value)} placeholder="Why does this matter? (optional)" rows="2"/>
      <input value={goalNextAction} onChange={event => setGoalNextAction(event.target.value)} placeholder="Your first small step (optional)"/>
      <label className="goals-v2-date"><span>Target date</span><input type="date" value={goalDueDate} onChange={event => setGoalDueDate(event.target.value)}/></label>
      <div className="goals-v2-form-actions"><button type="submit" disabled={saving}><Sparkles size={16}/>{saving ? 'Saving…' : editingGoal ? 'Save changes' : 'Prepare my roadmap'}</button>{editingGoal && <button type="button" onClick={resetForm}>Cancel</button>}</div>
    </form>}

    {goals.length > 0 ? <div className="goals-v2-list">
      {goals.map((goal, index) => {
        const isHabit = (goal.goal_type || 'project') === 'habit'
        const milestones = goalMilestones.filter(item => item.goal_id === goal.id)
        const completedMilestones = milestones.filter(item => item.is_completed).length
        const lastSevenDays = new Set(goalCheckins.filter(item => item.goal_id === goal.id && item.checkin_date >= dateKey(new Date(Date.now() - 6 * 86400000))).map(item => item.checkin_date))
        const todayKey = dateKey(new Date())
        const todayCheckin = goalCheckins.find(item => item.goal_id === goal.id && item.checkin_date === todayKey)
        const progress = isHabit ? Math.round(lastSevenDays.size / 7 * 100) : Math.min(100, Math.max(0, Number(goal.progress) || 0))
        const isExpanded = expandedGoalId === goal.id
        const tone = tones[index % tones.length]
        const Ring = 2 * Math.PI * 25
        return <article className={'goals-v2-card tone-' + tone + (isExpanded ? ' is-expanded' : '')} key={goal.id}>
          <button type="button" className="goals-v2-card-trigger" aria-expanded={isExpanded} onClick={() => setExpandedGoalId(current => current === goal.id ? null : goal.id)}>
            <span className="goals-v2-card-symbol">{isHabit ? <Sprout size={22}/> : <BriefcaseBusiness size={21}/>}</span>
            <span className="goals-v2-card-copy"><small>{goal.status === 'completed' ? 'COMPLETED' : goal.status === 'archived' ? 'ARCHIVED' : isHabit ? 'HABIT' : 'IN PROGRESS'}</small><strong>{goal.title}</strong><em>{isHabit ? lastSevenDays.size + ' of 7 days' : milestones.length ? completedMilestones + ' of ' + milestones.length + ' milestones' : goal.due_date ? 'Due ' + new Date(goal.due_date + 'T12:00:00').toLocaleDateString(undefined, {month:'short',day:'numeric'}) : 'Your next chapter'}</em></span>
            <span className="goals-v2-ring"><svg viewBox="0 0 60 60" aria-label={progress + '% complete'}><circle className="ring-track" cx="30" cy="30" r="25"/><circle className="ring-value" cx="30" cy="30" r="25" style={{strokeDasharray: Ring, strokeDashoffset: Ring * (1 - progress / 100)}}/></svg><b>{progress}%</b></span>
            <ChevronDown size={17} className="goals-v2-chevron"/>
          </button>
          {isExpanded && <div className="goals-v2-details">
            {goal.description && <p className="goals-v2-description">{goal.description}</p>}
            <div className="goals-v2-progress-track"><i style={{width: progress + '%'}}/></div>
            {goal.next_action && <div className="goals-v2-next"><span>NEXT STEP</span><strong>{goal.next_action}</strong></div>}
            {isHabit && <div className="goals-v2-habit">
              <div className="goals-v2-detail-heading"><strong>This week</strong><span>{lastSevenDays.size}/7</span></div>
              <div className="goals-v2-week">{Array.from({length:7}, (_, dayIndex) => { const date = new Date(); date.setHours(12,0,0,0); date.setDate(date.getDate() - (6 - dayIndex)); const key = dateKey(date); return <span key={key} className={lastSevenDays.has(key) ? 'is-done' : ''}><i>{date.toLocaleDateString(undefined,{weekday:'narrow'})}</i><b>{date.getDate()}</b></span> })}</div>
              {todayCheckin ? <div className="goals-v2-checkin-done"><Check size={15}/>Done for today</div> : <><button type="button" className="goals-v2-checkin-button" disabled={goal.status === 'completed'} onClick={() => {setCheckinGoalId(goal.id);setCheckinNote('')}}><Check size={15}/>Check in today</button>{checkinGoalId === goal.id && <form className="goals-v2-checkin-form" onSubmit={async event => {event.preventDefault();if(await checkInGoal(goal, checkinNote)){setCheckinGoalId(null);setCheckinNote('')}}}><textarea value={checkinNote} onChange={event => setCheckinNote(event.target.value)} placeholder="Add a note (optional)" rows="2"/><button type="submit"><Check size={14}/>Save</button></form>}</>}
            </div>}
            <div className="goals-v2-milestones">
              <div className="goals-v2-detail-heading"><strong>{isHabit ? 'Routine steps' : 'Milestones'}</strong><span>{completedMilestones}/{milestones.length}</span></div>
              {milestones.map(item => <div className={'goals-v2-milestone' + (item.is_completed ? ' is-done' : '')} key={item.id}><label><input type="checkbox" checked={item.is_completed} onChange={() => toggleGoalMilestone(item)}/><span>{item.title}</span></label><button type="button" onClick={() => deleteGoalMilestone(item)} aria-label={'Delete ' + item.title}><X size={14}/></button></div>)}
              <form className="goals-v2-add-milestone" onSubmit={async event => {event.preventDefault();const title = goalMilestoneDrafts[goal.id] || '';if(await addGoalMilestone(goal, title))setGoalMilestoneDrafts(current => ({...current,[goal.id]:''}))}}>
                <input value={goalMilestoneDrafts[goal.id] || ''} onChange={event => setGoalMilestoneDrafts(current => ({...current,[goal.id]:event.target.value}))} placeholder={isHabit ? 'Add a routine step' : 'Add a milestone'} aria-label={isHabit ? 'New routine step' : 'New milestone'} maxLength={180}/>
                <button type="submit" disabled={!(goalMilestoneDrafts[goal.id] || '').trim()}><Plus size={15}/></button>
              </form>
            </div>
            {goalPlans[goal.id] && <div className="goals-v2-ai-plan"><div className="goals-v2-detail-heading"><strong><Sparkles size={15}/> Your roadmap</strong><span>{goalPlans[goal.id].milestones.length} steps</span></div><p>{goalPlans[goal.id].next_action}</p><ol>{goalPlans[goal.id].milestones.map((title, stepIndex) => <li key={stepIndex}>{title}</li>)}</ol><button type="button" onClick={() => applyGoalPlan(goal)}><Check size={15}/>Add to my milestones</button></div>}
            <div className="goals-v2-card-actions"><button type="button" onClick={() => handlePlanGeneration(goal)} disabled={!!goalCoachLoading[goal.id]}><Sparkles size={15}/>{goalCoachLoading[goal.id] ? 'Preparing…' : 'Build roadmap'}</button><button type="button" onClick={() => {beginGoalEdit(goal);setIsCreating(true)}}><Pencil size={15}/>Edit</button><select value={goal.status || 'active'} onChange={event => updateGoal(goal, {status:event.target.value})} aria-label="Goal status"><option value="active">In progress</option><option value="completed">Completed</option><option value="archived">Archived</option></select><button type="button" className="is-danger" onClick={() => deleteGoal(goal)} aria-label={'Delete ' + goal.title}><Trash2 size={15}/></button></div>
          </div>}
        </article>
      })}
    </div> : <div className="goals-v2-empty"><div className="goals-v2-empty-art"><Target size={34}/><span>✦</span></div><strong>Your next chapter starts here.</strong><button type="button" onClick={() => setIsCreating(true)}><Plus size={16}/>Create your first goal</button></div>}

    {preparingRoadmap && <div className="goals-v2-building" role="status" aria-live="polite">
      <div className="goals-v2-building-orbit"><span/><span/><span/><div><Target size={31}/></div></div>
      <strong>{roadmapProgress < 100 ? 'Preparing your' : 'Your roadmap is'}<br/><span>{roadmapProgress < 100 ? 'roadmap…' : 'taking shape.'}</span></strong>
      <div className="goals-v2-building-meter"><i style={{width: roadmapProgress + '%'}}/></div>
      <b>{roadmapProgress}%</b>
      <div className="goals-v2-building-steps"><span className={roadmapProgress >= 25 ? 'is-done' : 'is-live'}>Understanding your goal</span><span className={roadmapProgress >= 50 ? 'is-done' : roadmapProgress >= 25 ? 'is-live' : ''}>Mapping milestones</span><span className={roadmapProgress >= 75 ? 'is-done' : roadmapProgress >= 50 ? 'is-live' : ''}>Finding your first step</span><span className={roadmapProgress >= 100 ? 'is-done' : ''}>Putting it together</span></div>
    </div>}
  </section>
}
function ProfilePage({ pageProps }) {
  const [expandedProfileSection, setExpandedProfileSection] = useState('account')
  const {
    profileName, setProfileName, profile, data, avatarUrl, avatarInputRef, avatarUploading,
    handleAvatarChange, removeAvatar, saveProfile, profileMessage,
    notificationsEnabled, toggleNotifications, notificationTimes, reflectionTime, saveNotificationTime, toggleNotificationTime,
    saveQuietHour, toggleQuietHours, openReflection, deleteAccount, deleting, onLogout
  } = pageProps

  const toggleProfileSection = section => {
    setExpandedProfileSection(current => current === section ? null : section)
  }

  return <section className="panel-page dashboard-panel settings-page">
    <div className="settings-heading">
      <span className="section-label">YOUR SPACE</span>
      <h2>Profile.</h2>
    </div>

    <div className="profile-summary-card">
      <div className="profile-summary-top">
        <div className="profile-avatar-wrap">
          <button className="profile-avatar-button" type="button" onClick={() => avatarInputRef.current?.click()} aria-label="Change profile photo" disabled={avatarUploading}>
            {avatarUrl ? <img src={avatarUrl} alt="" className="profile-avatar-image" /> : <span className="profile-avatar">{(profileName || 'E').trim().charAt(0).toUpperCase()}</span>}
            <span className="profile-avatar-camera"><Camera size={17} /></span>
          </button>
          <input ref={avatarInputRef} className="profile-avatar-input" type="file" accept="image/*" onChange={handleAvatarChange} />
          <div className="profile-photo-actions">
            <button type="button" onClick={() => avatarInputRef.current?.click()} disabled={avatarUploading}><Upload size={15} />{avatarUploading ? 'Uploading…' : 'Change photo'}</button>
            {avatarUrl && <button type="button" onClick={removeAvatar} disabled={avatarUploading}>Remove</button>}
          </div>
        </div>
        <div className="profile-summary-copy">
          <span className="section-label">YOUR PROFILE</span>
          <h3>{profileName || 'Your name'}</h3>
          <p>{profile?.email || 'Your account email'}</p>
          <span className="profile-summary-status"><i /> Active account</span>
        </div>
      </div>
      <div className="profile-facts-grid">
        <div><span>FOCUS</span><strong>{profile?.focus || data.focus || 'Choose your direction'}</strong></div>
        <div><span>GROWTH AREAS</span><strong>{(profile?.growth_areas || data.areas || []).length || 0} selected</strong></div>
        <div><span>FIRST GOAL</span><strong>{profile?.first_goal || data.goal || 'Add your first goal'}</strong></div>
      </div>
    </div>

    <div className="profile-settings-section">
      <button type="button" className="profile-settings-section-head" aria-expanded={expandedProfileSection === 'account'} aria-controls="profile-account-panel" onClick={() => toggleProfileSection('account')}>
        <span className="profile-settings-section-icon icon-account"><Settings size={19} /></span>
        <span className="profile-settings-section-heading"><span className="section-label">ACCOUNT</span><strong>Personal details</strong></span>
        <ChevronDown size={18} className={'profile-settings-chevron' + (expandedProfileSection === 'account' ? ' is-open' : '')} />
      </button>
      <div id="profile-account-panel" className={'profile-settings-accordion-content' + (expandedProfileSection === 'account' ? ' is-open' : '')} aria-hidden={expandedProfileSection !== 'account'}>
        <div className="profile-settings-list">
          <form className="profile-setting-row profile-account-details-form" onSubmit={saveProfile}>
            <label><span>First name</span><input value={profileName} onChange={e => setProfileName(e.target.value)} /></label>
            <div className="profile-account-email"><span>ACCOUNT EMAIL</span><strong>{profile?.email || 'Connected to your EVOLV account'}</strong></div>
            <button className="button button-primary" type="submit">Save changes</button>
            {profileMessage && <p className="auth-message">{profileMessage}</p>}
          </form>
        </div>
      </div>
    </div>

    <div className="profile-settings-section">
      <button type="button" className="profile-settings-section-head" aria-expanded={expandedProfileSection === 'reminders'} aria-controls="profile-reminders-panel" onClick={() => toggleProfileSection('reminders')}>
        <span className="profile-settings-section-icon icon-notifications"><Bell size={19} /></span>
        <span className="profile-settings-section-heading"><span className="section-label">REMINDERS</span><strong>Notifications</strong></span>
        <ChevronDown size={18} className={'profile-settings-chevron' + (expandedProfileSection === 'reminders' ? ' is-open' : '')} />
      </button>
      <div id="profile-reminders-panel" className={'profile-settings-accordion-content' + (expandedProfileSection === 'reminders' ? ' is-open' : '')} aria-hidden={expandedProfileSection !== 'reminders'}>
        <div className="profile-settings-list profile-reminder-list">
          <div className="profile-setting-row notification-master-row"><div><strong>AI coaching notifications</strong><span>Useful next steps drawn from your goals and progress.</span></div><button type="button" className={notificationsEnabled ? 'settings-toggle active' : 'settings-toggle'} onClick={toggleNotifications} aria-pressed={notificationsEnabled}><span /></button></div>
          <div className={notificationsEnabled ? 'notification-preferences' : 'notification-preferences disabled'}>
            <div className="notification-preference notification-preference-timed"><div><strong>How often?</strong><span>Choose how many personalised nudges you want each day.</span></div><div className="notification-time-control"><select aria-label="AI notifications per day" value={notificationTimes.aiNotificationFrequency || 1} disabled={!notificationsEnabled} onChange={e => pageProps.saveNotificationFrequency(Number(e.target.value))}><option value="1">1 / day</option><option value="2">2 / day</option><option value="3">3 / day</option></select></div></div>
            <div className="notification-preference notification-preference-timed"><div><strong>Morning</strong><span>Your most useful next step for the day.</span></div><div className="notification-time-control"><input type="time" value={notificationTimes.morningTime || '08:00'} onChange={e => saveNotificationTime('morningTime', e)} disabled={!notificationsEnabled} /></div></div>
            {(notificationTimes.aiNotificationFrequency || 1) >= 2 && <div className="notification-preference notification-preference-timed"><div><strong>Afternoon</strong><span>A practical follow-through based on your plan.</span></div><div className="notification-time-control"><input type="time" value={notificationTimes.aiAfternoonTime || '14:00'} onChange={e => saveNotificationTime('aiAfternoonTime', e)} disabled={!notificationsEnabled} /></div></div>}
            {(notificationTimes.aiNotificationFrequency || 1) >= 3 && <div className="notification-preference notification-preference-timed"><div><strong>Evening</strong><span>A useful next step or a gentle review.</span></div><div className="notification-time-control"><input type="time" value={notificationTimes.reflectionTime || reflectionTime || '20:00'} onChange={e => saveNotificationTime('reflectionTime', e)} disabled={!notificationsEnabled} /></div></div>}
            <div className="notification-quiet-row"><div><strong>Quiet hours</strong><span>EVOLV will never interrupt this window.</span></div><div className="notification-quiet-controls"><input type="time" value={notificationTimes.quietStart || '23:00'} onChange={e => saveQuietHour('quietStart', e)} disabled={!notificationsEnabled || !notificationTimes.quietHours} /><span>to</span><input type="time" value={notificationTimes.quietEnd || '07:00'} onChange={e => saveQuietHour('quietEnd', e)} disabled={!notificationsEnabled || !notificationTimes.quietHours} /><button type="button" onClick={toggleQuietHours} className={notificationTimes.quietHours ? 'settings-toggle active' : 'settings-toggle'} disabled={!notificationsEnabled}><span /></button></div></div>
            <button className="reflection-preview-button" type="button" onClick={openReflection}><Moon size={15} /> Try tonight's reflection now</button>
          </div>
        </div>
      </div>
    </div>

    <div className="profile-account-actions">
      <div className="profile-account-actions-heading"><span className="section-label">ACCOUNT</span><h3>Account actions</h3></div>
      <div className="settings-action-row settings-hold-row profile-account-hold-row">
        <div><strong>Sign out</strong><span>Sign out of EVOLV on this device.</span></div>
        <HoldButton
          doneLabel="Signed out"
          backgroundColor="#27272a"
          fillColor="#ffffff"
          textColor="#f5f5f5"
          fillTextColor="#050505"
          size="md"
          radius={14}
          fillDirection="right"
          holdTime={2000}
          releaseTime={200}
          pressScale={0.97}
          wave
          waveAmplitude={6}
          glow
          resetAfter={1200}
          onHold={onLogout}
        >
          Sign out
        </HoldButton>
      </div>
      <div className="settings-action-row settings-hold-row profile-account-hold-row danger">
        <div><strong>Delete account</strong><span>Hold to permanently remove your account and saved information.</span></div>
        <HoldButton
          doneLabel="Deleted"
          backgroundColor="#27272a"
          fillColor="#EF4444"
          textColor="#f5f5f5"
          fillTextColor="#ffffff"
          size="md"
          radius={14}
          fillDirection="right"
          holdTime={2000}
          releaseTime={200}
          pressScale={0.97}
          wave
          waveAmplitude={6}
          glow
          resetAfter={1200}
          onHold={deleteAccount}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete account'}
        </HoldButton>
      </div>
    </div>
  </section>
}

function NotificationsPage({ pageProps }) {
  const { notifications = [], goTo, deleteNotification = async () => {}, deleteAllNotifications = async () => false } = pageProps
  const [filter, setFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState([])
  const now = new Date()
  const today = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const getDate = item => {
    const raw = item.created_at || item.delivery_date
    const date = raw ? new Date(raw) : null
    return date && !Number.isNaN(date.getTime()) ? date : null
  }
  const getDateKey = item => item.delivery_date
    ? String(item.delivery_date).slice(0, 10)
    : getDate(item) ? new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(getDate(item)) : ''
  const groupLabel = item => {
    const key = getDateKey(item)
    if (key === today) return 'Today'
    if (!key) return 'Earlier'
    const date = new Date(key + 'T00:00:00')
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const diff = Math.round((start - date) / 86400000)
    if (diff === 1) return 'Yesterday'
    if (diff < 7) return 'This week'
    return 'Earlier'
  }
  const filters = [
    { id: 'all', label: 'All' },
    { id: 'daily', label: 'Daily check-ins' },
    { id: 'hydration', label: 'Hydration' },
    { id: 'reflection', label: 'Reflections' },
    { id: 'routine', label: 'Routine' }
  ]
  const filterKinds = { all: () => true, daily: item => item.kind === 'morning', hydration: item => item.kind === 'hydration', reflection: item => item.kind === 'reflection', routine: item => String(item.kind || '').startsWith('routine_') }
  const filteredItems = notifications.filter(filterKinds[filter] || filterKinds.all).slice()
    .sort((a, b) => (getDate(b)?.getTime() || 0) - (getDate(a)?.getTime() || 0))
  const groupOrder = ['Today', 'Yesterday', 'This week', 'Earlier']
  const grouped = groupOrder.map(label => ({ label, items: filteredItems.filter(item => groupLabel(item) === label) })).filter(group => group.items.length)
  const selectedVisible = filteredItems.filter(item => selectedIds.includes(item.id))
  const allVisibleSelected = filteredItems.length > 0 && selectedVisible.length === filteredItems.length
  const notificationCopy = item => {
    const fallback = ({
      morning: { title: 'A fresh start', detail: 'Your daily check-in is ready.', Icon: Sunrise },
      hydration: { title: 'Time for a water break', detail: 'Take a moment to hydrate.', Icon: Droplets },
      reflection: { title: 'Your day in review', detail: 'A little time to reflect.', Icon: NotebookPen }
    })[item.kind] || (String(item.kind || '').startsWith('routine_')
      ? { title: String(item.kind).replace(/^routine_/, '').replace(/[-_]/g, ' '), detail: 'A reminder from your daily routine.', Icon: Bell }
      : { title: 'A note from EVOLV', detail: 'You have a new reminder.', Icon: Bell })
    return { ...fallback, title: item.title || fallback.title, detail: item.body || fallback.detail }
  }
  const timeLabel = item => {
    const date = getDate(item)
    if (!date) return ''
    return getDateKey(item) === today ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }
  const toggleSelected = id => setSelectedIds(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id])
  const toggleAll = () => {
    const visibleIds = filteredItems.map(item => item.id)
    setSelectedIds(current => allVisibleSelected ? current.filter(id => !visibleIds.includes(id)) : [...new Set([...current, ...visibleIds])])
  }
  const removeSelected = async () => {
    const targets = [...selectedVisible]
    setSelectedIds(current => current.filter(id => !targets.some(item => item.id === id)))
    await Promise.all(targets.map(item => deleteNotification(item)))
  }
  const removeAll = async () => {
    if (!notifications.length) return
    if (!window.confirm('Delete your entire notification history? This cannot be undone.')) return
    const deleted = await deleteAllNotifications()
    if (deleted) setSelectedIds([])
  }
  return <section className={"panel-page dashboard-panel notifications-page" + (!filteredItems.length ? " is-empty" : "")}>
    {createPortal(<header className="profile-v2-topbar profile-floating-header profile-floating-header-portal">
      <button type="button" className="profile-v2-icon-button" onClick={() => goTo('overview')} aria-label="Back to home"><ChevronLeft size={21} /></button>
      <h1 className="profile-v2-title">Notifications</h1><span aria-hidden="true" />
    </header>, document.body)}
    <div className="notifications-reference-layout">
      <div className="notifications-reference-heading">
        <button type="button" className="notifications-reference-mark" onClick={removeAll} disabled={!notifications.length}>Delete all</button>
      </div>
      <div className="notifications-reference-filters" role="group" aria-label="Filter notifications">
        {filters.map(item => <button key={item.id} type="button" className={`notifications-reference-chip${filter === item.id ? ' is-active' : ''}`} aria-pressed={filter === item.id} onClick={() => { setFilter(item.id); setSelectedIds([]) }}>{item.label}</button>)}
      </div>
      {filteredItems.length ? <>
        {grouped.map(group => <section className="notifications-reference-group" key={group.label}>
          <h3>{group.label}</h3>
          <ul className="notifications-reference-card">
            {group.items.map(item => {
              const copy = notificationCopy(item)
              const Icon = copy.Icon
              return <li key={item.id}>
                <div className="notifications-reference-row">
                  <label className="notification-page-select" aria-label={'Select ' + copy.title}>
                    <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => toggleSelected(item.id)} /><span />
                  </label>
                  <span className="notifications-reference-icon"><Icon size={19} /></span>
                  <span className="notifications-reference-copy"><strong>{copy.title}</strong><span>{copy.detail}</span></span>
                  <time>{timeLabel(item)}</time>
                </div>
              </li>
            })}
          </ul>
        </section>)}
        <div className="notifications-reference-actions">
          <label className="notifications-select-all"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} /><span /><span>Select all</span></label>
          <button type="button" className="notifications-delete-selected" disabled={!selectedVisible.length} onClick={removeSelected}><Trash2 size={15} /> Delete selected{selectedVisible.length ? ` (${selectedVisible.length})` : ''}</button>
        </div>
      </> : <div className="notifications-reference-empty"><span><Bell size={22}/></span><strong>{notifications.length ? 'Nothing here yet' : "You're all caught up"}</strong><p>{notifications.length ? 'No notifications in this category. Try another filter.' : 'When something needs your attention, it will appear here.'}</p></div>}
    </div>
  </section>
}
