import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertCharacterSchema, insertGuildSchema } from "@shared/schema";
import { calculateAbilityModifier, rollD20, calculateHitPoints } from "../client/src/lib/dnd35";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Character routes
  app.get('/api/characters', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const characters = await storage.getCharactersByUserId(userId);
      res.json(characters);
    } catch (error) {
      console.error("Error fetching characters:", error);
      res.status(500).json({ message: "Failed to fetch characters" });
    }
  });

  app.get('/api/characters/:id', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const character = await storage.getCharacterById(characterId);
      
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Verify ownership
      if (character.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Not authorized to access this character" });
      }
      
      res.json(character);
    } catch (error) {
      console.error("Error fetching character:", error);
      res.status(500).json({ message: "Failed to fetch character" });
    }
  });

  app.post('/api/characters', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const characterData = insertCharacterSchema.parse({
        ...req.body,
        userId,
      });
      
      // Calculate derived stats
      const level = characterData.level || 1;
      const constitution = characterData.constitution || 10;
      const maxHp = calculateHitPoints(constitution, level, characterData.characterClass);
      characterData.maxHp = maxHp;
      characterData.currentHp = maxHp;
      
      const character = await storage.createCharacter(characterData);
      res.status(201).json(character);
    } catch (error) {
      console.error("Error creating character:", error);
      res.status(500).json({ message: "Failed to create character" });
    }
  });

  app.patch('/api/characters/:id', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const character = await storage.getCharacterById(characterId);
      
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Verify ownership
      if (character.userId !== req.user.claims.sub) {
        return res.status(403).json({ message: "Not authorized to modify this character" });
      }
      
      const updatedCharacter = await storage.updateCharacter(characterId, req.body);
      res.json(updatedCharacter);
    } catch (error) {
      console.error("Error updating character:", error);
      res.status(500).json({ message: "Failed to update character" });
    }
  });

  // Guild routes
  app.get('/api/guilds/:id', isAuthenticated, async (req, res) => {
    try {
      const guildId = parseInt(req.params.id);
      const guild = await storage.getGuildById(guildId);
      
      if (!guild) {
        return res.status(404).json({ message: "Guild not found" });
      }
      
      const members = await storage.getGuildMembers(guildId);
      res.json({ ...guild, members });
    } catch (error) {
      console.error("Error fetching guild:", error);
      res.status(500).json({ message: "Failed to fetch guild" });
    }
  });

  app.post('/api/guilds', isAuthenticated, async (req: any, res) => {
    try {
      const guildData = insertGuildSchema.parse(req.body);
      const guild = await storage.createGuild(guildData);
      res.status(201).json(guild);
    } catch (error) {
      console.error("Error creating guild:", error);
      res.status(500).json({ message: "Failed to create guild" });
    }
  });

  app.post('/api/guilds/:id/join', isAuthenticated, async (req: any, res) => {
    try {
      const guildId = parseInt(req.params.id);
      const { characterId } = req.body;
      
      const success = await storage.joinGuild(characterId, guildId);
      if (success) {
        res.json({ message: "Successfully joined guild" });
      } else {
        res.status(400).json({ message: "Failed to join guild" });
      }
    } catch (error) {
      console.error("Error joining guild:", error);
      res.status(500).json({ message: "Failed to join guild" });
    }
  });

  // Party routes
  app.get('/api/characters/:id/party', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const party = await storage.getPartyByCharacterId(characterId);
      
      if (!party) {
        return res.json(null);
      }
      
      const members = await storage.getPartyMembers(party.id);
      res.json({ ...party, members });
    } catch (error) {
      console.error("Error fetching party:", error);
      res.status(500).json({ message: "Failed to fetch party" });
    }
  });

  app.post('/api/parties', isAuthenticated, async (req: any, res) => {
    try {
      const { leaderId, name } = req.body;
      const party = await storage.createParty(leaderId, name);
      res.status(201).json(party);
    } catch (error) {
      console.error("Error creating party:", error);
      res.status(500).json({ message: "Failed to create party" });
    }
  });

  // Inventory routes
  app.get('/api/characters/:id/inventory', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const inventory = await storage.getCharacterInventory(characterId);
      res.json(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  // Crafting routes
  app.get('/api/recipes', isAuthenticated, async (req, res) => {
    try {
      const { skill } = req.query;
      const recipes = skill 
        ? await storage.getRecipesBySkill(skill as string)
        : await storage.getRecipes();
      res.json(recipes);
    } catch (error) {
      console.error("Error fetching recipes:", error);
      res.status(500).json({ message: "Failed to fetch recipes" });
    }
  });

  app.get('/api/characters/:id/skills', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const skills = await storage.getCharacterSkills(characterId);
      res.json(skills);
    } catch (error) {
      console.error("Error fetching skills:", error);
      res.status(500).json({ message: "Failed to fetch skills" });
    }
  });

  // Pet routes
  app.get('/api/characters/:id/pets', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const pets = await storage.getCharacterPets(characterId);
      res.json(pets);
    } catch (error) {
      console.error("Error fetching pets:", error);
      res.status(500).json({ message: "Failed to fetch pets" });
    }
  });

  // Quest routes
  app.get('/api/quests', isAuthenticated, async (req, res) => {
    try {
      const quests = await storage.getActiveQuests();
      res.json(quests);
    } catch (error) {
      console.error("Error fetching quests:", error);
      res.status(500).json({ message: "Failed to fetch quests" });
    }
  });

  app.get('/api/characters/:id/quests', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const questProgress = await storage.getCharacterQuestProgress(characterId);
      res.json(questProgress);
    } catch (error) {
      console.error("Error fetching quest progress:", error);
      res.status(500).json({ message: "Failed to fetch quest progress" });
    }
  });

  app.post('/api/characters/:id/quests/:questId/start', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const questId = parseInt(req.params.questId);
      
      const success = await storage.startQuest(characterId, questId);
      if (success) {
        res.json({ message: "Quest started successfully" });
      } else {
        res.status(400).json({ message: "Failed to start quest" });
      }
    } catch (error) {
      console.error("Error starting quest:", error);
      res.status(500).json({ message: "Failed to start quest" });
    }
  });

  // Party-shared monsters endpoint
  app.get('/api/location/party-shared', isAuthenticated, async (req: any, res) => {
    try {
      const { latitude, longitude, radius = 1000 } = req.query;
      const { characterId } = req.query;
      
      if (!latitude || !longitude || !characterId) {
        return res.status(400).json({ message: "Latitude, longitude, and characterId required" });
      }
      
      const lat = parseFloat(latitude as string);
      const lng = parseFloat(longitude as string);
      const r = parseInt(radius as string);
      const charId = parseInt(characterId as string);
      
      // Get character and party information
      const character = await storage.getCharacterById(charId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      const party = await storage.getPartyByCharacterId(charId);
      if (!party) {
        // No party, fall back to individual monsters
        const monsters = await storage.getNearbyMonstersForLevel(lat, lng, r, character.level);
        return res.json({ monsters, party: null, partyMemberLocations: [] });
      }
      
      // Get party members and their locations from active WebSocket connections
      const partyMembers = await storage.getPartyMembers(party.id);
      const partyMemberLocations: Array<{characterId: number, latitude: number, longitude: number, level: number}> = [];
      
      // Check which party members are online and get their locations
      clients.forEach((client) => {
        if (client.characterId && client.location) {
          const member = partyMembers.find(m => m.character.id === client.characterId);
          if (member) {
            partyMemberLocations.push({
              characterId: client.characterId,
              latitude: client.location.latitude,
              longitude: client.location.longitude,
              level: member.character.level,
            });
          }
        }
      });
      
      // Calculate shared monsters based on all party member locations within proximity
      const proximityThreshold = 0.01; // Roughly 1km
      const nearbyPartyMembers = partyMemberLocations.filter(member => {
        const distance = Math.sqrt(
          Math.pow(member.latitude - lat, 2) + Math.pow(member.longitude - lng, 2)
        );
        return distance <= proximityThreshold;
      });
      
      if (nearbyPartyMembers.length === 0) {
        // No nearby party members, use individual character level
        const monsters = await storage.getNearbyMonstersForLevel(lat, lng, r, character.level);
        return res.json({ monsters, party, partyMemberLocations: nearbyPartyMembers });
      }
      
      // Calculate expanded level range for all nearby party members (each member's ±3 tolerance)
      const allMemberRanges = nearbyPartyMembers.map(m => ({
        min: Math.max(1, m.level - 3),
        max: m.level + 3
      }));
      
      // Combine all member ranges to get the union of monsters any member can see
      const minLevel = Math.min(...allMemberRanges.map(r => r.min));
      const maxLevel = Math.max(...allMemberRanges.map(r => r.max));
      
      // Get monsters that any party member can see (union of all member level ranges)
      const monsters = await storage.getNearbyMonstersForLevelRange(lat, lng, r, minLevel, maxLevel);
      
      res.json({ monsters, party, partyMemberLocations: nearbyPartyMembers });
    } catch (error) {
      console.error("Error fetching party-shared entities:", error);
      res.status(500).json({ message: "Failed to fetch party-shared entities" });
    }
  });

  // Location routes
  app.get('/api/location/nearby', isAuthenticated, async (req: any, res) => {
    try {
      const { latitude, longitude, radius = 1000 } = req.query;
      const { characterId } = req.query;
      
      if (!latitude || !longitude || !characterId) {
        return res.status(400).json({ message: "Latitude, longitude, and characterId required" });
      }
      
      const lat = parseFloat(latitude as string);
      const lng = parseFloat(longitude as string);
      const r = parseInt(radius as string);
      const charId = parseInt(characterId as string);
      
      // Get character to determine level for monster filtering
      const character = await storage.getCharacterById(charId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Get party information to check for nearby party members
      const party = await storage.getPartyByCharacterId(charId);
      let partyMemberLocations: Array<{characterId: number, latitude: number, longitude: number}> = [];
      
      if (party) {
        const partyMembers = await storage.getPartyMembers(party.id);
        // TODO: Get real-time locations from WebSocket connections
        // For now, we'll just use the character's own location
      }
      
      const [monsters, resources, characters] = await Promise.all([
        storage.getNearbyMonstersForLevel(lat, lng, r, character.level),
        storage.getNearbyResourceNodes(lat, lng, r),
        storage.getNearbyCharacters(lat, lng, r, charId),
      ]);
      
      res.json({ monsters, resources, characters, characterLevel: character.level });
    } catch (error) {
      console.error("Error fetching nearby entities:", error);
      res.status(500).json({ message: "Failed to fetch nearby entities" });
    }
  });

  // Cooperative Combat routes
  app.post('/api/combat/cooperative-attack', isAuthenticated, async (req: any, res) => {
    try {
      const { attackerId, monsterId, weaponBonus = 0 } = req.body;
      
      // Get attacker character
      const attacker = await storage.getCharacterById(attackerId);
      if (!attacker) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Get or create combat session
      let session = await storage.getActiveCombatSessionForMonster(monsterId);
      
      if (!session) {
        // Create new combat session
        const monster = await storage.getMonsterWithCurrentHp(monsterId);
        if (!monster) {
          return res.status(404).json({ message: "Monster not found" });
        }

        // Initialize monster's current HP if not set
        if (monster.currentHp !== monster.hitPoints) {
          await storage.updateMonsterHealth(monsterId, monster.hitPoints);
        }

        // Determine if attacker is in a party and get all nearby party members
        const party = await storage.getPartyByCharacterId(attackerId);
        let allParticipants = [attackerId];
        
        if (party) {
          // Get party members within proximity
          const partyMembers = await storage.getPartyMembers(party.id);
          const nearbyMembers = [];
          
          // Check which party members are online and nearby via WebSocket
          clients.forEach((client) => {
            if (client.characterId && client.location) {
              const member = partyMembers.find(m => m.character.id === client.characterId);
              if (member && member.character.id !== attackerId) {
                // Calculate distance to attacker (simplified)
                // In a real implementation, you'd check distance to monster location
                nearbyMembers.push(member.character.id);
              }
            }
          });
          
          allParticipants = [attackerId, ...nearbyMembers];
        }
        
        // Calculate initiative order for all participants
        const initiativeOrder = [];
        for (const participantId of allParticipants) {
          const participant = await storage.getCharacterById(participantId);
          if (participant) {
            const initiative = rollD20() + calculateAbilityModifier(participant.dexterity);
            initiativeOrder.push({ characterId: participantId, initiative });
          }
        }
        
        // Sort by initiative (highest first)
        initiativeOrder.sort((a, b) => b.initiative - a.initiative);
        const sortedParticipants = initiativeOrder.map(p => p.characterId);
        
        session = await storage.createCombatSession({
          monsterId,
          partyId: party?.id || null,
          participants: sortedParticipants,
          currentTurn: 0,
          roundNumber: 1,
          isActive: true,
        });
      } else {
        // Join existing session if not already a participant
        const participants = session.participants as number[];
        if (!participants.includes(attackerId)) {
          await storage.joinCombatSession(session.id, attackerId);
          // Refresh session data
          session = await storage.getCombatSession(session.id);
          if (!session) {
            return res.status(500).json({ message: "Failed to join combat session" });
          }
        }
      }

      // Check if it's the attacker's turn (simplified turn system)
      const participants = session.participants as number[];
      const currentPlayerIndex = participants[session.currentTurn];
      
      if (currentPlayerIndex !== attackerId) {
        return res.status(400).json({ 
          message: "Not your turn",
          currentTurn: currentPlayerIndex,
          turnOrder: participants
        });
      }

      // Get current monster health
      const monster = await storage.getMonsterWithCurrentHp(monsterId);
      if (!monster) {
        return res.status(404).json({ message: "Monster not found" });
      }

      if (monster.currentHp <= 0) {
        await storage.endCombatSession(session.id);
        return res.status(400).json({ message: "Monster is already dead" });
      }

      // Combat calculation
      const attackRoll = rollD20() + calculateAbilityModifier(attacker.strength) + weaponBonus;
      const damage = attackRoll > 10 ? Math.max(1, rollD20() + calculateAbilityModifier(attacker.strength)) : 0;
      const result = damage > 0 ? (damage > 15 ? "critical" : "hit") : "miss";
      
      // Update monster health
      const newHp = Math.max(0, monster.currentHp - damage);
      await storage.updateMonsterHealth(monsterId, newHp);
      
      const isKilled = newHp <= 0;
      const experience = damage > 0 ? damage * 10 : 5;
      
      // Log combat action
      await storage.logCombat({
        sessionId: session.id,
        attackerId,
        monsterId,
        defenderId: null,
        damage,
        damageType: "physical",
        result: isKilled ? "kill" : result,
        experience,
        loot: null,
      });

      // Advance turn
      const nextTurn = (session.currentTurn + 1) % participants.length;
      const nextRound = nextTurn === 0 ? session.roundNumber + 1 : session.roundNumber;
      
      if (isKilled) {
        // End combat session and distribute experience fairly to all participants
        await storage.endCombatSession(session.id);
        
        // Calculate total experience pool for the kill
        const killBonus = monster.level * 50;
        const totalExp = experience + killBonus;
        const expPerParticipant = Math.floor(totalExp / participants.length);
        
        // Distribute experience equally among all participants
        for (const participantId of participants) {
          const participant = await storage.getCharacterById(participantId);
          if (participant) {
            await storage.updateCharacter(participantId, {
              experience: participant.experience + expPerParticipant,
            });
          }
        }

        // Broadcast combat end to all party members
        if (participants.length > 1) {
          for (const participantId of participants) {
            await broadcastToParty(participantId, {
              type: 'combat_ended',
              monsterId,
              sessionId: session.id,
              winner: 'party',
              totalExperience: totalExp,
              experiencePerParticipant: expPerParticipant,
              participants,
            });
          }
        }
      } else {
        // Award experience to attacker for non-killing hit
        await storage.updateCharacter(attackerId, {
          experience: attacker.experience + experience,
        });

        // Update combat session for next turn
        await storage.updateCombatSession(session.id, {
          currentTurn: nextTurn,
          roundNumber: nextRound,
        });

        // Broadcast combat action to all party members
        if (participants.length > 1) {
          for (const participantId of participants) {
            await broadcastToParty(participantId, {
              type: 'combat_action',
              sessionId: session.id,
              attackerId,
              monsterId,
              damage,
              result,
              monsterCurrentHp: newHp,
              monsterMaxHp: monster.hitPoints,
              currentTurn: nextTurn,
              nextTurn: participants[nextTurn],
              roundNumber: nextRound,
              participants,
              turnOrder: participants,
            });
          }
        }
      }

      res.json({
        attackRoll,
        damage,
        result,
        experience,
        sessionId: session.id,
        monsterCurrentHp: newHp,
        monsterMaxHp: monster.hitPoints,
        isKilled,
        nextTurn: isKilled ? null : participants[nextTurn],
        participants,
      });
    } catch (error) {
      console.error("Error processing cooperative combat:", error);
      res.status(500).json({ message: "Failed to process cooperative combat" });
    }
  });

  // Combat routes
  app.post('/api/combat/attack', isAuthenticated, async (req: any, res) => {
    try {
      const { attackerId, monsterId, weaponBonus = 0 } = req.body;
      
      // Get attacker character
      const attacker = await storage.getCharacterById(attackerId);
      if (!attacker) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Simple combat calculation
      const attackRoll = rollD20() + calculateAbilityModifier(attacker.strength) + weaponBonus;
      const damage = attackRoll > 10 ? Math.max(1, rollD20() + calculateAbilityModifier(attacker.strength)) : 0;
      
      const result = damage > 0 ? (damage > 15 ? "critical" : "hit") : "miss";
      const experience = damage > 0 ? damage * 10 : 5; // Experience for trying
      
      // Log combat
      await storage.logCombat({
        attackerId,
        monsterId,
        defenderId: null,
        damage,
        damageType: "physical",
        result,
        experience,
        loot: null,
      });
      
      // Award experience
      await storage.updateCharacter(attackerId, {
        experience: attacker.experience + experience,
      });
      
      res.json({
        attackRoll,
        damage,
        result,
        experience,
      });
    } catch (error) {
      console.error("Error processing combat:", error);
      res.status(500).json({ message: "Failed to process combat" });
    }
  });

  // Friends routes
  app.get('/api/characters/:id/friends', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const friends = await storage.getFriends(characterId);
      res.json(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
      res.status(500).json({ message: "Failed to fetch friends" });
    }
  });

  app.get('/api/characters/:id/friend-requests', isAuthenticated, async (req: any, res) => {
    try {
      const characterId = parseInt(req.params.id);
      const requests = await storage.getFriendRequests(characterId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching friend requests:", error);
      res.status(500).json({ message: "Failed to fetch friend requests" });
    }
  });

  app.post('/api/characters/:id/friend-request', isAuthenticated, async (req: any, res) => {
    try {
      const requesterId = parseInt(req.params.id);
      const { addresseeId } = req.body;
      
      const success = await storage.sendFriendRequest(requesterId, addresseeId);
      if (success) {
        res.json({ message: "Friend request sent" });
      } else {
        res.status(400).json({ message: "Failed to send friend request" });
      }
    } catch (error) {
      console.error("Error sending friend request:", error);
      res.status(500).json({ message: "Failed to send friend request" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time multiplayer
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  interface GameClient {
    ws: WebSocket;
    userId: string;
    characterId?: number;
    location?: { latitude: number; longitude: number };
  }
  
  const clients = new Map<string, GameClient>();
  
  wss.on('connection', (ws: WebSocket, req) => {
    const clientId = Math.random().toString(36).substring(7);
    
    const client: GameClient = {
      ws,
      userId: '', // Will be set on authentication
    };
    
    clients.set(clientId, client);
    
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'authenticate':
            client.userId = message.userId;
            client.characterId = message.characterId;
            break;
            
          case 'location_update':
            client.location = message.location;
            // Broadcast location to nearby players
            broadcastToNearby(client, {
              type: 'player_moved',
              characterId: client.characterId,
              location: message.location,
            });
            // Also broadcast to party members for shared monster visibility
            await broadcastToParty(client.characterId!, {
              type: 'party_member_moved',
              characterId: client.characterId,
              location: message.location,
            });
            break;
            
          case 'combat_action':
            // Broadcast combat action to party members
            broadcastToParty(client.characterId!, {
              type: 'combat_action',
              action: message.action,
              characterId: client.characterId,
            });
            break;
            
          case 'chat_message':
            // Broadcast chat to nearby players or party
            const chatMessage = {
              type: 'chat_message',
              characterId: client.characterId,
              message: message.message,
              scope: message.scope, // 'nearby' or 'party'
            };
            
            if (message.scope === 'party') {
              broadcastToParty(client.characterId!, chatMessage);
            } else {
              broadcastToNearby(client, chatMessage);
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      clients.delete(clientId);
    });
  });
  
  function broadcastToNearby(sender: GameClient, message: any) {
    if (!sender.location) return;
    
    clients.forEach((client) => {
      if (client !== sender && client.location && client.ws.readyState === WebSocket.OPEN) {
        // Simple distance calculation (should use proper geospatial in production)
        const distance = Math.sqrt(
          Math.pow(client.location.latitude - sender.location!.latitude, 2) +
          Math.pow(client.location.longitude - sender.location!.longitude, 2)
        );
        
        if (distance < 0.01) { // Roughly 1km
          client.ws.send(JSON.stringify(message));
        }
      }
    });
  }
  
  async function broadcastToParty(characterId: number, message: any) {
    try {
      const party = await storage.getPartyByCharacterId(characterId);
      if (!party) return;
      
      const members = await storage.getPartyMembers(party.id);
      
      clients.forEach((client) => {
        if (client.ws.readyState === WebSocket.OPEN && 
            members.some(m => m.character.id === client.characterId)) {
          client.ws.send(JSON.stringify(message));
        }
      });
    } catch (error) {
      console.error('Error broadcasting to party:', error);
    }
  }

  return httpServer;
}
