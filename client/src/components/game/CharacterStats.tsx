import type { Character } from "@shared/schema";
import { getExperienceProgress } from "@/lib/gameUtils";
import { User } from "lucide-react";

interface CharacterStatsProps {
  character: Character;
}

export default function CharacterStats({ character }: CharacterStatsProps) {
  const expProgress = getExperienceProgress(character.experience, character.level);
  
  const healthPercentage = (character.currentHp / character.maxHp) * 100;
  const manaPercentage = (character.currentMp / character.maxMp) * 100;

  return (
    <div className="parchment-bg p-4 mb-4 rounded-lg">
      <div className="flex items-center mb-3">
        {/* Character Avatar */}
        <div className="w-16 h-16 bg-dark-forest border-2 border-quest-gold rounded mr-3 flex items-center justify-center">
          <User className="text-quest-gold text-xl" />
        </div>
        <div>
          <h3 className="font-pixel text-sm text-shadow-black">{character.name}</h3>
          <p className="text-xs text-saddle-brown font-medium">
            {character.race} {character.characterClass} Lvl {character.level}
          </p>
        </div>
      </div>
      
      {/* Health, Mana, Experience Bars */}
      <div className="space-y-2">
        {/* Health Bar */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>HP</span>
            <span>{character.currentHp}/{character.maxHp}</span>
          </div>
          <div className="w-full bg-stone-gray h-3 rounded border border-saddle-brown">
            <div 
              className="health-bar h-full rounded transition-all duration-300" 
              style={{ width: `${healthPercentage}%` }}
            />
          </div>
        </div>
        
        {/* Mana Bar */}
        {character.maxMp > 0 && (
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>MP</span>
              <span>{character.currentMp}/{character.maxMp}</span>
            </div>
            <div className="w-full bg-stone-gray h-3 rounded border border-saddle-brown">
              <div 
                className="mana-bar h-full rounded transition-all duration-300" 
                style={{ width: `${manaPercentage}%` }}
              />
            </div>
          </div>
        )}
        
        {/* Experience Bar */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>EXP</span>
            <span>{expProgress.current}/{expProgress.required}</span>
          </div>
          <div className="w-full bg-stone-gray h-3 rounded border border-saddle-brown">
            <div 
              className="exp-bar h-full rounded transition-all duration-300" 
              style={{ width: `${expProgress.percentage}%` }}
            />
          </div>
        </div>
      </div>
      
      {/* Ability Scores (Optional - Collapsed View) */}
      <div className="mt-3 grid grid-cols-3 gap-1 text-xs">
        <div className="text-center">
          <div className="text-quest-silver">STR</div>
          <div className="font-medium">{character.strength}</div>
        </div>
        <div className="text-center">
          <div className="text-quest-silver">DEX</div>
          <div className="font-medium">{character.dexterity}</div>
        </div>
        <div className="text-center">
          <div className="text-quest-silver">CON</div>
          <div className="font-medium">{character.constitution}</div>
        </div>
        <div className="text-center">
          <div className="text-quest-silver">INT</div>
          <div className="font-medium">{character.intelligence}</div>
        </div>
        <div className="text-center">
          <div className="text-quest-silver">WIS</div>
          <div className="font-medium">{character.wisdom}</div>
        </div>
        <div className="text-center">
          <div className="text-quest-silver">CHA</div>
          <div className="font-medium">{character.charisma}</div>
        </div>
      </div>
    </div>
  );
}
