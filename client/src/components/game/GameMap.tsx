import { useEffect, useRef, useState } from "react";
import type { Character } from "@shared/schema";
import type { GameLocation, MapEntity } from "@/lib/gameUtils";
import { calculateDistance, formatDistance } from "@/lib/gameUtils";
import { Button } from "@/components/ui/button";
import { Crosshair, Navigation, Zap } from "lucide-react";

interface GameMapProps {
  character: Character;
  playerLocation: GameLocation | null;
  nearbyEntities: MapEntity[];
  isLoading: boolean;
  onLocationUpdate: (location: GameLocation) => void;
}

export default function GameMap({ 
  character, 
  playerLocation, 
  nearbyEntities,
  isLoading,
  onLocationUpdate 
}: GameMapProps) {
  const [selectedEntity, setSelectedEntity] = useState<MapEntity | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  // Calculate distance to selected entity
  useEffect(() => {
    if (selectedEntity && playerLocation) {
      const dist = calculateDistance(
        playerLocation.latitude,
        playerLocation.longitude,
        selectedEntity.position.latitude,
        selectedEntity.position.longitude
      );
      setDistance(dist);
    } else {
      setDistance(null);
    }
  }, [selectedEntity, playerLocation]);

  // Request location permission and start tracking
  useEffect(() => {
    const requestLocation = async () => {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000,
          });
        });

        onLocationUpdate({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      } catch (error) {
        console.error("Error getting location:", error);
      }
    };

    requestLocation();

    // Watch position changes
    const watchId = navigator.geolocation?.watchPosition(
      (position) => {
        onLocationUpdate({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => console.error("Location watch error:", error),
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 10000,
      }
    );

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [onLocationUpdate]);

  const getEntityIcon = (entity: MapEntity) => {
    switch (entity.type) {
      case 'monster':
        return '🐉';
      case 'resource':
        return '💎';
      case 'character':
        return '👤';
      case 'poi':
        return '🏠';
      default:
        return '❓';
    }
  };

  const getEntityColor = (entity: MapEntity) => {
    switch (entity.type) {
      case 'monster':
        return 'bg-blood-red';
      case 'resource':
        return 'bg-quest-silver';
      case 'character':
        return 'bg-magic-indigo';
      case 'poi':
        return 'bg-dark-forest';
      default:
        return 'bg-stone-gray';
    }
  };

  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center game-map">
        <div className="text-quest-gold font-pixel text-lg animate-pulse">
          Locating your position...
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={mapRef}
      className="h-full w-full relative game-map overflow-hidden"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1518837695005-2083093ee35b?ixlib=rb-4.0.3&auto=format&fit=cover&w=1920&h=1080')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      
      {/* AR Overlay */}
      <div className="absolute inset-0 ar-overlay">
        
        {/* Entity Markers */}
        {nearbyEntities.map((entity) => {
          const isSelected = selectedEntity?.id === entity.id;
          return (
            <div
              key={`${entity.type}-${entity.id}`}
              className={`absolute cursor-pointer transition-transform hover:scale-110 ${
                isSelected ? 'animate-pulse scale-125' : ''
              }`}
              style={{
                // Position based on a simple grid for demo (would use real AR positioning)
                left: `${20 + (entity.id % 5) * 15}%`,
                top: `${20 + (Math.floor(entity.id / 5) % 4) * 20}%`,
              }}
              onClick={() => setSelectedEntity(entity)}
            >
              <div className="relative">
                <div 
                  className={`w-8 h-8 ${getEntityColor(entity)} rounded-full border-2 border-quest-gold flex items-center justify-center pulse-glow`}
                >
                  <span className="text-quest-gold text-sm">
                    {getEntityIcon(entity)}
                  </span>
                </div>
                
                {/* Entity Label */}
                <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-shadow-black text-quest-gold text-xs px-2 py-1 rounded font-pixel whitespace-nowrap">
                  {entity.name}
                  {entity.level && ` (${entity.level})`}
                </div>
              </div>
            </div>
          );
        })}
        
        {/* Player Position Indicator */}
        {playerLocation && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="w-6 h-6 bg-quest-gold rounded-full border-2 border-white shadow-lg animate-pulse">
              <Navigation className="w-4 h-4 text-shadow-black m-0.5" />
            </div>
          </div>
        )}
      </div>
      
      {/* Distance Indicator */}
      {distance && selectedEntity && (
        <div className="absolute bottom-32 left-1/2 transform -translate-x-1/2 bg-shadow-black bg-opacity-80 text-quest-gold px-4 py-2 rounded-lg font-pixel text-xs flex items-center space-x-2">
          <Crosshair className="w-4 h-4" />
          <span>Target: {formatDistance(distance)} away</span>
        </div>
      )}
      
      {/* Selected Entity Info */}
      {selectedEntity && (
        <div className="absolute top-20 right-4 bg-shadow-black bg-opacity-90 text-parchment p-4 rounded-lg border border-quest-gold max-w-xs">
          <h3 className="font-pixel text-sm text-quest-gold mb-2">
            {selectedEntity.name}
          </h3>
          <p className="text-xs mb-2">
            Type: {selectedEntity.type}
            {selectedEntity.level && ` • Level ${selectedEntity.level}`}
          </p>
          {distance && (
            <p className="text-xs text-quest-silver mb-3">
              Distance: {formatDistance(distance)}
            </p>
          )}
          
          <div className="flex space-x-2">
            {distance && distance <= 50 && (
              <Button className="retro-button text-xs font-pixel px-3 py-1 text-quest-gold hover:text-white">
                <Zap className="w-3 h-3 mr-1" />
                Interact
              </Button>
            )}
            <Button 
              onClick={() => setSelectedEntity(null)}
              className="retro-button text-xs font-pixel px-3 py-1 text-quest-silver hover:text-white"
            >
              Close
            </Button>
          </div>
        </div>
      )}
      
      {/* GPS Status */}
      <div className="absolute top-20 left-4 bg-shadow-black bg-opacity-80 text-quest-gold px-3 py-2 rounded-lg text-xs">
        {playerLocation ? (
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>GPS Connected</span>
            {playerLocation.accuracy && (
              <span className="text-quest-silver">
                (±{Math.round(playerLocation.accuracy)}m)
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blood-red rounded-full"></div>
            <span>Searching for GPS...</span>
          </div>
        )}
      </div>
    </div>
  );
}
