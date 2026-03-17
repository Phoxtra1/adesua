import { useState, useEffect } from "react";

interface Position {
  lat: number;
  lon: number;
  locationName: string;
}

export function useGeolocation() {
  const [position, setPosition] = useState<Position>({
    lat: 0,
    lon: 0,
    locationName: "Unknown",
  });

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            locationName: "Current Location",
          });
        },
        () => { /* permission denied — keep defaults */ }
      );
    }
  }, []);

  return { position };
}
