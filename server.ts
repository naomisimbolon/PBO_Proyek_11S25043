import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  createUserRecord,
  decrementHabitLogForDate,
  deleteHabitRecord,
  findHabitById,
  findUserById,
  findUserByUsername,
  incrementHabitLogForDate,
  insertHabit,
  insertRawHabitLog,
  listAllUsersWithHabitCount,
  listHabitsByUser,
  listLogsByUser,
  updateHabitRecord,
  updateUserAvatar,
  updateUserProfile,
  upsertFirebaseUser,
  type DbHabit,
  type DbHabitLog,
  type DbUser,
  type HabitFrequency,
} from './src/db/queries.ts';

interface SessionEntry {
  userId: string;
  expiresAt: number;
}

interface AuthedRequest extends Request {
  authUser?: DbUser;
  authToken?: string;
}

const PORT = 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const DEFAULT_ADMIN_SCRYPT_HASH =
  'scrypt$d5d39dad1903146b71c49da36d64c6aa$7bb76a870b56de316144a00e399d484a829769f32a88c3ee8c242771f8445a95d1cf8d8ffb77ec3590a8fd82685ba23e9ab9a92fab906bcd34d28d213de59426';

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// --- Password Hashing (per-user salt + scrypt) ---
function hashPassword(raw: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(raw, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(raw: string, stored: string): boolean {
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expected] = parts;
    const actual = crypto.scryptSync(raw, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
  }
  return false;
}

// --- Date & Streak Helpers ---
function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseLocalDate(yyyyMmDd: string): Date {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(yyyyMmDd: string, delta: number): string {
  const d = parseLocalDate(yyyyMmDd);
  d.setDate(d.getDate() + delta);
  return formatLocalDate(d);
}

function weekStartMonday(yyyyMmDd: string): string {
  const d = parseLocalDate(yyyyMmDd);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatLocalDate(d);
}

function serializeHabit(h: DbHabit) {
  return {
    id: h.id,
    userId: h.userId,
    title: h.title,
    description: h.description,
    category: h.category,
    frequency: (h.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY') as HabitFrequency,
    targetCount: h.targetCount,
    coverImageUrl: h.coverImageUrl,
    createdAt: h.createdAt.toISOString(),
    updatedAt: h.updatedAt.toISOString(),
  };
}

function serializeLog(l: DbHabitLog) {
  return {
    id: l.id,
    habitId: l.habitId,
    userId: l.userId,
    logDate: l.logDate,
    completedCount: l.completedCount,
    note: l.note,
    createdAt: l.createdAt.toISOString(),
  };
}

function evaluateHabitProgress(habit: DbHabit, logs: DbHabitLog[], todayStr: string) {
  const dailyTotals = new Map<string, number>();
  for (const log of logs) {
    dailyTotals.set(log.logDate, (dailyTotals.get(log.logDate) ?? 0) + log.completedCount);
  }
  const todayCount = dailyTotals.get(todayStr) ?? 0;
  const target = Math.max(1, habit.targetCount);
  const serializedHabit = serializeHabit(habit);

  if (habit.frequency === 'DAILY') {
    const completedToday = todayCount >= target;
    let cursor = completedToday ? todayStr : addDays(todayStr, -1);
    let currentStreak = 0;
    while ((dailyTotals.get(cursor) ?? 0) >= target) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }

    const metDays = Array.from(dailyTotals.entries())
      .filter(([, cnt]) => cnt >= target)
      .map(([dt]) => dt)
      .sort();
    let bestStreak = currentStreak;
    let run = 0;
    let prev: string | null = null;
    for (const day of metDays) {
      if (prev && addDays(prev, 1) === day) {
        run += 1;
      } else {
        run = 1;
      }
      bestStreak = Math.max(bestStreak, run);
      prev = day;
    }

    return {
      habit: serializedHabit,
      todayCount,
      periodCount: todayCount,
      completedToday,
      periodTargetMet: completedToday,
      currentStreak,
      bestStreak,
      recentLogs: logs.slice(0, 14).map(serializeLog),
    };
  } else {
    const currentWeek = weekStartMonday(todayStr);
    const weeklyTotals = new Map<string, number>();
    for (const [dt, cnt] of dailyTotals.entries()) {
      const ws = weekStartMonday(dt);
      weeklyTotals.set(ws, (weeklyTotals.get(ws) ?? 0) + cnt);
    }
    const weekCount = weeklyTotals.get(currentWeek) ?? 0;
    const weekMet = weekCount >= target;
    const completedToday = todayCount > 0 || weekMet;

    let cursor = weekMet ? currentWeek : addDays(currentWeek, -7);
    let currentStreak = 0;
    while ((weeklyTotals.get(cursor) ?? 0) >= target) {
      currentStreak += 1;
      cursor = addDays(cursor, -7);
    }

    const metWeeks = Array.from(weeklyTotals.entries())
      .filter(([, cnt]) => cnt >= target)
      .map(([ws]) => ws)
      .sort();
    let bestStreak = currentStreak;
    let run = 0;
    let prev: string | null = null;
    for (const ws of metWeeks) {
      if (prev && addDays(prev, 7) === ws) {
        run += 1;
      } else {
        run = 1;
      }
      bestStreak = Math.max(bestStreak, run);
      prev = ws;
    }

    return {
      habit: serializedHabit,
      todayCount,
      periodCount: weekCount,
      completedToday,
      periodTargetMet: weekMet,
      currentStreak,
      bestStreak,
      recentLogs: logs.slice(0, 14).map(serializeLog),
    };
  }
}

async function seedStarterHabitsForUser(userId: string): Promise<void> {
  const existing = await listHabitsByUser(userId);
  if (existing.length > 0) return;

  const today = formatLocalDate(new Date());
  const now = Date.now();

  const starterHabits: Array<{
    title: string;
    description: string;
    category: string;
    frequency: HabitFrequency;
    targetCount: number;
    coverImageUrl: string;
    createdOffsetMs: number;
    logs: Array<{ dayOffset: number; count: number; note: string }>;
  }> = [
    {
      title: 'Sesi Deep Coding & Fokus Belajar',
      description: 'Menyelesaikan minimal 1 sesi belajar terfokus tanpa distraksi notifikasi.',
      category: 'Belajar',
      frequency: 'DAILY',
      targetCount: 1,
      coverImageUrl: '/src/assets/images/habit_coding_focus_1796390007621.jpg',
      createdOffsetMs: -1000,
      logs: [
        { dayOffset: -2, count: 1, note: 'Modul 1 selesai' },
        { dayOffset: -1, count: 1, note: 'Latihan harian tuntas' },
      ],
    },
    {
      title: 'Membaca Buku Teknis 20 Halaman',
      description: 'Membaca buku pengembangan diri atau rekayasa perangkat lunak secara rutin.',
      category: 'Produktivitas',
      frequency: 'DAILY',
      targetCount: 1,
      coverImageUrl: '/src/assets/images/habit_deep_reading_1796390008342.jpg',
      createdOffsetMs: -60_000,
      logs: [
        { dayOffset: -3, count: 1, note: 'Bab arsitektur' },
        { dayOffset: -1, count: 1, note: 'Catatan ringkasan' },
      ],
    },
    {
      title: 'Lari Pagi di Hutan Pinus',
      description: 'Jogging ringan 30 menit sebanyak 3 kali dalam seminggu untuk menjaga stamina.',
      category: 'Kesehatan',
      frequency: 'WEEKLY',
      targetCount: 3,
      coverImageUrl: '/src/assets/images/habit_morning_run_1796390008134.jpg',
      createdOffsetMs: -120_000,
      logs: [
        { dayOffset: -7, count: 3, note: 'Target pekan lalu tercapai' },
        { dayOffset: -2, count: 1, note: 'Sesi 1 minggu ini' },
        { dayOffset: 0, count: 1, note: 'Sesi pagi selesai' },
      ],
    },
    {
      title: 'Hidrasi Minum Air 8 Gelas',
      description: 'Memenuhi asupan air mineral harian minimal 2 liter (2 sesi pencatatan per hari).',
      category: 'Kesehatan',
      frequency: 'DAILY',
      targetCount: 2,
      coverImageUrl: '/src/assets/images/habit_mindful_hydration_1796390009416.jpg',
      createdOffsetMs: -180_000,
      logs: [
        { dayOffset: -4, count: 2, note: 'Tercapai' },
        { dayOffset: -3, count: 2, note: 'Tercapai' },
        { dayOffset: -2, count: 2, note: 'Tercapai' },
        { dayOffset: -1, count: 2, note: 'Tercapai' },
        { dayOffset: 0, count: 2, note: 'Tuntas hari ini' },
      ],
    },
  ];

  for (const item of starterHabits) {
    const habitId = crypto.randomUUID();
    await insertHabit({
      id: habitId,
      userId,
      title: item.title,
      description: item.description,
      category: item.category,
      frequency: item.frequency,
      targetCount: item.targetCount,
      coverImageUrl: item.coverImageUrl,
      createdAt: new Date(now + item.createdOffsetMs),
    });
    for (const log of item.logs) {
      await insertRawHabitLog({
        id: crypto.randomUUID(),
        habitId,
        userId,
        logDate: addDays(today, log.dayOffset),
        completedCount: log.count,
        note: log.note,
      });
    }
  }
}

async function ensureAdminSeededOnDemand(): Promise<DbUser> {
  const rootUsername = (process.env.ROOT_ADMIN_USERNAME?.trim() || 'admin').toLowerCase();
  const rootPassword = process.env.ROOT_ADMIN_PASSWORD?.trim();
  const rootName = process.env.ROOT_ADMIN_NAME?.trim() || 'Administrator';

  let admin = await findUserByUsername(rootUsername);
  if (!admin) {
    admin = await createUserRecord({
      id: crypto.randomUUID(),
      name: rootName,
      username: rootUsername,
      passwordHash: rootPassword ? hashPassword(rootPassword) : DEFAULT_ADMIN_SCRYPT_HASH,
      role: 'ADMIN',
      bio: 'Administrator sistem Habit Tracker',
    });
    await seedStarterHabitsForUser(admin.id);
  }
  return admin;
}

// --- In-Memory Session Store ---
const sessions = new Map<string, SessionEntry>();

function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24,
  });
  return token;
}

function sanitizeUser(u: DbUser, habitCount?: number) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    role: u.role === 'ADMIN' ? 'ADMIN' : 'USER',
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt.toISOString(),
    ...(habitCount !== undefined ? { habitCount } : {}),
  };
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();

  // Check in-memory session token first
  const entry = sessions.get(token);
  if (entry && entry.expiresAt >= Date.now()) {
    try {
      const user = await findUserById(entry.userId);
      if (user) {
        req.authUser = user;
        req.authToken = token;
        next();
        return;
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal memverifikasi sesi.';
      res.status(500).json({ error: msg });
      return;
    }
  }

  // Also allow Firebase ID token verification if provided
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const user = await upsertFirebaseUser(
      decoded.uid,
      decoded.email ?? '',
      decoded.name ?? ''
    );
    req.authUser = user;
    req.authToken = token;
    next();
  } catch {
    sessions.delete(token);
    res.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa. Silakan masuk kembali.' });
  }
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'ADMIN') {
    res.status(403).json({ error: 'Akses ditolak: hanya Administrator yang diizinkan.' });
    return;
  }
  next();
}

// --- Multer Upload (memory + strict path confinement) ---
const ALLOWED_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function storeUploadedFile(folder: string, originalName: string, buffer: Buffer): string {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'misc';
  const dotIdx = originalName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? originalName.slice(dotIdx + 1).toLowerCase() : '';
  if (!ALLOWED_EXTS.has(ext)) {
    throw new Error('Format file harus PNG, JPG, JPEG, WEBP, atau GIF.');
  }
  const targetDir = path.resolve(UPLOADS_DIR, safeFolder);
  if (!targetDir.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Direktori unggahan tidak valid.');
  }
  fs.mkdirSync(targetDir, { recursive: true });
  const storedName = `${crypto.randomUUID()}.${ext}`;
  const destination = path.resolve(targetDir, storedName);
  if (!destination.startsWith(targetDir + path.sep)) {
    throw new Error('Jalur berkas unggahan tidak valid.');
  }
  fs.writeFileSync(destination, buffer);
  return `/uploads/${safeFolder}/${storedName}`;
}

// --- Gemini AI Client (Server-side only) ---
function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada Secrets panel AI Studio.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// --- Express App ---
const app = express();
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Auth Routes (Username + Password backed by PostgreSQL)
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      return;
    }
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({
        error: 'Username minimal 3 karakter (hanya huruf, angka, titik, garis bawah, atau tanda hubung).',
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    const existing = await findUserByUsername(username);
    if (existing) {
      res.status(409).json({ error: 'Username sudah digunakan.' });
      return;
    }

    const user = await createUserRecord({
      id: crypto.randomUUID(),
      name,
      username,
      passwordHash: hashPassword(password),
      role: 'USER',
      bio: '',
    });
    await seedStarterHabitsForUser(user.id);

    const token = createSession(user.id);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal mendaftarkan akun.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const username =
      typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Username dan kata sandi wajib diisi.' });
      return;
    }

    const defaultAdminUsername = (process.env.ROOT_ADMIN_USERNAME?.trim() || 'admin').toLowerCase();
    if (username === defaultAdminUsername) {
      await ensureAdminSeededOnDemand();
    }

    const user = await findUserByUsername(username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Username atau kata sandi salah.' });
      return;
    }

    const token = createSession(user.id);
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal masuk ke sistem.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res: Response) => {
  if (req.authToken) {
    sessions.delete(req.authToken);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({ user: sanitizeUser(req.authUser!) });
});

// Profile Routes
app.put('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Nama wajib diisi.' });
      return;
    }
    const updated = await updateUserProfile(req.authUser!.id, name, bio);
    if (!updated) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui profil.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/profile/avatar', requireAuth, upload.single('file'), async (req: AuthedRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Berkas gambar belum dipilih.' });
      return;
    }
    const avatarUrl = storeUploadedFile('avatars', req.file.originalname, req.file.buffer);
    const updated = await updateUserAvatar(req.authUser!.id, avatarUrl);
    if (!updated) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengunggah avatar';
    res.status(400).json({ error: msg });
  }
});

// Upload Cover Image
app.post('/api/uploads/cover', requireAuth, upload.single('file'), (req: AuthedRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Berkas gambar belum dipilih.' });
      return;
    }
    const url = storeUploadedFile('covers', req.file.originalname, req.file.buffer);
    res.json({ url });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengunggah cover habit';
    res.status(400).json({ error: msg });
  }
});

// Habits CRUD & Filtering (default newest first)
app.get('/api/habits', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const freqFilter = typeof req.query.frequency === 'string' ? req.query.frequency : 'ALL';
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const todayStr = formatLocalDate(new Date());

    const [userHabits, userLogs] = await Promise.all([
      listHabitsByUser(req.authUser!.id),
      listLogsByUser(req.authUser!.id),
    ]);

    const logsByHabit = new Map<string, DbHabitLog[]>();
    for (const log of userLogs) {
      const arr = logsByHabit.get(log.habitId) ?? [];
      arr.push(log);
      logsByHabit.set(log.habitId, arr);
    }

    const evaluated = userHabits
      .filter((h) => freqFilter === 'ALL' || h.frequency === freqFilter)
      .filter(
        (h) =>
          !search ||
          h.title.toLowerCase().includes(search) ||
          h.category.toLowerCase().includes(search) ||
          h.description.toLowerCase().includes(search)
      )
      .map((h) => evaluateHabitProgress(h, logsByHabit.get(h.id) ?? [], todayStr))
      .filter((item) => {
        if (statusFilter === 'DONE_TODAY') return item.completedToday;
        if (statusFilter === 'NOT_DONE_TODAY') return !item.completedToday;
        return true;
      });

    res.json({ habits: evaluated, today: todayStr });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat daftar habit.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/habits', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category =
      typeof req.body?.category === 'string' && req.body.category.trim()
        ? req.body.category.trim()
        : 'Umum';
    const frequency: HabitFrequency = req.body?.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY';
    const targetCount = Math.max(1, Number(req.body?.targetCount) || 1);
    const coverImageUrl =
      typeof req.body?.coverImageUrl === 'string' && req.body.coverImageUrl.trim()
        ? req.body.coverImageUrl.trim()
        : null;

    if (!title) {
      res.status(400).json({ error: 'Judul habit wajib diisi.' });
      return;
    }

    const habit = await insertHabit({
      id: crypto.randomUUID(),
      userId: req.authUser!.id,
      title,
      description,
      category,
      frequency,
      targetCount,
      coverImageUrl,
    });
    res.status(201).json({ habit: serializeHabit(habit) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal menambahkan habit.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/habits/batch', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const items = Array.isArray(req.body?.habits) ? req.body.habits : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Pilih minimal satu habit untuk disimpan.' });
      return;
    }

    const created = [];
    const baseTime = Date.now();
    for (let idx = 0; idx < items.length; idx++) {
      const raw = items[idx] as Record<string, unknown>;
      const title = typeof raw?.title === 'string' ? raw.title.trim() : '';
      if (!title) continue;
      const description = typeof raw?.description === 'string' ? raw.description.trim() : '';
      const category =
        typeof raw?.category === 'string' && raw.category.trim() ? raw.category.trim() : 'Umum';
      const frequency: HabitFrequency = raw?.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY';
      const targetCount = Math.max(1, Number(raw?.targetCount) || 1);
      const habit = await insertHabit({
        id: crypto.randomUUID(),
        userId: req.authUser!.id,
        title,
        description,
        category,
        frequency,
        targetCount,
        coverImageUrl: null,
        createdAt: new Date(baseTime + idx),
      });
      created.push(serializeHabit(habit));
    }

    res.status(201).json({ habits: created });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal menyimpan habit batch.';
    res.status(500).json({ error: msg });
  }
});

app.put('/api/habits/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const habit = await findHabitById(req.params.id);
    if (!habit) {
      res.status(404).json({ error: 'Habit tidak ditemukan.' });
      return;
    }
    if (habit.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda tidak berhak mengubah habit pengguna lain.' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'Judul habit wajib diisi.' });
      return;
    }

    const updated = await updateHabitRecord(habit.id, {
      title,
      description: typeof req.body?.description === 'string' ? req.body.description.trim() : '',
      category:
        typeof req.body?.category === 'string' && req.body.category.trim()
          ? req.body.category.trim()
          : 'Umum',
      frequency: req.body?.frequency === 'WEEKLY' ? 'WEEKLY' : 'DAILY',
      targetCount: Math.max(1, Number(req.body?.targetCount) || 1),
      coverImageUrl:
        req.body?.coverImageUrl !== undefined
          ? typeof req.body.coverImageUrl === 'string' && req.body.coverImageUrl.trim()
            ? req.body.coverImageUrl.trim()
            : null
          : undefined,
    });
    res.json({ habit: updated ? serializeHabit(updated) : null });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memperbarui habit.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/habits/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const habit = await findHabitById(req.params.id);
    if (!habit) {
      res.status(404).json({ error: 'Habit tidak ditemukan.' });
      return;
    }
    if (habit.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda tidak berhak menghapus habit pengguna lain.' });
      return;
    }
    await deleteHabitRecord(habit.id);
    res.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal menghapus habit.';
    res.status(500).json({ error: msg });
  }
});

// Habit Completion Logs
app.post('/api/habits/:id/logs/increment', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const habit = await findHabitById(req.params.id);
    if (!habit) {
      res.status(404).json({ error: 'Habit tidak ditemukan.' });
      return;
    }
    if (habit.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda tidak berhak mencatat progres habit pengguna lain.' });
      return;
    }
    const todayStr = formatLocalDate(new Date());
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
    await incrementHabitLogForDate(habit.id, req.authUser!.id, todayStr, note);
    res.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal mencatat progres.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/habits/:id/logs/decrement', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const habit = await findHabitById(req.params.id);
    if (!habit) {
      res.status(404).json({ error: 'Habit tidak ditemukan.' });
      return;
    }
    if (habit.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda tidak berhak mengubah progres habit pengguna lain.' });
      return;
    }
    const todayStr = formatLocalDate(new Date());
    await decrementHabitLogForDate(habit.id, todayStr);
    res.json({ ok: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal mengurangi progres.';
    res.status(500).json({ error: msg });
  }
});

// Admin Read-Only Routes
app.get('/api/admin/users', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const allUsers = await listAllUsersWithHabitCount();
    res.json({ users: allUsers.map((u) => sanitizeUser(u, u.habitCount)) });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat daftar pengguna.';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/admin/users/:userId/habits', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const targetUser = await findUserById(req.params.userId);
    if (!targetUser) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const todayStr = formatLocalDate(new Date());
    const [targetHabits, targetLogs] = await Promise.all([
      listHabitsByUser(targetUser.id),
      listLogsByUser(targetUser.id),
    ]);
    const logsByHabit = new Map<string, DbHabitLog[]>();
    for (const log of targetLogs) {
      const arr = logsByHabit.get(log.habitId) ?? [];
      arr.push(log);
      logsByHabit.set(log.habitId, arr);
    }
    const habits = targetHabits.map((h) =>
      evaluateHabitProgress(h, logsByHabit.get(h.id) ?? [], todayStr)
    );
    res.json({ user: sanitizeUser(targetUser), habits });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Gagal memuat habit pengguna.';
    res.status(500).json({ error: msg });
  }
});

// Server-Side AI Habit Generator
app.post('/api/ai/generate-habits', requireAuth, async (req: AuthedRequest, res: Response) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  if (!prompt) {
    res.status(400).json({ error: 'Tuliskan tujuan atau konteks kebiasaan Anda terlebih dahulu.' });
    return;
  }

  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Tujuan pengguna: ${prompt}`,
      config: {
        systemInstruction:
          'Kamu adalah perencana kebiasaan (Habit Tracker) berbahasa Indonesia. Hasilkan 3 sampai 5 rekomendasi habit yang konkret, terukur, dan realistis. Pilih frekuensi DAILY (harian) atau WEEKLY (mingguan) dan targetCount bilangan bulat >= 1.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            habits: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Judul habit singkat dan jelas' },
                  description: { type: Type.STRING, description: 'Deskripsi langkah pelaksanaan praktis' },
                  category: { type: Type.STRING, description: 'Kategori seperti Kesehatan, Belajar, Produktivitas, Mindfulness, atau Keuangan' },
                  frequency: { type: Type.STRING, description: 'DAILY atau WEEKLY' },
                  targetCount: { type: Type.INTEGER, description: 'Jumlah target per periode (>= 1)' },
                },
                required: ['title', 'description', 'category', 'frequency', 'targetCount'],
              },
            },
          },
          required: ['habits'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      habits?: Array<{
        title?: string;
        description?: string;
        category?: string;
        frequency?: string;
        targetCount?: number;
      }>;
    };

    const suggestions = (parsed.habits ?? [])
      .filter((h) => typeof h.title === 'string' && h.title.trim().length > 0)
      .map((h) => ({
        title: String(h.title).trim(),
        description: String(h.description ?? '').trim(),
        category: String(h.category ?? 'Umum').trim() || 'Umum',
        frequency: String(h.frequency ?? 'DAILY').toUpperCase() === 'WEEKLY' ? 'WEEKLY' : 'DAILY',
        targetCount: Math.max(1, Number(h.targetCount) || 1),
      }));

    if (suggestions.length === 0) {
      res.status(502).json({ error: 'Model AI tidak mengembalikan daftar rekomendasi habit.' });
      return;
    }

    res.json({ suggestions });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghasilkan rekomendasi habit dengan AI.';
    res.status(500).json({ error: message });
  }
});

// Vite Middleware / Static Production Serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Naomi Habit Tracker running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
