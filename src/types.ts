export type UserRole = 'ADMIN' | 'USER';
export type HabitFrequency = 'DAILY' | 'WEEKLY';
export type HabitStatusFilter = 'ALL' | 'NOT_DONE_TODAY' | 'DONE_TODAY';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
  habitCount?: number;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  frequency: HabitFrequency;
  targetCount: number;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  userId: string;
  logDate: string;
  completedCount: number;
  note: string;
  createdAt: string;
}

export interface HabitWithProgress {
  habit: Habit;
  todayCount: number;
  periodCount: number;
  completedToday: boolean;
  periodTargetMet: boolean;
  currentStreak: number;
  bestStreak: number;
  recentLogs: HabitLog[];
}

export interface HabitSuggestion {
  title: string;
  description: string;
  category: string;
  frequency: HabitFrequency;
  targetCount: number;
  selected: boolean;
}
