import { House, CalendarDays, Target, Plus } from 'lucide-react'
import { createPortal } from 'react-dom'
import './BottomNav.css'

function BottomNav({ active, onNavigate, onLog, avatarUrl = '' }) {
  const selected = active === 'routine' ? 'routine' : active === 'goals' ? 'goals' : ['overview', 'progress', 'area', 'faith', 'money', 'notifications'].includes(active) ? 'home' : ''

  return createPortal(
    <nav className="ev-tabbar" aria-label="Main navigation">
      <div className="ev-tabbar__pill">
        <button type="button" className={selected === 'home' ? 'ev-tab is-active' : 'ev-tab'} onClick={() => onNavigate('overview')} aria-current={selected === 'home' ? 'page' : undefined}>
          <House size={26} strokeWidth={2.25} /><span>Home</span>
        </button>
        <button type="button" className={selected === 'routine' ? 'ev-tab is-active' : 'ev-tab'} onClick={() => onNavigate('routine')} aria-current={selected === 'routine' ? 'page' : undefined}>
          <CalendarDays size={26} strokeWidth={2.25} /><span>Routine</span>
        </button>
        <button type="button" className={selected === 'goals' ? 'ev-tab is-active' : 'ev-tab'} onClick={() => onNavigate('goals')} aria-current={selected === 'goals' ? 'page' : undefined}>
          <Target size={26} strokeWidth={2.25} /><span>Goals</span>
        </button>
      </div>
      <button type="button" className="ev-tabbar__fab" onClick={onLog} aria-label="Log" title="Log">
        <Plus size={28} strokeWidth={2.6} />
      </button>
    </nav>,
    document.body,
  )
}

export default BottomNav
