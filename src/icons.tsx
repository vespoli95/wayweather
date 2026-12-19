import type { conditions } from "./weather";
export function describe({ code, day }: ReturnType<typeof conditions>) {
  if (code == null) return "Unavailable";
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const label =
    code === 0
      ? "Clear"
      : code === 1
        ? "Mainly clear"
        : code === 2
          ? "Partly cloudy"
          : code === 3
            ? "Overcast"
            : code < 50
              ? "Fog"
              : snow
                ? "Snow"
                : code >= 95
                  ? "Thunderstorms"
                  : code < 60
                    ? "Drizzle"
                    : code >= 80
                      ? "Showers"
                      : "Rain";

  return label;
}
export function Condition({ code, day }: ReturnType<typeof conditions>) {
  if (code == null) return null;
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  return (
    <svg width="43" height="43" viewBox="0 0 44 44">
      {code < 3 && (
        <g transform={code ? "translate(1 0) scale(.73)" : undefined}>
          {day ? (
            <g stroke="#ffb21a" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="21" cy="21" r="10" fill="#ffc536" />
              <path d="M21 3v4m0 28v4M3 21h4m28 0h4M8 8l3 3m20 20 3 3M8 34l3-3m20-20 3-3" />
            </g>
          ) : (
            <path fill="#e4af46" d="M26 5A17 17 0 1 0 38 29Q15 29 26 5" />
          )}
        </g>
      )}
      {code !== 0 && (
        <>
          <path
            fill="#93abc5"
            d="M10 29a7 7 0 0 1 0-14 10 10 0 0 1 20 1q10 0 10 7t-9 6Z"
          />
          <path
            fill="#c4d6e8"
            d="M13 32a7 7 0 1 1 2-14 10 10 0 0 1 19 0 7 7 0 1 1 1 14Z"
          />
        </>
      )}
      {snow ? (
        <path
          stroke="#569bd9"
          strokeWidth="4"
          strokeLinecap="round"
          d="M12 37h.1M22 41h.1M32 37h.1"
        />
      ) : code >= 95 ? (
        <path fill="#ffb419" d="M21 25h9l-6 8h5L15 44l5-10h-5Z" />
      ) : code >= 50 ? (
        <path
          stroke="#328beb"
          strokeWidth="3"
          strokeLinecap="round"
          d="M14 35l-2 5m11-5-2 5m11-5-2 5"
        />
      ) : code > 3 ? (
        <path stroke="#9bb0bc" strokeWidth="2" d="M6 36h31M12 41h21" />
      ) : null}
    </svg>
  );
}
export const drop = (
  <svg viewBox="0 0 24 24">
    <path fill="#5aabfc" d="M12 1Q4 12 4 15a8 8 0 0 0 16 0Q20 12 12 1" />
  </svg>
);
export const wind = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="#7591ac"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3" />
  </svg>
);
