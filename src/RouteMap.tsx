import { route, type Stop } from "./planner";
export function RouteMap({
  stops,
  focusId,
  zoom,
  locate,
}: {
  stops: Stop[];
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
  const labels = [
    [0, 25],
    [0, -16],
    [-8, -16],
    [-12, -17],
    [48, -9],
    [-48, 4],
    [-11, 24],
    [0, -15],
    [0, 27],
  ];
  return (
    <svg id="atlas" viewBox={viewBox}>
      <image
        width="500"
        height="370"
        href={import.meta.env.BASE_URL + "map.svg"}
      />
      <g
        fontSize="13"
        fontWeight="600"
        fill="#6b8976"
        letterSpacing="2"
        textAnchor="middle"
      >
        <text x="87" y="85">
          QUÉBEC
        </text>
        <text x="341" y="155">
          NEW
        </text>
        <text x="341" y="171">
          BRUNSWICK
        </text>
        <text x="239" y="276">
          MAINE
        </text>
        <text x="432" y="169">
          PEI
        </text>
      </g>
      <path stroke="white" fill="none" strokeWidth="7" d={`M${path}`} />
      <path
        stroke="#226be4"
        fill="none"
        strokeWidth="4"
        strokeLinejoin="round"
        d={`M${path}`}
      />
      {stops.map(({ id }, i) => {
        const [a, b] = points[id],
          [dx, dy] = labels[id],
          end = i === 0 || i === stops.length - 1;
        return (
          <g
            key={id}
            transform={`translate(${a} ${b})`}
            style={{ cursor: "pointer" }}
            onClick={() => locate(id)}
          >
            <circle
              r={focusId === id ? 11 : end ? 8 : 5}
              fill={end ? "#1865df" : "white"}
              stroke={end ? "white" : "#1865df"}
              strokeWidth="3"
            />
            <text
              x={dx}
              y={dy}
              fontSize={end ? 15 : 12}
              fontWeight="650"
              textAnchor="middle"
              fill="#173755"
              paintOrder="stroke"
              stroke="white"
              strokeWidth="3"
            >
              {route[id][0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
