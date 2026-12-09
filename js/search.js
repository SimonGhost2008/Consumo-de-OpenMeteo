// Controla la búsqueda de ciudades y la carga de sus datos meteorológicos.
import { $, state } from './config.js';
import { searchCities, getWeather } from './weather-api.js';
import { renderWeather } from './render.js';
import { saveSearch, renderHistory } from './history.js';
import { speak, playChime } from './voice.js';
import { showMessage, setLoading } from './ui.js';

// Si hay varias ciudades con el mismo nombre, presenta una lista para elegir.
function showCityPicker(places) {
  state.pendingPlaces = places;
  $('cityPicker').replaceChildren();
  places.forEach((place, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = [place.name, place.admin1, place.country].filter(Boolean).join(' · ');
    $('cityPicker').append(option);
  });
  $('cityPickerWrap').hidden = false;
}

// Consulta y presenta el clima de la ciudad elegida.
export async function loadPlace(place, announce = true) {
  state.selectedPlace = place;
  const requestId = ++state.requestId;
  setLoading(true);
  $('cityPickerWrap').hidden = true;
  showMessage(`Consultando el clima de ${place.name}...`);
  try {
    const data = await getWeather(place.latitude, place.longitude);
    if (requestId !== state.requestId) return; // Llegó una consulta más nueva; esta se descarta.

    state.lastData = data;
    state.lastReport = renderWeather(place, data);
    $('weatherContent').hidden = false;

    const history = saveSearch({
      id: `${place.latitude},${place.longitude}`,
      name: place.name, country: place.country, admin1: place.admin1,
      latitude: place.latitude, longitude: place.longitude
    });
    renderHistory(history, loadPlace);
    showMessage('Reporte actualizado correctamente.');

    if (announce) speak(state.lastReport);
    const alertLevel = $('alertPanel').dataset.level;
    if (alertLevel === 'danger' || alertLevel === 'warning') playChime('alert');
  } catch (error) {
    if (requestId === state.requestId) {
      showMessage(error.message || 'Ocurrió un error inesperado al consultar el clima.', true);
    }
  } finally {
    if (requestId === state.requestId) setLoading(false);
  }
}

// Valida el texto, consulta ciudades y carga automáticamente si solo hay una.
export async function searchCity() {
  const query = $('cityInput').value.trim();
  if (query.length < 2) {
    showMessage('Escribe al menos 2 caracteres para buscar una ciudad.', true);
    return;
  }
  setLoading(true);
  showMessage('Buscando ubicaciones...');
  $('cityPickerWrap').hidden = true;
  try {
    const places = await searchCities(query);
    if (!places.length) {
      showMessage('No encontramos esa ciudad. Revisa el nombre e inténtalo de nuevo.', true);
      return;
    }
    if (places.length === 1) await loadPlace(places[0]);
    else {
      showCityPicker(places);
      showMessage(`Encontramos ${places.length} ubicaciones. Selecciona la correcta.`);
    }
  } catch (error) {
    showMessage(error.message || 'Error de conexión al buscar la ciudad.', true);
  } finally {
    setLoading(false);
  }
}
