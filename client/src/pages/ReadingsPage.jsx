import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { formatDate, slotLabel, TIME_SLOTS, today, validateReading } from '../readings.js';

const emptyForm = () => ({ date: today(), timeSlot: TIME_SLOTS[0].id, value: '' });

export default function ReadingsPage() {
  const [readings, setReadings] = useState(null); // null until the first load
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [listError, setListError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const valueRef = useRef(null);

  async function loadReadings() {
    try {
      setReadings(await api('/readings'));
      setListError('');
    } catch (err) {
      setListError(err.message);
    }
  }

  useEffect(() => {
    loadReadings();
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function startEdit(reading) {
    setEditingId(reading.id);
    setForm({ date: reading.date, timeSlot: reading.timeSlot, value: String(reading.value) });
    setFormError('');
    setMessage('');
    formRef.current.scrollIntoView({ block: 'center' });
    valueRef.current.focus({ preventScroll: true });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    const error = validateReading(form);
    setFormError(error ?? '');
    if (error) return;

    setSaving(true);
    try {
      await api(editingId ? `/readings/${editingId}` : '/readings', {
        method: editingId ? 'PUT' : 'POST',
        body: { ...form, value: Number(form.value) },
      });
      setMessage(editingId ? 'Reading updated.' : 'Reading added.');
      resetForm();
      await loadReadings();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(reading) {
    const name = `${slotLabel(reading.timeSlot)}, ${formatDate(reading.date)}`;
    if (!window.confirm(`Delete this reading?\n${name}: ${reading.value} mg/dl`)) return;
    setMessage('');
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      if (editingId === reading.id) resetForm();
      setMessage('Reading deleted.');
      await loadReadings();
    } catch (err) {
      setListError(err.message);
    }
  }

  return (
    <>
      <h1>Readings</h1>

      <form className="card" ref={formRef} onSubmit={handleSubmit} noValidate>
        <h2>{editingId ? 'Edit reading' : 'Add reading'}</h2>
        <div className="form-row">
          <label>
            Date
            <input name="date" type="date" max={today()} value={form.date} onChange={handleChange} />
          </label>
          <label>
            Time slot
            <select name="timeSlot" value={form.timeSlot} onChange={handleChange}>
              {TIME_SLOTS.map((slot) => (
                <option key={slot.id} value={slot.id}>{slot.label}</option>
              ))}
            </select>
          </label>
          <label>
            Value (mg/dl)
            <input
              name="value"
              inputMode="numeric"
              autoComplete="off"
              placeholder="40 to 600"
              ref={valueRef}
              value={form.value}
              onChange={handleChange}
            />
          </label>
        </div>
        {formError && <p className="error" role="alert">{formError}</p>}
        <div className="actions">
          <button className="button" disabled={saving}>
            {editingId ? 'Save changes' : 'Add reading'}
          </button>
          {editingId && (
            <button type="button" className="button-plain" onClick={resetForm}>Cancel</button>
          )}
        </div>
      </form>

      <p className="success" role="status">{message}</p>
      {listError && <p className="error" role="alert">{listError}</p>}
      <ReadingList readings={readings} onEdit={startEdit} onDelete={handleDelete} />
    </>
  );
}

function ReadingList({ readings, onEdit, onDelete }) {
  if (!readings) return null;
  if (readings.length === 0) {
    return <p className="empty">No readings yet. Add your first one above.</p>;
  }

  // Readings arrive sorted, newest day first.
  const days = Object.entries(Object.groupBy(readings, (reading) => reading.date));

  return days.map(([date, dayReadings]) => (
    <section key={date} className="day">
      <h2>{formatDate(date)}</h2>
      <ul>
        {dayReadings.map((reading) => {
          const name = `${slotLabel(reading.timeSlot)}, ${formatDate(date)}`;
          return (
            <li key={reading.id}>
              <span className="slot">{slotLabel(reading.timeSlot)}</span>
              <span className="value">
                {reading.value} <small>mg/dl</small>
              </span>
              <span className="row-actions">
                <button className="button-plain" aria-label={`Edit ${name}`} onClick={() => onEdit(reading)}>
                  Edit
                </button>
                <button
                  className="button-plain danger"
                  aria-label={`Delete ${name}`}
                  onClick={() => onDelete(reading)}
                >
                  Delete
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
