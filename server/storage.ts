import {
  users,
  characters,
  guilds,
  guildMembers,
  parties,
  partyMembers,
  friendships,
  items,
  inventory,
  recipes,
  characterSkills,
  pets,
  quests,
  questProgress,
  resourceNodes,
  monsters,
  combatSessions,
  combatLog,
  homeBases,
  type User,
  type UpsertUser,
  type Character,
  type InsertCharacter,
  type Guild,
  type InsertGuild,
  type Party,
  type Quest,
  type InsertQuest,
  type Item,
  type Recipe,
  type Pet,
  type Monster,
  type ResourceNode,
  type HomeBase,
  type CombatSession,
  type InsertCombatSession,
  type CombatLog,
  type Inventory,
  type CharacterSkill,
  type QuestProgress,
  type GuildMember,
  type PartyMember,
  type Friendship,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, sql, gt, lt, gte, lte, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Character operations
  getCharactersByUserId(userId: string): Promise<Character[]>;
  getCharacterById(id: number): Promise<Character | undefined>;
  createCharacter(character: InsertCharacter): Promise<Character>;
  updateCharacter(id: number, updates: Partial<Character>): Promise<Character | undefined>;
  deleteCharacter(id: number): Promise<boolean>;
  
  // Guild operations
  getGuildById(id: number): Promise<Guild | undefined>;
  getGuildsByCharacterId(characterId: number): Promise<Guild[]>;
  createGuild(guild: InsertGuild): Promise<Guild>;
  updateGuild(id: number, updates: Partial<Guild>): Promise<Guild | undefined>;
  joinGuild(characterId: number, guildId: number, rank?: string): Promise<boolean>;
  leaveGuild(characterId: number, guildId: number): Promise<boolean>;
  getGuildMembers(guildId: number): Promise<(GuildMember & { character: Character })[]>;
  
  // Party operations
  getPartyByCharacterId(characterId: number): Promise<Party | undefined>;
  createParty(leaderId: number, name?: string): Promise<Party>;
  joinParty(characterId: number, partyId: number): Promise<boolean>;
  leaveParty(characterId: number): Promise<boolean>;
  getPartyMembers(partyId: number): Promise<(PartyMember & { character: Character })[]>;
  
  // Friends operations
  sendFriendRequest(requesterId: number, addresseeId: number): Promise<boolean>;
  acceptFriendRequest(requesterId: number, addresseeId: number): Promise<boolean>;
  getFriends(characterId: number): Promise<Character[]>;
  getFriendRequests(characterId: number): Promise<(Friendship & { requester: Character })[]>;
  
  // Item and Inventory operations
  getItems(): Promise<Item[]>;
  getCharacterInventory(characterId: number): Promise<(Inventory & { item: Item })[]>;
  addItemToInventory(characterId: number, itemId: number, quantity: number): Promise<boolean>;
  removeItemFromInventory(characterId: number, itemId: number, quantity: number): Promise<boolean>;
  
  // Crafting operations
  getRecipes(): Promise<Recipe[]>;
  getRecipesBySkill(skill: string): Promise<Recipe[]>;
  getCharacterSkills(characterId: number): Promise<CharacterSkill[]>;
  updateCharacterSkill(characterId: number, skill: string, experience: number): Promise<CharacterSkill>;
  
  // Pet operations
  getCharacterPets(characterId: number): Promise<Pet[]>;
  createPet(pet: Omit<Pet, 'id' | 'acquiredAt'>): Promise<Pet>;
  updatePet(id: number, updates: Partial<Pet>): Promise<Pet | undefined>;
  
  // Quest operations
  getActiveQuests(): Promise<Quest[]>;
  getCharacterQuestProgress(characterId: number): Promise<(QuestProgress & { quest: Quest })[]>;
  startQuest(characterId: number, questId: number): Promise<boolean>;
  updateQuestProgress(characterId: number, questId: number, progress: any): Promise<boolean>;
  completeQuest(characterId: number, questId: number): Promise<boolean>;
  
  // Location-based operations
  getNearbyMonsters(latitude: number, longitude: number, radius: number): Promise<Monster[]>;
  getNearbyMonstersForLevel(latitude: number, longitude: number, radius: number, characterLevel: number): Promise<Monster[]>;
  getNearbyMonstersForLevelRange(latitude: number, longitude: number, radius: number, minLevel: number, maxLevel: number): Promise<Monster[]>;
  getNearbyResourceNodes(latitude: number, longitude: number, radius: number): Promise<ResourceNode[]>;
  getNearbyCharacters(latitude: number, longitude: number, radius: number, excludeId?: number): Promise<Character[]>;
  
  // Combat operations
  logCombat(log: Omit<CombatLog, 'id' | 'timestamp'>): Promise<CombatLog>;
  
  // Cooperative Combat Session operations
  createCombatSession(session: Omit<CombatSession, 'id' | 'createdAt' | 'lastAction'>): Promise<CombatSession>;
  getCombatSession(sessionId: number): Promise<CombatSession | undefined>;
  getActiveCombatSessionForMonster(monsterId: number): Promise<CombatSession | undefined>;
  updateCombatSession(sessionId: number, updates: Partial<CombatSession>): Promise<CombatSession | undefined>;
  endCombatSession(sessionId: number): Promise<boolean>;
  joinCombatSession(sessionId: number, characterId: number): Promise<boolean>;
  getMonsterWithCurrentHp(monsterId: number): Promise<Monster | undefined>;
  updateMonsterHealth(monsterId: number, currentHp: number): Promise<boolean>;
  
  // Home Base operations
  getCharacterHomeBase(characterId: number): Promise<HomeBase | undefined>;
  createHomeBase(homeBase: Omit<HomeBase, 'id' | 'createdAt' | 'updatedAt'>): Promise<HomeBase>;
  upgradeHomeBase(characterId: number, newTier: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Character operations
  async getCharactersByUserId(userId: string): Promise<Character[]> {
    return await db.select().from(characters).where(eq(characters.userId, userId));
  }

  async getCharacterById(id: number): Promise<Character | undefined> {
    const [character] = await db.select().from(characters).where(eq(characters.id, id));
    return character;
  }

  async createCharacter(character: InsertCharacter): Promise<Character> {
    const [newCharacter] = await db.insert(characters).values(character).returning();
    return newCharacter;
  }

  async updateCharacter(id: number, updates: Partial<Character>): Promise<Character | undefined> {
    const [character] = await db
      .update(characters)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(characters.id, id))
      .returning();
    return character;
  }

  async deleteCharacter(id: number): Promise<boolean> {
    const result = await db.delete(characters).where(eq(characters.id, id));
    return result.rowCount > 0;
  }

  // Guild operations
  async getGuildById(id: number): Promise<Guild | undefined> {
    const [guild] = await db.select().from(guilds).where(eq(guilds.id, id));
    return guild;
  }

  async getGuildsByCharacterId(characterId: number): Promise<Guild[]> {
    const result = await db
      .select({ guild: guilds })
      .from(guildMembers)
      .innerJoin(guilds, eq(guildMembers.guildId, guilds.id))
      .where(eq(guildMembers.characterId, characterId));
    
    return result.map(r => r.guild);
  }

  async createGuild(guild: InsertGuild): Promise<Guild> {
    const [newGuild] = await db.insert(guilds).values(guild).returning();
    
    // Add leader as first member
    await db.insert(guildMembers).values({
      guildId: newGuild.id,
      characterId: guild.leaderId,
      rank: "Leader",
    });
    
    return newGuild;
  }

  async updateGuild(id: number, updates: Partial<Guild>): Promise<Guild | undefined> {
    const [guild] = await db
      .update(guilds)
      .set(updates)
      .where(eq(guilds.id, id))
      .returning();
    return guild;
  }

  async joinGuild(characterId: number, guildId: number, rank: string = "Member"): Promise<boolean> {
    try {
      await db.insert(guildMembers).values({
        guildId,
        characterId,
        rank,
      });
      return true;
    } catch {
      return false;
    }
  }

  async leaveGuild(characterId: number, guildId: number): Promise<boolean> {
    const result = await db
      .delete(guildMembers)
      .where(and(
        eq(guildMembers.characterId, characterId),
        eq(guildMembers.guildId, guildId)
      ));
    return result.rowCount > 0;
  }

  async getGuildMembers(guildId: number): Promise<(GuildMember & { character: Character })[]> {
    const result = await db
      .select()
      .from(guildMembers)
      .innerJoin(characters, eq(guildMembers.characterId, characters.id))
      .where(eq(guildMembers.guildId, guildId));
    
    return result.map(r => ({ ...r.guild_members, character: r.characters }));
  }

  // Party operations
  async getPartyByCharacterId(characterId: number): Promise<Party | undefined> {
    const result = await db
      .select({ party: parties })
      .from(partyMembers)
      .innerJoin(parties, eq(partyMembers.partyId, parties.id))
      .where(eq(partyMembers.characterId, characterId));
    
    return result[0]?.party;
  }

  async createParty(leaderId: number, name?: string): Promise<Party> {
    const [party] = await db.insert(parties).values({
      leaderId,
      name,
    }).returning();
    
    // Add leader as first member
    await db.insert(partyMembers).values({
      partyId: party.id,
      characterId: leaderId,
    });
    
    return party;
  }

  async joinParty(characterId: number, partyId: number): Promise<boolean> {
    try {
      await db.insert(partyMembers).values({
        partyId,
        characterId,
      });
      return true;
    } catch {
      return false;
    }
  }

  async leaveParty(characterId: number): Promise<boolean> {
    const result = await db
      .delete(partyMembers)
      .where(eq(partyMembers.characterId, characterId));
    return result.rowCount > 0;
  }

  async getPartyMembers(partyId: number): Promise<(PartyMember & { character: Character })[]> {
    const result = await db
      .select()
      .from(partyMembers)
      .innerJoin(characters, eq(partyMembers.characterId, characters.id))
      .where(eq(partyMembers.partyId, partyId));
    
    return result.map(r => ({ ...r.party_members, character: r.characters }));
  }

  // Friends operations
  async sendFriendRequest(requesterId: number, addresseeId: number): Promise<boolean> {
    try {
      await db.insert(friendships).values({
        requesterId,
        addresseeId,
        status: "pending",
      });
      return true;
    } catch {
      return false;
    }
  }

  async acceptFriendRequest(requesterId: number, addresseeId: number): Promise<boolean> {
    const result = await db
      .update(friendships)
      .set({ status: "accepted", updatedAt: new Date() })
      .where(and(
        eq(friendships.requesterId, requesterId),
        eq(friendships.addresseeId, addresseeId)
      ));
    return result.rowCount > 0;
  }

  async getFriends(characterId: number): Promise<Character[]> {
    const result = await db
      .select({ character: characters })
      .from(friendships)
      .innerJoin(characters, or(
        eq(friendships.requesterId, characters.id),
        eq(friendships.addresseeId, characters.id)
      ))
      .where(and(
        eq(friendships.status, "accepted"),
        or(
          eq(friendships.requesterId, characterId),
          eq(friendships.addresseeId, characterId)
        ),
        sql`${characters.id} != ${characterId}`
      ));
    
    return result.map(r => r.character);
  }

  async getFriendRequests(characterId: number): Promise<(Friendship & { requester: Character })[]> {
    const result = await db
      .select()
      .from(friendships)
      .innerJoin(characters, eq(friendships.requesterId, characters.id))
      .where(and(
        eq(friendships.addresseeId, characterId),
        eq(friendships.status, "pending")
      ));
    
    return result.map(r => ({ ...r.friendships, requester: r.characters }));
  }

  // Item and Inventory operations
  async getItems(): Promise<Item[]> {
    return await db.select().from(items);
  }

  async getCharacterInventory(characterId: number): Promise<(Inventory & { item: Item })[]> {
    const result = await db
      .select()
      .from(inventory)
      .innerJoin(items, eq(inventory.itemId, items.id))
      .where(eq(inventory.characterId, characterId));
    
    return result.map(r => ({ ...r.inventory, item: r.items }));
  }

  async addItemToInventory(characterId: number, itemId: number, quantity: number): Promise<boolean> {
    try {
      // Check if item already exists in inventory
      const [existing] = await db
        .select()
        .from(inventory)
        .where(and(
          eq(inventory.characterId, characterId),
          eq(inventory.itemId, itemId)
        ));
      
      if (existing) {
        // Update quantity
        await db
          .update(inventory)
          .set({ quantity: existing.quantity + quantity })
          .where(eq(inventory.id, existing.id));
      } else {
        // Insert new item
        await db.insert(inventory).values({
          characterId,
          itemId,
          quantity,
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  async removeItemFromInventory(characterId: number, itemId: number, quantity: number): Promise<boolean> {
    try {
      const [existing] = await db
        .select()
        .from(inventory)
        .where(and(
          eq(inventory.characterId, characterId),
          eq(inventory.itemId, itemId)
        ));
      
      if (!existing || existing.quantity < quantity) {
        return false;
      }
      
      if (existing.quantity === quantity) {
        // Remove item completely
        await db.delete(inventory).where(eq(inventory.id, existing.id));
      } else {
        // Reduce quantity
        await db
          .update(inventory)
          .set({ quantity: existing.quantity - quantity })
          .where(eq(inventory.id, existing.id));
      }
      return true;
    } catch {
      return false;
    }
  }

  // Crafting operations
  async getRecipes(): Promise<Recipe[]> {
    return await db.select().from(recipes);
  }

  async getRecipesBySkill(skill: string): Promise<Recipe[]> {
    return await db.select().from(recipes).where(eq(recipes.skill, skill));
  }

  async getCharacterSkills(characterId: number): Promise<CharacterSkill[]> {
    return await db.select().from(characterSkills).where(eq(characterSkills.characterId, characterId));
  }

  async updateCharacterSkill(characterId: number, skill: string, experience: number): Promise<CharacterSkill> {
    const [existing] = await db
      .select()
      .from(characterSkills)
      .where(and(
        eq(characterSkills.characterId, characterId),
        eq(characterSkills.skill, skill)
      ));
    
    if (existing) {
      const newExp = existing.experience + experience;
      const newLevel = Math.floor(newExp / 100); // Simple leveling formula
      
      const [updated] = await db
        .update(characterSkills)
        .set({
          experience: newExp,
          level: newLevel,
          updatedAt: new Date(),
        })
        .where(eq(characterSkills.id, existing.id))
        .returning();
      
      return updated;
    } else {
      const [created] = await db
        .insert(characterSkills)
        .values({
          characterId,
          skill,
          experience,
          level: Math.floor(experience / 100),
        })
        .returning();
      
      return created;
    }
  }

  // Pet operations
  async getCharacterPets(characterId: number): Promise<Pet[]> {
    return await db.select().from(pets).where(eq(pets.ownerId, characterId));
  }

  async createPet(pet: Omit<Pet, 'id' | 'acquiredAt'>): Promise<Pet> {
    const [newPet] = await db.insert(pets).values(pet).returning();
    return newPet;
  }

  async updatePet(id: number, updates: Partial<Pet>): Promise<Pet | undefined> {
    const [pet] = await db
      .update(pets)
      .set(updates)
      .where(eq(pets.id, id))
      .returning();
    return pet;
  }

  // Quest operations
  async getActiveQuests(): Promise<Quest[]> {
    return await db
      .select()
      .from(quests)
      .where(and(
        eq(quests.isActive, true),
        or(
          sql`${quests.expiresAt} IS NULL`,
          gt(quests.expiresAt, new Date())
        )
      ));
  }

  async getCharacterQuestProgress(characterId: number): Promise<(QuestProgress & { quest: Quest })[]> {
    const result = await db
      .select()
      .from(questProgress)
      .innerJoin(quests, eq(questProgress.questId, quests.id))
      .where(eq(questProgress.characterId, characterId));
    
    return result.map(r => ({ ...r.quest_progress, quest: r.quests }));
  }

  async startQuest(characterId: number, questId: number): Promise<boolean> {
    try {
      await db.insert(questProgress).values({
        characterId,
        questId,
        progress: {},
      });
      return true;
    } catch {
      return false;
    }
  }

  async updateQuestProgress(characterId: number, questId: number, progress: any): Promise<boolean> {
    const result = await db
      .update(questProgress)
      .set({ progress })
      .where(and(
        eq(questProgress.characterId, characterId),
        eq(questProgress.questId, questId)
      ));
    return result.rowCount > 0;
  }

  async completeQuest(characterId: number, questId: number): Promise<boolean> {
    const result = await db
      .update(questProgress)
      .set({
        status: "completed",
        completedAt: new Date(),
      })
      .where(and(
        eq(questProgress.characterId, characterId),
        eq(questProgress.questId, questId)
      ));
    return result.rowCount > 0;
  }

  // Location-based operations
  async getNearbyMonsters(latitude: number, longitude: number, radius: number): Promise<Monster[]> {
    return await db
      .select()
      .from(monsters)
      .where(and(
        eq(monsters.isActive, true),
        or(
          sql`${monsters.lastKilled} IS NULL`,
          lt(sql`EXTRACT(EPOCH FROM (NOW() - ${monsters.lastKilled}))`, sql`${monsters.respawnTime}`)
        ),
        sql`ST_DWithin(
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${monsters.longitude}, ${monsters.latitude}), 4326)::geography,
          ${radius}
        )`
      ));
  }

  async getNearbyMonstersForLevel(latitude: number, longitude: number, radius: number, characterLevel: number): Promise<Monster[]> {
    // Show monsters within ±3 levels of character (adjustable based on game balance)
    const minLevel = Math.max(1, characterLevel - 3);
    const maxLevel = characterLevel + 3;
    
    return await this.getNearbyMonstersForLevelRange(latitude, longitude, radius, minLevel, maxLevel);
  }

  async getNearbyMonstersForLevelRange(latitude: number, longitude: number, radius: number, minLevel: number, maxLevel: number): Promise<Monster[]> {
    return await db
      .select()
      .from(monsters)
      .where(and(
        eq(monsters.isActive, true),
        gte(monsters.level, minLevel),
        lte(monsters.level, maxLevel),
        or(
          sql`${monsters.lastKilled} IS NULL`,
          lt(sql`EXTRACT(EPOCH FROM (NOW() - ${monsters.lastKilled}))`, sql`${monsters.respawnTime}`)
        ),
        sql`ST_DWithin(
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${monsters.longitude}, ${monsters.latitude}), 4326)::geography,
          ${radius}
        )`
      ));
  }

  async getNearbyResourceNodes(latitude: number, longitude: number, radius: number): Promise<ResourceNode[]> {
    return await db
      .select()
      .from(resourceNodes)
      .where(and(
        eq(resourceNodes.isActive, true),
        or(
          sql`${resourceNodes.lastHarvested} IS NULL`,
          lt(sql`EXTRACT(EPOCH FROM (NOW() - ${resourceNodes.lastHarvested}))`, sql`${resourceNodes.respawnTime}`)
        ),
        sql`ST_DWithin(
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${resourceNodes.longitude}, ${resourceNodes.latitude}), 4326)::geography,
          ${radius}
        )`
      ));
  }

  async getNearbyCharacters(latitude: number, longitude: number, radius: number, excludeId?: number): Promise<Character[]> {
    const conditions = [
      eq(characters.isActive, true),
      sql`${characters.latitude} IS NOT NULL`,
      sql`${characters.longitude} IS NOT NULL`,
      sql`ST_DWithin(
        ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${characters.longitude}, ${characters.latitude}), 4326)::geography,
        ${radius}
      )`,
    ];
    
    if (excludeId) {
      conditions.push(sql`${characters.id} != ${excludeId}`);
    }
    
    return await db
      .select()
      .from(characters)
      .where(and(...conditions));
  }

  // Combat operations
  async logCombat(log: Omit<CombatLog, 'id' | 'timestamp'>): Promise<CombatLog> {
    const [combatEntry] = await db.insert(combatLog).values(log).returning();
    return combatEntry;
  }

  // Cooperative Combat Session operations
  async createCombatSession(session: Omit<CombatSession, 'id' | 'createdAt' | 'lastAction'>): Promise<CombatSession> {
    const [result] = await db.insert(combatSessions).values({
      ...session,
      createdAt: new Date(),
      lastAction: new Date(),
    }).returning();
    return result;
  }

  async getCombatSession(sessionId: number): Promise<CombatSession | undefined> {
    const [result] = await db.select().from(combatSessions).where(eq(combatSessions.id, sessionId));
    return result;
  }

  async getActiveCombatSessionForMonster(monsterId: number): Promise<CombatSession | undefined> {
    const [result] = await db
      .select()
      .from(combatSessions)
      .where(and(
        eq(combatSessions.monsterId, monsterId),
        eq(combatSessions.isActive, true)
      ));
    return result;
  }

  async updateCombatSession(sessionId: number, updates: Partial<CombatSession>): Promise<CombatSession | undefined> {
    const [result] = await db
      .update(combatSessions)
      .set({ ...updates, lastAction: new Date() })
      .where(eq(combatSessions.id, sessionId))
      .returning();
    return result;
  }

  async endCombatSession(sessionId: number): Promise<boolean> {
    const result = await db
      .update(combatSessions)
      .set({ isActive: false })
      .where(eq(combatSessions.id, sessionId));
    return (result.rowCount || 0) > 0;
  }

  async joinCombatSession(sessionId: number, characterId: number): Promise<boolean> {
    const session = await this.getCombatSession(sessionId);
    if (!session) return false;

    const participants = session.participants as number[];
    if (participants.includes(characterId)) return true; // Already in session

    const updatedParticipants = [...participants, characterId];
    const result = await this.updateCombatSession(sessionId, {
      participants: updatedParticipants
    });
    return !!result;
  }

  async getMonsterWithCurrentHp(monsterId: number): Promise<Monster | undefined> {
    const [result] = await db.select().from(monsters).where(eq(monsters.id, monsterId));
    return result;
  }

  async updateMonsterHealth(monsterId: number, currentHp: number): Promise<boolean> {
    const result = await db
      .update(monsters)
      .set({ currentHp: Math.max(0, currentHp) })
      .where(eq(monsters.id, monsterId));
    return (result.rowCount || 0) > 0;
  }

  // Home Base operations
  async getCharacterHomeBase(characterId: number): Promise<HomeBase | undefined> {
    const [homeBase] = await db
      .select()
      .from(homeBases)
      .where(eq(homeBases.ownerId, characterId));
    return homeBase;
  }

  async createHomeBase(homeBase: Omit<HomeBase, 'id' | 'createdAt' | 'updatedAt'>): Promise<HomeBase> {
    const [newHomeBase] = await db.insert(homeBases).values(homeBase).returning();
    return newHomeBase;
  }

  async upgradeHomeBase(characterId: number, newTier: string): Promise<boolean> {
    const result = await db
      .update(homeBases)
      .set({
        tier: newTier,
        updatedAt: new Date(),
      })
      .where(eq(homeBases.ownerId, characterId));
    return result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
