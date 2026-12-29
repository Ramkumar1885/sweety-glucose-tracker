import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, today } from '../readings.js';

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-date' },
  { id: 'previous-month', label: 'Previous month' },
];

export default function ReportsPage() {
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(today);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false; // skip a slow answer if the user has already picked another report
    setReport(null);
    setError('');
    api(type === 'daily' ? `/reports/daily?date=${date}` : `/reports/${type}`)
      .then((data) => !ignore && setReport(data))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [type, date]);

  return (
    <>
      <h1>Reports</h1>
      <div className="tabs" role="group" aria-label="Report type">
        {REPORT_TYPES.map((item) => (
          <button key={item.id} aria-pressed={type === item.id} onClick={() => setType(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      {type === 'daily' && (
        <label className="report-date">
          Date
          <input type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {report && <Report report={report} />}
    </>
  );
}

function Report({ report }) {
  const { from, to, count, highest, lowest, average } = report;
  return (
    <section className="card" aria-live="polite">
      <h2>{from === to ? formatDate(from) : `${formatDate(from)} to ${formatDate(to)}`}</h2>
      {count === 0 ? (
        <p className="empty">No readings for this period.</p>
      ) : (
        <dl className="stats">
          <Stat label="Highest" value={highest} unit="mg/dl" />
          <Stat label="Lowest" value={lowest} unit="mg/dl" />
          <Stat label="Average" value={average.toFixed(1)} unit="mg/dl" />
          <Stat label="Readings" value={count} />
        </dl>
      )}
    </section>
  );
}

function Stat({ label, value, unit }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} {unit && <small>{unit}</small>}
      </dd>
    </div>
  );
}
