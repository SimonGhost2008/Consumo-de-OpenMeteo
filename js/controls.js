// Eventos de los botones y controles de la interfaz.
import { $, state } from './config.js';
import { loadPlace, searchCity } from './search.js';
import { renderWeather } from './render.js';
import { clearHistory, renderHistory } from './history.js';
import { speak, playChime, setVoiceEnabled, setEffectsEnabled } from './voice.js';
import { showMessage } from './ui.js';

// Cambia la unidad y vuelve a dibujar los datos que ya se tienen (sin pedirlos otra vez a la API).
function changeUnit(nextUnit) {
  if (state.unit === nextUnit || !state.lastData) return;
  state.unit = nextUnit;
  $('celsiusButton').classList.toggle('selected', state.unit === 'C');
  $('fahrenheitButton').classList.toggle('selected', state.unit === 'F');
  state.lastReport = renderWeather(state.selectedPlace, state.lastData);
}

// Actualiza el texto y el estado del botón de voz.
function syncVoiceButton() {
  $('voiceToggle').textContent = state.voiceEnabled ? '◖)) VOZ: ON' : '◖)) VOZ: OFF';
  $('voiceToggle').setAttribute('aria-pressed', String(state.voiceEnabled));
}

export function initControls() {
  // Evita que el formulario recargue la página y ejecuta la búsqueda.
  $('searchForm').addEventListener('submit', event => {
    event.preventDefault();
    searchCity();
  });

  // Confirma la ciudad seleccionada cuando existen varias coincidencias.
  $('chooseCityButton').addEventListener('click', () => {
    const place = state.pendingPlaces[Number($('cityPicker').value)];
    if (place) loadPlace(place);
  });

  $('celsiusButton').addEventListener('click', () => changeUnit('C'));
  $('fahrenheitButton').addEventListener('click', () => changeUnit('F'));

  // Cambia entre modo día y modo noche (azul oscuro suave) y reproduce un sonido.
  $('nightToggle').addEventListener('click', () => {
    const active = document.body.classList.toggle('night-mode');
    $('nightToggle').setAttribute('aria-pressed', String(active));
    $('nightToggle').textContent = active ? '☀ MODO DÍA' : '☾ MODO NOCHE';
    playChime('awaken');
    // La voz suena al pulsar el botón, aunque la lectura del reporte esté en OFF.
    speak(active
      ? 'Modo noche activado. Descansa la vista.'
      : 'Modo día activado. Que brille el sol.', true, false);
  });

  // Activa o desactiva los sonidos de botones y alertas.
  $('soundFxButton').addEventListener('click', () => {
    const enabled = setEffectsEnabled(!state.effectsEnabled);
    $('soundFxButton').textContent = enabled ? '♫ EFECTOS: ON' : '♫ EFECTOS: OFF';
    $('soundFxButton').setAttribute('aria-pressed', String(enabled));
    if (enabled) playChime('activate');
  });

  // Activa o desactiva la lectura en voz alta del reporte meteorológico.
  $('voiceToggle').addEventListener('click', () => {
    setVoiceEnabled(!state.voiceEnabled);
    syncVoiceButton();
    if (state.voiceEnabled) {
      playChime('activate');
      speak('Voz activada. El reporte meteorológico está listo.', false, false);
    } else {
      speak('Voz desactivada.', true, false); // Se despide con voz antes de quedar en silencio.
    }
  });

  // ESCUCHAR REPORTE enciende la voz por sí solo para que sea más sencillo de usar.
  $('speakReportButton').addEventListener('click', () => {
    if (!state.voiceEnabled) {
      setVoiceEnabled(true);
      syncVoiceButton();
    }
    speak(state.lastReport, true);
  });

  // Borra el historial guardado y actualiza la lista visual.
  $('clearHistoryButton').addEventListener('click', () => renderHistory(clearHistory(), loadPlace));

  // Solicita permiso para conocer la ubicación aproximada del dispositivo.
  $('geoButton').addEventListener('click', () => {
    if (!navigator.geolocation) {
      showMessage('Este navegador no permite obtener la ubicación.', true);
      return;
    }
    showMessage('Solicitando permiso de ubicación...');
    navigator.geolocation.getCurrentPosition(
      position => loadPlace({
        name: 'Mi ubicación', country: 'Ubicación actual',
        latitude: position.coords.latitude, longitude: position.coords.longitude
      }),
      () => showMessage('No se pudo obtener la ubicación. Revisa los permisos del navegador.', true),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });
}
