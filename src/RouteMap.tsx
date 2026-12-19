import {
  conditions,
  temperature,
  precipitation,
  type Forecast,
} from "./weather";
import { Condition, describe } from "./icons";
import { route, type Stop } from "./planner";
export function RouteMap({
  stops,
  data,
  fahrenheit,
  focusId,
  zoom,
  locate,
}: {
  stops: Stop[];
  data: Forecast | null;
  fahrenheit: boolean;
  focusId: number | null;
  zoom: number;
  locate: (id: number) => void;
}) {
  const points = route.map((r) => [
    40 + 40 * (r[3] + 73.57),
    241 - 58 * (r[2] - 45.5),
  ]);
  const [x, y] = points[focusId ?? -1] || [250, 185];
  const offset = (v: number, w: number) =>
    Math.min(w - w / zoom, Math.max(0, v - w / zoom / 2));
  const viewBox = [offset(x, 500), offset(y, 370), 500 / zoom, 370 / zoom].join(
    " ",
  );
  // Approximate highway bends for orientation only.
  const bends = [
    [
      [-73.25, 45.57],
      [-72.94, 45.63],
    ],
    [
      [-72.27, 46.04],
      [-71.78, 46.33],
      [-71.29, 46.71],
    ],
    [
      [-71.12, 46.77],
      [-70.55, 46.97],
      [-70.04, 47.19],
      [-69.84, 47.49],
    ],
    [
      [-69.16, 47.68],
      [-68.79, 47.54],
    ],
    [
      [-67.74, 47.05],
      [-67.69, 46.73],
      [-67.6, 46.46],
    ],
    [
      [-67.49, 46.02],
      [-67.21, 45.86],
      [-66.95, 45.88],
    ],
    [
      [-66.36, 45.86],
      [-65.95, 45.84],
      [-65.5, 45.93],
      [-65.04, 46.01],
    ],
    [
      [-64.56, 46.21],
      [-64.18, 46.16],
      [-63.81, 46.13],
      [-63.69, 46.25],
      [-63.37, 46.22],
      [-63.13, 46.24],
    ],
  ];
  const ids = stops.map((s) => s.id).sort((a, b) => a - b);
  const path = ids
    .flatMap((id, k) => [
      points[id],
      ...(k === ids.length - 1
        ? []
        : bends[id].map(([lon, lat]) => [
            40 + 40 * (lon + 73.57),
            241 - 58 * (lat - 45.5),
          ])),
    ])
    .join(" ");
  // Fixed label centres keep the nine forecasts clear of the highway.
  const labels = [
    [70, 296],
    [68, 129],
    [120, 61],
    [280, 42],
    [354, 103],
    [206, 264],
    [323, 328],
    [410, 165],
    [429, 251],
  ];
  return (
    <svg id="atlas" viewBox={viewBox}>
      <image
        width="500"
        height="370"
        href={import.meta.env.BASE_URL + "map.svg"}
      />
      <path stroke="white" fill="none" strokeWidth="7" d={`M${path}`} />
      <path
        stroke="#09664c"
        fill="none"
        strokeWidth="4"
        strokeLinejoin="round"
        d={`M${path}`}
      />
      {stops.map(({ id }, i) => {
        const [a, b] = points[id],
          [cx, cy] = labels[id],
          end = i === 0 || i === stops.length - 1;
        const weather = conditions(stops[i], data);
        const temp = temperature(weather.temp, fahrenheit);
        const { probability, total } = precipitation(weather);
        const selected = id === focusId;
        const name = route[id][0];
        const label = [name, describe(weather), temp, probability, total].join(
          ", ",
        );
        return (
          <g
            key={id}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-pressed={selected}
            className="marker"
            onClick={() => locate(id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                locate(id);
              }
            }}
          >
            <title>{label}</title>
            <line
              x1={a}
              y1={b}
              x2={cx}
              y2={cy}
              stroke="#265f51"
              strokeWidth="1.5"
            />
            <circle
              cx={a}
              cy={b}
              r={selected ? 10 : end ? 8 : 5}
              fill={end ? "#09664c" : "white"}
              stroke={end ? "white" : "#09664c"}
              strokeWidth="3"
            />
            <g
              transform={`translate(${cx} ${cy})`}
              textAnchor="middle"
              fill="#163e36"
            >
              <rect
                x="-64"
                y="-29"
                width="128"
                height="58"
                rx="11"
                fill={selected ? "#fff1bc" : "#fffefa"}
                stroke={selected ? "#b2731a" : "#92b7a8"}
              />
              <text
                y="-9"
                fontSize={name.length > 12 ? 12.8 : 15}
                fontWeight="700"
              >
                {name}
              </text>
              <g transform="translate(-58 -5) scale(.68)">
                <Condition {...weather} />
              </g>
              <text
                x="-10"
                y="16"
                fontSize={temp.length > 3 ? 15 : 18}
                fontWeight="700"
              >
                {temp}
              </text>
              <g fontSize="13" fontWeight="600" fill="#246083">
                <text x="36" y="6">
                  {probability}
                </text>
                <text x="35" y="21" fontSize={total.length > 6 ? 11 : 13}>
                  {total}
                </text>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
