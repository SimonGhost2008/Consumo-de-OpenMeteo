// Lectura del reporte en voz alta y efectos de sonido.
import { state } from './config.js';
import { showMessage } from './ui.js';

// Voz en español guardada en memoria. Muchos navegadores cargan las voces
// después de abrir la página, por eso se vuelve a buscar con "voiceschanged".
let spanishVoice = null;
function pickSpanishVoice() {
  const voices = window.speechSynthesis.getVoices();
  spanishVoice = voices.find(voice => voice.lang.toLowerCase() === 'es-co')
    || voices.find(voice => voice.lang.toLowerCase().startsWith('es'))
    || null;
}
if ('speechSynthesis' in window) {
  pickSpanishVoice();
  window.speechSynthesis.addEventListener('voiceschanged', pickSpanishVoice);
}

export function setVoiceEnabled(value) {
  state.voiceEnabled = value;
  if (!value && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  return state.voiceEnabled;
}

// force = true permite que el botón ESCUCHAR REPORTE funcione aunque la voz esté en OFF.
// showStatus = false evita cambiar el mensaje de estado con frases cortas de los botones.
export function speak(text, force = false, showStatus = true) {
  // Con la voz apagada no se hace nada (antes aquí salía un error falso en pantalla).
  if (!state.voiceEnabled && !force) return;
  if (!('speechSynthesis' in window)) {
    showMessage('La lectura por voz no está disponible en este navegador.', true);
    return;
  }
  if (!text || !text.trim()) {
    showMessage('Todavía no hay un reporte disponible. Espera a que cargue el clima.', true);
    return;
  }

  const synth = window.speechSynthesis;
  // Actualiza la lista justo al pulsar, porque algunos navegadores la cargan tarde.
  pickSpanishVoice();
  synth.cancel(); // Detiene cualquier lectura anterior para no mezclar reportes.

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = spanishVoice?.lang || 'es-CO';
  utterance.rate = 0.92;  // Un poco lenta.
  utterance.pitch = 0.9; // Tono algo grave, sin deformar la voz.
  utterance.volume = 1;
  if (spanishVoice) utterance.voice = spanishVoice;

  if (showStatus) {
    utterance.onstart = () => showMessage('Reproduciendo el reporte meteorológico...');
    utterance.onend = () => showMessage('Reporte terminado. Puedes escucharlo otra vez.');
  }
  utterance.onerror = (event) => {
    // "canceled" e "interrupted" ocurren al cortar una lectura a propósito; no son errores reales.
    if (event.error === 'canceled' || event.error === 'interrupted') return;
    showMessage(`No se pudo reproducir la voz: ${event.error}. Revisa el volumen y las voces del sistema.`, true);
  };

  // Si Windows no tiene ninguna voz en español, se avisa en pantalla (se usará la voz por defecto).
  if (!spanishVoice && synth.getVoices().length > 0) {
    showMessage('No hay una voz en español instalada. Agrégala en Windows: Configuración > Hora e idioma > Voz.', true);
  }

  // Chrome a veces ignora un speak() que llega justo después de cancel(); por eso la pequeña pausa.
  synth.resume(); // Reactiva el motor si el navegador lo dejó pausado.
  setTimeout(() => synth.speak(utterance), 60);
}

// Activa o desactiva los sonidos generados con Web Audio API.
export function setEffectsEnabled(value) {
  state.effectsEnabled = value;
  return state.effectsEnabled;
}

export function playChime(type = 'activate') {
  // El sonido de cambiar de modo (día/noche) se permite incluso si los efectos están apagados.
  if (!state.effectsEnabled && type !== 'awaken') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  state.audioContext ??= new AudioCtx();
  const audioContext = state.audioContext;
  if (audioContext.state === 'suspended') audioContext.resume();

  // Cada lista contiene las frecuencias que forman el pequeño efecto sonoro.
  const patterns = { activate:[440,660], awaken:[330,494,740,988], alert:[740,520,740] };
  const notes = patterns[type] || patterns.activate;
  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime + index * 0.13;
    oscillator.type = type === 'alert' ? 'sawtooth' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(type === 'alert' ? 0.055 : 0.035, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.26);
  });
}
