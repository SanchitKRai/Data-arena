import { Settings, Zap } from 'lucide-react'
import type { ArenaType, UserProfile } from '../types'
interface Props {
  currentArena: ArenaType
  onNavigate: (arena: ArenaType) => void
  profile: UserProfile
  mistakeCount: number
  onOpenSettings: () => void
}
export function Navbar({
  currentArena,
  onNavigate,
  profile,
  mistakeCount,
  onOpenSettings,
}: Props) {
  const links: [ArenaType, string][] = [
    ['dashboard', 'Home'],
    ['today', 'Today'],
    ['library', 'Library'],
    ['path', 'Python path'],
    ['revision', 'Quick revision'],
    ['progress', 'Progress'],
    ['weaknesses', 'Review' + (mistakeCount ? ' (' + mistakeCount + ')' : '')],
    ['ide', 'Playground'],
  ]
  return (
    <header className="top">
      <div>
        <button className="brand" onClick={() => onNavigate('dashboard')}>
          <b>
            <i />
            <i />
            <i />
          </b>
          Data Arena
        </button>
        <nav>
          {links.map(([id, label]) => (
            <button
              key={id}
              aria-current={id === currentArena ? 'page' : undefined}
              onClick={() => onNavigate(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <span>
          <Zap size={16} fill="#ffcf62" color="#935708" />
          {profile.xp} XP
        </span>
        <button aria-label="Settings" onClick={onOpenSettings}>
          <Settings size={19} />
        </button>
      </div>
    </header>
  )
}
