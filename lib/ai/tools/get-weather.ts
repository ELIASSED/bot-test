import { tool } from "ai";
import { z } from "zod";

async function geocodeCity(
  city: string
): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      return null;
    }

    const result = data.results[0];
    return {
      latitude: result.latitude,
      longitude: result.longitude,
    };
  } catch {
    return null;
  }
}

export const getWeather = tool({
  description:
    "Get the CURRENT weather at a location. This tool returns ONLY current weather data (temperature, condition, sunrise, sunset). It does NOT provide forecasts for future days or weeks. If user asks for weekly forecasts, use this tool for current weather and inform them you only have current data.",
  parameters: z.object({
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    city: z
      .string()
      .describe("City name (e.g., 'San Francisco', 'New York', 'London')")
      .optional(),
  }),
  execute: async (input) => {
    console.log("TOOL: getWeather called with input:", input);
    const city = input.city || "Paris";
    const coords = await geocodeCity(city);

    if (!coords) {
      return {
        error: `Could not find coordinates for "${city}". Please check the city name.`,
      };
    }
    const { latitude, longitude } = coords;

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&hourly=temperature_2m&daily=sunrise,sunset&timezone=auto`
    );

    if (!response.ok) {
      return {
        error: `Failed to fetch weather data for ${city}. Please try again later.`,
        cityName: city,
      };
    }

    const weatherData = await response.json();

    // Map weather codes to descriptions (simplified)
    const weatherDescriptions: Record<number, string> = {
      0: "clear sky",
      1: "mainly clear",
      2: "partly cloudy",
      3: "overcast",
      45: "foggy",
      48: "depositing rime fog",
      51: "light drizzle",
      53: "moderate drizzle",
      55: "dense drizzle",
      61: "light rain",
      63: "moderate rain",
      65: "heavy rain",
      71: "light snow",
      73: "moderate snow",
      75: "heavy snow",
      80: "light rain showers",
      81: "moderate rain showers",
      82: "violent rain showers",
      85: "light snow showers",
      86: "heavy snow showers",
      95: "thunderstorm",
      96: "thunderstorm with hail",
    };

    const weatherCode = weatherData.current?.weather_code;
    const weatherDescription = weatherCode !== undefined 
      ? weatherDescriptions[weatherCode] || "unknown conditions"
      : "unknown conditions";

    const result = {
      cityName: city,
      temperature: weatherData.current?.temperature_2m,
      unit: "°C",
      condition: weatherDescription,
      sunrise: weatherData.daily?.sunrise?.[0]?.split("T")[1]?.substring(0, 5),
      sunset: weatherData.daily?.sunset?.[0]?.split("T")[1]?.substring(0, 5),
      coordinates: {
        latitude,
        longitude,
      },
    };

    return result;
  },
} as any);
