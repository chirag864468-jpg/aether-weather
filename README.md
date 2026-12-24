# AETHER — Weather App

A premium dark, responsive weather dashboard built with React, TypeScript, Vite, Framer Motion and Lucide icons.

## Included features

- Current conditions and feels-like temperature
- City search with geocoding suggestions
- Browser geolocation (permission-based)
- 12-hour weather strip and temperature trend
- 7-day forecast with temperature ranges and rain probability
- Humidity, wind, visibility, pressure, cloud cover and precipitation
- Sunrise, sunset and daily maximum UV index
- Air-quality summary and PM2.5 / PM10 readings when available
- OpenStreetMap location panel
- Celsius / Fahrenheit switch
- Responsive desktop and mobile layout
- Loading, empty, network-error and retry states

## Requirements

- Node.js 18.18+ (Node.js 20 LTS or newer recommended)
- npm
- Internet connection for package installation and live weather data

## Run locally

Open this folder in VS Code, open Terminal, then run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Stop the server with `Ctrl + C`.

## Weather data

AETHER uses Open-Meteo's Forecast, Geocoding and Air Quality APIs. No API key is configured or required for ordinary non-commercial usage under Open-Meteo's free-access terms. Review the provider's current terms before using the app commercially.

- Forecast API: https://open-meteo.com/en/docs
- Air Quality API: https://open-meteo.com/en/docs/air-quality-api
- Geocoding API: https://open-meteo.com/en/docs/geocoding-api
- Provider: https://open-meteo.com/

The map panel uses OpenStreetMap's embedded map and displays the selected coordinates. It is a location map, not a precipitation/radar overlay. Weather values are model-based estimates and can change; rely on official local alerts for safety-critical decisions.
