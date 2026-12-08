import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const email = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${email}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p role="status">Loading workouts...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h2>Workout suggestions</h2>
      {suggestions.length === 0 ? (
        <p>No workout suggestions available.</p>
      ) : (
        <ul>{suggestions.map((workout, index) => (
          <li key={index}>
            <strong>{workout.title}</strong>: {workout.reason}
          </li>
        ))}</ul>
      )}
    </section>
  );
}