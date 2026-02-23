import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, bigint } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Status change logs table - tracks every status transition for tasks.
 */
export const statusChangeLogs = mysqlTable("status_change_logs", {
  id: int("id").autoincrement().primaryKey(),
  /** ClickUp task ID */
  taskId: varchar("taskId", { length: 64 }).notNull(),
  /** Task name / order number */
  taskName: varchar("taskName", { length: 255 }).notNull(),
  /** Previous status before the change */
  oldStatus: varchar("oldStatus", { length: 128 }).notNull(),
  /** New status after the change */
  newStatus: varchar("newStatus", { length: 128 }).notNull(),
  /** Who performed the change - user name or identifier */
  changedBy: varchar("changedBy", { length: 255 }).notNull().default("System"),
  /** User email if available */
  changedByEmail: varchar("changedByEmail", { length: 320 }),
  /** IP address of the requester */
  ipAddress: varchar("ipAddress", { length: 64 }),
  /** Timestamp of the change in milliseconds */
  changedAt: timestamp("changedAt").defaultNow().notNull(),
});

export type StatusChangeLog = typeof statusChangeLogs.$inferSelect;
export type InsertStatusChangeLog = typeof statusChangeLogs.$inferInsert;
