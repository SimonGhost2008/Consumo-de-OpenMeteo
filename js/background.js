// Controla el video animado que aparece detrás de Clima Cielo.
// El video se reproduce siempre; solo se detiene si el usuario pidió "reducir movimiento".
import { $ } from './config.js';

export function initBackground() {
  const video = $('weatherBackground');
  if (!video) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function syncPlayback() {
    if (reducedMotion.matches) {
      video.pause();
      return;
    }
    // Los navegadores permiten la reproducción automática cuando está silenciado.
    video.play().catch(() => {
      console.info('El navegador no permitió iniciar el video automáticamente.');
    });
  }

  syncPlayback();
  reducedMotion.addEventListener('change', syncPlayback);
}
