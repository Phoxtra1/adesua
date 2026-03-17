import { useState } from "react";

interface WeatherDataPoint {
  date: string;
  temp: number;
  humidity: number;
  windSpeed: number;
  windGust?: number;
  rainfall: number;
  description: string;
  pressure?: number;
  visibility?: number;
  uvIndex?: number;
}

/**
 * Stub weather hook — returns sample forecast data.
 * Replace with a real weather API integration (e.g., OpenWeatherMap).
 */
export function useWeather(lat: number, lon: number) {
  const [forecast] = useState<WeatherDataPoint[]>(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      return {
        date: d.toISOString().split("T")[0],
        temp: 25 + Math.round(Math.random() * 10 - 5),
        humidity: 50 + Math.round(Math.random() * 40),
        windSpeed: Math.round(Math.random() * 40),
        windGust: Math.round(Math.random() * 55),
        rainfall: Math.round(Math.random() * 30),
        description: "Partly cloudy",
        pressure: 1010 + Math.round(Math.random() * 10 - 5),
        visibility: 5 + Math.round(Math.random() * 10),
        uvIndex: Math.round(Math.random() * 10),
      };
    });
  });

  return { forecast };
}
