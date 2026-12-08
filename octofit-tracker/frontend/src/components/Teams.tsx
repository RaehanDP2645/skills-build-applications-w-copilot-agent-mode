import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { _id?: string; name: string; members?: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch(() => setError('Unable to load teams'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p role="status">Loading teams...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h2>Teams</h2>
      {teams.length === 0 ? (
        <p>No teams available.</p>
      ) : (
        <ul>
  {teams.map((team) => (
    <li key={team._id ?? team.name}>{team.name}</li>
  ))}
</ul>
      )}
    </section>
  );
}