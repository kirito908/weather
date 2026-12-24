
const sampleWeather = {
  current: {
    city: "Kathmandu",
    country: "NP",
    date: "2026-12-01",
    temp: 18,
    feelsLike: 16,
    condition: "partly cloudy",
    wind: 12, // km/h
    humidity: 64, // %
  },
  daily: [
    { date: "2026-12-01", condition: "partly cloudy", max: 19, min: 8 },
    { date: "2026-12-02", condition: "sunny", max: 21, min: 9 },
    { date: "2026-12-03", condition: "sunny", max: 22, min: 10 },
    { date: "2026-12-04", condition: "cloudy", max: 18, min: 9 },
    { date: "2026-12-05", condition: "rain", max: 16, min: 8 },
    { date: "2026-12-06", condition: "rain", max: 15, min: 7 },
    { date: "2026-12-07", condition: "partly cloudy", max: 17, min: 7 },
  ],
};

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";


let unit = "C"; // "C" or "F"
let weather = sampleWeather;
let isLoading = false;


function toFahrenheit(c) {
  return (c * 9) / 5 + 32;
}

function formatTemp(c) {
  const value = unit === "F" ? toFahrenheit(c) : c;
  return `${Math.round(value)}°`;
}

function formatTempWithUnit(c) {
  return `${formatTemp(c)}${unit}`;
}


function conditionFromCode(code) {
  if (code === 0 || code === 1) return "sunny";
  if (code === 2) return "partly cloudy";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 67) return "rain"; 
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 80 && code <= 82) return "rain";
  if (code === 85 || code === 86) return "snow"; 
  if (code >= 95 && code <= 99) return "storm";
  return "unknown";
}


function getWeatherEmoji(conditionOrCode) {
  const condition =
    typeof conditionOrCode === "number"
      ? conditionFromCode(conditionOrCode)
      : conditionOrCode;
  const emojis = {
    sunny: "☀️",
    "partly cloudy": "⛅",
    cloudy: "☁️",
    fog: "🌫️",
    rain: "🌧️",
    storm: "⛈️",
    snow: "❄️",
  };
  return emojis[condition] || "🌡️";
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDay(dateString) {
  
  return new Date(dateString).toLocaleDateString("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  });
}

function formatLongDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}


const searchForm = document.querySelector(".search-form");
const cityInput = document.querySelector("#city-input");
const searchMessage = document.querySelector(".search-message");
const unitToggle = document.querySelector(".unit-toggle");
const forecastRow = document.querySelector(".forecast-row");
const searchButton = document.querySelector(".search-button");
const locationButton = document.querySelector(".location-button");
const currentCard = document.querySelector(".current-card");

function renderCurrent(data) {
  const place = data.country ? `${data.city}, ${data.country}` : data.city;
  const label = capitalize(data.condition);

  document.querySelector(".current-city").textContent = place;
  document.querySelector(".current-date").textContent = formatLongDate(data.date);

  const icon = document.querySelector(".current-icon");
  icon.textContent = getWeatherEmoji(data.condition);
  icon.setAttribute("aria-label", label);

  document.querySelector(".current-temp").textContent = formatTempWithUnit(data.temp);
  document.querySelector(".current-conditions").textContent = label;
  document.querySelector(".current-wind").textContent = `${data.wind} km/h`;
  document.querySelector(".current-humidity").textContent = `${data.humidity}%`;
  document.querySelector(".current-feels").textContent = formatTempWithUnit(data.feelsLike);

  
  document.body.dataset.condition = data.condition.replace(" ", "-");
}

function renderForecast(days) {
  forecastRow.innerHTML = days
    .map(
      (day) => `
        <li class="forecast-card">
          <p class="forecast-day">${formatDay(day.date)}</p>
          <span class="forecast-icon" role="img" aria-label="${capitalize(day.condition)}">${getWeatherEmoji(day.condition)}</span>
          <p class="forecast-temps">
            <span class="temp-max">${formatTemp(day.max)}</span>
            <span class="temp-min">${formatTemp(day.min)}</span>
          </p>
        </li>`
    )
    .join("");
}

function render() {
  renderCurrent(weather.current);
  renderForecast(weather.daily);
  unitToggle.textContent = unit === "C" ? "Switch to °F" : "Switch to °C";
  unitToggle.setAttribute("aria-pressed", String(unit === "F"));
}


function showMessage(text, state = "") {
  searchMessage.textContent = text;
  searchMessage.dataset.state = state;
}

function setLoading(loading) {
  isLoading = loading;
  searchButton.disabled = loading;
  locationButton.disabled = loading;
  currentCard.setAttribute("aria-busy", String(loading));
}


async function withLoading(loadingText, task) {
  if (isLoading) return; 
  showMessage(loadingText, "loading");
  try {
    await task();
  } catch (error) {
    console.error(error);
    showMessage(
      "Could not load weather. Check your internet connection and try again.",
      "error"
    );
  } finally {
    setLoading(false);
  }
}


async function getCoordinates(city) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(city)}&count=1`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding request failed (${response.status})`);
  }
  return response.json();
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current:
      "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
  });
  const response = await fetch(`${FORECAST_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Forecast request failed (${response.status})`);
  }
  return response.json();
}


function convertWeather(place, api) {
  const { current, daily } = api;
  return {
    current: {
      city: place.name,
      country: place.country_code || "",
      date: current.time.slice(0, 10), // "2026-12-18T10:30" -> "2026-12-18"
      temp: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      condition: conditionFromCode(current.weather_code),
      wind: Math.round(current.wind_speed_10m),
      humidity: current.relative_humidity_2m,
    },
    daily: daily.time.map((date, i) => ({
      date,
      condition: conditionFromCode(daily.weather_code[i]),
      max: daily.temperature_2m_max[i],
      min: daily.temperature_2m_min[i],
    })),
  };
}

async function showWeatherFor(place) {
  const data = await getWeather(place.latitude, place.longitude);
  weather = convertWeather(place, data);
  render();
  showMessage("");
}

// ---------- Events ----------
unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  render();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (!city) {
    showMessage("Please enter a city name.", "error");
    cityInput.focus();
    return;
  }

  withLoading("Loading...", async () => {
    const geo = await getCoordinates(city);
    // No "results" field at all means nothing matched
    if (!geo.results || geo.results.length === 0) {
      showMessage(`City not found: "${city}". Check the spelling and try again.`, "error");
      return;
    }
    await showWeatherFor(geo.results[0]);
    searchForm.reset();
  });
});

// Stretch goal: use the browser's location and skip the geocoding step.
function getUserPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
  });
}

locationButton.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    showMessage("Your browser does not support location.", "error");
    return;
  }

  withLoading("Finding your location...", async () => {
    let position;
    try {
      position = await getUserPosition();
    } catch (error) {
      showMessage(
        error.code === 1
          ? "Location permission was denied. Search for a city instead."
          : "Could not get your location. Search for a city instead.",
        "error"
      );
      return;
    }
    const { latitude, longitude } = position.coords;
    await showWeatherFor({ name: "Your location", country_code: "", latitude, longitude });
  });
});

// ---------- Start ----------
render();