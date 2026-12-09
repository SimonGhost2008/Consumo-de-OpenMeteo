// Actualiza las tarjetas, pronósticos y alertas que aparecen en pantalla.
import { $, state } from './config.js';
import { describeWeather, formatTemp, formatTime, formatDay, windCompass, weatherAdvice } from './weather-utils.js';

// Pinta la información meteorológica principal en las tarjetas HTML.
export function renderWeather(place, data) {
  const current = data.current;
  const daily = data.daily;
  const currentIndex = data.hourly.time.findIndex(time => time.slice(0, 13) === current.time.slice(0, 13));
  const index = Math.max(0, currentIndex);
  const [description, symbol] = describeWeather(current.weather_code);

  $('cityName').textContent = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
  $('localDate').textContent = `Actualizado: ${formatTime(current.time)} · Zona horaria: ${data.timezone}`;
  $('weatherDescription').textContent = description;
  $('weatherArt').textContent = symbol;
  $('temperature').textContent = formatTemp(current.temperature_2m, state.unit);
  $('temperatureUnit').textContent = state.unit;
  $('feelsLike').textContent = `Sensación térmica: ${formatTemp(current.apparent_temperature, state.unit)}`;
  $('humidity').textContent = `${current.relative_humidity_2m}%`;
  $('wind').textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  $('windDirection').textContent = `Dirección ${windCompass(current.wind_direction_10m)} · ${Math.round(current.wind_direction_10m)}°`;
  $('pressure').textContent = `${Math.round(current.pressure_msl)} hPa`;
  $('cloudCover').textContent = `${current.cloud_cover}%`;
  $('visibility').textContent = current.visibility == null ? '-- km' : `${(current.visibility / 1000).toFixed(1)} km`;
  $('sunrise').textContent = formatTime(daily.sunrise[0]);
  $('sunset').textContent = formatTime(daily.sunset[0]);
  const uvMax = daily.uv_index_max[0] ?? 0;
  $('uvIndex').textContent = uvMax.toFixed(1);

  const rain = data.hourly.precipitation_probability[index] ?? daily.precipitation_probability_max[0] ?? 0;
  $('rainChance').textContent = `${rain}%`;
  $('weatherAdvice').textContent = weatherAdvice(current.weather_code, rain, uvMax);
  renderAlert(current.weather_code, rain, current.wind_speed_10m, uvMax);
  renderHourly(data, index);
  renderDaily(data);

  // Este texto es el que leerá la función de voz cuando el usuario lo solicite.
  const unitName = state.unit === 'C' ? 'Celsius' : 'Fahrenheit';
  return `Reporte meteorológico de ${place.name}. ${description}. Temperatura actual de ${Math.round(Number(formatTemp(current.temperature_2m, state.unit).replace('°', '')))} grados ${unitName}, sensación térmica de ${Math.round(Number(formatTemp(current.apparent_temperature, state.unit).replace('°', '')))} grados, humedad del ${current.relative_humidity_2m} por ciento y viento de ${Math.round(current.wind_speed_10m)} kilómetros por hora. ${$('weatherAdvice').textContent}`;
}

// Crea las tarjetas de las siguientes doce horas.
function renderHourly(data, startIndex) {
  const container = $('hourlyForecast');
  container.replaceChildren();
  for (let i = startIndex; i < Math.min(startIndex + 12, data.hourly.time.length); i++) {
    const [label, icon] = describeWeather(data.hourly.weather_code[i]);
    const card = document.createElement('article');
    card.className = `hour-card ${i === startIndex ? 'now' : ''}`;
    card.innerHTML = `<time>${i === startIndex ? 'AHORA' : formatTime(data.hourly.time[i])}</time><div class="hour-icon" aria-label="${label}">${icon}</div><div class="hour-temp">${formatTemp(data.hourly.temperature_2m[i], state.unit)}</div><span class="hour-rain">Lluvia ${data.hourly.precipitation_probability[i] ?? 0}%</span>`;
    container.append(card);
  }
}

// Crea las tarjetas del pronóstico para los próximos cinco días.
function renderDaily(data) {
  const container = $('dailyForecast');
  container.replaceChildren();
  for (let i = 0; i < 5; i++) {
    const [label, icon] = describeWeather(data.daily.weather_code[i]);
    const card = document.createElement('article');
    card.className = 'day-card';
    card.innerHTML = `<b>${i === 0 ? 'HOY' : formatDay(data.daily.time[i]).toUpperCase()}</b><div class="hour-icon" aria-label="${label}">${icon}</div><small>${label}</small><div class="day-temps">${formatTemp(data.daily.temperature_2m_max[i], state.unit)} / ${formatTemp(data.daily.temperature_2m_min[i], state.unit)}</div><small>Lluvia ${data.daily.precipitation_probability_max[i] ?? 0}%</small>`;
    container.append(card);
  }
}

// Analiza algunos valores y muestra un aviso orientativo, no oficial.
function renderAlert(code, rain, wind, uv) {
  const panel = $('alertPanel');
  let alert = { level:'NORMAL', title:'Sin alertas meteorológicas', text:'Por ahora no hay avisos para tu zona.', symbol:'☀', kind:'calm' };
  if ([95,96,99].includes(code)) alert = { level:'ALTA', title:'Tormenta eléctrica detectada', text:'Busca refugio en un lugar cerrado. Evita árboles aislados, zonas abiertas y objetos metálicos.', symbol:'ϟ', kind:'danger' };
  else if (wind >= 50) alert = { level:'ALTA', title:'Vientos fuertes', text:`Se registran vientos de ${Math.round(wind)} km/h. Asegura objetos sueltos y evita zonas con árboles inestables.`, symbol:'〰', kind:'danger' };
  else if (rain >= 70 || [65,67,82].includes(code)) alert = { level:'PRECAUCIÓN', title:'Probabilidad alta de lluvia', text:`La probabilidad de lluvia es del ${Math.round(rain)}%. Lleva paraguas y ten cuidado en vías resbaladizas.`, symbol:'☂', kind:'warning' };
  else if (uv >= 8) alert = { level:'PRECAUCIÓN', title:'Radiación UV muy alta', text:`El índice UV máximo previsto es ${uv.toFixed(1)}. Busca sombra y usa protección solar si sales.`, symbol:'☀', kind:'warning' };
  else if (rain >= 40) alert = { level:'AVISO', title:'Lluvia posible', text:`Hay un ${Math.round(rain)}% de probabilidad de lluvia en la próxima hora.`, symbol:'☁', kind:'notice' };

  panel.dataset.level = alert.kind;
  $('alertTitle').textContent = alert.title;
  $('alertText').textContent = alert.text;
  $('alertSymbol').textContent = alert.symbol;
  $('alertLevel').textContent = alert.level;
  return alert.kind;
}
