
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


let unit = "C"; // "C" or "F"
let weather = sampleWeather;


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

function getWeatherEmoji(condition) {
  const emojis = {
    sunny: "☀️",
    "partly cloudy": "⛅",
    cloudy: "☁️",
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

// ---------- DOM references ----------
const searchForm = document.querySelector(".search-form");
const cityInput = document.querySelector("#city-input");
const searchMessage = document.querySelector(".search-message");
const unitToggle = document.querySelector(".unit-toggle");
const forecastRow = document.querySelector(".forecast-row");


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

// ---------- Events ----------
unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  render();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (!city) {
    searchMessage.textContent = "Please enter a city name.";
    cityInput.focus();
    return;
  }

  searchMessage.textContent = "";
  
  weather = {
    ...weather,
    current: { ...weather.current, city, country: "" },
  };
  render();
  searchForm.reset();
});


render();