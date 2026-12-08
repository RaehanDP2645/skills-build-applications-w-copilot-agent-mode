import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { _id?: string; title: string; reason: string };

type WorkoutsProps = {
  userEmail?: string;
};

export default function Workouts({
  userEmail = 'mona@example.com',
}: WorkoutsProps) {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const email = encodeURIComponent(userEmail);
getJson<{ suggestions: Workout[] }>(
  `/api/workouts/suggestions/${email}`
)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'))
      .finally(() => setLoading(false));
  }, [userEmail]);

  if (loading) return <p role="status">Loading workouts...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h2>Workout suggestions</h2>
      {suggestions.length === 0 ? (
        <p>No workout suggestions available.</p>
      ) : (
        <ul>{suggestions.map((workout) => (
  <li key={workout._id ?? `${workout.title}-${workout.reason}`}>
            <strong>{workout.title}</strong>: {workout.reason}
          </li>
        ))}</ul>
      )}
    </section>
  );
}