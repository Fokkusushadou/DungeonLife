import type { Character, Monster, ResourceNode } from "@shared/schema";

export interface GameLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface MapEntity {
  id: number;
  type: "monster" | "resource" | "character" | "poi";
  position: GameLocation;
  name: string;
  level?: number;
  species?: string;
  data?: any;
}

// Distance calculation using Haversine formula
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Format distance for display
export function formatDistance(distance: number): string {
  if (distance < 1000) {
    return `${Math.round(distance)}m`;
  } else {
    return `${(distance / 1000).toFixed(1)}km`;
  }
}

// Check if entity is within interaction range
export function isWithinRange(
  playerPos: GameLocation,
  entityPos: GameLocation,
  maxRange: number = 50
): boolean {
  const distance = calculateDistance(
    playerPos.latitude,
    playerPos.longitude,
    entityPos.latitude,
    entityPos.longitude
  );
  return distance <= maxRange;
}

// Convert API entities to map entities
export function convertToMapEntities(
  monsters: Monster[],
  resources: ResourceNode[],
  characters: Character[]
): MapEntity[] {
  const entities: MapEntity[] = [];

  // Add monsters
  monsters.forEach((monster) => {
    if (monster.latitude && monster.longitude) {
      entities.push({
        id: monster.id,
        type: "monster",
        position: {
          latitude: parseFloat(monster.latitude.toString()),
          longitude: parseFloat(monster.longitude.toString()),
        },
        name: monster.name,
        level: monster.level,
        species: monster.species,
        data: monster,
      });
    }
  });

  // Add resource nodes
  resources.forEach((resource) => {
    entities.push({
      id: resource.id,
      type: "resource",
      position: {
        latitude: parseFloat(resource.latitude.toString()),
        longitude: parseFloat(resource.longitude.toString()),
      },
      name: resource.type,
      data: resource,
    });
  });

  // Add other characters
  characters.forEach((character) => {
    if (character.latitude && character.longitude) {
      entities.push({
        id: character.id,
        type: "character",
        position: {
          latitude: parseFloat(character.latitude.toString()),
          longitude: parseFloat(character.longitude.toString()),
        },
        name: character.name,
        level: character.level,
        data: character,
      });
    }
  });

  return entities;
}

// Get user's current location
export function getCurrentLocation(): Promise<GameLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000, // 1 minute
      }
    );
  });
}

// Watch user's location for updates
export function watchLocation(
  onLocationUpdate: (location: GameLocation) => void,
  onError?: (error: GeolocationPositionError) => void
): number | null {
  if (!navigator.geolocation) {
    return null;
  }

  return navigator.geolocation.watchPosition(
    (position) => {
      onLocationUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    },
    onError,
    {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 10000, // 10 seconds
    }
  );
}

// Currency conversion utilities
export const CURRENCY_RATES = {
  COPPER_TO_SILVER: 10,
  SILVER_TO_GOLD: 10,
  COPPER_TO_GOLD: 100,
};

export function convertCurrencyToCopper(
  gold: number,
  silver: number,
  copper: number
): number {
  return gold * CURRENCY_RATES.COPPER_TO_GOLD + 
         silver * CURRENCY_RATES.COPPER_TO_SILVER + 
         copper;
}

export function convertCopperToCurrency(totalCopper: number): {
  gold: number;
  silver: number;
  copper: number;
} {
  const gold = Math.floor(totalCopper / CURRENCY_RATES.COPPER_TO_GOLD);
  const remaining = totalCopper % CURRENCY_RATES.COPPER_TO_GOLD;
  const silver = Math.floor(remaining / CURRENCY_RATES.COPPER_TO_SILVER);
  const copper = remaining % CURRENCY_RATES.COPPER_TO_SILVER;

  return { gold, silver, copper };
}

// Experience and leveling utilities
export function getExperienceProgress(
  currentExp: number,
  currentLevel: number
): { current: number; required: number; percentage: number } {
  const currentLevelExp = getRequiredExperience(currentLevel);
  const nextLevelExp = getRequiredExperience(currentLevel + 1);
  
  const current = currentExp - currentLevelExp;
  const required = nextLevelExp - currentLevelExp;
  const percentage = Math.min(100, (current / required) * 100);

  return { current, required, percentage };
}

// Import from dnd35.ts
function getRequiredExperience(level: number): number {
  const EXPERIENCE_TABLE = [
    0, 1000, 3000, 6000, 10000, 15000, 21000, 28000, 36000, 45000,
    55000, 66000, 78000, 91000, 105000, 120000, 136000, 153000, 171000, 190000
  ];
  
  if (level < 1 || level > 20) return 0;
  return EXPERIENCE_TABLE[level - 1] || 0;
}

// Leadership and follower calculations
export function calculateMaxFollowers(
  level: number,
  charisma: number,
  hasLeadershipFeat: boolean = false
): number {
  if (!hasLeadershipFeat) return 0;
  
  const charismaModifier = Math.floor((charisma - 10) / 2);
  const leadershipScore = level + charismaModifier;
  
  // Simplified leadership table
  if (leadershipScore < 6) return 0;
  if (leadershipScore < 8) return 1;
  if (leadershipScore < 10) return 2;
  if (leadershipScore < 12) return 3;
  if (leadershipScore < 14) return 4;
  if (leadershipScore < 16) return 5;
  return Math.min(10, Math.floor(leadershipScore / 2));
}

// Time utilities
export function formatTimeRemaining(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m`;
  } else if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h`;
  } else {
    return `${Math.floor(seconds / 86400)}d`;
  }
}

// Random utilities
export function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
