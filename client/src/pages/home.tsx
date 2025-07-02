import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import GameInterface from "@/components/game/GameInterface";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import type { Character } from "@shared/schema";

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);

  const { data: characters, isLoading: charactersLoading, error } = useQuery({
    queryKey: ["/api/characters"],
    enabled: !!user,
    retry: false,
  });

  // Handle unauthorized errors
  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [error, toast]);

  // Redirect to character creation if no characters
  useEffect(() => {
    if (characters && characters.length === 0) {
      setLocation("/character-creation");
    } else if (characters && characters.length > 0 && !selectedCharacter) {
      // Auto-select first character or load last played character
      setSelectedCharacter(characters[0]);
    }
  }, [characters, selectedCharacter, setLocation]);

  if (authLoading || charactersLoading) {
    return (
      <div className="min-h-screen bg-shadow-black flex items-center justify-center">
        <div className="text-quest-gold font-pixel text-lg">Loading your adventure...</div>
      </div>
    );
  }

  if (!characters || characters.length === 0) {
    return null; // Will redirect to character creation
  }

  if (!selectedCharacter) {
    return (
      <div className="min-h-screen bg-shadow-black p-4 flex items-center justify-center">
        <Card className="parchment-bg w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="font-pixel text-shadow-black text-center">
              Select Your Character
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {characters.map((character: Character) => (
              <div
                key={character.id}
                className="flex items-center justify-between p-4 bg-stone-gray rounded-lg border border-saddle-brown"
              >
                <div>
                  <h3 className="font-pixel text-quest-gold">{character.name}</h3>
                  <p className="text-sm text-quest-silver">
                    {character.race} {character.characterClass} - Level {character.level}
                  </p>
                </div>
                <Button
                  onClick={() => setSelectedCharacter(character)}
                  className="retro-button font-pixel text-quest-gold hover:text-white"
                >
                  Play
                </Button>
              </div>
            ))}
            
            <div className="text-center pt-4">
              <Button
                onClick={() => setLocation("/character-creation")}
                className="retro-button font-pixel text-quest-gold hover:text-white"
              >
                Create New Character
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <GameInterface character={selectedCharacter} />;
}
