import { aggregate, AIRPORTS, COLORS } from './data.js';

const d3 = window.d3;
const fmt = (n) => n.toLocaleString('en-US');
const pct = (n) => (100 * n).toFixed(2) + '%';

const months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function note(id, text) {
  d3.select('#' + id)
    .append('p')
    .attr('class', 'chart-note')
    .text(text);
}

function frame(id, labels, unit, max, series) {
  const root = d3.select('#' + id);
  root.selectAll('*').remove();

  if (!series.length) {
    root
      .append('p')
      .text('No matching data. Select at least one airport or change filters.');
    return null;
  }

  const W = 620;
  const H = 330;
  const m = { top: 35, right: 18, bottom: 65, left: 76 };
  const w = W - m.left - m.right;
  const h = H - m.top - m.bottom;

  const svg = root
    .append('svg')
    .attr('viewBox', '0 0 ' + W + ' ' + H)
    .attr('role', 'img')
    .attr('aria-label', unit + ' by ' + labels.join(', '));

  const g = svg
    .append('g')
    .attr('transform', 'translate(' + m.left + ',' + m.top + ')');

  const x = d3
    .scaleBand()
    .domain(labels)
    .range([0, w])
    .padding(0.2);

  const y = d3
    .scaleLinear()
    .domain([0, max || 1])
    .nice()
    .range([h, 0]);

  g.append('g')
    .call(
      d3
        .axisLeft(y)
        .ticks(5)
        .tickFormat(unit.includes('%') ? d3.format('.0%') : d3.format('~s')),
    );

  g.append('g')
    .attr('transform', 'translate(0,' + h + ')')
    .call(d3.axisBottom(x));

  g.append('text')
    .attr('transform', 'rotate(-90)')
    .attr('x', -h / 2)
    .attr('y', -60)
    .attr('text-anchor', 'middle')
    .attr('font-size', 11)
    .text(unit);

  g.append('text')
    .attr('x', w / 2)
    .attr('y', h + 45)
    .attr('text-anchor', 'middle')
    .attr('font-size', 11)
    .text(
      id === 'weekday'
        ? 'Day of week'
        : id === 'weather-chart' || id === 'story-weather'
          ? 'Weather category'
          : id === 'story-bars'
            ? 'Airport'
            : 'Month of 2025',
    );

  const legend = svg
    .append('g')
    .attr('transform', 'translate(' + m.left + ',10)');

  series.forEach((a, i) => {
    const l = legend
      .append('g')
      .attr('transform', 'translate(' + i * 100 + ',0)');

    l.append('rect')
      .attr('width', 10)
      .attr('height', 10)
      .attr('fill', COLORS[a] || '#627b90');

    l.append('text')
      .attr('x', 15)
      .attr('y', 9)
      .attr('font-size', 11)
      .text(a);
  });

  return { g, x, y, h, w, root };
}

function detail(d, metric) {
  return (
    d.airport +
    ' | ' +
    d.label +
    '\nReported: ' +
    fmt(d.flights) +
    '; eligible: ' +
    fmt(d.eligible) +
    '\nDelayed: ' +
    fmt(d.delayed) +
    '; canceled: ' +
    fmt(d.cancelled) +
    '\n' +
    metric
  );
}

function mark(sel, description) {
  sel
    .attr('tabindex', 0)
    .attr('aria-label', description)
    .append('title')
    .text(description);
}

function bars(
  id,
  data,
  labels,
  unit,
  series,
  accessor,
  description,
  extraNote,
) {
  const f = frame(
    id,
    labels,
    unit,
    d3.max(data, accessor) * 1.15,
    series,
  );
  if (!f) return;

  const { g, x, y, h } = f;
  const b = d3
    .scaleBand()
    .domain(series)
    .range([0, x.bandwidth()])
    .padding(0.12);

  const marks = g
    .selectAll('rect.bar')
    .data(data.filter((d) => accessor(d) !== null))
    .join('rect')
    .attr('class', 'bar')
    .attr('x', (d) => x(d.label) + b(d.airport))
    .attr('y', (d) => y(accessor(d)))
    .attr('width', b.bandwidth())
    .attr('height', (d) => h - y(accessor(d)))
    .attr('fill', (d) => COLORS[d.airport] || '#627b90');

  mark(marks, description);
  note(id, extraNote);
}

function group(rows, series, labels, key) {
  return series.flatMap((airport) =>
    labels.flatMap((label) => {
      const r = rows.filter(
        (d) => d.airport === airport && key(d) === label,
      );
      return r.length ? [{ airport, label, ...aggregate(r) }] : [];
    }),
  );
}

function wilson(k, n) {
  if (!n) return [0, 0];

  const p = k / n;
  const z = 1.96;
  const den = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / den;
  const delta =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;

  return [
    Math.max(0, center - delta),
    Math.min(1, center + delta),
  ];
}

function monthly(rows, series, labels) {
  const data = group(rows, series, labels, (r) => months[r.month - 1])
    .filter((d) => d.eligible);

  data.forEach((d) => {
    d.ci = wilson(d.delayed, d.eligible);
  });

  const f = frame(
    'monthly',
    labels,
    'Delayed departures (%)',
    d3.max(data, (d) => d.ci[1]) * 1.1,
    series,
  );
  if (!f) return;

  const { g, x, y } = f;
  const center = (d) => x(d.label) + x.bandwidth() / 2;

  for (const a of series) {
    const values = labels.map(
      (label) =>
        data.find((d) => d.airport === a && d.label === label) || {
          label,
          delayRate: null,
        },
    );

    g.append('path')
      .datum(values)
      .attr('fill', 'none')
      .attr('stroke', COLORS[a])
      .attr('stroke-width', 2)
      .attr(
        'd',
        d3
          .line()
          .defined((d) => d.delayRate !== null)
          .x(center)
          .y((d) => y(d.delayRate)),
      );
  }

  g.selectAll('line.ci')
    .data(data)
    .join('line')
    .attr('class', 'ci')
    .attr('x1', center)
    .attr('x2', center)
    .attr('y1', (d) => y(d.ci[0]))
    .attr('y2', (d) => y(d.ci[1]))
    .attr('stroke', (d) => COLORS[d.airport])
    .attr('stroke-width', 2);

  mark(
    g
      .selectAll('circle')
      .data(data)
      .join('circle')
      .attr('cx', center)
      .attr('cy', (d) => y(d.delayRate))
      .attr('r', 5)
      .attr('fill', (d) => COLORS[d.airport]),
    (d) =>
      detail(
        d,
        pct(d.delayRate) +
          '; nominal 95% Wilson interval ' +
          pct(d.ci[0]) +
          '–' +
          pct(d.ci[1]),
      ),
  );

  note(
    'monthly',
    'Compare monthly patterns, not recurring seasons. Nominal 95% Wilson intervals assume independent flights and may understate uncertainty from shared airport-day disruptions. Hover or focus marks for exact values.',
  );
}

function volume(rows, series, labels) {
  const data = group(rows, series, labels, (r) => months[r.month - 1]);
  const f = frame(
    'volume',
    labels,
    'Flights (count)',
    d3.max(data, (d) => d.eligible) * 1.1,
    series,
  );
  if (!f) return;

  const { g, x, y, h } = f;
  const b = d3
    .scaleBand()
    .domain(series)
    .range([0, x.bandwidth()])
    .padding(0.12);

  for (const [key, opacity] of [
    ['eligible', 0.25],
    ['delayed', 1],
  ]) {
    mark(
      g
        .selectAll('rect.' + key)
        .data(data)
        .join('rect')
        .attr('class', key)
        .attr('x', (d) => x(d.label) + b(d.airport))
        .attr('width', b.bandwidth())
        .attr('y', (d) => y(d[key]))
        .attr('height', (d) => h - y(d[key]))
        .attr('fill', (d) => COLORS[d.airport])
        .attr('opacity', opacity),
      (d) => detail(d, key + ': ' + fmt(d[key])),
    );
  }

  note(
    'volume',
    'Pale bars = eligible departures; solid bars = delayed subset. A higher rate need not mean more affected flights.',
  );
}

function renderStory(rows) {
  const data = AIRPORTS.map((airport) => ({
    airport,
    label: airport,
    ...aggregate(rows.filter((d) => d.airport === airport)),
  }));

  bars(
    'story-bars',
    data,
    AIRPORTS,
    'Delayed departures (%)',
    AIRPORTS,
    (d) => d.delayRate,
    (d) => detail(d, pct(d.delayRate)),
    'ATL had the lowest observed delay rate; DEN had the highest.',
  );

  bars(
    'story-weather',
    group(rows, AIRPORTS, ['Dry', 'Wet'], (r) =>
      r.weather === 'wet' ? 'Wet' : 'Dry',
    ),
    ['Dry', 'Wet'],
    'Delayed departures (%)',
    AIRPORTS,
    (d) => d.delayRate,
    (d) => detail(d, pct(d.delayRate)),
    'Wet days had higher observed delay rates at all three airports; this is not evidence of causation.',
  );
}

let storyDone = false;

document.addEventListener('dashboard:filters', (e) => {
  const { filters, rows, filteredRows, comparisonRows } = e.detail;

  if (!d3) {
    document.querySelector('#monthly').textContent = 'D3 failed to load.';
    return;
  }

  if (!rows.length) return;

  if (!storyDone) {
    renderStory(rows);
    storyDone = true;
  }

  const series = filters.airports;
  const labels =
    filters.month === 'all'
      ? months
      : [months[+filters.month - 1]];
  const data = group(
    filteredRows,
    series,
    labels,
    (r) => months[r.month - 1],
  );

  monthly(filteredRows, series, labels);
  volume(filteredRows, series, labels);

  bars(
    'cancellations',
    data,
    labels,
    'Canceled flights (%)',
    series,
    (d) => d.cancellationRate,
    (d) => detail(d, pct(d.cancellationRate)),
    'Cancellation rate uses all reported flights, not eligible departures.',
  );

  bars(
    'weather-chart',
    group(
      comparisonRows,
      series,
      ['Dry', 'Wet'],
      (r) => (r.weather === 'wet' ? 'Wet' : 'Dry'),
    ),
    ['Dry', 'Wet'],
    'Delayed departures (%)',
    series,
    (d) => d.delayRate,
    (d) => detail(d, pct(d.delayRate)),
    'Both weather groups remain visible for comparison; airport and month filters apply, weather filter does not.',
  );

  bars(
    'weekday',
    group(
      filteredRows,
      series,
      weekdays,
      (r) => weekdays[(r.weekday + 6) % 7],
    ),
    weekdays,
    'Delayed departures (%)',
    series,
    (d) => d.delayRate,
    (d) => detail(d, pct(d.delayRate)),
    'Compare weekdays within the selected airports, months and weather conditions.',
  );

  bars(
    'quality',
    data,
    labels,
    'Excluded records (count)',
    series,
    (d) => d.excluded,
    (d) => detail(d, 'Excluded: ' + fmt(d.excluded)),
    'Reported minus eligible records includes cancellations, diversions and potentially missing measurements. Exact missing-delay counts by airport/month are unavailable in this aggregate; this is not a missingness chart.',
  );
});
