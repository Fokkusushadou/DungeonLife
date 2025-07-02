import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DND_RACES, DND_CLASSES, calculateAbilityModifier, calculatePointCost, POINT_BUY_TOTAL } from "@/lib/dnd35";

const characterSchema = z.object({
  name: z.string().min(1, "Character name is required").max(50, "Name too long"),
  race: z.string().min(1, "Please select a race"),
  characterClass: z.string().min(1, "Please select a class"),
  strength: z.number().min(8).max(18),
  dexterity: z.number().min(8).max(18),
  constitution: z.number().min(8).max(18),
  intelligence: z.number().min(8).max(18),
  wisdom: z.number().min(8).max(18),
  charisma: z.number().min(8).max(18),
});

type CharacterFormData = z.infer<typeof characterSchema>;

export default function CharacterCreation() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [pointsSpent, setPointsSpent] = useState(0);

  const form = useForm<CharacterFormData>({
    resolver: zodResolver(characterSchema),
    defaultValues: {
      name: "",
      race: "",
      characterClass: "",
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    },
  });

  const createCharacterMutation = useMutation({
    mutationFn: async (data: CharacterFormData) => {
      const response = await apiRequest("POST", "/api/characters", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Character Created!",
        description: "Your character has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters"] });
      setLocation("/");
    },
    onError: (error) => {
      toast({
        title: "Creation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const watchedValues = form.watch();

  // Calculate points spent whenever ability scores change
  useState(() => {
    const points = [
      calculatePointCost(watchedValues.strength),
      calculatePointCost(watchedValues.dexterity),
      calculatePointCost(watchedValues.constitution),
      calculatePointCost(watchedValues.intelligence),
      calculatePointCost(watchedValues.wisdom),
      calculatePointCost(watchedValues.charisma),
    ].reduce((total, cost) => total + cost, 0);
    setPointsSpent(points);
  });

  const onSubmit = (data: CharacterFormData) => {
    if (pointsSpent > POINT_BUY_TOTAL) {
      toast({
        title: "Invalid Build",
        description: `You've spent ${pointsSpent} points, but only ${POINT_BUY_TOTAL} are allowed.`,
        variant: "destructive",
      });
      return;
    }
    createCharacterMutation.mutate(data);
  };

  const AbilityScoreField = ({ 
    name, 
    label 
  }: { 
    name: keyof CharacterFormData; 
    label: string 
  }) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="font-pixel text-xs text-shadow-black">{label}</FormLabel>
          <div className="flex items-center space-x-2">
            <FormControl>
              <Input
                type="number"
                min={8}
                max={18}
                {...field}
                onChange={(e) => field.onChange(parseInt(e.target.value) || 8)}
                className="w-16 text-center bg-stone-gray border-saddle-brown text-parchment"
              />
            </FormControl>
            <span className="text-xs text-quest-silver">
              (+{calculateAbilityModifier(field.value as number)})
            </span>
            <span className="text-xs text-quest-copper">
              {calculatePointCost(field.value as number)} pts
            </span>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <div className="min-h-screen bg-shadow-black p-4 flex items-center justify-center">
      <Card className="parchment-bg w-full max-w-4xl">
        <CardHeader>
          <CardTitle className="font-pixel text-xl text-shadow-black text-center">
            Create Your Character
          </CardTitle>
          <p className="text-center text-saddle-brown">
            Build your D&D 3.5 character using the point-buy system
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Character Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-pixel text-xs text-shadow-black">Character Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter character name"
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
                  name="race"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-pixel text-xs text-shadow-black">Race</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-stone-gray border-saddle-brown text-parchment">
                            <SelectValue placeholder="Select race" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DND_RACES.map((race) => (
                            <SelectItem key={race.name} value={race.name}>
                              {race.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="characterClass"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-pixel text-xs text-shadow-black">Class</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-stone-gray border-saddle-brown text-parchment">
                            <SelectValue placeholder="Select class" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DND_CLASSES.map((cls) => (
                            <SelectItem key={cls.name} value={cls.name}>
                              {cls.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Ability Scores */}
              <div>
                <h3 className="font-pixel text-sm text-shadow-black mb-4">
                  Ability Scores
                  <span className="ml-4 text-quest-copper">
                    Points Used: {pointsSpent}/{POINT_BUY_TOTAL}
                  </span>
                </h3>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <AbilityScoreField name="strength" label="Strength" />
                  <AbilityScoreField name="dexterity" label="Dexterity" />
                  <AbilityScoreField name="constitution" label="Constitution" />
                  <AbilityScoreField name="intelligence" label="Intelligence" />
                  <AbilityScoreField name="wisdom" label="Wisdom" />
                  <AbilityScoreField name="charisma" label="Charisma" />
                </div>
              </div>

              {/* Race and Class Info */}
              {watchedValues.race && (
                <div className="bg-stone-gray p-4 rounded border border-saddle-brown">
                  <h4 className="font-pixel text-xs text-quest-gold mb-2">Race Traits</h4>
                  <p className="text-sm text-parchment">
                    {DND_RACES.find(r => r.name === watchedValues.race)?.description}
                  </p>
                </div>
              )}

              {watchedValues.characterClass && (
                <div className="bg-stone-gray p-4 rounded border border-saddle-brown">
                  <h4 className="font-pixel text-xs text-quest-gold mb-2">Class Features</h4>
                  <p className="text-sm text-parchment">
                    {DND_CLASSES.find(c => c.name === watchedValues.characterClass)?.description}
                  </p>
                </div>
              )}

              {/* Submit */}
              <div className="flex justify-between">
                <Button
                  type="button"
                  onClick={() => setLocation("/")}
                  className="retro-button font-pixel text-quest-silver hover:text-white"
                >
                  Back
                </Button>
                
                <Button
                  type="submit"
                  disabled={createCharacterMutation.isPending || pointsSpent > POINT_BUY_TOTAL}
                  className="retro-button font-pixel text-quest-gold hover:text-white"
                >
                  {createCharacterMutation.isPending ? "Creating..." : "Create Character"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
