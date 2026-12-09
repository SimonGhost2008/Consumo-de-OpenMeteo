// Convierte los datos meteorológicos en textos y valores fáciles de mostrar.
// 3. FUNCIONES PARA INTERPRETAR Y FORMATEAR LOS DATOS DEL CLIMA
// ---------------------------------------------------------------------
// Tabla de códigos WMO: cada número representa una condición meteorológica.
export const weatherCodes = {
  0:['Despejado','☀'], 1:['Mayormente despejado','◐'], 2:['Parcialmente nublado','◒'], 3:['Nublado','☁'],
  45:['Niebla','≋'], 48:['Niebla helada','≋'], 51:['Llovizna ligera','☂'], 53:['Llovizna moderada','☂'], 55:['Llovizna intensa','☂'],
  56:['Llovizna helada ligera','❄'], 57:['Llovizna helada intensa','❄'], 61:['Lluvia ligera','☂'], 63:['Lluvia moderada','☂'], 65:['Lluvia intensa','☂'],
  66:['Lluvia helada ligera','❄'], 67:['Lluvia helada intensa','❄'], 71:['Nieve ligera','❄'], 73:['Nieve moderada','❄'], 75:['Nieve intensa','❄'], 77:['Granizo pequeño','❄'],
  80:['Chubascos ligeros','☂'], 81:['Chubascos moderados','☂'], 82:['Chubascos violentos','☂'], 85:['Nieve ligera','❄'], 86:['Nieve intensa','❄'],
  95:['Tormenta eléctrica','ϟ'], 96:['Tormenta con granizo','ϟ'], 99:['Tormenta fuerte con granizo','ϟ']
};

// Devuelve una descripción y un símbolo según el código recibido.
export function describeWeather(code) {
  return weatherCodes[code] ?? ['Condición variable','◈'];
}

// Convierte grados Celsius a Fahrenheit cuando el usuario cambia de unidad.
export function toFahrenheit(celsius) { return (celsius * 9 / 5) + 32; }
export function formatTemp(value, selectedUnit = 'C') {
  const temperature = selectedUnit === 'F' ? toFahrenheit(value) : value;
  return `${Math.round(temperature)}°`;
}

// Convierte fechas y horas al formato usado en Colombia.
export function formatTime(value) {
  return new Intl.DateTimeFormat('es-CO', { hour:'2-digit', minute:'2-digit', hour12:true }).format(new Date(value));
}
export function formatDay(value) {
  return new Intl.DateTimeFormat('es-CO', { weekday:'short' }).format(new Date(`${value}T12:00:00`)).replace('.','');
}

// Traduce los grados de dirección del viento a puntos cardinales.
export function windCompass(degrees) {
  return ['N','NE','E','SE','S','SO','O','NO'][Math.round(degrees / 45) % 8];
}

// Construye un consejo sencillo dependiendo de la lluvia, el UV o el código WMO.
export function weatherAdvice(code, rain, uv) {
  if ([95,96,99].includes(code)) return 'Se reporta tormenta eléctrica. Busca refugio en un lugar cerrado y evita zonas abiertas.';
  if (rain >= 60 || [61,63,65,80,81,82].includes(code)) return 'Hay alta posibilidad de lluvia. Lleva paraguas y procura proteger tus pertenencias.';
  if (uv >= 6) return 'El índice UV está elevado. Usa protector solar, gorra y evita la exposición prolongada al sol.';
  if ([45,48].includes(code)) return 'La visibilidad puede estar reducida por la niebla. Desplázate con precaución.';
  return 'Las condiciones no muestran una alerta destacada. Mantente atento a los cambios del clima.';
}
