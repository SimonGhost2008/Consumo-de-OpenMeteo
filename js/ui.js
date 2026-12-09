// Mensajes de estado y botón de carga, usados por varios módulos.
import { $ } from './config.js';

// Informa al usuario si el sistema está trabajando o si ocurrió un error.
export function showMessage(text, isError = false) {
  const statusMessage = $('statusMessage');
  statusMessage.textContent = text;
  statusMessage.classList.toggle('error', isError);
}

export function setLoading(isLoading) {
  const searchButton = $('searchButton');
  searchButton.disabled = isLoading;
  searchButton.innerHTML = isLoading ? 'CONSULTANDO...' : 'CONSULTAR <span>↗</span>';
}
