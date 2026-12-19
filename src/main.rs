use chrono::{NaiveDateTime, Utc};
use chrono_tz::America::{Moncton, Toronto};
use serde_json::{json, Value};
use std::{process::Command, sync::Mutex, time::Instant};
use tiny_http::{Header, Response, Server};

// Cumulative approximate driving minutes along A20, A85, NB2, NB15 and PE1.
const ROUTE: [(&str, &str, f64, f64, i64); 9] = [
    ("Montréal", "QC", 45.50, -73.57, 0),
    ("Drummondville", "QC", 45.88, -72.49, 75),
    ("Québec City", "QC", 46.81, -71.21, 180),
    ("Rivière-du-Loup", "QC", 47.83, -69.54, 310),
    ("Edmundston", "NB", 47.36, -68.33, 385),
    ("Woodstock", "NB", 46.15, -67.57, 505),
    ("Fredericton", "NB", 45.96, -66.64, 565),
    ("Moncton", "NB", 46.09, -64.78, 675),
    ("Stratford", "PE", 46.22, -63.09, 795),
];
fn zone(i: usize) -> chrono_tz::Tz {
    if i < 4 {
        Toronto
    } else {
        Moncton
    }
}
fn parse(i: usize, s: &str) -> Option<i64> {
    NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M")
        .ok()?
        .and_local_timezone(zone(i))
        .single()
        .map(|t| t.timestamp())
}
static CACHE: Mutex<Option<(Instant, Value)>> = Mutex::new(None);
fn weather() -> Option<Value> {
    let mut cache = CACHE.lock().ok()?;
    if let Some((time, data)) = &*cache {
        if time.elapsed().as_secs() < 900 {
            return Some(data.clone());
        }
    }
    let coords = |lat: bool| {
        ROUTE
            .iter()
            .map(|r| if lat { r.2 } else { r.3 }.to_string())
            .collect::<Vec<_>>()
            .join(",")
    };
    let url=format!("https://api.open-meteo.com/v1/forecast?latitude={}&longitude={}&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day&forecast_days=16&timeformat=unixtime",coords(true),coords(false));
    let out = Command::new("curl")
        .args(["-fsS", "--max-time", "10", &url])
        .output()
        .ok()?;
    if !out.status.success() {
        eprintln!("{}", String::from_utf8_lossy(&out.stderr));
        return None;
    }
    let data: Value = serde_json::from_slice(&out.stdout).ok()?;
    if data.as_array()?.len() != ROUTE.len() {
        return None;
    }
    *cache = Some((Instant::now(), data.clone()));
    Some(data)
}
fn plan(path: &str) -> Option<Value> {
    let mut p = path.split('/').skip(2);
    let a: usize = p.next()?.parse().ok()?;
    let b: usize = p.next()?.parse().ok()?;
    if a >= 9 || b >= 9 || a == b {
        return None;
    }
    let start = parse(a, p.next()?)?;
    let end = parse(b, p.next()?)?;
    if end <= start || end - start > 172800 {
        return None;
    }
    let forecast = weather().unwrap_or(Value::Null);
    let mut stops = vec![];
    for k in 0..=a.abs_diff(b) {
        let i = if b > a { a + k } else { a - k };
        let fraction = (ROUTE[i].4 - ROUTE[a].4) as f64 / (ROUTE[b].4 - ROUTE[a].4) as f64;
        let t = start + 60 * ((end - start) as f64 * fraction / 60.).round() as i64;
        let h = &forecast[i]["hourly"];
        let index = h["time"]
            .as_array()
            .and_then(|times| {
                times
                    .iter()
                    .position(|v| v.as_i64() == Some((t + 1800) / 3600 * 3600))
            })
            .unwrap_or(999);
        stops.push(json!({"id":i,"time":t,"temp":h["temperature_2m"][index],"rain":h["precipitation_probability"][index],"code":h["weather_code"][index],"wind":h["wind_speed_10m"][index],"day":h["is_day"][index]}));
    }
    Some(json!({"stops":stops,"offline":forecast.is_null()}))
}
fn main() {
    let server = Server::http("0.0.0.0:3000").unwrap();
    for req in server.incoming_requests() {
        std::thread::spawn(move || {
            let path = req.url().split('?').next().unwrap();
            let (mime, body) = match path {
                "/api/route" => (
                    "application/json",
                    json!({"route":ROUTE,"now":Utc::now().timestamp()}).to_string(),
                ),
                s if s.starts_with("/trip/") => (
                    "application/json",
                    plan(s).unwrap_or(Value::Null).to_string(),
                ),
                "/" => ("text/html", include_str!("../public/index.html").into()),
                "/map.svg" => ("image/svg+xml", include_str!("../public/map.svg").into()),
                "/scene.svg" => ("image/svg+xml", include_str!("../public/scene.svg").into()),
                _ => {
                    let _ = req.respond(Response::empty(404));
                    return;
                }
            };
            let _ = req.respond(
                Response::from_string(body)
                    .with_header(
                        Header::from_bytes("Content-Type", format!("{mime}; charset=utf-8"))
                            .unwrap(),
                    )
                    .with_header(Header::from_bytes("Cache-Control", "no-store").unwrap()),
            );
        });
    }
}
#[test]
fn time_zones() {
    assert_eq!(parse(4, "2026-07-12T10:00"), parse(0, "2026-07-12T09:00"));
    assert_eq!(parse(0, "2026-03-08T02:30"), None);
    assert_eq!(
        parse(8, "2026-12-12T20:15").unwrap() - parse(0, "2026-12-12T06:00").unwrap(),
        795 * 60
    );
}
