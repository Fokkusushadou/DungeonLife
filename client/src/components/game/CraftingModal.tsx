import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Character, Recipe, Inventory, Item } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { X, Hammer, FlaskConical, Utensils, Scissors, Zap } from "lucide-react";

interface CraftingModalProps {
  character: Character;
  onClose: () => void;
}

interface CraftingCategory {
  name: string;
  skill: string;
  icon: React.ReactNode;
  description: string;
}

const CRAFTING_CATEGORIES: CraftingCategory[] = [
  {
    name: "Smithing",
    skill: "smithing",
    icon: <Hammer className="w-4 h-4" />,
    description: "Forge weapons and armor from metal"
  },
  {
    name: "Alchemy",
    skill: "alchemy", 
    icon: <FlaskConical className="w-4 h-4" />,
    description: "Brew potions and create magical items"
  },
  {
    name: "Cooking",
    skill: "cooking",
    icon: <Utensils className="w-4 h-4" />,
    description: "Prepare food and consumables"
  },
  {
    name: "Tailoring", 
    skill: "tailoring",
    icon: <Scissors className="w-4 h-4" />,
    description: "Craft clothing and fabric armor"
  },
  {
    name: "Enchanting",
    skill: "enchanting",
    icon: <Zap className="w-4 h-4" />,
    description: "Imbue items with magical properties"
  }
];

export default function CraftingModal({ character, onClose }: CraftingModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("smithing");
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get recipes for selected category
  const { data: recipes, isLoading: recipesLoading } = useQuery({
    queryKey: ["/api/recipes", selectedCategory],
    queryFn: async () => {
      const response = await fetch(`/api/recipes?skill=${selectedCategory}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch recipes");
      return response.json();
    },
  });

  // Get character's inventory
  const { data: inventory } = useQuery({
    queryKey: ["/api/characters", character.id, "inventory"],
  });

  // Get character's skills
  const { data: skills } = useQuery({
    queryKey: ["/api/characters", character.id, "skills"],
  });

  const craftItemMutation = useMutation({
    mutationFn: async (recipeId: number) => {
      const response = await apiRequest("POST", `/api/characters/${character.id}/craft`, {
        recipeId
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Crafting Success!",
        description: "Your item has been crafted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "skills"] });
    },
    onError: (error) => {
      toast({
        title: "Crafting Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getCharacterSkillLevel = (skillName: string): number => {
    const skill = skills?.find((s: any) => s.skill === skillName);
    return skill?.level || 0;
  };

  const hasRequiredMaterials = (recipe: Recipe): boolean => {
    if (!inventory || !recipe.materials) return false;
    
    const materials = Array.isArray(recipe.materials) ? recipe.materials : [];
    return materials.every((material: any) => {
      const inventoryItem = inventory.find((item: any) => item.itemId === material.itemId);
      return inventoryItem && inventoryItem.quantity >= material.quantity;
    });
  };

  const canCraftRecipe = (recipe: Recipe): boolean => {
    const skillLevel = getCharacterSkillLevel(recipe.skill);
    return skillLevel >= recipe.difficulty && hasRequiredMaterials(recipe);
  };

  const handleCraft = () => {
    if (!selectedRecipe) return;
    craftItemMutation.mutate(selectedRecipe.id);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
      <div className="parchment-bg p-6 rounded-lg w-11/12 max-w-6xl max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-pixel text-lg text-shadow-black">Crafting Workshop</h2>
          <Button 
            onClick={onClose}
            className="retro-button p-2 text-quest-gold hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Crafting Categories */}
          <div className="space-y-2">
            <h3 className="font-pixel text-sm text-shadow-black mb-3">Crafting Schools</h3>
            {CRAFTING_CATEGORIES.map((category) => (
              <Button
                key={category.skill}
                onClick={() => {
                  setSelectedCategory(category.skill);
                  setSelectedRecipe(null);
                }}
                className={`w-full retro-button p-3 text-left transition-colors ${
                  selectedCategory === category.skill 
                    ? 'text-white bg-quest-gold border-quest-gold' 
                    : 'text-quest-gold hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-2">
                  {category.icon}
                  <div>
                    <div className="font-pixel text-xs">{category.name}</div>
                    <div className="text-xs opacity-75">
                      Level {getCharacterSkillLevel(category.skill)}
                    </div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
          
          {/* Recipe List */}
          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-pixel text-sm text-shadow-black mb-3">Available Recipes</h3>
            
            {recipesLoading ? (
              <div className="text-center py-8">
                <div className="text-quest-gold font-pixel text-sm animate-pulse">
                  Loading recipes...
                </div>
              </div>
            ) : recipes && recipes.length > 0 ? (
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {recipes.map((recipe: Recipe) => {
                  const canCraft = canCraftRecipe(recipe);
                  const skillLevel = getCharacterSkillLevel(recipe.skill);
                  
                  return (
                    <Card
                      key={recipe.id}
                      className={`cursor-pointer transition-colors ${
                        selectedRecipe?.id === recipe.id
                          ? 'border-quest-gold bg-stone-gray'
                          : 'border-saddle-brown bg-stone-gray hover:border-quest-gold'
                      } ${!canCraft ? 'opacity-50' : ''}`}
                      onClick={() => setSelectedRecipe(recipe)}
                    >
                      <CardContent className="p-3">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-quest-gold">{recipe.name}</span>
                          <div className="flex items-center space-x-2">
                            <span className={`text-xs ${
                              skillLevel >= recipe.difficulty ? 'text-quest-silver' : 'text-blood-red'
                            }`}>
                              Lvl {recipe.difficulty}
                            </span>
                            {canCraft && (
                              <span className="text-xs text-green-400">✓</span>
                            )}
                          </div>
                        </div>
                        {recipe.description && (
                          <p className="text-xs text-gray-400 mt-1">{recipe.description}</p>
                        )}
                        {recipe.materials && (
                          <p className="text-xs text-gray-400 mt-1">
                            Materials: {Array.isArray(recipe.materials) ? 
                              recipe.materials.map((m: any) => `${m.quantity}x ${m.name || 'Material'}`).join(', ') :
                              'Various materials required'
                            }
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-saddle-brown">No recipes available for {selectedCategory}</p>
              </div>
            )}
          </div>
          
          {/* Crafting Interface */}
          <div>
            <h3 className="font-pixel text-sm text-shadow-black mb-3">Craft Item</h3>
            
            {selectedRecipe ? (
              <div className="bg-stone-gray border-2 border-saddle-brown rounded p-4">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 bg-dark-forest border-2 border-quest-gold rounded mx-auto mb-2 flex items-center justify-center">
                    <span className="text-quest-gold text-2xl">
                      {selectedRecipe.skill === 'smithing' ? '⚔️' :
                       selectedRecipe.skill === 'alchemy' ? '🧪' :
                       selectedRecipe.skill === 'cooking' ? '🍖' :
                       selectedRecipe.skill === 'tailoring' ? '👕' :
                       selectedRecipe.skill === 'enchanting' ? '✨' : '🔨'}
                    </span>
                  </div>
                  <h4 className="font-medium text-quest-gold">{selectedRecipe.name}</h4>
                  {selectedRecipe.description && (
                    <p className="text-xs text-gray-400">{selectedRecipe.description}</p>
                  )}
                </div>
                
                {/* Material Requirements */}
                <div className="space-y-2 mb-4">
                  <h5 className="text-xs font-pixel text-quest-silver">Required Materials:</h5>
                  {selectedRecipe.materials && Array.isArray(selectedRecipe.materials) ? (
                    selectedRecipe.materials.map((material: any, index: number) => {
                      const inventoryItem = inventory?.find((item: any) => item.itemId === material.itemId);
                      const hasEnough = inventoryItem && inventoryItem.quantity >= material.quantity;
                      
                      return (
                        <div key={index} className="flex justify-between items-center text-sm">
                          <span>{material.name || `Material ${material.itemId}`}</span>
                          <span className={hasEnough ? 'text-quest-gold' : 'text-blood-red'}>
                            {inventoryItem?.quantity || 0}/{material.quantity}
                          </span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-gray-400">Material requirements not available</p>
                  )}
                </div>
                
                <Button 
                  onClick={handleCraft}
                  disabled={!canCraftRecipe(selectedRecipe) || craftItemMutation.isPending}
                  className={`w-full retro-button p-3 font-pixel text-sm transition-colors ${
                    canCraftRecipe(selectedRecipe) 
                      ? 'text-quest-gold hover:text-white' 
                      : 'text-gray-500 cursor-not-allowed opacity-50'
                  }`}
                >
                  {craftItemMutation.isPending ? "Crafting..." : "Craft Item"}
                </Button>
                
                {!canCraftRecipe(selectedRecipe) && (
                  <p className="text-xs text-blood-red text-center mt-2">
                    {getCharacterSkillLevel(selectedRecipe.skill) < selectedRecipe.difficulty 
                      ? `Requires ${selectedRecipe.skill} level ${selectedRecipe.difficulty}`
                      : "Missing required materials"
                    }
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-stone-gray border-2 border-saddle-brown rounded p-4 text-center">
                <p className="text-saddle-brown text-sm">Select a recipe to craft</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
