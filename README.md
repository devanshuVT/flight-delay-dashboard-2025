# FlightScope — 2025
Interactive data story comparing ATL, ORD and DEN using BTS domestic flight records joined with NOAA daily weather. Course project by Devanshu Dixit, Brandon Howar and Yongzhao Pan.

## Run
Run `python3 -m http.server 8000` in the repository root and open http://localhost:8000. Deploy via GitHub Pages from main / root.

## Collaboration
Frontend: index.html, css/, js/main.js. Chart authors: js/charts.js (or modules imported by it). Narrative/report: story copy in index.html and docs/. Coordinate before editing shared files.

## Data contract
Use data/summary_daily_2025.csv from the validated Part 2 results package. Filter by airport/date before aggregation. Sum counts and divide by summed eligible departures for delay rates, or all reported flights for cancellations. Never average daily percentages. Exclude cancellations and diversions from eligible delay counts. Wet/dry comparisons are associative, not causal. Do not claim missingness counts from exclusions alone.

## Status
Initial frontend scaffold; data and charts still need integration. No results should be presented as live until verified.
