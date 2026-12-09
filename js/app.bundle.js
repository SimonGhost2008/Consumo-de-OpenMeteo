(() => {
  // js/config.js
  var GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
  var WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
  var HISTORY_KEY = "climaCieloHistory";
  var $ = (id) => document.getElementById(id);
  var state = {
    selectedPlace: null,
    // ciudad consultada actualmente
    lastData: null,
    // última respuesta de la API (permite cambiar °C/°F sin volver a consultar)
    lastReport: "",
    // texto que lee la voz
    unit: "C",
    pendingPlaces: [],
    // coincidencias cuando hay varias ciudades con el mismo nombre
    voiceEnabled: false,
    effectsEnabled: false,
    audioContext: null,
    requestId: 0
    // evita que una respuesta lenta pise a una más reciente
  };

  // js/history.js
  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY)) ?? [];
    } catch (error) {
      console.warn("No se pudo leer el historial:", error);
      return [];
    }
  }
  function saveSearch(city) {
    const list = getHistory().filter((item) => item.id !== city.id);
    list.unshift(city);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 5)));
    } catch (error) {
      console.warn("No se pudo guardar el historial:", error);
    }
    return getHistory();
  }
  function clearHistory() {
    try {
      localStorage.removeItem(HISTORY_KEY);
    } catch (error) {
      console.warn("No se pudo borrar el historial:", error);
    }
    return [];
  }
  function renderHistory(items, onSelect) {
    const list = $("historyList");
    list.replaceChildren();
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "A\xFAn no hay b\xFAsquedas.";
      list.append(li);
      return;
    }
    items.forEach((item) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = [item.name, item.country].filter(Boolean).join(", ");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "CONSULTAR \u2197";
      button.addEventListener("click", () => onSelect(item));
      li.append(name, button);
      list.append(li);
    });
  }

  // js/weather-api.js
  async function fetchJson(url, httpErrorMessage) {
    let response;
    try {
      response = await fetch(url);
    } catch (error) {
      throw new Error("No hay conexi\xF3n con el servicio. Revisa tu internet e int\xE9ntalo de nuevo.");
    }
    if (!response.ok) throw new Error(httpErrorMessage);
    return response.json();
  }
  async function searchCities(cityName) {
    const url = `${GEO_URL}?name=${encodeURIComponent(cityName)}&count=8&language=es&format=json`;
    const data = await fetchJson(url, "No fue posible consultar el servicio de ubicaciones.");
    return data.results ?? [];
  }
  async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
      latitude,
      longitude,
      timezone: "auto",
      forecast_days: "5",
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,visibility",
      hourly: "temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max"
    });
    return fetchJson(`${WEATHER_URL}?${params}`, "No fue posible consultar el servicio meteorol\xF3gico.");
  }

  // js/weather-utils.js
  var weatherCodes = {
    0: ["Despejado", "\u2600"],
    1: ["Mayormente despejado", "\u25D0"],
    2: ["Parcialmente nublado", "\u25D2"],
    3: ["Nublado", "\u2601"],
    45: ["Niebla", "\u224B"],
    48: ["Niebla helada", "\u224B"],
    51: ["Llovizna ligera", "\u2602"],
    53: ["Llovizna moderada", "\u2602"],
    55: ["Llovizna intensa", "\u2602"],
    56: ["Llovizna helada ligera", "\u2744"],
    57: ["Llovizna helada intensa", "\u2744"],
    61: ["Lluvia ligera", "\u2602"],
    63: ["Lluvia moderada", "\u2602"],
    65: ["Lluvia intensa", "\u2602"],
    66: ["Lluvia helada ligera", "\u2744"],
    67: ["Lluvia helada intensa", "\u2744"],
    71: ["Nieve ligera", "\u2744"],
    73: ["Nieve moderada", "\u2744"],
    75: ["Nieve intensa", "\u2744"],
    77: ["Granizo peque\xF1o", "\u2744"],
    80: ["Chubascos ligeros", "\u2602"],
    81: ["Chubascos moderados", "\u2602"],
    82: ["Chubascos violentos", "\u2602"],
    85: ["Nieve ligera", "\u2744"],
    86: ["Nieve intensa", "\u2744"],
    95: ["Tormenta el\xE9ctrica", "\u03DF"],
    96: ["Tormenta con granizo", "\u03DF"],
    99: ["Tormenta fuerte con granizo", "\u03DF"]
  };
  function describeWeather(code) {
    return weatherCodes[code] ?? ["Condici\xF3n variable", "\u25C8"];
  }
  function toFahrenheit(celsius) {
    return celsius * 9 / 5 + 32;
  }
  function formatTemp(value, selectedUnit = "C") {
    const temperature = selectedUnit === "F" ? toFahrenheit(value) : value;
    return `${Math.round(temperature)}\xB0`;
  }
  function formatTime(value) {
    return new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(value));
  }
  function formatDay(value) {
    return new Intl.DateTimeFormat("es-CO", { weekday: "short" }).format(/* @__PURE__ */ new Date(`${value}T12:00:00`)).replace(".", "");
  }
  function windCompass(degrees) {
    return ["N", "NE", "E", "SE", "S", "SO", "O", "NO"][Math.round(degrees / 45) % 8];
  }
  function weatherAdvice(code, rain, uv) {
    if ([95, 96, 99].includes(code)) return "Se reporta tormenta el\xE9ctrica. Busca refugio en un lugar cerrado y evita zonas abiertas.";
    if (rain >= 60 || [61, 63, 65, 80, 81, 82].includes(code)) return "Hay alta posibilidad de lluvia. Lleva paraguas y procura proteger tus pertenencias.";
    if (uv >= 6) return "El \xEDndice UV est\xE1 elevado. Usa protector solar, gorra y evita la exposici\xF3n prolongada al sol.";
    if ([45, 48].includes(code)) return "La visibilidad puede estar reducida por la niebla. Despl\xE1zate con precauci\xF3n.";
    return "Las condiciones no muestran una alerta destacada. Mantente atento a los cambios del clima.";
  }

  // js/render.js
  function renderWeather(place, data) {
    const current = data.current;
    const daily = data.daily;
    const currentIndex = data.hourly.time.findIndex((time) => time.slice(0, 13) === current.time.slice(0, 13));
    const index = Math.max(0, currentIndex);
    const [description, symbol] = describeWeather(current.weather_code);
    $("cityName").textContent = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    $("localDate").textContent = `Actualizado: ${formatTime(current.time)} \xB7 Zona horaria: ${data.timezone}`;
    $("weatherDescription").textContent = description;
    $("weatherArt").textContent = symbol;
    $("temperature").textContent = formatTemp(current.temperature_2m, state.unit);
    $("temperatureUnit").textContent = state.unit;
    $("feelsLike").textContent = `Sensaci\xF3n t\xE9rmica: ${formatTemp(current.apparent_temperature, state.unit)}`;
    $("humidity").textContent = `${current.relative_humidity_2m}%`;
    $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    $("windDirection").textContent = `Direcci\xF3n ${windCompass(current.wind_direction_10m)} \xB7 ${Math.round(current.wind_direction_10m)}\xB0`;
    $("pressure").textContent = `${Math.round(current.pressure_msl)} hPa`;
    $("cloudCover").textContent = `${current.cloud_cover}%`;
    $("visibility").textContent = current.visibility == null ? "-- km" : `${(current.visibility / 1e3).toFixed(1)} km`;
    $("sunrise").textContent = formatTime(daily.sunrise[0]);
    $("sunset").textContent = formatTime(daily.sunset[0]);
    const uvMax = daily.uv_index_max[0] ?? 0;
    $("uvIndex").textContent = uvMax.toFixed(1);
    const rain = data.hourly.precipitation_probability[index] ?? daily.precipitation_probability_max[0] ?? 0;
    $("rainChance").textContent = `${rain}%`;
    $("weatherAdvice").textContent = weatherAdvice(current.weather_code, rain, uvMax);
    renderAlert(current.weather_code, rain, current.wind_speed_10m, uvMax);
    renderHourly(data, index);
    renderDaily(data);
    const unitName = state.unit === "C" ? "Celsius" : "Fahrenheit";
    return `Reporte meteorol\xF3gico de ${place.name}. ${description}. Temperatura actual de ${Math.round(Number(formatTemp(current.temperature_2m, state.unit).replace("\xB0", "")))} grados ${unitName}, sensaci\xF3n t\xE9rmica de ${Math.round(Number(formatTemp(current.apparent_temperature, state.unit).replace("\xB0", "")))} grados, humedad del ${current.relative_humidity_2m} por ciento y viento de ${Math.round(current.wind_speed_10m)} kil\xF3metros por hora. ${$("weatherAdvice").textContent}`;
  }
  function renderHourly(data, startIndex) {
    const container = $("hourlyForecast");
    container.replaceChildren();
    for (let i = startIndex; i < Math.min(startIndex + 12, data.hourly.time.length); i++) {
      const [label, icon] = describeWeather(data.hourly.weather_code[i]);
      const card = document.createElement("article");
      card.className = `hour-card ${i === startIndex ? "now" : ""}`;
      card.innerHTML = `<time>${i === startIndex ? "AHORA" : formatTime(data.hourly.time[i])}</time><div class="hour-icon" aria-label="${label}">${icon}</div><div class="hour-temp">${formatTemp(data.hourly.temperature_2m[i], state.unit)}</div><span class="hour-rain">Lluvia ${data.hourly.precipitation_probability[i] ?? 0}%</span>`;
      container.append(card);
    }
  }
  function renderDaily(data) {
    const container = $("dailyForecast");
    container.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const [label, icon] = describeWeather(data.daily.weather_code[i]);
      const card = document.createElement("article");
      card.className = "day-card";
      card.innerHTML = `<b>${i === 0 ? "HOY" : formatDay(data.daily.time[i]).toUpperCase()}</b><div class="hour-icon" aria-label="${label}">${icon}</div><small>${label}</small><div class="day-temps">${formatTemp(data.daily.temperature_2m_max[i], state.unit)} / ${formatTemp(data.daily.temperature_2m_min[i], state.unit)}</div><small>Lluvia ${data.daily.precipitation_probability_max[i] ?? 0}%</small>`;
      container.append(card);
    }
  }
  function renderAlert(code, rain, wind, uv) {
    const panel = $("alertPanel");
    let alert = { level: "NORMAL", title: "Sin alertas meteorol\xF3gicas", text: "Por ahora no hay avisos para tu zona.", symbol: "\u2600", kind: "calm" };
    if ([95, 96, 99].includes(code)) alert = { level: "ALTA", title: "Tormenta el\xE9ctrica detectada", text: "Busca refugio en un lugar cerrado. Evita \xE1rboles aislados, zonas abiertas y objetos met\xE1licos.", symbol: "\u03DF", kind: "danger" };
    else if (wind >= 50) alert = { level: "ALTA", title: "Vientos fuertes", text: `Se registran vientos de ${Math.round(wind)} km/h. Asegura objetos sueltos y evita zonas con \xE1rboles inestables.`, symbol: "\u3030", kind: "danger" };
    else if (rain >= 70 || [65, 67, 82].includes(code)) alert = { level: "PRECAUCI\xD3N", title: "Probabilidad alta de lluvia", text: `La probabilidad de lluvia es del ${Math.round(rain)}%. Lleva paraguas y ten cuidado en v\xEDas resbaladizas.`, symbol: "\u2602", kind: "warning" };
    else if (uv >= 8) alert = { level: "PRECAUCI\xD3N", title: "Radiaci\xF3n UV muy alta", text: `El \xEDndice UV m\xE1ximo previsto es ${uv.toFixed(1)}. Busca sombra y usa protecci\xF3n solar si sales.`, symbol: "\u2600", kind: "warning" };
    else if (rain >= 40) alert = { level: "AVISO", title: "Lluvia posible", text: `Hay un ${Math.round(rain)}% de probabilidad de lluvia en la pr\xF3xima hora.`, symbol: "\u2601", kind: "notice" };
    panel.dataset.level = alert.kind;
    $("alertTitle").textContent = alert.title;
    $("alertText").textContent = alert.text;
    $("alertSymbol").textContent = alert.symbol;
    $("alertLevel").textContent = alert.level;
    return alert.kind;
  }

  // js/ui.js
  function showMessage(text, isError = false) {
    const statusMessage = $("statusMessage");
    statusMessage.textContent = text;
    statusMessage.classList.toggle("error", isError);
  }
  function setLoading(isLoading) {
    const searchButton = $("searchButton");
    searchButton.disabled = isLoading;
    searchButton.innerHTML = isLoading ? "CONSULTANDO..." : "CONSULTAR <span>\u2197</span>";
  }

  // js/voice.js
  var spanishVoice = null;
  function pickSpanishVoice() {
    const voices = window.speechSynthesis.getVoices();
    spanishVoice = voices.find((voice) => voice.lang.toLowerCase() === "es-co") || voices.find((voice) => voice.lang.toLowerCase().startsWith("es")) || null;
  }
  if ("speechSynthesis" in window) {
    pickSpanishVoice();
    window.speechSynthesis.addEventListener("voiceschanged", pickSpanishVoice);
  }
  function setVoiceEnabled(value) {
    state.voiceEnabled = value;
    if (!value && "speechSynthesis" in window) window.speechSynthesis.cancel();
    return state.voiceEnabled;
  }
  function speak(text, force = false, showStatus = true) {
    if (!state.voiceEnabled && !force) return;
    if (!("speechSynthesis" in window)) {
      showMessage("La lectura por voz no est\xE1 disponible en este navegador.", true);
      return;
    }
    if (!text || !text.trim()) {
      showMessage("Todav\xEDa no hay un reporte disponible. Espera a que cargue el clima.", true);
      return;
    }
    const synth = window.speechSynthesis;
    pickSpanishVoice();
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = spanishVoice?.lang || "es-CO";
    utterance.rate = 0.92;
    utterance.pitch = 0.9;
    utterance.volume = 1;
    if (spanishVoice) utterance.voice = spanishVoice;
    if (showStatus) {
      utterance.onstart = () => showMessage("Reproduciendo el reporte meteorol\xF3gico...");
      utterance.onend = () => showMessage("Reporte terminado. Puedes escucharlo otra vez.");
    }
    utterance.onerror = (event) => {
      if (event.error === "canceled" || event.error === "interrupted") return;
      showMessage(`No se pudo reproducir la voz: ${event.error}. Revisa el volumen y las voces del sistema.`, true);
    };
    if (!spanishVoice && synth.getVoices().length > 0) {
      showMessage("No hay una voz en espa\xF1ol instalada. Agr\xE9gala en Windows: Configuraci\xF3n > Hora e idioma > Voz.", true);
    }
    synth.resume();
    setTimeout(() => synth.speak(utterance), 60);
  }
  function setEffectsEnabled(value) {
    state.effectsEnabled = value;
    return state.effectsEnabled;
  }
  function playChime(type = "activate") {
    if (!state.effectsEnabled && type !== "awaken") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    state.audioContext ??= new AudioCtx();
    const audioContext = state.audioContext;
    if (audioContext.state === "suspended") audioContext.resume();
    const patterns = { activate: [440, 660], awaken: [330, 494, 740, 988], alert: [740, 520, 740] };
    const notes = patterns[type] || patterns.activate;
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const start = audioContext.currentTime + index * 0.13;
      oscillator.type = type === "alert" ? "sawtooth" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(type === "alert" ? 0.055 : 0.035, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.24);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.26);
    });
  }

  // js/search.js
  function showCityPicker(places) {
    state.pendingPlaces = places;
    $("cityPicker").replaceChildren();
    places.forEach((place, index) => {
      const option = document.createElement("option");
      option.value = index;
      option.textContent = [place.name, place.admin1, place.country].filter(Boolean).join(" \xB7 ");
      $("cityPicker").append(option);
    });
    $("cityPickerWrap").hidden = false;
  }
  async function loadPlace(place, announce = true) {
    state.selectedPlace = place;
    const requestId = ++state.requestId;
    setLoading(true);
    $("cityPickerWrap").hidden = true;
    showMessage(`Consultando el clima de ${place.name}...`);
    try {
      const data = await getWeather(place.latitude, place.longitude);
      if (requestId !== state.requestId) return;
      state.lastData = data;
      state.lastReport = renderWeather(place, data);
      $("weatherContent").hidden = false;
      const history = saveSearch({
        id: `${place.latitude},${place.longitude}`,
        name: place.name,
        country: place.country,
        admin1: place.admin1,
        latitude: place.latitude,
        longitude: place.longitude
      });
      renderHistory(history, loadPlace);
      showMessage("Reporte actualizado correctamente.");
      if (announce) speak(state.lastReport);
      const alertLevel = $("alertPanel").dataset.level;
      if (alertLevel === "danger" || alertLevel === "warning") playChime("alert");
    } catch (error) {
      if (requestId === state.requestId) {
        showMessage(error.message || "Ocurri\xF3 un error inesperado al consultar el clima.", true);
      }
    } finally {
      if (requestId === state.requestId) setLoading(false);
    }
  }
  async function searchCity() {
    const query = $("cityInput").value.trim();
    if (query.length < 2) {
      showMessage("Escribe al menos 2 caracteres para buscar una ciudad.", true);
      return;
    }
    setLoading(true);
    showMessage("Buscando ubicaciones...");
    $("cityPickerWrap").hidden = true;
    try {
      const places = await searchCities(query);
      if (!places.length) {
        showMessage("No encontramos esa ciudad. Revisa el nombre e int\xE9ntalo de nuevo.", true);
        return;
      }
      if (places.length === 1) await loadPlace(places[0]);
      else {
        showCityPicker(places);
        showMessage(`Encontramos ${places.length} ubicaciones. Selecciona la correcta.`);
      }
    } catch (error) {
      showMessage(error.message || "Error de conexi\xF3n al buscar la ciudad.", true);
    } finally {
      setLoading(false);
    }
  }

  // js/controls.js
  function changeUnit(nextUnit) {
    if (state.unit === nextUnit || !state.lastData) return;
    state.unit = nextUnit;
    $("celsiusButton").classList.toggle("selected", state.unit === "C");
    $("fahrenheitButton").classList.toggle("selected", state.unit === "F");
    state.lastReport = renderWeather(state.selectedPlace, state.lastData);
  }
  function syncVoiceButton() {
    $("voiceToggle").textContent = state.voiceEnabled ? "\u25D6)) VOZ: ON" : "\u25D6)) VOZ: OFF";
    $("voiceToggle").setAttribute("aria-pressed", String(state.voiceEnabled));
  }
  function initControls() {
    $("searchForm").addEventListener("submit", (event) => {
      event.preventDefault();
      searchCity();
    });
    $("chooseCityButton").addEventListener("click", () => {
      const place = state.pendingPlaces[Number($("cityPicker").value)];
      if (place) loadPlace(place);
    });
    $("celsiusButton").addEventListener("click", () => changeUnit("C"));
    $("fahrenheitButton").addEventListener("click", () => changeUnit("F"));
    $("nightToggle").addEventListener("click", () => {
      const active = document.body.classList.toggle("night-mode");
      $("nightToggle").setAttribute("aria-pressed", String(active));
      $("nightToggle").textContent = active ? "\u2600 MODO D\xCDA" : "\u263E MODO NOCHE";
      playChime("awaken");
      speak(active ? "Modo noche activado. Descansa la vista." : "Modo d\xEDa activado. Que brille el sol.", true, false);
    });
    $("soundFxButton").addEventListener("click", () => {
      const enabled = setEffectsEnabled(!state.effectsEnabled);
      $("soundFxButton").textContent = enabled ? "\u266B EFECTOS: ON" : "\u266B EFECTOS: OFF";
      $("soundFxButton").setAttribute("aria-pressed", String(enabled));
      if (enabled) playChime("activate");
    });
    $("voiceToggle").addEventListener("click", () => {
      setVoiceEnabled(!state.voiceEnabled);
      syncVoiceButton();
      if (state.voiceEnabled) {
        playChime("activate");
        speak("Voz activada. El reporte meteorol\xF3gico est\xE1 listo.", false, false);
      } else {
        speak("Voz desactivada.", true, false);
      }
    });
    $("speakReportButton").addEventListener("click", () => {
      if (!state.voiceEnabled) {
        setVoiceEnabled(true);
        syncVoiceButton();
      }
      speak(state.lastReport, true);
    });
    $("clearHistoryButton").addEventListener("click", () => renderHistory(clearHistory(), loadPlace));
    $("geoButton").addEventListener("click", () => {
      if (!navigator.geolocation) {
        showMessage("Este navegador no permite obtener la ubicaci\xF3n.", true);
        return;
      }
      showMessage("Solicitando permiso de ubicaci\xF3n...");
      navigator.geolocation.getCurrentPosition(
        (position) => loadPlace({
          name: "Mi ubicaci\xF3n",
          country: "Ubicaci\xF3n actual",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }),
        () => showMessage("No se pudo obtener la ubicaci\xF3n. Revisa los permisos del navegador.", true),
        { enableHighAccuracy: false, timeout: 1e4 }
      );
    });
  }

  // js/background.js
  function initBackground() {
    const video = $("weatherBackground");
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPlayback() {
      if (reducedMotion.matches) {
        video.pause();
        return;
      }
      video.play().catch(() => {
        console.info("El navegador no permiti\xF3 iniciar el video autom\xE1ticamente.");
      });
    }
    syncPlayback();
    reducedMotion.addEventListener("change", syncPlayback);
  }

  // js/main.js
  renderHistory(getHistory(), loadPlace);
  initControls();
  initBackground();
  loadPlace({ name: "Dosquebradas", country: "Colombia", admin1: "Risaralda", latitude: 4.835, longitude: -75.68 }, false);
})();
