// Constantes y estado compartido. Los demás módulos lo importan con import.
export const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
export const HISTORY_KEY = 'climaCieloHistory';

// Atajo para buscar un elemento por su id.
export const $ = (id) => document.getElementById(id);

// Un objeto de estado (en vez de variables sueltas) porque un módulo
// no puede reasignar desde afuera una variable importada.
export const state = {
  selectedPlace: null,   // ciudad consultada actualmente
  lastData: null,        // última respuesta de la API (permite cambiar °C/°F sin volver a consultar)
  lastReport: '',        // texto que lee la voz
  unit: 'C',
  pendingPlaces: [],     // coincidencias cuando hay varias ciudades con el mismo nombre
  voiceEnabled: false,
  effectsEnabled: false,
  audioContext: null,
  requestId: 0           // evita que una respuesta lenta pise a una más reciente
};
