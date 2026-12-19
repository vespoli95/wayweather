import { route, type Stop } from "./planner.ts";

const fields = [
  "temperature_2m",
  "precipitation_probability",
  "precipitation",
  "weather_code",
  "wind_speed_10m",
  "is_day",
] as const;
type Hourly = { time: number[] } & Record<
  (typeof fields)[number],
  (number | null)[]
>;
export type Forecast = { hourly: Hourly }[];
const query = new URLSearchParams({
  latitude: route.map((r) => r[2]).join(","),
  longitude: route.map((r) => r[3]).join(","),
  hourly: fields.join(","),
  forecast_days: "16",
  timeformat: "unixtime",
});
const key = "wayweather:" + query;
function valid(data: unknown): data is Forecast {
  return (
    Array.isArray(data) &&
    data.length === route.length &&
    data.every(
      ({ hourly: h }) =>
        Array.isArray(h?.time) &&
        h.time.length > 0 &&
        h.time.every(Number.isFinite) &&
        fields.every(
          (field) =>
            Array.isArray(h[field]) &&
            h[field].length === h.time.length &&
            h[field].every((v: unknown) => v === null || Number.isFinite(v)),
        ),
    )
  );
}
export async function forecast(): Promise<Forecast | null> {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? "null");
    const age = Date.now() - cached?.saved;
    if (age >= 0 && age < 900000 && valid(cached.data)) return cached.data;
  } catch {
    /* Storage can be unavailable or corrupt. */
  }
  try {
    const res = await fetch("https://api.open-meteo.com/v1/forecast?" + query, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!valid(data)) return null;
    try {
      localStorage.setItem(key, JSON.stringify({ saved: Date.now(), data }));
    } catch {
      /* Keep the fresh forecast even when storage is full. */
    }
    return data;
  } catch {
    return null;
  }
}
export function conditions({ id, time }: Stop, data: Forecast | null) {
  const h = data?.[id].hourly;
  const i = h?.time.indexOf(Math.round(time / 3600000) * 3600) ?? -1;
  // Open-Meteo labels an accumulated hour by its end, e.g. 10:15 uses 11:00.
  const end = (Math.floor(time / 3600000) + 1) * 3600;
  const period = h?.time.indexOf(end) ?? -1;
  return {
    temp: h?.temperature_2m[i],
    chance: h?.precipitation_probability[period],
    amount: h?.precipitation[period],
    wind: h?.wind_speed_10m[i],
    code: h?.weather_code[period],
    day: h?.is_day[i],
  };
}

export function temperature(
  temp: number | null | undefined,
  fahrenheit: boolean,
) {
  return temp == null
    ? "—"
    : Math.round(fahrenheit ? temp * 1.8 + 32 : temp) + "°";
}
export function precipitation({
  chance,
  amount,
}: ReturnType<typeof conditions>) {
  return {
    probability: chance == null ? "—" : chance + "%",
    total: amount == null ? "—" : amount + " mm",
  };
}
