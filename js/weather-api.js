// Funciones que consultan el servicio gratuito Open-Meteo.
import { GEO_URL, WEATHER_URL } from './config.js';

// Hace la petición y convierte los fallos de red en mensajes claros en español.
async function fetchJson(url, httpErrorMessage) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error('No hay conexión con el servicio. Revisa tu internet e inténtalo de nuevo.');
  }
  if (!response.ok) throw new Error(httpErrorMessage);
  return response.json();
}

// Busca ciudades por nombre. El servicio puede devolver varias coincidencias.
export async function searchCities(cityName) {
  const url = `${GEO_URL}?name=${encodeURIComponent(cityName)}&count=8&language=es&format=json`;
  const data = await fetchJson(url, 'No fue posible consultar el servicio de ubicaciones.');
  return data.results ?? [];
}

// Pide el clima actual, datos por hora y resumen diario para unas coordenadas.
export async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    timezone: 'auto',
    forecast_days: '5',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,visibility',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max'
  });
  return fetchJson(`${WEATHER_URL}?${params}`, 'No fue posible consultar el servicio meteorológico.');
}
