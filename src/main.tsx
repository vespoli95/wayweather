import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { editDate, defaultTrip, plan, route, zone, type Stop } from "./planner";
import {
  temperature,
  precipitation,
  conditions,
  forecast,
  type Forecast,
} from "./weather";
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
  const [sameDay, setSameDay] = useState(true);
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
                fill="#15654e"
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
            <div className="when" key={key}>
              <label htmlFor={key}>
                {key === "depart" ? "Departure" : "Arrival"}{" "}
                <span>
                  ({shortZone(key === "depart" ? trip.origin : trip.dest)})
                </span>
              </label>
              <div className="clock">
                <input
                  type="date"
                  id={key}
                  required
                  value={trip[key].split("T")[0]}
                  onChange={(e) =>
                    setTrip(editDate(trip, key, e.target.value, sameDay))
                  }
                />
                <input
                  type="time"
                  aria-label={
                    key === "depart" ? "Departure time" : "Arrival time"
                  }
                  id={key + "Time"}
                  required
                  value={trip[key].split("T")[1]}
                  onChange={(e) =>
                    setTrip({
                      ...trip,
                      [key]: trip[key].split("T")[0] + "T" + e.target.value,
                    })
                  }
                />
              </div>
            </div>
          ))}
          <label className="linked">
            <input
              type="checkbox"
              checked={sameDay}
              onChange={(e) => {
                setSameDay(e.target.checked);
                if (e.target.checked)
                  setTrip(
                    editDate(trip, "depart", trip.depart.split("T")[0], true),
                  );
              }}
            />{" "}
            Same day
          </label>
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
            <div className="legend">
              <span>Stop · local time</span>
              <span>Weather</span>
              <span>Precip.</span>
              <span>Wind</span>
            </div>
            <div id="rows" aria-live="polite">
              {stops.map((s) => {
                const [name, p] = route[s.id],
                  weather = conditions(s, data);
                const temp = temperature(weather.temp, fahrenheit);
                const { probability, total } = precipitation(weather);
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
                      <small className="eta">
                        {date(s) !== date(first) && <span>{date(s)}</span>}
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
                    <div
                      className="precip"
                      title="Chance of more than 0.1 mm and forecast amount during this hour"
                    >
                      <span className="metric">
                        {drop}
                        {probability}
                      </span>
                      <small>{total}</small>
                    </div>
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
              <RouteMap
                {...{ stops, focusId, zoom, locate, data, fahrenheit }}
              />
            </div>
            <div className="summary">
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
              <b id="summary">
                {route[first.id][0]} → {route[last.id][0]} · {stops.length}{" "}
                stops
              </b>
              <div className="sub">
                Stop times are estimated from your schedule using typical
                driving times. Temperature and wind use the nearest hour.
              </div>
              <div className="sub">
                Precipitation shows the chance of more than 0.1 mm and the
                forecast amount for the hour of each stop, including snow as
                water. A 10:15 stop uses 10–11 AM. The percentage comes from
                multiple simulations, so there can be a chance of precipitation
                even when the amount forecast is 0 mm.
              </div>
            </div>
          </aside>
        </div>
        <footer>
          Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · Map data
          by Natural Earth
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
