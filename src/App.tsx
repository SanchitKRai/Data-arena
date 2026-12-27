import React, { useState, useEffect, lazy, Suspense } from 'react'
import { ArenaType, UserProfile, MistakeLogItem, AppSettings } from './types'
import {
  getStoredProfile,
  getStoredMistakes,
  getStoredSettings,
  saveProfile,
} from './services/storage'
import { Navbar } from './components/Navbar'
import { Dashboard } from './components/Dashboard'
const ArenaQuickRevision = lazy(() =>
  import('./components/ArenaQuickRevision').then((m) => ({
    default: m.ArenaQuickRevision,
  })),
)
const ArenaDataAnalyst = lazy(() =>
  import('./components/ArenaDataAnalyst').then((m) => ({
    default: m.ArenaDataAnalyst,
  })),
)
const ArenaDataScience = lazy(() =>
  import('./components/ArenaDataScience').then((m) => ({
    default: m.ArenaDataScience,
  })),
)
const ArenaInterviewBattle = lazy(() =>
  import('./components/ArenaInterviewBattle').then((m) => ({
    default: m.ArenaInterviewBattle,
  })),
)
import { WeaknessTracker } from './components/WeaknessTracker'
const ArenaPythonIDE = lazy(() =>
  import('./components/ArenaPythonIDE').then((m) => ({
    default: m.ArenaPythonIDE,
  })),
)
import { SettingsModal } from './components/SettingsModal'

import { Home } from './components/Home'
import { Path } from './components/Path'
import './v2.css'
const Library = lazy(() => import('./components/Library'))
function route(): ArenaType {
  const id = location.hash.slice(1)
  return [
    'today',
    'library',
    'progress',
    'path',
    'revision',
    'ide',
    'interview',
    'analyst',
    'datascience',
    'weaknesses',
  ].includes(id)
    ? (id as ArenaType)
    : 'dashboard'
}
export function App() {
  const [currentArena, setCurrentArena] = useState<ArenaType>(route)
  const [profile, setProfile] = useState<UserProfile>(getStoredProfile())
  const [mistakes, setMistakes] =
    useState<MistakeLogItem[]>(getStoredMistakes())
  const [settings, setSettings] = useState<AppSettings>(getStoredSettings())
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)

  useEffect(() => {
    setProfile(getStoredProfile())
    setMistakes(getStoredMistakes())
  }, [])

  const handleUpdateProfile = (updated: UserProfile) => {
    setProfile(updated)
    saveProfile(updated)
  }

  const handleRefreshMistakes = () => {
    setMistakes(getStoredMistakes())
  }

  const navigate = (id: ArenaType) => {
    location.hash = id
  }
  useEffect(() => {
    const change = () => {
      setCurrentArena(route())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  const handleQuickStart = () => {
    navigate('revision')
  }

  return (
    <div className="min-h-screen bg-[#f8f8f6] text-[#242434] flex flex-col font-sans selection:bg-[#eeecfb] selection:text-[#5546d9]">
      <a className="skip-main" href="#main-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main-content')?.focus()
      }}>Skip to content</a>
      {/* Top Navbar */}
      <Navbar
        currentArena={currentArena}
        onNavigate={navigate}
        profile={profile}
        mistakeCount={
          mistakes.filter((m) => m.status === 'Needs Practice').length
        }
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 pt-4">
        <Suspense fallback={<p role="status">Loading practice…</p>}>
          {currentArena === 'today' && (
            <Library key="today" today update={handleUpdateProfile} />
          )}
          {currentArena === 'library' && (
            <Library update={handleUpdateProfile} />
          )}
          {currentArena === 'dashboard' && <Home go={navigate} />}
          {currentArena === 'path' && (
            <Path
              update={handleUpdateProfile}
              home={() => navigate('dashboard')}
            />
          )}
          {currentArena === 'progress' && (
            <Dashboard
              profile={profile}
              mistakes={mistakes}
              onNavigate={navigate}
              onQuickStart={handleQuickStart}
            />
          )}

          {currentArena === 'revision' && (
            <ArenaQuickRevision
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onMistakeLogged={handleRefreshMistakes}
            />
          )}

          {currentArena === 'analyst' && (
            <ArenaDataAnalyst
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onMistakeLogged={handleRefreshMistakes}
            />
          )}

          {currentArena === 'datascience' && (
            <ArenaDataScience
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onMistakeLogged={handleRefreshMistakes}
            />
          )}

          {currentArena === 'interview' && (
            <ArenaInterviewBattle
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              onMistakeLogged={handleRefreshMistakes}
            />
          )}

          {currentArena === 'weaknesses' && (
            <WeaknessTracker
              mistakes={mistakes}
              profile={profile}
              onRefreshMistakes={handleRefreshMistakes}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {currentArena === 'ide' && (
            <ArenaPythonIDE
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
            />
          )}
        </Suspense>
      </main>

      {/* Global Platform Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onSave={setSettings}
          onProfileReset={(newProfile) => {
            navigate('dashboard')
            setProfile(newProfile)
            setMistakes([])
          }}
        />
      )}
      <footer className="bottom">
        Data Arena v02.2 · Progress is saved in this browser only.
      </footer>
    </div>
  )
}
export default App
