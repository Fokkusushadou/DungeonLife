import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Character } from "@shared/schema";
import CharacterStats from "./CharacterStats";
import GameMap from "./GameMap";
import PartyPanel from "./PartyPanel";
import CraftingModal from "./CraftingModal";
import GuildPanel from "./GuildPanel";
import QuestPanel from "./QuestPanel";
import InventoryModal from "./InventoryModal";
import { Button } from "@/components/ui/button";
import { useGameState } from "@/hooks/useGameState";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useToast } from "@/hooks/use-toast";
import { 
  Sword, 
  Hand, 
  Wand2, 
  ChevronUp,
  Backpack,
  Camera,
  Maximize,
  Settings,
  MapPin,
  Thermometer
} from "lucide-react";

interface GameInterfaceProps {
  character: Character;
}

export default function GameInterface({ character }: GameInterfaceProps) {
  const { toast } = useToast();
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState({
    name: "Whispering Woods",
    temperature: "Temperate"
  });

  const { 
    playerLocation, 
    nearbyEntities, 
    isLocationLoading,
    updateLocation 
  } = useGameState(character.id);

  const { sendMessage, isConnected } = useWebSocket({
    characterId: character.id,
    onLocationUpdate: (data) => {
      // Handle other players moving
    },
    onChatMessage: (data) => {
      toast({
        title: `${data.characterName}`,
        description: data.message,
      });
    },
    onCombatAction: (data) => {
      toast({
        title: "Combat",
        description: `${data.characterName} performed ${data.action}`,
      });
    }
  });

  // Get character's party
  const { data: party } = useQuery({
    queryKey: ["/api/characters", character.id, "party"],
    retry: false,
  });

  // Get character's quests
  const { data: questProgress } = useQuery({
    queryKey: ["/api/characters", character.id, "quests"],
    retry: false,
  });

  // Get character's inventory
  const { data: inventory } = useQuery({
    queryKey: ["/api/characters", character.id, "inventory"],
    retry: false,
  });

  // Handle location updates
  useEffect(() => {
    if (playerLocation) {
      sendMessage({
        type: 'location_update',
        location: playerLocation
      });
    }
  }, [playerLocation, sendMessage]);

  const handleAction = (action: string) => {
    sendMessage({
      type: 'combat_action',
      action
    });

    toast({
      title: "Action",
      description: `You used ${action}!`,
    });
  };

  const activeQuest = questProgress?.[0];

  return (
    <div className="flex h-screen bg-shadow-black text-parchment font-mono overflow-hidden">
      
      {/* Left Sidebar - Character Stats & Quick Actions */}
      <div className="w-80 bg-gradient-to-b from-stone-gray to-shadow-black border-r-4 border-quest-gold p-4 flex flex-col">
        
        <CharacterStats character={character} />
        
        {/* Currency Display */}
        <div className="parchment-bg p-3 mb-4 rounded-lg">
          <h4 className="font-pixel text-xs text-shadow-black mb-2">Coin Purse</h4>
          <div className="flex justify-between text-sm">
            <span className="flex items-center text-quest-gold">
              <span className="w-2 h-2 bg-quest-gold rounded-full mr-1"></span>
              {character.goldPieces}
            </span>
            <span className="flex items-center text-quest-silver">
              <span className="w-2 h-2 bg-quest-silver rounded-full mr-1"></span>
              {character.silverPieces}
            </span>
            <span className="flex items-center text-quest-copper">
              <span className="w-2 h-2 bg-quest-copper rounded-full mr-1"></span>
              {character.copperPieces}
            </span>
          </div>
        </div>
        
        {/* Quick Action Buttons */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <Button 
            onClick={() => setActiveModal('inventory')}
            className="retro-button text-xs font-pixel p-3 text-quest-gold hover:text-white"
          >
            <Backpack className="w-4 h-4 mb-1" />
            Inventory
          </Button>
          <Button 
            onClick={() => setActiveModal('crafting')}
            className="retro-button text-xs font-pixel p-3 text-quest-gold hover:text-white"
          >
            <span className="text-lg mb-1">⚒</span>
            Craft
          </Button>
          <Button 
            onClick={() => setActiveModal('guild')}
            className="retro-button text-xs font-pixel p-3 text-quest-gold hover:text-white"
          >
            <span className="text-lg mb-1">⚔</span>
            Guild
          </Button>
          <Button 
            onClick={() => setActiveModal('quests')}
            className="retro-button text-xs font-pixel p-3 text-quest-gold hover:text-white"
          >
            <span className="text-lg mb-1">📜</span>
            Quests
          </Button>
        </div>
        
        {/* Active Quest Display */}
        <QuestPanel activeQuest={activeQuest} />
      </div>
      
      {/* Main Map/AR View Area */}
      <div className="flex-1 relative">
        
        {/* Top HUD Bar */}
        <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-r from-shadow-black to-stone-gray bg-opacity-90 backdrop-blur-sm border-b-2 border-quest-gold p-4">
          <div className="flex justify-between items-center">
            
            {/* Location Info */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-quest-gold" />
                <span className="font-pixel text-sm">{currentLocation.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Thermometer className="w-4 h-4 text-quest-silver" />
                <span className="text-sm">{currentLocation.temperature}</span>
              </div>
              {!isConnected && (
                <div className="text-xs text-blood-red">⚠ Disconnected</div>
              )}
            </div>
            
            {/* AR Controls */}
            <div className="flex space-x-2">
              <Button className="retro-button p-2 text-quest-gold">
                <Camera className="w-4 h-4" />
              </Button>
              <Button className="retro-button p-2 text-quest-gold">
                <Maximize className="w-4 h-4" />
              </Button>
              <Button className="retro-button p-2 text-quest-gold">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
        
        {/* Main Game Map/AR View */}
        <GameMap 
          character={character}
          playerLocation={playerLocation}
          nearbyEntities={nearbyEntities}
          isLoading={isLocationLoading}
          onLocationUpdate={updateLocation}
        />
        
        {/* Bottom Action Bar */}
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-r from-shadow-black to-stone-gray bg-opacity-90 backdrop-blur-sm border-t-2 border-quest-gold p-4">
          <div className="flex justify-center space-x-6">
            
            <Button 
              onClick={() => handleAction('attack')}
              className="retro-button p-4 rounded-full text-quest-gold hover:scale-110 transition-transform"
            >
              <Sword className="w-6 h-6" />
            </Button>
            
            <Button 
              onClick={() => handleAction('interact')}
              className="retro-button p-4 rounded-full text-quest-gold hover:scale-110 transition-transform"
            >
              <Hand className="w-6 h-6" />
            </Button>
            
            <Button 
              onClick={() => handleAction('cast')}
              className="retro-button p-4 rounded-full text-quest-gold hover:scale-110 transition-transform"
            >
              <Wand2 className="w-6 h-6" />
            </Button>
            
            <Button 
              onClick={() => handleAction('run')}
              className="retro-button p-4 rounded-full text-quest-gold hover:scale-110 transition-transform"
            >
              <ChevronUp className="w-6 h-6" />
            </Button>
            
            <Button 
              onClick={() => setActiveModal('inventory')}
              className="retro-button p-4 rounded-full text-quest-gold hover:scale-110 transition-transform"
            >
              <Backpack className="w-6 h-6" />
            </Button>
          </div>
        </div>
      </div>
      
      {/* Right Sidebar - Party, Chat, Minimap */}
      <PartyPanel character={character} party={party} />
      
      {/* Modal Overlays */}
      {activeModal === 'crafting' && (
        <CraftingModal 
          character={character}
          onClose={() => setActiveModal(null)}
        />
      )}
      
      {activeModal === 'inventory' && (
        <InventoryModal 
          character={character}
          inventory={inventory}
          onClose={() => setActiveModal(null)}
        />
      )}
      
      {activeModal === 'guild' && (
        <GuildPanel 
          character={character}
          onClose={() => setActiveModal(null)}
        />
      )}
      
      {activeModal === 'quests' && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
          <div className="parchment-bg p-6 rounded-lg w-11/12 max-w-4xl max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-pixel text-lg text-shadow-black">Quest Log</h2>
              <Button 
                onClick={() => setActiveModal(null)}
                className="retro-button p-2 text-quest-gold hover:text-white"
              >
                ✕
              </Button>
            </div>
            <QuestPanel activeQuest={activeQuest} expanded />
          </div>
        </div>
      )}
    </div>
  );
}
