import { test } from "node:test";
import assert from "node:assert/strict";
import { plan, editDate } from "../src/planner.ts";
import { conditions } from "../src/weather.ts";

const trip = {
  origin: 0,
  dest: 8,
  depart: "2026-12-12T06:00",
  arrive: "2026-12-12T20:15",
};

test("Eastbound times account for Atlantic time and driving minutes", () => {
  const stops = plan(trip);
  assert.equal(stops.length, 9);
  assert.equal(stops[0].time, Date.parse("2026-12-12T11:00Z"));
  assert.equal(stops[4].time - stops[0].time, 385 * 60000);
  assert.equal(stops[8].time - stops[0].time, 795 * 60000);
});

test("reverse summer trips distribute extra time proportionally", () => {
  const stops = plan({
    origin: 5,
    dest: 3,
    depart: "2026-07-12T10:00",
    arrive: "2026-07-12T15:30",
  });
  assert.deepEqual(
    stops.map((s) => s.id),
    [5, 4, 3],
  );
  assert.equal(stops[1].time, Date.parse("2026-07-12T17:00Z"));
});
test("skipped and repeated Eastern hours are invalid", () => {
  for (const depart of ["2026-03-08T02:30", "2026-11-01T01:30"]) {
    assert.throws(() =>
      plan({ ...trip, depart, arrive: depart.slice(0, 10) + "T12:00" }),
    );
  }
});
test("only distinct endpoints and positive trips up to 48 hours are accepted", () => {
  assert.throws(() => plan({ ...trip, dest: 0 }));
  assert.throws(() => plan({ ...trip, arrive: "2026-12-12T07:00" }));
  assert.throws(() => plan({ ...trip, arrive: "2026-12-14T07:01" }));
  assert.equal(plan({ ...trip, arrive: "2026-12-14T07:00" }).length, 9);
});
test("weather rounds half hours up and handles missing data", () => {
  const data = [
    {
      hourly: {
        time: [0, 3600],
        temperature_2m: [1, 2],
        wind_speed_10m: [0, 0],
        weather_code: [1, 1],
        is_day: [0, 0],
        precipitation: [0, 1.2],
        precipitation_probability: [0, 70],
      },
    },
  ];
  const stop = { id: 0, time: 1800000 };
  for (const time of [0, 900000, 3599999]) {
    const weather = conditions({ id: 0, time }, data);
    assert.equal(weather.chance, 70);
    assert.equal(weather.amount, 1.2);
  }
  assert.equal(conditions({ id: 0, time: 3600000 }, data).chance, undefined);
  assert.equal(conditions(stop, data).temp, 2);
  assert.equal(conditions({ ...stop, time: 1799999 }, data).temp, 1);
  assert.equal(conditions({ ...stop, time: 7200000 }, data).temp, undefined);
  assert.equal(conditions(stop, null).temp, undefined);
});

test("linked dates preserve local times and can be unlinked for overnight trips", () => {
  const next = editDate(trip, "arrive", "2026-12-13", true);
  assert.equal(next.depart, "2026-12-13T06:00");
  assert.equal(
    editDate(next, "depart", "2026-12-14", true).arrive,
    "2026-12-14T20:15",
  );
  assert.equal(
    editDate(next, "depart", "2026-12-12", false).arrive,
    next.arrive,
  );
});
