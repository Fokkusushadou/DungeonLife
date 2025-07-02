// D&D 3.5 Rules Implementation

export interface Race {
  name: string;
  description: string;
  abilityAdjustments: {
    [key: string]: number;
  };
  size: string;
  speed: number;
  languages: string[];
}

export interface CharacterClass {
  name: string;
  description: string;
  hitDie: number;
  skillPoints: number;
  baseAttackBonus: "good" | "average" | "poor";
  savingThrows: {
    fortitude: "good" | "poor";
    reflex: "good" | "poor";
    will: "good" | "poor";
  };
}

export const DND_RACES: Race[] = [
  {
    name: "Human",
    description: "Versatile and ambitious, humans are the most adaptable of all races.",
    abilityAdjustments: {},
    size: "Medium",
    speed: 30,
    languages: ["Common"],
  },
  {
    name: "Elf",
    description: "Graceful and long-lived, elves are masters of magic and archery.",
    abilityAdjustments: { dexterity: 2, constitution: -2 },
    size: "Medium",
    speed: 30,
    languages: ["Common", "Elven"],
  },
  {
    name: "Dwarf",
    description: "Stout and hardy, dwarves are renowned for their craftsmanship and resilience.",
    abilityAdjustments: { constitution: 2, charisma: -2 },
    size: "Medium",
    speed: 20,
    languages: ["Common", "Dwarven"],
  },
  {
    name: "Halfling",
    description: "Small and nimble, halflings are natural rogues and adventurers.",
    abilityAdjustments: { dexterity: 2, strength: -2 },
    size: "Small",
    speed: 20,
    languages: ["Common", "Halfling"],
  },
  {
    name: "Gnome",
    description: "Small and curious, gnomes have a natural affinity for magic and tinkering.",
    abilityAdjustments: { constitution: 2, strength: -2 },
    size: "Small",
    speed: 20,
    languages: ["Common", "Gnome"],
  },
  {
    name: "Half-Elf",
    description: "Caught between two worlds, half-elves combine human ambition with elven grace.",
    abilityAdjustments: {},
    size: "Medium",
    speed: 30,
    languages: ["Common", "Elven"],
  },
  {
    name: "Half-Orc",
    description: "Strong and fierce, half-orcs struggle to find acceptance in civilized society.",
    abilityAdjustments: { strength: 2, intelligence: -2, charisma: -2 },
    size: "Medium",
    speed: 30,
    languages: ["Common", "Orc"],
  },
];

export const DND_CLASSES: CharacterClass[] = [
  {
    name: "Fighter",
    description: "Masters of weapons and armor, fighters excel in physical combat.",
    hitDie: 10,
    skillPoints: 2,
    baseAttackBonus: "good",
    savingThrows: { fortitude: "good", reflex: "poor", will: "poor" },
  },
  {
    name: "Wizard",
    description: "Students of arcane magic, wizards wield powerful spells through study.",
    hitDie: 4,
    skillPoints: 2,
    baseAttackBonus: "poor",
    savingThrows: { fortitude: "poor", reflex: "poor", will: "good" },
  },
  {
    name: "Cleric",
    description: "Divine spellcasters who serve deities and heal the faithful.",
    hitDie: 8,
    skillPoints: 2,
    baseAttackBonus: "average",
    savingThrows: { fortitude: "good", reflex: "poor", will: "good" },
  },
  {
    name: "Rogue",
    description: "Skilled in stealth and precision, rogues excel at finding weaknesses.",
    hitDie: 6,
    skillPoints: 8,
    baseAttackBonus: "average",
    savingThrows: { fortitude: "poor", reflex: "good", will: "poor" },
  },
  {
    name: "Ranger",
    description: "Warriors of the wilderness, rangers are skilled trackers and archers.",
    hitDie: 8,
    skillPoints: 6,
    baseAttackBonus: "good",
    savingThrows: { fortitude: "good", reflex: "good", will: "poor" },
  },
  {
    name: "Paladin",
    description: "Holy warriors dedicated to law and good, paladins smite evil.",
    hitDie: 10,
    skillPoints: 2,
    baseAttackBonus: "good",
    savingThrows: { fortitude: "good", reflex: "poor", will: "good" },
  },
  {
    name: "Barbarian",
    description: "Savage warriors who fight with primal fury and rage.",
    hitDie: 12,
    skillPoints: 4,
    baseAttackBonus: "good",
    savingThrows: { fortitude: "good", reflex: "poor", will: "poor" },
  },
  {
    name: "Bard",
    description: "Versatile performers who use music and magic to inspire allies.",
    hitDie: 6,
    skillPoints: 6,
    baseAttackBonus: "average",
    savingThrows: { fortitude: "poor", reflex: "good", will: "good" },
  },
  {
    name: "Sorcerer",
    description: "Natural spellcasters who wield magic through innate power.",
    hitDie: 4,
    skillPoints: 2,
    baseAttackBonus: "poor",
    savingThrows: { fortitude: "poor", reflex: "poor", will: "good" },
  },
  {
    name: "Monk",
    description: "Disciplined warriors who fight with body and spirit as one.",
    hitDie: 8,
    skillPoints: 4,
    baseAttackBonus: "average",
    savingThrows: { fortitude: "good", reflex: "good", will: "good" },
  },
  {
    name: "Druid",
    description: "Guardians of nature who can shapeshift and cast divine spells.",
    hitDie: 8,
    skillPoints: 4,
    baseAttackBonus: "average",
    savingThrows: { fortitude: "good", reflex: "poor", will: "good" },
  },
];

// Point Buy System
export const POINT_BUY_TOTAL = 32; // Standard point buy for D&D 3.5

export function calculatePointCost(abilityScore: number): number {
  if (abilityScore < 8) return 0;
  if (abilityScore <= 14) return abilityScore - 8;
  if (abilityScore === 15) return 8;
  if (abilityScore === 16) return 10;
  if (abilityScore === 17) return 13;
  if (abilityScore === 18) return 16;
  return 0;
}

export function calculateAbilityModifier(abilityScore: number): number {
  return Math.floor((abilityScore - 10) / 2);
}

// Hit Points Calculation
export function calculateHitPoints(constitution: number, level: number, characterClass: string): number {
  const classData = DND_CLASSES.find(c => c.name === characterClass);
  if (!classData) return 8; // Default

  const constitutionModifier = calculateAbilityModifier(constitution);
  const baseHp = classData.hitDie + constitutionModifier;
  
  // First level gets max hit die + con modifier
  if (level === 1) {
    return Math.max(1, baseHp);
  }
  
  // Additional levels get average + con modifier
  const averageHitDie = Math.ceil(classData.hitDie / 2) + 1;
  const additionalHp = (averageHitDie + constitutionModifier) * (level - 1);
  
  return Math.max(level, baseHp + additionalHp);
}

// Base Attack Bonus
export function calculateBaseAttackBonus(level: number, attackProgression: string): number {
  switch (attackProgression) {
    case "good":
      return level;
    case "average":
      return Math.floor(level * 0.75);
    case "poor":
      return Math.floor(level * 0.5);
    default:
      return 0;
  }
}

// Saving Throws
export function calculateSavingThrow(level: number, saveProgression: string, abilityModifier: number): number {
  let baseValue;
  switch (saveProgression) {
    case "good":
      baseValue = Math.floor(level / 2) + 2;
      break;
    case "poor":
      baseValue = Math.floor(level / 3);
      break;
    default:
      baseValue = 0;
  }
  return baseValue + abilityModifier;
}

// Dice Rolling
export function rollD20(): number {
  return Math.floor(Math.random() * 20) + 1;
}

export function rollDice(sides: number, count: number = 1): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += Math.floor(Math.random() * sides) + 1;
  }
  return total;
}

// Experience Table
export const EXPERIENCE_TABLE = [
  0,      // Level 1
  1000,   // Level 2
  3000,   // Level 3
  6000,   // Level 4
  10000,  // Level 5
  15000,  // Level 6
  21000,  // Level 7
  28000,  // Level 8
  36000,  // Level 9
  45000,  // Level 10
  55000,  // Level 11
  66000,  // Level 12
  78000,  // Level 13
  91000,  // Level 14
  105000, // Level 15
  120000, // Level 16
  136000, // Level 17
  153000, // Level 18
  171000, // Level 19
  190000, // Level 20
];

export function getRequiredExperience(level: number): number {
  if (level < 1 || level > 20) return 0;
  return EXPERIENCE_TABLE[level - 1] || 0;
}

export function calculateLevel(experience: number): number {
  for (let level = 20; level >= 1; level--) {
    if (experience >= getRequiredExperience(level)) {
      return level;
    }
  }
  return 1;
}

// Skill Points
export function calculateSkillPoints(level: number, intelligence: number, characterClass: string): number {
  const classData = DND_CLASSES.find(c => c.name === characterClass);
  if (!classData) return 2;

  const intelligenceModifier = calculateAbilityModifier(intelligence);
  const baseSkillPoints = classData.skillPoints + intelligenceModifier;
  
  if (level === 1) {
    // First level gets (skill points + int modifier) × 4
    return Math.max(1, baseSkillPoints) * 4;
  }
  
  // Additional levels get skill points + int modifier
  return Math.max(1, baseSkillPoints);
}
