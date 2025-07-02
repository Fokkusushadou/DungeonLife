import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Character, Inventory, Item } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  X, 
  Search, 
  Sword, 
  Shield, 
  Shirt, 
  Gem, 
  Package,
  Trash2,
  Eye,
  ShoppingCart
} from "lucide-react";

interface InventoryModalProps {
  character: Character;
  inventory?: (Inventory & { item: Item })[];
  onClose: () => void;
}

export default function InventoryModal({ character, inventory = [], onClose }: InventoryModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState<(Inventory & { item: Item }) | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const dropItemMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      const response = await apiRequest("POST", `/api/characters/${character.id}/inventory/remove`, {
        itemId,
        quantity,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Item Dropped",
        description: "Item has been removed from your inventory.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "inventory"] });
      setSelectedItem(null);
    },
    onError: (error) => {
      toast({
        title: "Failed to Drop Item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const equipItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      const response = await apiRequest("POST", `/api/characters/${character.id}/inventory/equip`, {
        itemId,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Item Equipped",
        description: "Item has been equipped successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id, "inventory"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Equip Item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getItemIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'weapon':
        return <Sword className="w-4 h-4" />;
      case 'armor':
        return <Shield className="w-4 h-4" />;
      case 'clothing':
        return <Shirt className="w-4 h-4" />;
      case 'material':
        return <Gem className="w-4 h-4" />;
      case 'consumable':
        return <Package className="w-4 h-4" />;
      default:
        return <Package className="w-4 h-4" />;
    }
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'legendary':
        return 'text-orange-400 border-orange-400';
      case 'epic':
        return 'text-purple-400 border-purple-400';
      case 'rare':
        return 'text-blue-400 border-blue-400';
      case 'uncommon':
        return 'text-green-400 border-green-400';
      case 'common':
      default:
        return 'text-gray-400 border-gray-400';
    }
  };

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'all' || item.item.type.toLowerCase() === activeTab;
    return matchesSearch && matchesTab;
  });

  const groupedInventory = filteredInventory.reduce((acc, item) => {
    const type = item.item.type.toLowerCase();
    if (!acc[type]) acc[type] = [];
    acc[type].push(item);
    return acc;
  }, {} as Record<string, (Inventory & { item: Item })[]>);

  const totalItems = inventory.reduce((sum, item) => sum + item.quantity, 0);
  const totalWeight = inventory.reduce((sum, item) => {
    const weight = (item.item.properties as any)?.weight || 1;
    return sum + (weight * item.quantity);
  }, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center">
      <div className="parchment-bg p-6 rounded-lg w-11/12 max-w-6xl max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="font-pixel text-lg text-shadow-black flex items-center">
              <Package className="w-5 h-5 mr-2" />
              {character.name}'s Inventory
            </h2>
            <p className="text-sm text-saddle-brown">
              {totalItems} items • {totalWeight.toFixed(1)} lbs
            </p>
          </div>
          <Button 
            onClick={onClose}
            className="retro-button p-2 text-quest-gold hover:text-white"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Inventory List */}
          <div className="lg:col-span-2">
            {/* Search and Filters */}
            <div className="flex items-center space-x-4 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-quest-silver" />
                <Input
                  placeholder="Search items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-stone-gray border-saddle-brown text-parchment"
                />
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-6 bg-stone-gray">
                <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
                <TabsTrigger value="weapon" className="text-xs">Weapons</TabsTrigger>
                <TabsTrigger value="armor" className="text-xs">Armor</TabsTrigger>
                <TabsTrigger value="consumable" className="text-xs">Items</TabsTrigger>
                <TabsTrigger value="material" className="text-xs">Materials</TabsTrigger>
                <TabsTrigger value="misc" className="text-xs">Misc</TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="mt-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filteredInventory.map((inventoryItem) => (
                    <Card
                      key={inventoryItem.id}
                      className={`cursor-pointer transition-all hover:scale-105 ${
                        selectedItem?.id === inventoryItem.id
                          ? 'border-quest-gold shadow-lg'
                          : 'border-saddle-brown hover:border-quest-gold'
                      } ${getRarityColor(inventoryItem.item.rarity)} bg-stone-gray`}
                      onClick={() => setSelectedItem(inventoryItem)}
                    >
                      <CardContent className="p-3">
                        <div className="flex flex-col items-center space-y-2">
                          {/* Item Icon */}
                          <div className={`w-12 h-12 border-2 rounded flex items-center justify-center ${getRarityColor(inventoryItem.item.rarity)}`}>
                            {getItemIcon(inventoryItem.item.type)}
                          </div>
                          
                          {/* Item Name */}
                          <h4 className="text-xs font-medium text-quest-gold text-center leading-tight">
                            {inventoryItem.item.name}
                          </h4>
                          
                          {/* Quantity */}
                          {inventoryItem.quantity > 1 && (
                            <Badge variant="secondary" className="text-xs">
                              x{inventoryItem.quantity}
                            </Badge>
                          )}
                          
                          {/* Equipped Status */}
                          {inventoryItem.equipped && (
                            <Badge className="text-xs bg-quest-gold text-shadow-black">
                              Equipped
                            </Badge>
                          )}
                          
                          {/* Rarity */}
                          <Badge 
                            variant="outline" 
                            className={`text-xs capitalize ${getRarityColor(inventoryItem.item.rarity)}`}
                          >
                            {inventoryItem.item.rarity}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {filteredInventory.length === 0 && (
                  <div className="text-center py-12">
                    <Package className="w-16 h-16 text-saddle-brown mx-auto mb-4 opacity-50" />
                    <p className="text-saddle-brown">
                      {searchTerm ? 'No items match your search' : 'No items in this category'}
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Item Details */}
          <div>
            <h3 className="font-pixel text-sm text-shadow-black mb-4">Item Details</h3>
            
            {selectedItem ? (
              <div className="space-y-4">
                {/* Item Header */}
                <Card className={`bg-stone-gray ${getRarityColor(selectedItem.item.rarity)}`}>
                  <CardContent className="p-4">
                    <div className="text-center space-y-2">
                      <div className={`w-16 h-16 border-2 rounded mx-auto flex items-center justify-center ${getRarityColor(selectedItem.item.rarity)}`}>
                        {getItemIcon(selectedItem.item.type)}
                      </div>
                      <h4 className="font-pixel text-quest-gold">{selectedItem.item.name}</h4>
                      <Badge className={`capitalize ${getRarityColor(selectedItem.item.rarity)}`}>
                        {selectedItem.item.rarity}
                      </Badge>
                      {selectedItem.quantity > 1 && (
                        <p className="text-sm text-quest-silver">Quantity: {selectedItem.quantity}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Item Description */}
                {selectedItem.item.description && (
                  <Card className="bg-stone-gray border-saddle-brown">
                    <CardContent className="p-4">
                      <p className="text-sm text-parchment leading-relaxed">
                        {selectedItem.item.description}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Item Properties */}
                {selectedItem.item.properties && (
                  <Card className="bg-stone-gray border-saddle-brown">
                    <CardContent className="p-4">
                      <h5 className="font-pixel text-xs text-quest-silver mb-3">Properties</h5>
                      <div className="space-y-2 text-sm">
                        {Object.entries(selectedItem.item.properties as Record<string, any>).map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="text-quest-silver capitalize">{key.replace(/_/g, ' ')}:</span>
                            <span className="text-parchment">{String(value)}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Item Value */}
                <Card className="bg-stone-gray border-saddle-brown">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-quest-silver">Value:</span>
                      <div className="flex items-center space-x-1">
                        <span className="text-quest-gold">{selectedItem.item.value}</span>
                        <span className="w-2 h-2 bg-quest-copper rounded-full"></span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="space-y-2">
                  {selectedItem.item.type === 'weapon' || selectedItem.item.type === 'armor' ? (
                    <Button
                      onClick={() => equipItemMutation.mutate(selectedItem.item.id)}
                      disabled={equipItemMutation.isPending || selectedItem.equipped}
                      className="w-full retro-button font-pixel text-xs text-quest-gold hover:text-white"
                    >
                      {selectedItem.equipped ? 'Equipped' : equipItemMutation.isPending ? 'Equipping...' : 'Equip'}
                    </Button>
                  ) : null}
                  
                  <Button
                    onClick={() => {/* Inspect item */}}
                    className="w-full retro-button font-pixel text-xs text-quest-silver hover:text-white"
                  >
                    <Eye className="w-3 h-3 mr-2" />
                    Inspect
                  </Button>
                  
                  <Button
                    onClick={() => dropItemMutation.mutate({ 
                      itemId: selectedItem.item.id, 
                      quantity: 1 
                    })}
                    disabled={dropItemMutation.isPending}
                    className="w-full retro-button font-pixel text-xs text-blood-red hover:text-white"
                  >
                    <Trash2 className="w-3 h-3 mr-2" />
                    {dropItemMutation.isPending ? 'Dropping...' : 'Drop Item'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Eye className="w-16 h-16 text-saddle-brown mx-auto mb-4 opacity-50" />
                <p className="text-saddle-brown">Select an item to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
