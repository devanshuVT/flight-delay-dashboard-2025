import { loadData, filterRows, aggregate, AIRPORTS, COLORS } from './data.js';

const form = document.querySelector('#filters');
const month = document.querySelector('#month');
const status = document.querySelector('#status');

for (let i = 1; i <= 12; i++) {
  month.add(
    new Option(
      new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2025, i - 1, 1))
      ),
      String(i)
    )
  );
}

export function getFilters() {
  return {
    airports: [...form.querySelectorAll('[name=airport]:checked')].map((e) => e.value),
    month: month.value,
    weather: document.querySelector('#weather').value,
  };
}

const fmt = (n) => n.toLocaleString('en-US');
const pct = (n) => (n === null ? 'N/A' : (n * 100).toFixed(2) + '%');

let rows = [];

function refresh() {
  const filters = getFilters();
  const filteredRows = filterRows(rows, filters);
  const comparisonRows = filterRows(rows, filters, { ignoreWeather: true });
  const totals = aggregate(filteredRows);

  status.textContent =
    (filters.airports.join(', ') || 'No airports selected') +
    ' · ' +
    month.selectedOptions[0].text +
    ' · ' +
    filters.weather +
    ' · ' +
    fmt(totals.flights) +
    ' reported flights';

  document.querySelector('#summary').textContent =
    'Eligible: ' +
    fmt(totals.eligible) +
    ' | Delayed: ' +
    fmt(totals.delayed) +
    ' (' +
    pct(totals.delayRate) +
    ') | Canceled: ' +
    fmt(totals.cancelled) +
    ' (' +
    pct(totals.cancellationRate) +
    ')';

  document.dispatchEvent(
    new CustomEvent('dashboard:filters', {
      detail: {
        ...filters,
        filters,
        rows,
        filteredRows,
        comparisonRows,
        totals,
      },
    })
  );
}

form.addEventListener('change', refresh);
form.addEventListener('reset', () => setTimeout(refresh, 0));

try {
  rows = await loadData();
  const totals = aggregate(rows);

  if (
    totals.flights !== 959147 ||
    totals.eligible !== 943763 ||
    totals.delayed !== 232969 ||
    totals.cancelled !== 12636
  ) {
    throw new Error('Dataset totals do not match Part 2');
  }

  const story = document.querySelector('#story-chart');
  story.replaceChildren();

  const table = document.createElement('table');
  table.innerHTML =
    '<caption>Full-year 2025 airport comparison</caption>' +
    '<thead><tr>' +
    '<th scope="col">Airport</th>' +
    '<th scope="col">Delay rate</th>' +
    '<th scope="col">Delayed flights</th>' +
    '<th scope="col">Cancellation rate</th>' +
    '</tr></thead><tbody></tbody>';

  for (const airport of AIRPORTS) {
    const s = aggregate(rows.filter((r) => r.airport === airport));
    const tr = document.createElement('tr');

    for (const v of [
      airport,
      pct(s.delayRate),
      fmt(s.delayed),
      pct(s.cancellationRate),
    ]) {
      const td = document.createElement('td');
      td.textContent = v;
      tr.append(td);
    }

    table.tBodies[0].append(tr);
  }

  story.append(table);
  refresh();
} catch (error) {
  status.textContent = 'Unable to load validated data: ' + error.message;
  console.error(error);
}

export function getData() {
  return rows.slice();
}

export { filterRows, aggregate, AIRPORTS, COLORS };
