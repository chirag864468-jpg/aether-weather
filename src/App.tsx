import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Download,
  Eye,
  Gauge,
  LocateFixed,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
  Search,
  Sunrise,
  Sunset,
  Sun,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import {
  aqiLabel,
  getAirQuality,
  getWeather,
  searchPlaces,
  weatherDescription,
  weatherKind,
  type AirQualityPayload,
  type Place,
  type WeatherPayload,
} from './lib/weather';

const DEFAULT_LOCATION: Place = {
  id: 1,
  name: 'Bhopal',
  admin1: 'Madhya Pradesh',
  country: 'India',
  latitude: 23.2599,
  longitude: 77.4126,
  timezone: 'Asia/Kolkata',
};

type Unit = 'C' | 'F';

function temperature(value: number, unit: Unit): number {
  return unit === 'C' ? Math.round(value) : Math.round((value * 9) / 5 + 32);
}

function WeatherIcon({ code, isDay = true, size = 30 }: { code: number; isDay?: boolean; size?: number }) {
  const kind = weatherKind(code);
  const common = { size, strokeWidth: 1.7, 'aria-hidden': true as const };
  if (kind === 'clear') return isDay ? <Sun {...common} /> : <Moon {...common} />;
  if (kind === 'cloudy') return isDay ? <CloudSun {...common} /> : <Cloud {...common} />;
  if (kind === 'fog') return <CloudFog {...common} />;
  if (kind === 'rain') return [51, 53, 55, 56, 57].includes(code) ? <CloudDrizzle {...common} /> : <CloudRain {...common} />;
  if (kind === 'snow') return <CloudSnow {...common} />;
  if (kind === 'storm') return <CloudLightning {...common} />;
  return <Cloud {...common} />;
}

function compassDirection(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round(degrees / 45) % 8];
}

function formatClock(value: string): string {
  if (!value) return '—';
  const time = value.split('T')[1] ?? value;
  const [hourText = '0', minute = '00'] = time.split(':');
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return time;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12}:${minute} ${suffix}`;
}

function formatDay(value: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat('en', { weekday: 'short' }).format(date);
}

function StatCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <motion.div className="stat-card glass-card" whileHover={{ y: -3 }} transition={{ duration: 0.18 }}>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </motion.div>
  );
}
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<void>;
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}
function App() {
  const [place, setPlace] = useState<Place>(DEFAULT_LOCATION);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [air, setAir] = useState<AirQualityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [unit, setUnit] = useState<Unit>('C');
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [installPrompt, setInstallPrompt] =
  useState<BeforeInstallPromptEvent | null>(null);

const [isInstalled, setIsInstalled] = useState(false);

useEffect(() => {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  setIsInstalled(isStandalone);

  const handleBeforeInstall = (event: Event) => {
    event.preventDefault();
    setInstallPrompt(event as BeforeInstallPromptEvent);
  };

  const handleInstalled = () => {
    setIsInstalled(true);
    setInstallPrompt(null);
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstall);
  window.addEventListener('appinstalled', handleInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    window.removeEventListener('appinstalled', handleInstalled);
  };
}, []);

const handleInstall = async () => {
  if (!installPrompt) {
    alert('To install AETHER, open your browser menu and select Install app or Add to Home Screen.');
    return;
  }

  await installPrompt.prompt();
  await installPrompt.userChoice;
  setInstallPrompt(null);
};
  const refreshWeather = useCallback(async (target: Place) => {
    setLoading(true);
    setRefreshing(true);
    setError('');
    try {
      const [weatherResult, airResult] = await Promise.all([
        getWeather(target.latitude, target.longitude),
        getAirQuality(target.latitude, target.longitude),
      ]);
      setWeather(weatherResult);
      setAir(airResult);
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Weather could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshWeather(DEFAULT_LOCATION);
  }, [refreshWeather]);

  useEffect(() => {
    if (search.trim().length < 2) {
      setSuggestions([]);
      setSearchBusy(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchBusy(true);
      try {
        setSuggestions(await searchPlaces(search));
      } catch {
        setSuggestions([]);
      } finally {
        setSearchBusy(false);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [search]);

  const choosePlace = (nextPlace: Place) => {
    setPlace(nextPlace);
    setSearch('');
    setSuggestions([]);
    setSearchOpen(false);
    setGeoMessage('');
    void refreshWeather(nextPlace);
  };

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) return;
    setSearchBusy(true);
    try {
      const results = await searchPlaces(query);
      if (results[0]) choosePlace(results[0]);
      else setGeoMessage('No matching city found. Try another spelling.');
    } catch {
      setGeoMessage('City search is temporarily unavailable. Please try again.');
    } finally {
      setSearchBusy(false);
    }
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage('Location is not supported by this browser.');
      return;
    }
    setGeoBusy(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextPlace: Place = {
          id: Date.now(),
          name: 'My location',
          admin1: 'Current position',
          country: '',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setGeoBusy(false);
        choosePlace(nextPlace);
      },
      (geoError) => {
        setGeoBusy(false);
        const message = geoError.code === geoError.PERMISSION_DENIED
          ? 'Location permission was denied. You can search for a city instead.'
          : 'Could not get your location. Please try city search.';
        setGeoMessage(message);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;
  const timezone = weather?.timezone || place.timezone || 'Asia/Kolkata';
  const condition = current ? weatherDescription(current.weather_code) : 'Weather, in focus';
  const kind = current ? weatherKind(current.weather_code) : 'clear';
  const isDay = current ? current.is_day === 1 : true;
  const highToday = daily?.temperature_2m_max[0] ?? current?.temperature_2m ?? 0;
  const lowToday = daily?.temperature_2m_min[0] ?? current?.temperature_2m ?? 0;
  const aqi = air?.current?.us_aqi ?? air?.current?.european_aqi;
  const airStatus = aqiLabel(aqi);

  const hourlyItems = useMemo(() => {
    if (!hourly || !current) return [];
    const index = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
    return hourly.time.slice(index, index + 12).map((time, offset) => ({
      time,
      temperature: hourly.temperature_2m[index + offset] ?? current.temperature_2m,
      code: hourly.weather_code[index + offset] ?? current.weather_code,
      rain: hourly.precipitation_probability[index + offset] ?? 0,
      wind: hourly.wind_speed_10m[index + offset] ?? 0,
    }));
  }, [hourly, current]);

  const chartPoints = useMemo(() => {
    const values = hourlyItems.slice(0, 8).map((item) => item.temperature);
    if (values.length < 2) return '';
    const min = Math.min(...values) - 2;
    const max = Math.max(...values) + 2;
    const range = Math.max(1, max - min);
    return values.map((value, index) => {
      const x = 18 + (index * 644) / (values.length - 1);
      const y = 126 - ((value - min) / range) * 88;
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  }, [hourlyItems]);

  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: timezone,
  }).format(new Date());

  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${place.longitude - 0.09}%2C${place.latitude - 0.06}%2C${place.longitude + 0.09}%2C${place.latitude + 0.06}&layer=mapnik&marker=${place.latitude}%2C${place.longitude}`;

  return (
    <div className={`app-shell weather-${kind} ${isDay ? 'is-day' : 'is-night'}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="rain-lines" aria-hidden="true" />

      <header className="topbar page-width">
        <a className="brand" href="#top" aria-label="AETHER home">
          <span className="brand-mark"><Sun size={18} strokeWidth={1.8} /></span>
          <span className="brand-name">AETHER<span>.</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> LIVE WEATHER <span className="topbar-divider">/</span> {dateLabel}</div>
        <div className="topbar-actions">
          {!isInstalled && (
  <button
    className="install-button"
    onClick={handleInstall}
    title="Install AETHER"
  >
    <Download size={16} />
    <span>Install AETHER</span>
  </button>
)}
          <button className="unit-switch" onClick={() => setUnit((value) => value === 'C' ? 'F' : 'C')} aria-label="Switch temperature units">
            <span className={unit === 'C' ? 'active' : ''}>°C</span><span className="unit-separator">/</span><span className={unit === 'F' ? 'active' : ''}>°F</span>
          </button>
          <button className="icon-button" onClick={() => void refreshWeather(place)} disabled={refreshing} aria-label="Refresh weather" title="Refresh weather">
            <RefreshCw size={17} className={refreshing ? 'spin' : ''} />
          </button>
        </div>
      </header>

      <main id="top" className="page-width main-content">
        <section className="intro-row">
          <div>
            <p className="eyebrow">YOUR WORLD, RIGHT NOW</p>
            <h1>Weather, <span>in focus.</span></h1>
            <p className="intro-copy">A little more clarity for whatever today brings.</p>
          </div>
          <div className="search-tools">
            <form className="search-box" onSubmit={handleSearch}>
              <Search size={18} />
              <input
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => { setSearch(event.target.value); setSearchOpen(true); setGeoMessage(''); }}
                onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); }}
                placeholder="Search city or postcode..."
                aria-label="Search for a city"
              />
              {searchBusy && <span className="search-loader" />}
              {search && <button type="button" className="clear-search" onClick={() => { setSearch(''); setSuggestions([]); }} aria-label="Clear search"><X size={15} /></button>}
              <AnimatePresence>
                {searchOpen && suggestions.length > 0 && (
                  <motion.div className="suggestions glass-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
                    {suggestions.map((suggestion) => (
                      <button type="button" className="suggestion" key={`${suggestion.id}-${suggestion.latitude}`} onClick={() => choosePlace(suggestion)}>
                        <MapPin size={16} />
                        <span><strong>{suggestion.name}</strong><small>{[suggestion.admin1, suggestion.country].filter(Boolean).join(', ')}</small></span>
                        <ArrowUpRight size={15} className="suggestion-arrow" />
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
            <button className="location-button" onClick={useCurrentLocation} disabled={geoBusy}>
              <LocateFixed size={16} className={geoBusy ? 'spin' : ''} /> <span>{geoBusy ? 'Locating' : 'My location'}</span>
            </button>
            {geoMessage && <p className="helper-message">{geoMessage}</p>}
          </div>
        </section>

        {error && (
          <motion.div className="error-banner" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <span>{error}</span><button onClick={() => void refreshWeather(place)}>Try again</button>
          </motion.div>
        )}

        {loading && !weather ? (
          <div className="loading-panel glass-card"><div className="loader-orbit" /><p>Gathering the latest sky report...</p></div>
        ) : weather && current && daily ? (
          <AnimatePresence mode="wait">
            <motion.div key={`${place.latitude}-${place.longitude}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }}>
              <section className={`hero-weather glass-card hero-${kind}`}>
                <div className="hero-glow" />
                <div className="hero-content">
                  <div className="hero-location-line"><MapPin size={15} /><span>{place.name}{place.admin1 ? `, ${place.admin1}` : ''}{place.country ? `, ${place.country}` : ''}</span><span className="location-pill"><span className="live-dot" /> LIVE REPORT</span></div>
                  <div className="hero-main">
                    <div>
                      <p className="hero-condition">{condition}</p>
                      <div className="hero-temperature">{temperature(current.temperature_2m, unit)}<span>°{unit}</span></div>
                      <p className="hero-feels">Feels like {temperature(current.apparent_temperature, unit)}° · {current.is_day ? 'Daytime' : 'Nighttime'}</p>
                    </div>
                    <div className="hero-illustration"><div className="icon-orbit orbit-a" /><div className="icon-orbit orbit-b" /><WeatherIcon code={current.weather_code} isDay={isDay} size={112} /></div>
                  </div>
                  <div className="hero-bottom">
                    <div className="high-low"><span><ArrowUpRight size={15} /> H:{temperature(highToday, unit)}°</span><span><ArrowDownRight size={15} /> L:{temperature(lowToday, unit)}°</span></div>
                    <span className="hero-updated">UPDATED {updatedAt ? updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'JUST NOW'}</span>
                  </div>
                </div>
                <div className="hero-side-note"><span>01</span><span>ATMOSPHERIC<br />CONDITIONS</span></div>
              </section>

              <section className="stats-grid" aria-label="Current weather details">
                <StatCard icon={<Thermometer size={18} />} label="FEELS LIKE" value={`${temperature(current.apparent_temperature, unit)}°${unit}`} detail="Perceived temperature" />
                <StatCard icon={<Droplets size={18} />} label="HUMIDITY" value={`${current.relative_humidity_2m}%`} detail="Relative humidity" />
                <StatCard icon={<Wind size={18} />} label="WIND" value={`${Math.round(current.wind_speed_10m)} km/h`} detail={`${compassDirection(current.wind_direction_10m)} · Gusts ${Math.round(current.wind_gusts_10m)} km/h`} />
                <StatCard icon={<Eye size={18} />} label="VISIBILITY" value={`${(current.visibility / 1000).toFixed(1)} km`} detail="Atmospheric clarity" />
              </section>

              <section className="content-grid">
                <div className="panel glass-card hourly-panel">
                  <div className="section-heading"><div><p className="eyebrow">THE NEXT 12 HOURS</p><h2>Hourly forecast</h2></div><span className="heading-chip"><Clock3 size={14} /> LOCAL TIME</span></div>
                  <div className="hourly-list">
                    {hourlyItems.slice(0, 8).map((item, index) => (
                      <div className={`hour-item ${index === 0 ? 'hour-now' : ''}`} key={item.time}>
                        <span className="hour-time">{index === 0 ? 'Now' : formatClock(item.time).replace(':00 ', ' ')}</span>
                        <span className="hour-icon"><WeatherIcon code={item.code} size={23} /></span>
                        <strong>{temperature(item.temperature, unit)}°</strong>
                        <span className="hour-rain"><Droplets size={11} /> {Math.round(item.rain)}%</span>
                      </div>
                    ))}
                  </div>
                  <div className="chart-wrap">
                    <div className="chart-labels"><span>TEMPERATURE TREND</span><span>NEXT 8 HOURS</span></div>
                    <svg className="temperature-chart" viewBox="0 0 680 150" role="img" aria-label="Temperature trend over the next eight hours" preserveAspectRatio="none">
                      <defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#83b9ff" stopOpacity=".25" /><stop offset="100%" stopColor="#83b9ff" stopOpacity="0" /></linearGradient></defs>
                      {[35, 78, 121].map((y) => <line key={y} x1="0" y1={y} x2="680" y2={y} className="chart-gridline" />)}
                      {chartPoints && <><path d={`${chartPoints} L 662 145 L 18 145 Z`} fill="url(#chartFill)" /><path d={chartPoints} className="chart-line" /></>}
                    </svg>
                  </div>
                </div>

                <div className="panel glass-card forecast-panel">
                  <div className="section-heading"><div><p className="eyebrow">PLAN AHEAD</p><h2>7-day forecast</h2></div><CalendarDays size={19} className="heading-icon" /></div>
                  <div className="forecast-list">
                    {daily.time.map((day, index) => (
                      <div className={`forecast-row ${index === 0 ? 'forecast-today' : ''}`} key={day}>
                        <span className="forecast-day">{formatDay(day, index)}</span>
                        <span className="forecast-icon"><WeatherIcon code={daily.weather_code[index] ?? 3} size={21} /></span>
                        <span className="forecast-rain"><Droplets size={11} /> {Math.round(daily.precipitation_probability_max[index] ?? 0)}%</span>
                        <div className="temp-range"><span>{temperature(daily.temperature_2m_min[index] ?? 0, unit)}°</span><div className="range-track"><div className="range-fill" style={{ left: `${Math.max(0, (daily.temperature_2m_min[index] - Math.min(...daily.temperature_2m_min)) / Math.max(1, Math.max(...daily.temperature_2m_max) - Math.min(...daily.temperature_2m_min)) * 100)}%`, width: `${Math.max(12, ((daily.temperature_2m_max[index] - daily.temperature_2m_min[index]) / Math.max(1, Math.max(...daily.temperature_2m_max) - Math.min(...daily.temperature_2m_min))) * 100)}%` }} /></div><span>{temperature(daily.temperature_2m_max[index] ?? 0, unit)}°</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="details-grid">
                <div className="panel glass-card sun-panel">
                  <div className="section-heading"><div><p className="eyebrow">DAYLIGHT</p><h2>Sunrise & sunset</h2></div><Sun size={19} className="heading-icon sun-heading" /></div>
                  <div className="sun-visual"><div className="sun-arc"><div className="sun-arc-line" /><div className="sun-ball" /></div><div className="sun-times"><div><Sunrise size={18} /><strong>{formatClock(daily.sunrise[0] ?? '')}</strong><span>Sunrise</span></div><div><Sunset size={18} /><strong>{formatClock(daily.sunset[0] ?? '')}</strong><span>Sunset</span></div></div></div>
                  <div className="sun-foot"><span>UV INDEX</span><strong>{(daily.uv_index_max[0] ?? 0).toFixed(1)} <small>/ 11</small></strong><div className="uv-track"><span style={{ width: `${Math.min(100, ((daily.uv_index_max[0] ?? 0) / 11) * 100)}%` }} /></div></div>
                </div>

                <div className="panel glass-card air-panel">
                  <div className="section-heading"><div><p className="eyebrow">BREATHE EASY</p><h2>Air quality</h2></div><Activity size={19} className="heading-icon" /></div>
                  <div className="aqi-main"><div className={`aqi-number tone-${airStatus.tone}`}>{aqi !== undefined ? Math.round(aqi) : '—'}</div><div><span className={`aqi-status tone-${airStatus.tone}`}>{airStatus.label}</span><p>{airStatus.note}</p></div></div>
                  <div className="aqi-meter"><span className="meter-dot" style={{ left: `${aqi !== undefined ? Math.max(2, Math.min(98, (aqi / 300) * 100)) : 2}%` }} /></div>
                  <div className="aqi-scale"><span>GOOD</span><span>MODERATE</span><span>POOR</span><span>SEVERE</span></div>
                  <div className="pollutant-row"><div><span>PM2.5</span><strong>{air?.current?.pm2_5 !== undefined ? `${air.current.pm2_5.toFixed(1)} µg/m³` : '—'}</strong></div><div><span>PM10</span><strong>{air?.current?.pm10 !== undefined ? `${air.current.pm10.toFixed(1)} µg/m³` : '—'}</strong></div></div>
                </div>

                <div className="panel glass-card extra-panel">
                  <div className="section-heading"><div><p className="eyebrow">ATMOSPHERE</p><h2>More conditions</h2></div><Gauge size={19} className="heading-icon" /></div>
                  <div className="extra-stats">
                    <div><span><Gauge size={15} /> Pressure</span><strong>{Math.round(current.pressure_msl)} <small>hPa</small></strong></div>
                    <div><span><Cloud size={15} /> Cloud cover</span><strong>{Math.round(current.cloud_cover)}<small>%</small></strong></div>
                    <div><span><Navigation size={15} /> Wind direction</span><strong>{compassDirection(current.wind_direction_10m)} <small>{Math.round(current.wind_direction_10m)}°</small></strong></div>
                    <div><span><Thermometer size={15} /> Precipitation</span><strong>{current.precipitation.toFixed(1)} <small>mm</small></strong></div>
                  </div>
                </div>
              </section>

              <section className="panel glass-card map-panel">
                <div className="map-heading"><div><p className="eyebrow">YOUR SURROUNDINGS</p><h2>Weather location</h2><p className="map-subtitle">A map view centered on {place.name}.</p></div><span className="map-coordinates">{place.latitude.toFixed(3)}° · {place.longitude.toFixed(3)}°</span></div>
                <div className="map-frame"><iframe title={`Map centered on ${place.name}`} src={mapUrl} loading="lazy" referrerPolicy="no-referrer" /><div className="map-overlay-label"><MapPin size={14} /> {place.name}</div></div>
                <div className="map-attribution">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></div>
              </section>
            </motion.div>
          </AnimatePresence>
        ) : null}

        <footer className="footer">
          <a className="brand footer-brand" href="#top"><span className="brand-mark"><Sun size={15} /></span><span className="brand-name">AETHER<span>.</span></span></a>
          <p>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Built for a clearer day.</p>
          <span className="footer-note">DESIGNED FOR THE EVERYDAY EXPLORER</span>
        </footer>
        <p className="disclaimer">Forecasts are estimates and may change. For safety-critical weather decisions, follow official local alerts.</p>
      </main>
    </div>
  );
}

export default App;
