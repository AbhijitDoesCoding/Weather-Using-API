const API_KEY = "3a00041031e61af5b7fc763ecd9b14b4";
let currentUnit = "metric";
let recentSearches = [];

const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const errorMessage = document.getElementById("error-message");
const loading = document.getElementById("loading");
const weatherDisplay = document.getElementById("weather-display");
const unitBtns = document.querySelectorAll(".unit-btn");

// Initialize
loadRecentSearches();

// Unit toggle
unitBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    unitBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentUnit = btn.dataset.unit;

    // Refresh if weather is displayed
    const cityName = document.getElementById("city-name").textContent;
    if (cityName) {
      getWeather(cityName);
    }
  });
});

// Search button
searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city) {
    getWeather(city);
  } else {
    showError("Please enter a city name");
  }
});

// Enter key
cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    searchBtn.click();
  }
});

// Location button
locationBtn.addEventListener("click", () => {
  if (navigator.geolocation) {
    locationBtn.disabled = true;
    locationBtn.textContent = "📍 Getting location...";

    navigator.geolocation.getCurrentPosition(
      (position) => {
        getWeatherByCoords(position.coords.latitude, position.coords.longitude);
        locationBtn.disabled = false;
        locationBtn.textContent = "📍 Use My Location";
      },
      (error) => {
        showError("Unable to get your location. Please enter a city manually.");
        locationBtn.disabled = false;
        locationBtn.textContent = "📍 Use My Location";
      }
    );
  } else {
    showError("Geolocation is not supported by your browser");
  }
});

async function getWeather(city) {
  showLoading();

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      city
    )}&appid=${API_KEY}&units=${currentUnit}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        "City not found. Please check the spelling and try again."
      );
    }

    const data = await response.json();

    // Get forecast
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
      city
    )}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastResponse = await fetch(forecastUrl);
    const forecastData = await forecastResponse.json();

    displayWeather(data, forecastData);
    addToRecentSearches(city);
  } catch (error) {
    showError(error.message);
  }
}

async function getWeatherByCoords(lat, lon) {
  showLoading();

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to fetch weather data");
    }

    const data = await response.json();

    // Get forecast
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastResponse = await fetch(forecastUrl);
    const forecastData = await forecastResponse.json();

    displayWeather(data, forecastData);
    addToRecentSearches(data.name);
  } catch (error) {
    showError(error.message);
  }
}

function displayWeather(data, forecastData) {
  const { name, sys, main, weather, wind, visibility } = data;

  document.getElementById("city-name").textContent = name;
  document.getElementById("country").textContent = `${
    sys.country
  } • ${new Date().toLocaleDateString()}`;
  document.getElementById("weather-icon").textContent = getWeatherEmoji(
    weather[0].main
  );
  document.getElementById("temperature").textContent = `${Math.round(
    main.temp
  )}°${currentUnit === "metric" ? "C" : "F"}`;
  document.getElementById("description").textContent = weather[0].description;
  document.getElementById("feels-like").textContent = `Feels like ${Math.round(
    main.feels_like
  )}°${currentUnit === "metric" ? "C" : "F"}`;

  document.getElementById("humidity").textContent = `${main.humidity}%`;
  document.getElementById("wind-speed").textContent = `${Math.round(
    wind.speed
  )} ${currentUnit === "metric" ? "m/s" : "mph"}`;
  document.getElementById("pressure").textContent = `${main.pressure} hPa`;
  document.getElementById("visibility").textContent = `${(
    visibility / 1000
  ).toFixed(1)} km`;

  // Display forecast
  displayForecast(forecastData);

  hideLoading();
  errorMessage.classList.add("hidden");
  weatherDisplay.classList.remove("hidden");
  cityInput.value = "";
}

function displayForecast(forecastData) {
  const forecastItems = document.getElementById("forecast-items");
  forecastItems.innerHTML = "";

  // Show next 8 forecasts (24 hours, 3-hour intervals)
  const items = forecastData.list.slice(0, 8);

  items.forEach((item) => {
    const time = new Date(item.dt * 1000);
    const div = document.createElement("div");
    div.className = "forecast-item";
    div.innerHTML = `
                    <div class="forecast-time">${time.toLocaleTimeString(
                      "en-US",
                      { hour: "numeric", hour12: true }
                    )}</div>
                    <div class="forecast-icon">${getWeatherEmoji(
                      item.weather[0].main
                    )}</div>
                    <div class="forecast-temp">${Math.round(
                      item.main.temp
                    )}°</div>
                `;
    forecastItems.appendChild(div);
  });
}

function getWeatherEmoji(condition) {
  const emojis = {
    Clear: "☀️",
    Clouds: "☁️",
    Rain: "🌧️",
    Drizzle: "🌦️",
    Thunderstorm: "⛈️",
    Snow: "❄️",
    Mist: "🌫️",
    Fog: "🌫️",
    Haze: "🌫️",
  };
  return emojis[condition] || "🌤️";
}

function addToRecentSearches(city) {
  if (!recentSearches.includes(city)) {
    recentSearches.unshift(city);
    if (recentSearches.length > 5) {
      recentSearches.pop();
    }
    saveRecentSearches();
    displayRecentSearches();
  }
}

function displayRecentSearches() {
  const container = document.getElementById("recent-searches");
  const itemsContainer = document.getElementById("recent-items");

  if (recentSearches.length > 0) {
    itemsContainer.innerHTML = "";
    recentSearches.forEach((city) => {
      const span = document.createElement("span");
      span.className = "recent-item";
      span.textContent = city;
      span.addEventListener("click", () => getWeather(city));
      itemsContainer.appendChild(span);
    });
    container.classList.remove("hidden");
  }
}

function saveRecentSearches() {
  window.recentSearchesData = recentSearches;
}

function loadRecentSearches() {
  if (window.recentSearchesData) {
    recentSearches = window.recentSearchesData;
    displayRecentSearches();
  }
}

function showLoading() {
  loading.classList.remove("hidden");
  weatherDisplay.classList.add("hidden");
  errorMessage.classList.add("hidden");
}

function hideLoading() {
  loading.classList.add("hidden");
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove("hidden");
  weatherDisplay.classList.add("hidden");
  hideLoading();
}
