import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import type { GameLocation, MapEntity } from "@/lib/gameUtils";
import { convertToMapEntities } from "@/lib/gameUtils";

interface UseGameStateReturn {
  playerLocation: GameLocation | null;
  nearbyEntities: MapEntity[];
  isLocationLoading: boolean;
  updateLocation: (location: GameLocation) => void;
  refreshNearbyEntities: () => void;
}

export function useGameState(characterId: number): UseGameStateReturn {
  const [playerLocation, setPlayerLocation] = useState<GameLocation | null>(null);
  const [isLocationLoading, setIsLocationLoading] = useState(true);

  // Fetch nearby entities based on player location
  const { data: nearbyData, refetch: refreshNearbyEntities } = useQuery({
    queryKey: ["/api/location/nearby", playerLocation?.latitude, playerLocation?.longitude, characterId],
    queryFn: async () => {
      if (!playerLocation) return { monsters: [], resources: [], characters: [] };
      
      const params = new URLSearchParams({
        latitude: playerLocation.latitude.toString(),
        longitude: playerLocation.longitude.toString(),
        radius: "1000", // 1km radius
        characterId: characterId.toString(),
      });

      const response = await fetch(`/api/location/nearby?${params}`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Failed to fetch nearby entities");
      }
      
      return response.json();
    },
    enabled: !!playerLocation,
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: false,
  });

  // Convert API data to map entities
  const nearbyEntities = nearbyData 
    ? convertToMapEntities(
        nearbyData.monsters || [],
        nearbyData.resources || [],
        nearbyData.characters || []
      )
    : [];

  // Update player location
  const updateLocation = useCallback((location: GameLocation) => {
    setPlayerLocation(location);
    setIsLocationLoading(false);
  }, []);

  // Request initial location on mount
  useEffect(() => {
    const requestInitialLocation = async () => {
      try {
        if (!navigator.geolocation) {
          throw new Error("Geolocation not supported");
        }

        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 60000,
            }
          );
        });

        updateLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      } catch (error) {
        console.error("Failed to get initial location:", error);
        setIsLocationLoading(false);
        
        // Fallback to a default location (could be character's last known location)
        updateLocation({
          latitude: 40.7128, // New York City as fallback
          longitude: -74.0060,
          accuracy: undefined,
        });
      }
    };

    requestInitialLocation();
  }, [updateLocation]);

  // Watch for location changes
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        updateLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        console.error("Location watch error:", error);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 10000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [updateLocation]);

  return {
    playerLocation,
    nearbyEntities,
    isLocationLoading,
    updateLocation,
    refreshNearbyEntities,
  };
}
