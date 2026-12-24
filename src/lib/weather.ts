export interface Place {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

export interface WeatherPayload {
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    rain: number;
    showers: number;
    snowfall: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
    visibility: number;
    uv_index: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
    wind_speed_10m: number[];
    relative_humidity_2m: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
  };
}

export interface AirQualityPayload {
  current?: {
    time: string;
    us_aqi?: number;
    european_aqi?: number;
    pm2_5?: number;
    pm10?: number;
  };
}

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';

async function fetchJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Weather service responded with ${response.status}.`);
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The request took too long. Please check your connection and try again.');
    }
    throw error instanceof Error ? error : new Error('Unable to reach the weather service.');
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function searchPlaces(query: string): Promise<Place[]> {
  const params = new URLSearchParams({ name: query.trim(), count: '7', language: 'en', format: 'json' });
  const data = await fetchJson<{ results?: Place[] }>(`${GEO_URL}?${params.toString()}`);
  return data.results ?? [];
}

export async function getWeather(latitude: number, longitude: number): Promise<WeatherPayload> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      'temperature_2m', 'relative_humidity_2m', 'apparent_temperature', 'is_day', 'precipitation',
      'rain', 'showers', 'snowfall', 'weather_code', 'cloud_cover', 'pressure_msl',
      'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'visibility', 'uv_index',
    ].join(','),
    hourly: [
      'temperature_2m', 'precipitation_probability', 'weather_code', 'wind_speed_10m',
      'relative_humidity_2m',
    ].join(','),
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min', 'sunrise', 'sunset',
      'uv_index_max', 'precipitation_probability_max', 'wind_speed_10m_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: '7',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
  });
  return fetchJson<WeatherPayload>(`${WEATHER_URL}?${params.toString()}`);
}

export async function getAirQuality(latitude: number, longitude: number): Promise<AirQualityPayload | null> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'us_aqi,european_aqi,pm2_5,pm10',
    timezone: 'auto',
  });
  try {
    return await fetchJson<AirQualityPayload>(`${AIR_URL}?${params.toString()}`, 9000);
  } catch {
    return null;
  }
}

export function weatherDescription(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mainly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55].includes(code)) return 'Drizzle';
  if ([56, 57].includes(code)) return 'Freezing drizzle';
  if ([61, 63, 65].includes(code)) return 'Rain';
  if ([66, 67].includes(code)) return 'Freezing rain';
  if ([71, 73, 75, 77].includes(code)) return 'Snow';
  if ([80, 81, 82].includes(code)) return 'Rain showers';
  if ([85, 86].includes(code)) return 'Snow showers';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Variable conditions';
}

export function weatherKind(code: number): 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog' {
  if (code === 0 || code === 1) return 'clear';
  if ([2, 3].includes(code)) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  return 'cloudy';
}

export function aqiLabel(value: number | undefined): { label: string; note: string; tone: string } {
  if (value === undefined || !Number.isFinite(value)) return { label: 'Unavailable', note: 'Air quality data is not available right now.', tone: 'muted' };
  if (value <= 50) return { label: 'Good', note: 'Air quality is considered satisfactory.', tone: 'good' };
  if (value <= 100) return { label: 'Moderate', note: 'Some people may be unusually sensitive.', tone: 'moderate' };
  if (value <= 150) return { label: 'Sensitive groups', note: 'Sensitive groups may experience effects.', tone: 'sensitive' };
  if (value <= 200) return { label: 'Unhealthy', note: 'Everyone may begin to experience effects.', tone: 'unhealthy' };
  if (value <= 300) return { label: 'Very unhealthy', note: 'Health alert: increased risk for everyone.', tone: 'very-unhealthy' };
  return { label: 'Hazardous', note: 'Health warning: everyone may be affected.', tone: 'hazardous' };
}
