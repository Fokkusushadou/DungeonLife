import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Character, Guild, GuildMember } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { X, Crown, Users, Castle, Coins, Plus, Shield } from "lucide-react";

interface GuildPanelProps {
  character: Character;
  onClose: () => void;
}

const createGuildSchema = z.object({
  name: z.string().min(3, "Guild name must be at least 3 characters").max(50, "Guild name too long"),
  description: z.string().max(500, "Description too long").optional(),
});

type CreateGuildForm = z.infer<typeof createGuildSchema>;

export default function GuildPanel({ character, onClose }: GuildPanelProps) {
  const [view, setView] = useState<'overview' | 'create' | 'search'>('overview');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get character's guild
  const { data: guilds, isLoading } = useQuery({
    queryKey: ["/api/characters", character.id, "guilds"],
    queryFn: async () => {
      const response = await fetch(`/api/characters/${character.id}/guilds`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch guilds");
      return response.json();
    },
    retry: false,
  });

  const currentGuild = guilds?.[0];

  // Get guild details if in a guild
  const { data: guildDetails } = useQuery({
    queryKey: ["/api/guilds", currentGuild?.id],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${currentGuild.id}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch guild details");
      return response.json();
    },
    enabled: !!currentGuild?.id,
  });

  const form = useForm<CreateGuildForm>({
    resolver: zodResolver(createGuildSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const createGuildMutation = useMutation({
    mutationFn: async (data: CreateGuildForm) => {
      const response = await apiRequest("POST", "/api/guilds", {
        ...data,
        leaderId: character.id,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Guild Created!",
        description: "Your guild has been established successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "guilds"] });
      setView('overview');
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Failed to Create Guild",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const joinGuildMutation = useMutation({
    mutationFn: async (guildId: number) => {
      const response = await apiRequest("POST", `/api/guilds/${guildId}/join`, {
        characterId: character.id,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Joined Guild!",
        description: "You have successfully joined the guild.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "guilds"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Join Guild",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateGuildForm) => {
    createGuildMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
        <div className="text-quest-gold font-pixel text-lg animate-pulse">
          Loading guild information...
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
      <div className="parchment-bg p-6 rounded-lg w-11/12 max-w-4xl max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-pixel text-lg text-shadow-black flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Guild Management
          </h2>
          <Button 
            onClick={onClose}
            className="retro-button p-2 text-quest-gold hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Navigation */}
        <div className="flex space-x-2 mb-6">
          <Button
            onClick={() => setView('overview')}
            className={`retro-button text-xs font-pixel px-4 py-2 ${
              view === 'overview' ? 'text-white bg-quest-gold' : 'text-quest-gold hover:text-white'
            }`}
          >
            Overview
          </Button>
          {!currentGuild && (
            <>
              <Button
                onClick={() => setView('create')}
                className={`retro-button text-xs font-pixel px-4 py-2 ${
                  view === 'create' ? 'text-white bg-quest-gold' : 'text-quest-gold hover:text-white'
                }`}
              >
                Create Guild
              </Button>
              <Button
                onClick={() => setView('search')}
                className={`retro-button text-xs font-pixel px-4 py-2 ${
                  view === 'search' ? 'text-white bg-quest-gold' : 'text-quest-gold hover:text-white'
                }`}
              >
                Find Guild
              </Button>
            </>
          )}
        </div>

        {/* Guild Overview */}
        {view === 'overview' && (
          <div>
            {currentGuild && guildDetails ? (
              <div className="space-y-6">
                {/* Guild Header */}
                <Card className="bg-stone-gray border-quest-gold">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-quest-gold rounded border-2 border-shadow-black flex items-center justify-center">
                          <Castle className="w-6 h-6 text-shadow-black" />
                        </div>
                        <div>
                          <h3 className="font-pixel text-quest-gold">{guildDetails.name}</h3>
                          <p className="text-sm text-quest-silver">Level {guildDetails.level}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center space-x-2 text-quest-gold">
                          <Coins className="w-4 h-4" />
                          <span>{guildDetails.treasury} GP</span>
                        </div>
                        <p className="text-xs text-quest-silver">
                          {guildDetails.members?.length || 0}/{guildDetails.maxMembers} Members
                        </p>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  {guildDetails.description && (
                    <CardContent>
                      <p className="text-sm text-parchment">{guildDetails.description}</p>
                    </CardContent>
                  )}
                </Card>

                {/* Guild Members */}
                <Card className="bg-stone-gray border-saddle-brown">
                  <CardHeader>
                    <CardTitle className="font-pixel text-sm text-quest-gold flex items-center">
                      <Users className="w-4 h-4 mr-2" />
                      Members
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {guildDetails.members?.map((member: GuildMember & { character: Character }) => (
                        <div key={member.id} className="flex items-center justify-between p-3 bg-shadow-black rounded border border-quest-gold">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-dark-forest border border-quest-gold rounded flex items-center justify-center">
                              {member.rank === 'Leader' && <Crown className="w-4 h-4 text-quest-gold" />}
                              {member.rank === 'Officer' && <Shield className="w-4 h-4 text-quest-silver" />}
                              {member.rank === 'Member' && <Users className="w-4 h-4 text-quest-copper" />}
                            </div>
                            <div>
                              <p className="font-medium text-quest-gold">{member.character.name}</p>
                              <p className="text-xs text-quest-silver">
                                {member.character.race} {member.character.characterClass} Lvl {member.character.level}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-quest-gold">{member.rank}</p>
                            <p className="text-xs text-quest-silver">
                              Contribution: {member.contribution}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Guild Actions */}
                <div className="grid grid-cols-2 gap-4">
                  <Button className="retro-button font-pixel text-quest-gold hover:text-white p-4">
                    <Castle className="w-4 h-4 mr-2" />
                    Manage Territory
                  </Button>
                  <Button className="retro-button font-pixel text-quest-gold hover:text-white p-4">
                    <Coins className="w-4 h-4 mr-2" />
                    Treasury
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Castle className="w-16 h-16 text-quest-silver mx-auto mb-4 opacity-50" />
                <h3 className="font-pixel text-quest-gold mb-2">No Guild</h3>
                <p className="text-saddle-brown mb-6">
                  You are not currently a member of any guild. Create your own or search for existing guilds to join.
                </p>
                <div className="space-x-4">
                  <Button 
                    onClick={() => setView('create')}
                    className="retro-button font-pixel text-quest-gold hover:text-white"
                  >
                    Create Guild
                  </Button>
                  <Button 
                    onClick={() => setView('search')}
                    className="retro-button font-pixel text-quest-gold hover:text-white"
                  >
                    Find Guild
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Create Guild */}
        {view === 'create' && (
          <div>
            <h3 className="font-pixel text-shadow-black mb-4">Create New Guild</h3>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-pixel text-xs text-shadow-black">Guild Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter guild name"
                          {...field}
                          className="bg-stone-gray border-saddle-brown text-parchment"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-pixel text-xs text-shadow-black">Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your guild's purpose and goals"
                          {...field}
                          className="bg-stone-gray border-saddle-brown text-parchment"
                          rows={4}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="bg-stone-gray p-4 rounded border border-saddle-brown">
                  <h4 className="font-pixel text-xs text-quest-gold mb-2">Guild Benefits</h4>
                  <ul className="text-xs text-parchment space-y-1">
                    <li>• Shared territory and resources</li>
                    <li>• Group quests and raids</li>
                    <li>• Guild treasury and trading</li>
                    <li>• Member communication system</li>
                    <li>• Leadership progression opportunities</li>
                  </ul>
                </div>

                <div className="flex space-x-4">
                  <Button
                    type="button"
                    onClick={() => setView('overview')}
                    className="retro-button font-pixel text-quest-silver hover:text-white"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createGuildMutation.isPending}
                    className="retro-button font-pixel text-quest-gold hover:text-white"
                  >
                    {createGuildMutation.isPending ? "Creating..." : "Create Guild"}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {/* Search/Find Guild */}
        {view === 'search' && (
          <div>
            <h3 className="font-pixel text-shadow-black mb-4">Find a Guild</h3>
            <div className="space-y-4">
              <Input
                placeholder="Search guilds by name..."
                className="bg-stone-gray border-saddle-brown text-parchment"
              />
              
              {/* Mock guild search results */}
              <div className="space-y-3">
                {[
                  { id: 1, name: "Dragon Slayers", level: 5, members: 12, maxMembers: 20, description: "Elite warriors dedicated to hunting dragons" },
                  { id: 2, name: "Mystic Order", level: 3, members: 8, maxMembers: 15, description: "A gathering of magical scholars and practitioners" },
                  { id: 3, name: "Iron Brotherhood", level: 7, members: 18, maxMembers: 25, description: "Master craftsmen and merchants united" },
                ].map((guild) => (
                  <Card key={guild.id} className="bg-stone-gray border-saddle-brown">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-pixel text-quest-gold">{guild.name}</h4>
                          <p className="text-xs text-quest-silver mb-2">
                            Level {guild.level} • {guild.members}/{guild.maxMembers} Members
                          </p>
                          <p className="text-sm text-parchment">{guild.description}</p>
                        </div>
                        <Button
                          onClick={() => joinGuildMutation.mutate(guild.id)}
                          disabled={joinGuildMutation.isPending}
                          className="retro-button font-pixel text-xs text-quest-gold hover:text-white ml-4"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          {joinGuildMutation.isPending ? "Joining..." : "Join"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
