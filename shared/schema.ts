import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  boolean,
  decimal,
  uuid,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// D&D Characters
export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name", { length: 100 }).notNull(),
  race: varchar("race", { length: 50 }).notNull(),
  characterClass: varchar("character_class", { length: 50 }).notNull(),
  level: integer("level").notNull().default(1),
  
  // D&D 3.5 Ability Scores
  strength: integer("strength").notNull().default(10),
  dexterity: integer("dexterity").notNull().default(10),
  constitution: integer("constitution").notNull().default(10),
  intelligence: integer("intelligence").notNull().default(10),
  wisdom: integer("wisdom").notNull().default(10),
  charisma: integer("charisma").notNull().default(10),
  
  // Health and Experience
  currentHp: integer("current_hp").notNull().default(8),
  maxHp: integer("max_hp").notNull().default(8),
  currentMp: integer("current_mp").notNull().default(0),
  maxMp: integer("max_mp").notNull().default(0),
  experience: integer("experience").notNull().default(0),
  
  // Currency
  goldPieces: integer("gold_pieces").notNull().default(0),
  silverPieces: integer("silver_pieces").notNull().default(0),
  copperPieces: integer("copper_pieces").notNull().default(0),
  
  // Location
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  currentLocation: varchar("current_location", { length: 200 }),
  
  // Meta
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Guilds
export const guilds = pgTable("guilds", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  leaderId: integer("leader_id").notNull().references(() => characters.id),
  level: integer("level").notNull().default(1),
  treasury: integer("treasury").notNull().default(0),
  maxMembers: integer("max_members").notNull().default(20),
  territory: jsonb("territory"), // Store territory boundaries
  createdAt: timestamp("created_at").defaultNow(),
});

// Guild Members
export const guildMembers = pgTable("guild_members", {
  id: serial("id").primaryKey(),
  guildId: integer("guild_id").notNull().references(() => guilds.id),
  characterId: integer("character_id").notNull().references(() => characters.id),
  rank: varchar("rank", { length: 50 }).notNull().default("Member"),
  joinedAt: timestamp("joined_at").defaultNow(),
  contribution: integer("contribution").notNull().default(0),
});

// Parties
export const parties = pgTable("parties", {
  id: serial("id").primaryKey(),
  leaderId: integer("leader_id").notNull().references(() => characters.id),
  name: varchar("name", { length: 100 }),
  maxSize: integer("max_size").notNull().default(6),
  createdAt: timestamp("created_at").defaultNow(),
});

// Party Members
export const partyMembers = pgTable("party_members", {
  id: serial("id").primaryKey(),
  partyId: integer("party_id").notNull().references(() => parties.id),
  characterId: integer("character_id").notNull().references(() => characters.id),
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Friends System
export const friendships = pgTable("friendships", {
  id: serial("id").primaryKey(),
  requesterId: integer("requester_id").notNull().references(() => characters.id),
  addresseeId: integer("addressee_id").notNull().references(() => characters.id),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, accepted, blocked
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Items
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  type: varchar("type", { length: 50 }).notNull(), // weapon, armor, consumable, material, etc.
  rarity: varchar("rarity", { length: 20 }).notNull().default("common"),
  value: integer("value").notNull().default(0), // in copper pieces
  stackable: boolean("stackable").notNull().default(false),
  maxStack: integer("max_stack").notNull().default(1),
  properties: jsonb("properties"), // Store item stats, requirements, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

// Character Inventory
export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").notNull().references(() => characters.id),
  itemId: integer("item_id").notNull().references(() => items.id),
  quantity: integer("quantity").notNull().default(1),
  equipped: boolean("equipped").notNull().default(false),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

// Crafting Recipes
export const recipes = pgTable("recipes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  skill: varchar("skill", { length: 50 }).notNull(), // alchemy, smithing, cooking, etc.
  difficulty: integer("difficulty").notNull().default(1),
  resultItemId: integer("result_item_id").notNull().references(() => items.id),
  resultQuantity: integer("result_quantity").notNull().default(1),
  materials: jsonb("materials").notNull(), // Array of {itemId, quantity}
  createdAt: timestamp("created_at").defaultNow(),
});

// Character Skills/Crafting Progress
export const characterSkills = pgTable("character_skills", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").notNull().references(() => characters.id),
  skill: varchar("skill", { length: 50 }).notNull(),
  level: integer("level").notNull().default(0),
  experience: integer("experience").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Pets/Followers
export const pets = pgTable("pets", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => characters.id),
  name: varchar("name", { length: 100 }).notNull(),
  species: varchar("species", { length: 50 }).notNull(),
  level: integer("level").notNull().default(1),
  loyalty: integer("loyalty").notNull().default(50),
  hunger: integer("hunger").notNull().default(100),
  health: integer("health").notNull().default(100),
  experience: integer("experience").notNull().default(0),
  abilities: jsonb("abilities"), // Special pet abilities
  isActive: boolean("is_active").notNull().default(false),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

// Quests
export const quests = pgTable("quests", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // daily, weekly, monthly, side
  difficulty: integer("difficulty").notNull().default(1),
  requirements: jsonb("requirements"), // Level, location, items, etc.
  objectives: jsonb("objectives").notNull(), // Array of objectives
  rewards: jsonb("rewards").notNull(), // Experience, items, currency
  location: varchar("location", { length: 200 }),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Character Quest Progress
export const questProgress = pgTable("quest_progress", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").notNull().references(() => characters.id),
  questId: integer("quest_id").notNull().references(() => quests.id),
  status: varchar("status", { length: 20 }).notNull().default("in_progress"), // in_progress, completed, failed
  progress: jsonb("progress").notNull().default({}), // Track objective completion
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Resource Nodes (for mining, gathering)
export const resourceNodes = pgTable("resource_nodes", {
  id: serial("id").primaryKey(),
  type: varchar("type", { length: 50 }).notNull(), // iron_ore, herb_patch, etc.
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  respawnTime: integer("respawn_time").notNull().default(3600), // seconds
  lastHarvested: timestamp("last_harvested"),
  resources: jsonb("resources").notNull(), // What can be gathered
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Monster Spawns
export const monsters = pgTable("monsters", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  species: varchar("species", { length: 50 }).notNull(),
  level: integer("level").notNull().default(1),
  hitPoints: integer("hit_points").notNull().default(10),
  currentHp: integer("current_hp").notNull().default(10), // For tracking health in combat
  stats: jsonb("stats").notNull(), // D&D stats
  lootTable: jsonb("loot_table"), // Possible drops
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  respawnTime: integer("respawn_time").notNull().default(1800), // seconds
  lastKilled: timestamp("last_killed"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Combat Sessions - for tracking ongoing cooperative battles
export const combatSessions = pgTable("combat_sessions", {
  id: serial("id").primaryKey(),
  monsterId: integer("monster_id").notNull().references(() => monsters.id),
  partyId: integer("party_id").references(() => parties.id), // null for solo combat
  participants: jsonb("participants").notNull(), // Array of character IDs with initiative order
  currentTurn: integer("current_turn").notNull().default(0), // Index in participants array
  roundNumber: integer("round_number").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  lastAction: timestamp("last_action").defaultNow(),
});

// Combat Log
export const combatLog = pgTable("combat_log", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => combatSessions.id),
  attackerId: integer("attacker_id").references(() => characters.id),
  defenderId: integer("defender_id").references(() => characters.id),
  monsterId: integer("monster_id").references(() => monsters.id),
  damage: integer("damage").notNull().default(0),
  damageType: varchar("damage_type", { length: 20 }),
  result: varchar("result", { length: 20 }).notNull(), // hit, miss, critical, kill
  experience: integer("experience").notNull().default(0),
  loot: jsonb("loot"), // Items gained
  timestamp: timestamp("timestamp").defaultNow(),
});

// Home Bases
export const homeBases = pgTable("home_bases", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => characters.id),
  name: varchar("name", { length: 100 }).notNull(),
  tier: varchar("tier", { length: 20 }).notNull().default("hovel"), // hovel, house, manor, castle, stronghold
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  facilities: jsonb("facilities"), // Available crafting stations, storage, etc.
  upgradeCost: integer("upgrade_cost").notNull().default(1000),
  followers: integer("followers").notNull().default(0),
  maxFollowers: integer("max_followers").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  characters: many(characters),
}));

export const charactersRelations = relations(characters, ({ one, many }) => ({
  user: one(users, { fields: [characters.userId], references: [users.id] }),
  guildMemberships: many(guildMembers),
  partyMemberships: many(partyMembers),
  friendRequests: many(friendships, { relationName: "requester" }),
  friendResponses: many(friendships, { relationName: "addressee" }),
  inventory: many(inventory),
  skills: many(characterSkills),
  pets: many(pets),
  questProgress: many(questProgress),
  homeBase: one(homeBases, { fields: [characters.id], references: [homeBases.ownerId] }),
}));

export const guildsRelations = relations(guilds, ({ one, many }) => ({
  leader: one(characters, { fields: [guilds.leaderId], references: [characters.id] }),
  members: many(guildMembers),
}));

export const guildMembersRelations = relations(guildMembers, ({ one }) => ({
  guild: one(guilds, { fields: [guildMembers.guildId], references: [guilds.id] }),
  character: one(characters, { fields: [guildMembers.characterId], references: [characters.id] }),
}));

export const partiesRelations = relations(parties, ({ one, many }) => ({
  leader: one(characters, { fields: [parties.leaderId], references: [characters.id] }),
  members: many(partyMembers),
}));

export const partyMembersRelations = relations(partyMembers, ({ one }) => ({
  party: one(parties, { fields: [partyMembers.partyId], references: [parties.id] }),
  character: one(characters, { fields: [partyMembers.characterId], references: [characters.id] }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requester: one(characters, { fields: [friendships.requesterId], references: [characters.id], relationName: "requester" }),
  addressee: one(characters, { fields: [friendships.addresseeId], references: [characters.id], relationName: "addressee" }),
}));

export const itemsRelations = relations(items, ({ many }) => ({
  inventoryItems: many(inventory),
  recipes: many(recipes),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  character: one(characters, { fields: [inventory.characterId], references: [characters.id] }),
  item: one(items, { fields: [inventory.itemId], references: [items.id] }),
}));

export const recipesRelations = relations(recipes, ({ one }) => ({
  resultItem: one(items, { fields: [recipes.resultItemId], references: [items.id] }),
}));

export const characterSkillsRelations = relations(characterSkills, ({ one }) => ({
  character: one(characters, { fields: [characterSkills.characterId], references: [characters.id] }),
}));

export const petsRelations = relations(pets, ({ one }) => ({
  owner: one(characters, { fields: [pets.ownerId], references: [characters.id] }),
}));

export const questsRelations = relations(quests, ({ many }) => ({
  progress: many(questProgress),
}));

export const questProgressRelations = relations(questProgress, ({ one }) => ({
  character: one(characters, { fields: [questProgress.characterId], references: [characters.id] }),
  quest: one(quests, { fields: [questProgress.questId], references: [quests.id] }),
}));

export const homeBasesRelations = relations(homeBases, ({ one }) => ({
  owner: one(characters, { fields: [homeBases.ownerId], references: [characters.id] }),
}));

// Insert Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertCharacterSchema = createInsertSchema(characters).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGuildSchema = createInsertSchema(guilds).omit({
  id: true,
  createdAt: true,
});

export const insertQuestSchema = createInsertSchema(quests).omit({
  id: true,
  createdAt: true,
});

export const insertItemSchema = createInsertSchema(items).omit({
  id: true,
  createdAt: true,
});

export const insertRecipeSchema = createInsertSchema(recipes).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Character = typeof characters.$inferSelect;
export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type Guild = typeof guilds.$inferSelect;
export type InsertGuild = z.infer<typeof insertGuildSchema>;
export type Party = typeof parties.$inferSelect;
export type Quest = typeof quests.$inferSelect;
export type InsertQuest = z.infer<typeof insertQuestSchema>;
export type Item = typeof items.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type Pet = typeof pets.$inferSelect;
export type Monster = typeof monsters.$inferSelect;
export type ResourceNode = typeof resourceNodes.$inferSelect;
export type HomeBase = typeof homeBases.$inferSelect;
export type CombatSession = typeof combatSessions.$inferSelect;
export type InsertCombatSession = typeof combatSessions.$inferInsert;
export type CombatLog = typeof combatLog.$inferSelect;
export type Inventory = typeof inventory.$inferSelect;
export type CharacterSkill = typeof characterSkills.$inferSelect;
export type QuestProgress = typeof questProgress.$inferSelect;
export type GuildMember = typeof guildMembers.$inferSelect;
export type PartyMember = typeof partyMembers.$inferSelect;
export type Friendship = typeof friendships.$inferSelect;
