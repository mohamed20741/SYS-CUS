import { eq, desc, like, and, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, statusChangeLogs, InsertStatusChangeLog, StatusChangeLog } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ========== Status Change Logs ==========

export async function insertStatusChangeLog(log: InsertStatusChangeLog): Promise<void> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot insert log: database not available");
    return;
  }

  await db.insert(statusChangeLogs).values(log);
}

export async function getStatusChangeLogs(params: {
  page?: number;
  limit?: number;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  changedBy?: string;
}): Promise<{ logs: StatusChangeLog[]; total: number; uniqueUsers: string[] }> {
  const db = await getDb();
  if (!db) {
    return { logs: [], total: 0, uniqueUsers: [] };
  }

  const page = params.page || 0;
  const limit = params.limit || 50;
  const offset = page * limit;

  const conditions = [];

  if (params.search) {
    conditions.push(
      sql`(${statusChangeLogs.taskName} LIKE ${`%${params.search}%`} OR ${statusChangeLogs.changedBy} LIKE ${`%${params.search}%`} OR ${statusChangeLogs.taskId} LIKE ${`%${params.search}%`})`
    );
  }

  if (params.dateFrom) {
    conditions.push(gte(statusChangeLogs.changedAt, new Date(params.dateFrom)));
  }

  if (params.dateTo) {
    const toDate = new Date(params.dateTo);
    toDate.setHours(23, 59, 59, 999);
    conditions.push(lte(statusChangeLogs.changedAt, toDate));
  }

  if (params.changedBy) {
    conditions.push(eq(statusChangeLogs.changedBy, params.changedBy));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [logs, countResult, usersResult] = await Promise.all([
    db
      .select()
      .from(statusChangeLogs)
      .where(whereClause)
      .orderBy(desc(statusChangeLogs.changedAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(statusChangeLogs)
      .where(whereClause),
    db
      .selectDistinct({ changedBy: statusChangeLogs.changedBy })
      .from(statusChangeLogs)
      .orderBy(statusChangeLogs.changedBy),
  ]);

  return {
    logs,
    total: Number(countResult[0]?.count || 0),
    uniqueUsers: usersResult.map(u => u.changedBy),
  };
}
