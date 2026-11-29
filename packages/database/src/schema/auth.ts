import { pgTable, text, boolean, timestamp, index } from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),

  name: text("name").notNull(),

  email: text("email").notNull().unique(),

  emailVerified: boolean("emailVerified").notNull().default(false),

  image: text("image"),

  // Username plugin fields.
  username: text("username").notNull().unique(),

  displayUsername: text("displayUsername"),

  createdAt: timestamp("createdAt").defaultNow().notNull(),

  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),

    expiresAt: timestamp("expiresAt").notNull(),

    token: text("token").notNull().unique(),

    createdAt: timestamp("createdAt").defaultNow().notNull(),

    updatedAt: timestamp("updatedAt").notNull(),

    ipAddress: text("ipAddress"),

    userAgent: text("userAgent"),

    userId: text("userId")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),

    accountId: text("accountId").notNull(),

    providerId: text("providerId").notNull(),

    userId: text("userId")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),

    accessToken: text("accessToken"),

    refreshToken: text("refreshToken"),

    idToken: text("idToken"),

    accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),

    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),

    scope: text("scope"),

    password: text("password"),

    createdAt: timestamp("createdAt").defaultNow().notNull(),

    updatedAt: timestamp("updatedAt").notNull(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),

    identifier: text("identifier").notNull(),

    value: text("value").notNull(),

    expiresAt: timestamp("expiresAt").notNull(),

    createdAt: timestamp("createdAt").defaultNow().notNull(),

    updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);
