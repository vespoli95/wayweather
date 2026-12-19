import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { defaultTrip, plan, route, zone, type Stop } from "./planner";
import { conditions, forecast, type Forecast } from "./weather";
import { Condition, describe, drop, wind } from "./icons";
import { RouteMap } from "./RouteMap";
import "./style.css";

const shortZone = (id: number) =>
  zone(id) === "America/Toronto" ? "ET" : "AT";
function local(s: Stop, opts: Intl.DateTimeFormatOptions) {
  return new Date(s.time).toLocaleString("en-US", {
    timeZone: zone(s.id),
    ...opts,
  });
}
const date = (s: Stop) =>
  local(s, { weekday: "short", month: "short", day: "numeric" });
function App() {
  const [trip, setTrip] = useState(defaultTrip);
  const [stops, setStops] = useState(() => plan(trip));
  const [data, setData] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fahrenheit, setFahrenheit] = useState(false);
  const [focusId, setFocus] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  function locate(id: number) {
    const focus = focusId === id ? null : id;
    setFocus(focus);
    setZoom(focus === null ? 1 : 1.6);
  }
  useEffect(() => {
    let active = true;
    forecast().then((result) => {
      if (active) {
        setData(result);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [stops]);
  function submit() {
    try {
      setStops(plan(trip));
      setData(null);
      setLoading(true);
      setFocus(null);
      setZoom(1);
      setError("");
    } catch {
      setError(
        trip.origin === trip.dest
          ? "Choose two different stops."
          : "Choose valid local times with arrival after departure and within 48 hours. Avoid the daylight saving transition hour.",
      );
    }
  }
  const first = stops[0],
    last = stops[stops.length - 1],
    minutes = (last.time - first.time) / 60000;
  const notice = loading
    ? "Checking hourly forecasts…"
    : !data
      ? "Weather service unavailable. Showing stop times only. Retry with Get forecast."
      : stops.some((s) => conditions(s, data).temp == null)
        ? "Some forecasts are unavailable. Choose dates within the next 15 days."
        : "";
  return (
    <>
      <header>
        <nav className="wrap">
          <div className="brand">
            <svg width="45" height="43" viewBox="0 0 48 44">
              <circle cx="32" cy="13" r="11" fill="#ffb82e" />
              <path
                fill="#1969e5"
                d="M10 37a10 10 0 0 1-1-20A13 13 0 0 1 34 18a10 10 0 1 1 3 19Z"
              />
              <path
                fill="white"
                d="M11 38C11 29 32 29 23 21C37 28 19 32 25 38"
              />
            </svg>
            Wayweather
          </div>
          <div className="units">
            {["C", "F"].map((unit) => (
              <button
                key={unit}
                id={unit.toLowerCase()}
                aria-pressed={fahrenheit === (unit === "F")}
                className={fahrenheit === (unit === "F") ? "on" : ""}
                onClick={() => setFahrenheit(unit === "F")}
              >
                °{unit}
              </button>
            ))}
          </div>
        </nav>
      </header>
      <div className="hero">
        <div className="wrap">
          <h1>Weather along your route</h1>
          <p>See the forecast at each stop, timed to your trip.</p>
        </div>
      </div>
      <main className="wrap">
        <form
          id="planner"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {(["origin", "dest"] as const).map((key) => (
            <label key={key}>
              {key === "origin" ? "From" : "To"}
              <select
                id={key}
                value={trip[key]}
                onChange={(e) =>
                  setTrip({ ...trip, [key]: Number(e.target.value) })
                }
              >
                {route.map(([name, p], i) => (
                  <option key={name} value={i}>
                    {name}, {p}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {(["depart", "arrive"] as const).map((key) => (
            <label key={key}>
              {key === "depart" ? "Departure" : "Arrival"}{" "}
              <span>
                ({shortZone(key === "depart" ? trip.origin : trip.dest)})
              </span>
              <input
                type="datetime-local"
                id={key}
                required
                value={trip[key]}
                onChange={(e) => setTrip({ ...trip, [key]: e.target.value })}
              />
            </label>
          ))}
          <button className="primary" id="submit" disabled={loading}>
            Get forecast{" "}
            <svg
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M1 9h15m-7-7 7 7-7 7" />
            </svg>
          </button>
        </form>
        <div id="notice" role="status">
          {error || notice}
        </div>
        <div className="grid">
          <section className="panel">
            <div className="flex heading">
              <h2>Route forecast</h2>
              <span id="date" className="badge">
                {date(first)}
              </span>
            </div>
            <div id="rows" aria-live="polite">
              {stops.map((s) => {
                const [name, p] = route[s.id],
                  weather = conditions(s, data);
                const temp =
                  weather.temp == null
                    ? "—"
                    : Math.round(
                        fahrenheit ? weather.temp * 1.8 + 32 : weather.temp,
                      ) + "°";
                return (
                  <div
                    key={s.id}
                    className={"row " + (s.id === focusId ? "active" : "")}
                    tabIndex={0}
                    role="button"
                    aria-pressed={s.id === focusId}
                    onClick={() => locate(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        locate(s.id);
                      }
                    }}
                  >
                    <div className="dot" />
                    <div>
                      <b>
                        {name}, {p}
                      </b>
                      <small>
                        {date(s) !== date(first) ? date(s) + " · " : ""}
                        {local(s, { hour: "numeric", minute: "2-digit" })}{" "}
                        {shortZone(s.id)}
                      </small>
                    </div>
                    <div>
                      <div className="condition">
                        <Condition {...weather} />
                        {temp}
                      </div>
                      <small>{describe(weather)}</small>
                    </div>
                    <span className="metric" title="Precipitation probability">
                      {drop}
                      {weather.rain ?? "—"}%
                    </span>
                    <span className="metric" title="Wind speed">
                      {wind}
                      {weather.wind == null
                        ? "—"
                        : Math.round(weather.wind)}{" "}
                      km/h
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
          <aside className="panel">
            <div className="flex heading">
              <h2>Trip overview</h2>
              <span id="duration" className="badge">
                {Math.floor(minutes / 60)} hr {minutes % 60} min
              </span>
            </div>
            <div className="map">
              <RouteMap {...{ stops, focusId, zoom, locate }} />
              <div className="zoom">
                <button
                  aria-label="Zoom in"
                  id="plus"
                  onClick={() => setZoom(Math.min(3, zoom + 0.5))}
                >
                  +
                </button>
                <button
                  aria-label="Zoom out"
                  id="minus"
                  onClick={() => setZoom(Math.max(1, zoom - 0.5))}
                >
                  −
                </button>
              </div>
            </div>
            <div className="summary">
              <b id="summary">
                {route[first.id][0]} → {route[last.id][0]} · {stops.length}{" "}
                stops
              </b>
              <div className="sub">
                Stop times are estimated from your schedule using typical
                driving times. All times are local. Forecasts use the nearest
                hour.
              </div>
            </div>
          </aside>
        </div>
        <footer>
          Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · Map data
          by Natural Earth · Precipitation probability and wind speed shown for
          each stop.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
