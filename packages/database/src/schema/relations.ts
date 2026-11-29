import { relations } from "drizzle-orm";

import { user, session, account, verification } from "./auth.js";

import { playerProfiles } from "./profiles.js";
import { playerStatistics } from "./statistics.js";

import { matches } from "./matches.js";
import { matchParticipants } from "./match-participants.js";

import { bearSpecies } from "./bears.js";
import { abilities, bearSpeciesAbilities } from "./abilities.js";

import { foodCategories } from "./food-categories.js";
import { foods } from "./foods.js";

// ==========================================
// AUTHENTICATION RELATIONS
// ==========================================

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),

  accounts: many(account),

  profile: one(playerProfiles),

  statistics: one(playerStatistics),

  matchParticipations: many(matchParticipants),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// ==========================================
// PLAYER RELATIONS
// ==========================================

export const playerProfilesRelations = relations(playerProfiles, ({ one }) => ({
  user: one(user, {
    fields: [playerProfiles.userId],
    references: [user.id],
  }),
}));

export const playerStatisticsRelations = relations(
  playerStatistics,
  ({ one }) => ({
    user: one(user, {
      fields: [playerStatistics.userId],
      references: [user.id],
    }),
  }),
);

// ==========================================
// MATCH RELATIONS
// ==========================================

export const matchesRelations = relations(matches, ({ many }) => ({
  participants: many(matchParticipants),
}));

export const matchParticipantsRelations = relations(
  matchParticipants,
  ({ one }) => ({
    match: one(matches, {
      fields: [matchParticipants.matchId],
      references: [matches.id],
    }),

    user: one(user, {
      fields: [matchParticipants.userId],
      references: [user.id],
    }),

    bearSpecies: one(bearSpecies, {
      fields: [matchParticipants.selectedBearSpeciesId],
      references: [bearSpecies.id],
    }),
  }),
);

// ==========================================
// BEAR SPECIES RELATIONS
// ==========================================

export const bearSpeciesRelations = relations(bearSpecies, ({ many }) => ({
  abilities: many(bearSpeciesAbilities),

  matchParticipations: many(matchParticipants),
}));

export const abilitiesRelations = relations(abilities, ({ many }) => ({
  bearSpecies: many(bearSpeciesAbilities),
}));

export const bearSpeciesAbilitiesRelations = relations(
  bearSpeciesAbilities,
  ({ one }) => ({
    bearSpecies: one(bearSpecies, {
      fields: [bearSpeciesAbilities.speciesId],
      references: [bearSpecies.id],
    }),

    ability: one(abilities, {
      fields: [bearSpeciesAbilities.abilityId],
      references: [abilities.id],
    }),
  }),
);

// ==========================================
// FOOD RELATIONS
// ==========================================

export const foodCategoriesRelations = relations(
  foodCategories,
  ({ many }) => ({
    foods: many(foods),
  }),
);

export const foodsRelations = relations(foods, ({ one }) => ({
  category: one(foodCategories, {
    fields: [foods.categoryId],
    references: [foodCategories.id],
  }),
}));
