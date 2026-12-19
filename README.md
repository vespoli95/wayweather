# Wayweather

Install stable Rust with Cargo and curl. Run `cargo run` and visit http://localhost:3000. Run `cargo test` for time zone checks. Static assets are embedded at compile time.

Choose two different stops on the Montréal–Stratford corridor and enter dates and local times up to 48 hours apart. The default is tomorrow, 06:00 Eastern to 20:15 Atlantic. Intermediate times divide the elapsed minutes proportionally using the approximate driving minutes in src/main.rs. Breaks are spread across the route. The map is schematic. Traffic, closures and road conditions are outside this MVP.

The Rust service requests 16 UTC days from Open-Meteo, caches successful results for 15 minutes, and selects the nearest hourly forecast at each stop. No trip schedule goes to the provider. Missing data appears as unavailable. Network access is required for forecasts. Check Open-Meteo terms before commercial use. Province boundaries use Natural Earth 1:10m.
