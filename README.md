# Wayweather

Wayweather is a static React and TypeScript app built with Vite. It estimates weather at stops along the Montréal–Stratford corridor in either direction. The browser handles scheduling and weather requests. No application server or API key is required.

## Development

Use Node.js 22.18 or newer. Run `npm ci` and `npm run dev`, then open the URL printed by Vite. Run `npm test` for route and forecast tests. Run `npm run build` to type-check and generate `dist/`, then `npm run preview` to serve it locally.

## GitHub Pages

Select **Settings → Pages → Build and deployment → Source → GitHub Actions** in the repository. The workflow tests and builds pull requests. On pushes to main or manual runs on main, it publishes the same build to Pages. It uses the repository name as the base path.

To check the project path locally, run `npm run build -- --base=/wayweather/` followed by `npm run preview -- --base=/wayweather/`.

## Trip estimates

Choose two different stops and local times up to 48 hours apart. Editing either date updates both dates by default. Uncheck Same day for overnight trips. The default trip starts tomorrow at 06:00 Eastern and ends at 20:15 Atlantic. The planner rejects skipped or repeated daylight-saving times. It distributes the elapsed time according to typical driving minutes, so breaks are spread over the route. The map is schematic and excludes traffic, closures and road conditions.

The browser requests 16 days of hourly forecasts for the nine fixed stops directly from [Open-Meteo](https://open-meteo.com/) and uses the nearest hour for temperature and wind. Precipitation probability, total water equivalent in millimetres, and weather codes use the interval containing the stop. For example, the 10–11 AM forecast is labelled 11 AM by Open-Meteo. Trip times stay on the device. Forecasts are cached in localStorage for 15 minutes when available. If the service is unavailable, stop times still appear. Check Open-Meteo terms before commercial use. Province boundaries use Natural Earth 1:10m.
