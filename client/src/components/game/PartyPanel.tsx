import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Character, Party, PartyMember } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, MessageSquare, Send } from "lucide-react";

interface PartyPanelProps {
  character: Character;
  party?: Party & { members: (PartyMember & { character: Character })[] };
}

export default function PartyPanel({ character, party }: PartyPanelProps) {
  const [chatMessage, setChatMessage] = useState("");
  const [activities] = useState([
    { player: character.name, action: "defeated Goblin Scout", icon: "⚔️" },
    { player: "Elara", action: "found Iron Ore", icon: "💎" },
    { player: "Ranger_42", action: "gained a level!", icon: "⬆️" },
    { player: "Guild Notice", action: "Dragon raid tomorrow 8PM", icon: "👥" },
  ]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createPartyMutation = useMutation({
    mutationFn: async (data: { leaderId: number; name?: string }) => {
      const response = await apiRequest("POST", "/api/parties", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Party Created",
        description: "Your party has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "party"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Create Party",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!chatMessage.trim()) return;
    
    // This would be handled by WebSocket in real implementation
    toast({
      title: "Message Sent",
      description: chatMessage,
    });
    setChatMessage("");
  };

  const handleCreateParty = () => {
    createPartyMutation.mutate({
      leaderId: character.id,
      name: `${character.name}'s Party`,
    });
  };

  return (
    <div className="w-80 bg-gradient-to-b from-stone-gray to-shadow-black border-l-4 border-quest-gold p-4 flex flex-col">
      
      {/* Minimap */}
      <div className="parchment-bg p-4 mb-4 rounded-lg">
        <h4 className="font-pixel text-xs text-shadow-black mb-3">Map</h4>
        <div className="w-full h-32 bg-dark-forest border-2 border-saddle-brown rounded relative">
          <div className="absolute inset-2 bg-gradient-to-br from-green-800 to-green-900 rounded">
            {/* Player Position */}
            <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-quest-gold rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
            {/* POI Markers */}
            <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-blood-red rounded-full"></div>
            <div className="absolute bottom-1/4 right-1/3 w-1 h-1 bg-quest-silver rounded-full"></div>
            <div className="absolute bottom-1/4 left-1/3 w-1 h-1 bg-dark-forest rounded-full border border-quest-gold"></div>
          </div>
        </div>
      </div>
      
      {/* Party Members */}
      <div className="parchment-bg p-4 mb-4 rounded-lg">
        <h4 className="font-pixel text-xs text-shadow-black mb-3 flex items-center">
          <Users className="w-3 h-3 mr-2" />
          Party
        </h4>
        
        {party ? (
          <div className="space-y-3">
            {party.members.map((member) => (
              <div key={member.id} className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-magic-indigo border border-quest-gold rounded flex items-center justify-center">
                  <span className="text-quest-gold text-xs">
                    {member.character.characterClass === 'Wizard' ? '🧙' : 
                     member.character.characterClass === 'Fighter' ? '⚔️' : 
                     member.character.characterClass === 'Ranger' ? '🏹' : '🛡️'}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium">{member.character.name}</span>
                    <span className="text-xs text-magic-indigo">Lvl {member.character.level}</span>
                  </div>
                  <div className="w-full bg-stone-gray h-1 rounded mt-1">
                    <div 
                      className="health-bar h-full rounded" 
                      style={{ width: `${(member.character.currentHp / member.character.maxHp) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center">
            <p className="text-xs text-saddle-brown mb-3">You are not in a party</p>
            <Button 
              onClick={handleCreateParty}
              disabled={createPartyMutation.isPending}
              className="w-full retro-button text-xs font-pixel p-2 text-quest-gold hover:text-white"
            >
              <Plus className="w-3 h-3 mr-1" />
              {createPartyMutation.isPending ? "Creating..." : "Create Party"}
            </Button>
          </div>
        )}
        
        {party && (
          <Button className="w-full retro-button text-xs font-pixel p-2 text-quest-gold hover:text-white mt-3">
            <Plus className="w-3 h-3 mr-1" />
            Invite Player
          </Button>
        )}
      </div>
      
      {/* Activity Feed */}
      <div className="parchment-bg p-4 rounded-lg flex-1 flex flex-col">
        <h4 className="font-pixel text-xs text-shadow-black mb-3 flex items-center">
          <MessageSquare className="w-3 h-3 mr-2" />
          Activity
        </h4>
        
        <div className="flex-1 space-y-2 text-xs overflow-y-auto max-h-40">
          {activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-2">
              <span className="text-sm">{activity.icon}</span>
              <p className="flex-1 leading-relaxed">
                <span className="font-medium text-quest-gold">{activity.player}</span>
                <span className="text-saddle-brown"> {activity.action}</span>
              </p>
            </div>
          ))}
        </div>
        
        {/* Quick Chat Input */}
        <div className="mt-3 flex space-x-2">
          <Input
            type="text"
            placeholder="Quick message..."
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 bg-stone-gray border-saddle-brown text-xs text-parchment placeholder-gray-400 focus:border-quest-gold"
          />
          <Button 
            onClick={handleSendMessage}
            className="retro-button px-3 py-1 text-quest-gold hover:text-white"
          >
            <Send className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
