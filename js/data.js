// Shared data contract for D3 chart authors.
export const AIRPORTS = ['ATL', 'ORD', 'DEN'];
export const COLORS = {
    ATL: '#2878bd',
    ORD: '#b66a19',
    DEN: '#168477',
};

export async function loadData() {
    const response = await fetch('./data/summary_daily_2025.csv');

    if (!response.ok) {
        throw new Error('Data request failed: ' + response.status);
    }

    const text = await response.text();
    const rows = text
        .trim()
        .split(/\r?\n/)
        .slice(1)
        .map((line) => {
            const [
                airport,
                date,
                flights,
                valid,
                rate,
                mean,
                cancelled,
                cancelRate,
                precip,
                max,
                min,
            ] = line.split(',');

            return {
                airport,
                date,
                month: +date.slice(5, 7),
                weekday: new Date(date + 'T00:00:00Z').getUTCDay(),
                flights: +flights,
                eligible: +valid,
                delayed: Math.round(+valid * +rate),
                cancelled: +cancelled,
                meanDelay: +mean,
                precipitation: +precip,
                weather: precip === '' ? 'unknown' : +precip > 0 ? 'wet' : 'dry',
            };
        });

    if (
        rows.length !== 1095 ||
        new Set(rows.map((row) => row.airport + row.date)).size !== 1095
    ) {
        throw new Error('Unexpected dataset coverage');
    }

    return rows;
}

export function filterRows(
    rows,
    filters,
    { ignoreWeather = false, ignoreMonth = false } = {},
) {
    return rows.filter(
        (row) =>
            filters.airports.includes(row.airport) &&
            (ignoreMonth || filters.month === 'all' || row.month === +filters.month) &&
            (ignoreWeather || filters.weather === 'all' || row.weather === filters.weather),
    );
}

export function aggregate(rows) {
    const summary = rows.reduce(
        (totals, row) => ({
            flights: totals.flights + row.flights,
            eligible: totals.eligible + row.eligible,
            delayed: totals.delayed + row.delayed,
            cancelled: totals.cancelled + row.cancelled,
        }),
        {
            flights: 0,
            eligible: 0,
            delayed: 0,
            cancelled: 0,
        },
    );

    return {
        ...summary,
        days: rows.length,
        delayRate: summary.eligible ? summary.delayed / summary.eligible : null,
        cancellationRate: summary.flights ? summary.cancelled / summary.flights : null,
        excluded: summary.flights - summary.eligible,
    };
}
