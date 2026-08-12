// ===== AI Weather Companion =====
// Weather data: Open-Meteo (free, no key required)
// AI insights: Google Gemini API (free tier) - requires YOUR OWN API key, entered in Settings

const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locBtn = document.getElementById('locBtn');
const messageEl = document.getElementById('message');
const weatherCard = document.getElementById('weatherCard');
const forecastEl = document.getElementById('forecast');

const cityNameEl = document.getElementById('cityName');
const dateTimeEl = document.getElementById('dateTime');
const weatherIconEl = document.getElementById('weatherIcon');
const tempEl = document.getElementById('temp');
const descriptionEl = document.getElementById('description');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const feelsLikeEl = document.getElementById('feelsLike');
const aiMoodEl = document.getElementById('aiMood');

const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const clearKeyBtn = document.getElementById('clearKeyBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const keyStatus = document.getElementById('keyStatus');

const quickBtns = document.querySelectorAll('.quick-btn');
const aiChatLog = document.getElementById('aiChatLog');
const aiInput = document.getElementById('aiInput');
const aiSendBtn = document.getElementById('aiSendBtn');

let currentWeatherContext = null; // holds latest weather summary for AI prompts

// ---------- Weather code map ----------
const weatherCodeMap = {
  0: ['☀️', 'Clear sky'], 1: ['🌤️', 'Mainly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'],
  45: ['🌫️', 'Fog'], 48: ['🌫️', 'Depositing rime fog'],
  51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Moderate drizzle'], 55: ['🌧️', 'Dense drizzle'],
  56: ['🌧️', 'Light freezing drizzle'], 57: ['🌧️', 'Dense freezing drizzle'],
  61: ['🌧️', 'Slight rain'], 63: ['🌧️', 'Moderate rain'], 65: ['🌧️', 'Heavy rain'],
  66: ['🌧️', 'Light freezing rain'], 67: ['🌧️', 'Heavy freezing rain'],
  71: ['🌨️', 'Slight snow fall'], 73: ['🌨️', 'Moderate snow fall'], 75: ['❄️', 'Heavy snow fall'], 77: ['❄️', 'Snow grains'],
  80: ['🌦️', 'Slight rain showers'], 81: ['🌧️', 'Moderate rain showers'], 82: ['⛈️', 'Violent rain showers'],
  85: ['🌨️', 'Slight snow showers'], 86: ['❄️', 'Heavy snow showers'],
  95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm with slight hail'], 99: ['⛈️', 'Thunderstorm with heavy hail'],
};

function getWeatherInfo(code) {
  return weatherCodeMap[code] || ['🌡️', 'Unknown'];
}

function showMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.className = isError ? 'message error' : 'message';
}

function clearMessage() {
  messageEl.textContent = '';
  messageEl.className = 'message';
}

function formatDateTime() {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
  return now.toLocaleDateString(undefined, options);
}

// ---------- Weather fetching ----------
async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocoding request failed');
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('City not found. Try a different spelling.');
  }
  const { latitude, longitude, name, country, admin1 } = data.results[0];
  const label = [name, admin1, country].filter(Boolean).join(', ');
  return { latitude, longitude, label };
}

async function fetchWeather(latitude, longitude) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather request failed');
  return res.json();
}

function renderWeather(label, data) {
  const current = data.current;
  const [icon, desc] = getWeatherInfo(current.weather_code);

  cityNameEl.textContent = label;
  dateTimeEl.textContent = formatDateTime();
  weatherIconEl.textContent = icon;
  tempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  descriptionEl.textContent = desc;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;

  weatherCard.classList.remove('hidden');
  renderForecast(data.daily);

  // Build a compact weather context string for the AI to reason over
  currentWeatherContext = {
    location: label,
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    humidity: current.relative_humidity_2m,
    wind: Math.round(current.wind_speed_10m),
    condition: desc,
  };

  aiMoodEl.classList.add('hidden');
  if (hasApiKey()) {
    fetchAiMoodLine();
  }
}

function renderForecast(daily) {
  forecastEl.innerHTML = '';
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 1; i < Math.min(daily.time.length, 6); i++) {
    const date = new Date(daily.time[i]);
    const [icon] = getWeatherInfo(daily.weather_code[i]);
    const max = Math.round(daily.temperature_2m_max[i]);
    const min = Math.round(daily.temperature_2m_min[i]);
    const dayCard = document.createElement('div');
    dayCard.className = 'forecast-day';
    dayCard.innerHTML = `
      <p class="day-name">${dayNames[date.getDay()]}</p>
      <div class="day-icon">${icon}</div>
      <p class="day-temp">${max}° / ${min}°</p>
    `;
    forecastEl.appendChild(dayCard);
  }
}

async function searchCity(city) {
  if (!city || !city.trim()) {
    showMessage('Please enter a city name.', true);
    return;
  }
  try {
    showMessage('Loading...');
    const { latitude, longitude, label } = await geocodeCity(city.trim());
    const data = await fetchWeather(latitude, longitude);
    renderWeather(label, data);
    clearMessage();
  } catch (err) {
    weatherCard.classList.add('hidden');
    forecastEl.innerHTML = '';
    showMessage(err.message || 'Something went wrong. Please try again.', true);
  }
}

async function useMyLocation() {
  if (!navigator.geolocation) {
    showMessage('Geolocation is not supported by your browser.', true);
    return;
  }
  showMessage('Fetching your location...');
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const data = await fetchWeather(latitude, longitude);
        renderWeather('My Location', data);
        clearMessage();
      } catch (err) {
        showMessage(err.message || 'Could not fetch weather for your location.', true);
      }
    },
    () => showMessage('Location access denied. Please search for a city instead.', true)
  );
}

// ---------- AI integration (Google Gemini API — free tier, no card needed) ----------
const API_KEY_STORAGE = 'ai_weather_app_api_key';
const GEMINI_MODEL = 'gemini-3.6-flash';

function hasApiKey() {
  return !!localStorage.getItem(API_KEY_STORAGE);
}

function getApiKey() {
  return localStorage.getItem(API_KEY_STORAGE);
}

function weatherContextToText() {
  if (!currentWeatherContext) return 'No weather data loaded yet.';
  const c = currentWeatherContext;
  return `Location: ${c.location}. Condition: ${c.condition}. Temperature: ${c.temperature}°C (feels like ${c.feelsLike}°C). Humidity: ${c.humidity}%. Wind: ${c.wind} km/h.`;
}

async function callGemini(userPrompt, { maxTokens = 300 } = {}) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('No API key set. Click ⚙️ to add your free Gemini API key.');
  }

  const systemContext = `You are a friendly, concise weather assistant embedded in a weather app. ` +
    `Current weather data: ${weatherContextToText()} ` +
    `Answer the user's question using this data. Keep responses short (2-4 sentences) unless asked for more detail.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemContext }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `API error (${response.status})`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ;
  return text ? text.trim() : '(No response text received.)';
}

// Auto-generated one-line poetic mood under the weather card
async function fetchAiMoodLine() {
  aiMoodEl.classList.remove('hidden');
  aiMoodEl.textContent = '✨ Thinking of a description...';
  try {
    const text = await callGemini(
      'In ONE short vivid sentence, poetically describe how this weather might feel outside right now. No preamble, just the sentence.',
      { maxTokens: 80 }
    );
    aiMoodEl.textContent = `✨ ${text.trim()}`;
  } catch (err) {
    aiMoodEl.classList.add('hidden');
  }
}

function addChatBubble(text, sender, options = {}) {
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${sender}${options.loading ? ' loading' : ''}${options.error ? ' error' : ''}`;
  bubble.textContent = text;
  aiChatLog.appendChild(bubble);
  aiChatLog.scrollTop = aiChatLog.scrollHeight;
  return bubble;
}

async function askAi(prompt) {
  if (!prompt || !prompt.trim()) return;

  if (!currentWeatherContext) {
    addChatBubble('Please search for a city first so I have weather data to work with.', 'ai', { error: true });
    return;
  }

  addChatBubble(prompt, 'user');
  const loadingBubble = addChatBubble('Thinking...', 'ai', { loading: true });

  try {
    const text = await callGemini(prompt);
    loadingBubble.textContent = text;
    loadingBubble.classList.remove('loading');
  } catch (err) {
    loadingBubble.textContent = err.message || 'Something went wrong reaching the AI.';
    loadingBubble.classList.remove('loading');
    loadingBubble.classList.add('error');
  }
}

// ---------- Settings modal ----------
function openSettings() {
  const existing = getApiKey();
  apiKeyInput.value = existing || '';
  keyStatus.textContent = existing ? 'A key is currently saved.' : '';
  settingsModal.classList.remove('hidden');
}

function closeSettings() {
  settingsModal.classList.add('hidden');
}

saveKeyBtn.addEventListener('click', () => {
  const val = apiKeyInput.value.trim();
  if (!val) {
    keyStatus.textContent = 'Please enter a key first.';
    return;
  }
  localStorage.setItem(API_KEY_STORAGE, val);
  keyStatus.textContent = 'Saved! AI features are now enabled.';
  if (currentWeatherContext) fetchAiMoodLine();
});

clearKeyBtn.addEventListener('click', () => {
  localStorage.removeItem(API_KEY_STORAGE);
  apiKeyInput.value = '';
  keyStatus.textContent = 'Key cleared.';
  aiMoodEl.classList.add('hidden');
});

closeModalBtn.addEventListener('click', closeSettings);
settingsBtn.addEventListener('click', openSettings);
settingsModal.addEventListener('click', (e) => {
  if (e.target === settingsModal) closeSettings();
});

// ---------- Event listeners ----------
searchBtn.addEventListener('click', () => searchCity(cityInput.value));
locBtn.addEventListener('click', useMyLocation);
cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchCity(cityInput.value);
});

quickBtns.forEach((btn) => {
  btn.addEventListener('click', () => askAi(btn.dataset.prompt));
});

aiSendBtn.addEventListener('click', () => {
  askAi(aiInput.value);
  aiInput.value = '';
});
aiInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    askAi(aiInput.value);
    aiInput.value = '';
  }
});

// ---------- Init ----------
window.addEventListener('DOMContentLoaded', () => {
  searchCity('London');
  if (!hasApiKey()) {
    addChatBubble('👋 Add your free Gemini API key via ⚙️ Settings to start asking me questions about the weather!', 'ai');
  } else {
    addChatBubble('👋 Ask me anything about today\'s weather — or tap a quick action above!', 'ai');
  }
});
