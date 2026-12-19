import { Temporal } from "@js-temporal/polyfill";

// City, province, latitude, longitude and cumulative driving minutes.
export const route = [
  ["Montréal", "QC", 45.5, -73.57, 0],
  ["Drummondville", "QC", 45.88, -72.49, 75],
  ["Québec City", "QC", 46.81, -71.21, 180],
  ["Rivière-du-Loup", "QC", 47.83, -69.54, 310],
  ["Edmundston", "NB", 47.36, -68.33, 385],
  ["Woodstock", "NB", 46.15, -67.57, 505],
  ["Fredericton", "NB", 45.96, -66.64, 565],
  ["Moncton", "NB", 46.09, -64.78, 675],
  ["Stratford", "PE", 46.22, -63.09, 795],
] as const;

export const zone = (id: number) =>
  route[id][1] === "QC" ? "America/Toronto" : "America/Moncton";
export function defaultTrip() {
  const tomorrow = Temporal.Now.plainDateISO(zone(0)).add({ days: 1 });
  return {
    origin: 0,
    dest: route.length - 1,
    depart: tomorrow.toString() + "T06:00",
    arrive: tomorrow.toString() + "T20:15",
  };
}

function parse(id: number, value: string) {
  return Temporal.PlainDateTime.from(value).toZonedDateTime(zone(id), {
    disambiguation: "reject",
  }).epochMilliseconds;
}
export function plan({
  origin,
  dest,
  depart,
  arrive,
}: ReturnType<typeof defaultTrip>) {
  if (origin === dest) throw new Error("Choose two different stops.");
  const start = parse(origin, depart);
  const elapsed = parse(dest, arrive) - start;
  if (elapsed <= 0 || elapsed > 48 * 3600000) throw new RangeError();
  const distance = route[dest][4] - route[origin][4];
  return Array.from({ length: Math.abs(dest - origin) + 1 }, (_, k) => {
    const id = origin + k * Math.sign(distance);
    const fraction = (route[id][4] - route[origin][4]) / distance;
    return {
      id,
      time: start + Math.round((elapsed * fraction) / 60000) * 60000,
    };
  });
}
export type Stop = ReturnType<typeof plan>[number];

export function editDate(
  trip: ReturnType<typeof defaultTrip>,
  key: "depart" | "arrive",
  date: string,
  sameDay: boolean,
) {
  const other = key === "depart" ? "arrive" : "depart";
  return {
    ...trip,
    [key]: date + "T" + trip[key].split("T")[1],
    [other]: sameDay ? date + "T" + trip[other].split("T")[1] : trip[other],
  };
}
