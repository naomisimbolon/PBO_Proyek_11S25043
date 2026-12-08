import type {
  Habit,
  HabitFrequency,
  HabitStatusFilter,
  HabitSuggestion,
  HabitWithProgress,
  UserProfile,
} from './types';

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  register: (payload: { name: string; username: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { username: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: (token: string) =>
    request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }, token),

  updateProfile: (token: string, payload: { name: string; bio: string }) =>
    request<{ user: UserProfile }>(
      '/api/profile',
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  uploadAvatar: (token: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ user: UserProfile }>('/api/profile/avatar', { method: 'POST', body: form }, token);
  },

  uploadCover: (token: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string }>('/api/uploads/cover', { method: 'POST', body: form }, token);
  },

  listHabits: (
    token: string,
    params: { status: HabitStatusFilter; frequency: 'ALL' | HabitFrequency; q: string }
  ) => {
    const qs = new URLSearchParams({
      status: params.status,
      frequency: params.frequency,
      q: params.q,
    });
    return request<{ habits: HabitWithProgress[]; today: string }>(`/api/habits?${qs}`, {}, token);
  },

  createHabit: (
    token: string,
    payload: {
      title: string;
      description: string;
      category: string;
      frequency: HabitFrequency;
      targetCount: number;
      coverImageUrl: string | null;
    }
  ) =>
    request<{ habit: Habit }>('/api/habits', { method: 'POST', body: JSON.stringify(payload) }, token),

  updateHabit: (
    token: string,
    id: string,
    payload: {
      title: string;
      description: string;
      category: string;
      frequency: HabitFrequency;
      targetCount: number;
      coverImageUrl: string | null;
    }
  ) =>
    request<{ habit: Habit }>(
      `/api/habits/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  deleteHabit: (token: string, id: string) =>
    request<{ ok: boolean }>(`/api/habits/${id}`, { method: 'DELETE' }, token),

  batchCreateHabits: (
    token: string,
    habits: Array<Omit<HabitSuggestion, 'selected'>>
  ) =>
    request<{ habits: Habit[] }>(
      '/api/habits/batch',
      { method: 'POST', body: JSON.stringify({ habits }) },
      token
    ),

  incrementLog: (token: string, habitId: string, note?: string) =>
    request<{ ok: boolean }>(
      `/api/habits/${habitId}/logs/increment`,
      {
        method: 'POST',
        ...(note ? { body: JSON.stringify({ note }) } : {}),
      },
      token
    ),

  decrementLog: (token: string, habitId: string) =>
    request<{ ok: boolean }>(`/api/habits/${habitId}/logs/decrement`, { method: 'POST' }, token),

  generateAiHabits: (token: string, prompt: string) =>
    request<{ suggestions: Array<Omit<HabitSuggestion, 'selected'>> }>(
      '/api/ai/generate-habits',
      { method: 'POST', body: JSON.stringify({ prompt }) },
      token
    ),

  adminListUsers: (token: string) =>
    request<{ users: UserProfile[] }>('/api/admin/users', {}, token),

  adminGetUserHabits: (token: string, userId: string) =>
    request<{ user: UserProfile; habits: HabitWithProgress[] }>(
      `/api/admin/users/${userId}/habits`,
      {},
      token
    ),
};
