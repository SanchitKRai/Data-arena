import {localDay} from './schedule'
function calendarDate(){return new Date(localDay()*86400000).toISOString().slice(0,10)}
import { UserProfile, UserRank, MistakeLogItem, AppSettings, SkillDomain } from '../types';

const PROFILE_KEY = 'data_arena_user_profile_v1';
const MISTAKES_KEY = 'data_arena_mistakes_v1';
const SETTINGS_KEY = 'data_arena_settings_v1';

export const RANK_THRESHOLDS: { rank: UserRank; minXp: number; minAccuracy?: number }[] = [
  { rank: 'Beginner', minXp: 0 },
  { rank: 'Explorer', minXp: 500 },
  { rank: 'Practitioner', minXp: 1500 },
  { rank: 'Analyst', minXp: 3500 },
  { rank: 'Data Scientist', minXp: 6500 },
  { rank: 'Advanced Practitioner', minXp: 11000 },
  { rank: 'Arena Master', minXp: 18000, minAccuracy: 80 }
];

export const ALL_DOMAINS: SkillDomain[] = [
  'Python',
  'NumPy',
  'Pandas',
  'Visualization',
  'SQL',
  'Excel/BI',
  'Statistics',
  'Machine Learning'
];

export const INITIAL_PROFILE: UserProfile = {
  xp: 0,
  rank: 'Beginner',
  streak: 0,
  lastActiveDate: calendarDate(),
  totalAttempted: 0,
  totalCorrect: 0,
  totalPartial: 0,
  skillProficiency: {
    Python: { attempted: 0, correct: 0, scoreSum: 0 },
    NumPy: { attempted: 0, correct: 0, scoreSum: 0 },
    Pandas: { attempted: 0, correct: 0, scoreSum: 0 },
    Visualization: { attempted: 0, correct: 0, scoreSum: 0 },
    SQL: { attempted: 0, correct: 0, scoreSum: 0 },
    'Excel/BI': { attempted: 0, correct: 0, scoreSum: 0 },
    Statistics: { attempted: 0, correct: 0, scoreSum: 0 },
    'Machine Learning': { attempted: 0, correct: 0, scoreSum: 0 }
  },
  unlockedAchievements: [],
  interviewHistory: []
};

export const INITIAL_SETTINGS: AppSettings = {
  aiProvider: 'local',
  apiKey: '',
  soundFx: true,
  codeTheme: 'dark',
  timerEnabled: false
};

export function getStoredProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return INITIAL_PROFILE;
    const parsed = JSON.parse(raw);
    // Ensure all domains exist in profile
    const mergedProficiency = { ...INITIAL_PROFILE.skillProficiency, ...parsed.skillProficiency };
    return { ...INITIAL_PROFILE, ...parsed, skillProficiency: mergedProficiency };
  } catch (err) {
    console.error('Failed to read profile from storage', err);
    return INITIAL_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to save profile', err);
  }
}

export function computeRank(xp: number, accuracy: number): UserRank {
  let highestRank: UserRank = 'Beginner';
  for (const item of RANK_THRESHOLDS) {
    if (xp >= item.minXp) {
      if (item.minAccuracy !== undefined) {
        if (accuracy >= item.minAccuracy) {
          highestRank = item.rank;
        }
      } else {
        highestRank = item.rank;
      }
    }
  }
  return highestRank;
}

export function addXpAndRecordAttempt(
  earnedXp: number,
  isCorrect: boolean,
  isPartial: boolean,
  domain: SkillDomain,
  scorePct: number
): { profile: UserProfile; rankUp: boolean; newRank?: UserRank } {
  const current = getStoredProfile();
  const today = calendarDate();

  // Update streak
  let newStreak = current.streak || 1;
  if (current.totalAttempted>0 && current.lastActiveDate !== today) {
    const lastDate = new Date(current.lastActiveDate);
    const currentDate = new Date(today);
    const diffDays = Math.round((currentDate.getTime() - lastDate.getTime()) / (1000 * 3600 * 24));
    if (diffDays === 1) {
      newStreak += 1;
    } else if (diffDays > 1) {
      newStreak = 1;
    }
  }

  const newTotalAttempted = current.totalAttempted + 1;
  const newTotalCorrect = current.totalCorrect + (isCorrect ? 1 : 0);
  const newTotalPartial = current.totalPartial + (isPartial ? 1 : 0);
  const newXp = current.xp + earnedXp;

  const overallAccuracy = Math.round((newTotalCorrect / newTotalAttempted) * 100);
  const previousRank = current.rank;
  const newRank = computeRank(newXp, overallAccuracy);
  const rankUp = newRank !== previousRank;

  // Update domain proficiency
  const domainData = current.skillProficiency[domain] || { attempted: 0, correct: 0, scoreSum: 0 };
  const updatedDomain = {
    attempted: domainData.attempted + 1,
    correct: domainData.correct + (isCorrect ? 1 : 0),
    scoreSum: domainData.scoreSum + scorePct
  };

  const achievements = [...current.unlockedAchievements];
  if (!achievements.includes('first_step')) achievements.push('first_step');
  if (newTotalAttempted >= 10 && !achievements.includes('ten_drills')) {
    achievements.push('ten_drills');
  }
  if (newTotalCorrect >= 25 && !achievements.includes('sharpshooter')) {
    achievements.push('sharpshooter');
  }
  if (newStreak >= 3 && !achievements.includes('streak_master')) {
    achievements.push('streak_master');
  }
  if (newXp >= 1500 && !achievements.includes('practitioner_club')) {
    achievements.push('practitioner_club');
  }

  const updatedProfile: UserProfile = {
    ...current,
    xp: newXp,
    rank: newRank,
    streak: newStreak,
    lastActiveDate: today,
    totalAttempted: newTotalAttempted,
    totalCorrect: newTotalCorrect,
    totalPartial: newTotalPartial,
    skillProficiency: {
      ...current.skillProficiency,
      [domain]: updatedDomain
    },
    unlockedAchievements: achievements
  };

  saveProfile(updatedProfile);
  return { profile: updatedProfile, rankUp, newRank: rankUp ? newRank : undefined };
}

// Mistake Log Storage
export function getStoredMistakes(): MistakeLogItem[] {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to read mistakes', err);
    return [];
  }
}

export function logMistake(item: Omit<MistakeLogItem, 'id' | 'date' | 'status' | 'reviewCount'>): void {
  const mistakes = getStoredMistakes();
  const existingIndex = mistakes.findIndex(
    m => m.topic === item.topic && m.questionText === item.questionText
  );

  const today = calendarDate();

  if (existingIndex >= 0) {
    mistakes[existingIndex] = {
      ...mistakes[existingIndex],
      userAnswer: item.userAnswer,
      date: today,
      status: 'Needs Practice',
      reviewCount: mistakes[existingIndex].reviewCount + 1
    };
  } else {
    const newEntry: MistakeLogItem = {
      ...item,
      id: 'mistake_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      date: today,
      status: 'Needs Practice',
      reviewCount: 0
    };
    mistakes.unshift(newEntry);
  }

  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(mistakes));
  } catch (err) {
    console.error('Failed to log mistake', err);
  }
}

export function updateMistakeStatus(id: string, newStatus: 'Needs Practice' | 'Reviewing' | 'Mastered'): void {
  const mistakes = getStoredMistakes();
  const updated = mistakes.map(m => (m.id === id ? { ...m, status: newStatus } : m));
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to update mistake status', err);
  }
}

export function deleteMistake(id: string): void {
  const mistakes = getStoredMistakes();
  const filtered = mistakes.filter(m => m.id !== id);
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to delete mistake', err);
  }
}

// Settings
export function getStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return INITIAL_SETTINGS;
    return { ...INITIAL_SETTINGS, ...JSON.parse(raw) };
  } catch (err) {
    return INITIAL_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings', err);
  }
}
