// Guarda y muestra las últimas ciudades consultadas en este navegador (localStorage).
import { $, HISTORY_KEY } from './config.js';

// Lee el historial guardado; si está dañado, devuelve una lista vacía.
export function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? []; }
  catch (error) { console.warn('No se pudo leer el historial:', error); return []; }
}

// Conserva las últimas cinco ciudades sin repetir.
export function saveSearch(city) {
  const list = getHistory().filter(item => item.id !== city.id);
  list.unshift(city); // La búsqueda más reciente queda al principio.
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 5))); }
  catch (error) { console.warn('No se pudo guardar el historial:', error); }
  return getHistory();
}

export function clearHistory() {
  try { localStorage.removeItem(HISTORY_KEY); }
  catch (error) { console.warn('No se pudo borrar el historial:', error); }
  return [];
}

// Dibuja el historial. onSelect es la función que se ejecuta al pulsar CONSULTAR
// (se recibe por parámetro para que este módulo no dependa de search.js).
export function renderHistory(items, onSelect) {
  const list = $('historyList');
  list.replaceChildren();
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = 'Aún no hay búsquedas.';
    list.append(li);
    return;
  }
  items.forEach(item => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = [item.name, item.country].filter(Boolean).join(', ');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'CONSULTAR ↗';
    button.addEventListener('click', () => onSelect(item));
    li.append(name, button);
    list.append(li);
  });
}
