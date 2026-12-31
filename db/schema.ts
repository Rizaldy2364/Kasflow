import { sql } from "drizzle-orm";
import { expenseTypes } from "../lib/expense-types";
import type { Allocation } from "../lib/settings";
import {
  bigint,
  boolean,
  check,
  jsonb,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const deletionLimits = pgTable("deletion_limits", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  scope: text("scope").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  attempts: integer("attempts").notNull().default(1),
}, table => [primaryKey({ columns: [table.userId, table.scope] })]);

export const profilePhotos = pgTable("profile_photos", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  mimeType: text("mime_type").notNull(),
  data: text("data").notNull(),
  version: text("version").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    defaultType: text("default_type", { enum: expenseTypes })
      .notNull()
      .default("needs"),
    icon: text("icon").notNull().default("tag"),
    isArchived: boolean("is_archived").notNull().default(false),
  },
  (table) => [index("categories_user_id_idx").on(table.userId)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    type: text("type", { enum: expenseTypes }).notNull(),
    spentOn: date("spent_on", { mode: "string" }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("expenses_user_spent_on_idx").on(table.userId, table.spentOn)],
);

const allocation = (name: string) => jsonb(name).$type<Allocation>().notNull()
  .default({ pctNeeds: 50, pctFun: 30, pctSaving: 20 });

export const incomes = pgTable(
  "incomes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    source: text("source", {
      enum: ["allowance", "salary", "bonus", "other"],
    }).notNull(),
    allocation: allocation("allocation"),
    receivedOn: date("received_on", { mode: "string" }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("incomes_user_received_on_idx").on(table.userId, table.receivedOn),
  ],
);

export const balanceAdjustments = pgTable(
  "balance_adjustments",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    allocation: allocation("allocation"),
    adjustedOn: date("adjusted_on", { mode: "string" }).notNull(),
    appTotal: bigint("app_total", { mode: "number" }).notNull(),
    actualTotal: bigint("actual_total", { mode: "number" }).notNull(),
    delta: bigint("delta", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("balance_adjustments_user_adjusted_on_idx").on(
      table.userId,
      table.adjustedOn,
    ),
  ],
);

export const settings = pgTable("settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  lastBackupAt: timestamp("last_backup_at", { withTimezone: true }),
  openingAllocation: allocation("opening_allocation"),
  openingBalance: bigint("opening_balance", { mode: "number" })
    .notNull()
    .default(0),
  carryOver: boolean("carry_over").notNull().default(true),
  pctNeeds: integer("pct_needs").notNull().default(50),
  pctFun: integer("pct_fun").notNull().default(30),
  pctSaving: integer("pct_saving").notNull().default(20),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
});

export const savingsGoals = pgTable("savings_goals", {
  id: serial("id").primaryKey(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  target: bigint("target", { mode: "number" }).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull().default(0),
}, table => [
  index("savings_goals_user_idx").on(table.userId),
  check("savings_goals_valid", sql`${table.target} > 0 AND ${table.amount} BETWEEN 0 AND ${table.target}`),
]);

export const savingsActivity = pgTable("savings_activity", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  goalId: integer("goal_id").notNull().references(() => savingsGoals.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["deposit", "release", "expense", "transfer"] }).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  balance: bigint("balance", { mode: "number" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("savings_activity_user_idx").on(table.userId, table.id),
  index("savings_activity_goal_idx").on(table.goalId, table.id),
  check("savings_activity_valid", sql`${table.amount} > 0 AND ${table.balance} >= 0
    AND ${table.kind} IN ('deposit','release','expense','transfer')`),
]);

export const fundTransfers = pgTable("fund_transfers", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  from: text("from_type", { enum: expenseTypes }).notNull(),
  to: text("to_type", { enum: expenseTypes }).notNull(),
  amount: bigint("amount", { mode: "number" }).notNull(),
  note: text("note"),
  date: date("transferred_on", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("fund_transfers_user_date_idx").on(table.userId, table.date),
  check("fund_transfers_valid", sql`${table.amount} > 0 AND ${table.from} <> ${table.to}
    AND ${table.from} IN ('needs','fun','savings') AND ${table.to} IN ('needs','fun','savings')`),
]);
