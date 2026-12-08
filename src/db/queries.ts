import crypto from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { habitLogs, habits, users } from './schema.ts';

export type UserRole = 'ADMIN' | 'USER';
export type HabitFrequency = 'DAILY' | 'WEEKLY';

export type DbUser = typeof users.$inferSelect;
export type DbHabit = typeof habits.$inferSelect;
export type DbHabitLog = typeof habitLogs.$inferSelect;

export async function findUserById(id: string): Promise<DbUser | undefined> {
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0];
  } catch (error) {
    console.error('Database query failed (findUserById):', error);
    throw new Error('Gagal membaca data pengguna dari basis data.', { cause: error });
  }
}

export async function findUserByUsername(username: string): Promise<DbUser | undefined> {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.username, username.toLowerCase()))
      .limit(1);
    return rows[0];
  } catch (error) {
    console.error('Database query failed (findUserByUsername):', error);
    throw new Error('Gagal membaca data akun dari basis data.', { cause: error });
  }
}

export async function upsertFirebaseUser(uid: string, email: string, name: string): Promise<DbUser> {
  try {
    const cleanUsername = email.split('@')[0]?.toLowerCase().replace(/[^a-z0-9._-]/g, '') || `user_${uid.slice(0, 8)}`;
    const result = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        uid,
        name: name || cleanUsername,
        username: cleanUsername,
        passwordHash: 'firebase_oauth',
        role: 'USER',
        bio: '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { name: name || cleanUsername },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database query failed (upsertFirebaseUser):', error);
    throw new Error('Gagal menyinkronkan akun pengguna.', { cause: error });
  }
}

export async function createUserRecord(input: {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: UserRole;
  bio: string;
}): Promise<DbUser> {
  try {
    const rows = await db
      .insert(users)
      .values({
        id: input.id,
        name: input.name,
        username: input.username.toLowerCase(),
        passwordHash: input.passwordHash,
        role: input.role,
        bio: input.bio,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed (createUserRecord):', error);
    throw new Error('Gagal menyimpan akun baru ke basis data.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: string,
  name: string,
  bio: string
): Promise<DbUser | undefined> {
  try {
    const rows = await db
      .update(users)
      .set({ name, bio })
      .where(eq(users.id, userId))
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed (updateUserProfile):', error);
    throw new Error('Gagal memperbarui profil pengguna.', { cause: error });
  }
}

export async function updateUserAvatar(userId: string, avatarUrl: string): Promise<DbUser | undefined> {
  try {
    const rows = await db
      .update(users)
      .set({ avatarUrl })
      .where(eq(users.id, userId))
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed (updateUserAvatar):', error);
    throw new Error('Gagal memperbarui foto profil.', { cause: error });
  }
}

export async function listAllUsersWithHabitCount() {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const counts = await db
      .select({
        userId: habits.userId,
        count: sql<number>`count(*)::int`,
      })
      .from(habits)
      .groupBy(habits.userId);
    const countMap = new Map(counts.map((c) => [c.userId, c.count]));
    return allUsers.map((u) => ({
      ...u,
      habitCount: countMap.get(u.id) ?? 0,
    }));
  } catch (error) {
    console.error('Database query failed (listAllUsersWithHabitCount):', error);
    throw new Error('Gagal memuat daftar pengguna.', { cause: error });
  }
}

export async function listHabitsByUser(userId: string): Promise<DbHabit[]> {
  try {
    return await db
      .select()
      .from(habits)
      .where(eq(habits.userId, userId))
      .orderBy(desc(habits.createdAt));
  } catch (error) {
    console.error('Database query failed (listHabitsByUser):', error);
    throw new Error('Gagal memuat daftar habit.', { cause: error });
  }
}

export async function listLogsByUser(userId: string): Promise<DbHabitLog[]> {
  try {
    return await db
      .select()
      .from(habitLogs)
      .where(eq(habitLogs.userId, userId))
      .orderBy(desc(habitLogs.logDate));
  } catch (error) {
    console.error('Database query failed (listLogsByUser):', error);
    throw new Error('Gagal memuat log penyelesaian habit.', { cause: error });
  }
}

export async function findHabitById(habitId: string): Promise<DbHabit | undefined> {
  try {
    const rows = await db.select().from(habits).where(eq(habits.id, habitId)).limit(1);
    return rows[0];
  } catch (error) {
    console.error('Database query failed (findHabitById):', error);
    throw new Error('Gagal membaca detail habit.', { cause: error });
  }
}

export async function insertHabit(input: {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  frequency: HabitFrequency;
  targetCount: number;
  coverImageUrl: string | null;
  createdAt?: Date;
}): Promise<DbHabit> {
  try {
    const now = input.createdAt ?? new Date();
    const rows = await db
      .insert(habits)
      .values({
        id: input.id,
        userId: input.userId,
        title: input.title,
        description: input.description,
        category: input.category,
        frequency: input.frequency,
        targetCount: input.targetCount,
        coverImageUrl: input.coverImageUrl,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed (insertHabit):', error);
    throw new Error('Gagal menambahkan habit ke basis data.', { cause: error });
  }
}

export async function updateHabitRecord(
  habitId: string,
  patch: {
    title: string;
    description: string;
    category: string;
    frequency: HabitFrequency;
    targetCount: number;
    coverImageUrl?: string | null;
  }
): Promise<DbHabit | undefined> {
  try {
    const updateValues: Partial<typeof habits.$inferInsert> = {
      title: patch.title,
      description: patch.description,
      category: patch.category,
      frequency: patch.frequency,
      targetCount: patch.targetCount,
      updatedAt: new Date(),
    };
    if (patch.coverImageUrl !== undefined) {
      updateValues.coverImageUrl = patch.coverImageUrl;
    }
    const rows = await db
      .update(habits)
      .set(updateValues)
      .where(eq(habits.id, habitId))
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed (updateHabitRecord):', error);
    throw new Error('Gagal memperbarui habit.', { cause: error });
  }
}

export async function deleteHabitRecord(habitId: string): Promise<void> {
  try {
    await db.delete(habits).where(eq(habits.id, habitId));
  } catch (error) {
    console.error('Database query failed (deleteHabitRecord):', error);
    throw new Error('Gagal menghapus habit.', { cause: error });
  }
}

export async function incrementHabitLogForDate(
  habitId: string,
  userId: string,
  logDate: string,
  note: string
): Promise<void> {
  try {
    await db
      .insert(habitLogs)
      .values({
        id: crypto.randomUUID(),
        habitId,
        userId,
        logDate,
        completedCount: 1,
        note,
      })
      .onConflictDoUpdate({
        target: [habitLogs.habitId, habitLogs.logDate],
        set: {
          completedCount: sql`${habitLogs.completedCount} + 1`,
          ...(note ? { note } : {}),
        },
      });
  } catch (error) {
    console.error('Database query failed (incrementHabitLogForDate):', error);
    throw new Error('Gagal mencatat progres habit.', { cause: error });
  }
}

export async function decrementHabitLogForDate(habitId: string, logDate: string): Promise<void> {
  try {
    const existing = await db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.logDate, logDate)))
      .limit(1);
    const row = existing[0];
    if (!row) return;
    if (row.completedCount <= 1) {
      await db.delete(habitLogs).where(eq(habitLogs.id, row.id));
    } else {
      await db
        .update(habitLogs)
        .set({ completedCount: row.completedCount - 1 })
        .where(eq(habitLogs.id, row.id));
    }
  } catch (error) {
    console.error('Database query failed (decrementHabitLogForDate):', error);
    throw new Error('Gagal memperbarui progres habit.', { cause: error });
  }
}

export async function insertRawHabitLog(input: {
  id: string;
  habitId: string;
  userId: string;
  logDate: string;
  completedCount: number;
  note: string;
}): Promise<void> {
  try {
    await db
      .insert(habitLogs)
      .values(input)
      .onConflictDoNothing({ target: [habitLogs.habitId, habitLogs.logDate] });
  } catch (error) {
    console.error('Database query failed (insertRawHabitLog):', error);
    throw new Error('Gagal menyimpan log awal habit.', { cause: error });
  }
}
