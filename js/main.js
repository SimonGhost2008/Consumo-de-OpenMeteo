// Punto de entrada: muestra el historial, activa los botones y carga una ciudad inicial.
import { getHistory, renderHistory } from './history.js';
import { loadPlace } from './search.js';
import { initControls } from './controls.js';
import { initBackground } from './background.js';

renderHistory(getHistory(), loadPlace);
initControls();
initBackground();

// Al abrir la página consulta Dosquebradas por defecto (sin leer el reporte en voz alta).
loadPlace({ name: 'Dosquebradas', country: 'Colombia', admin1: 'Risaralda', latitude: 4.835, longitude: -75.68 }, false);
