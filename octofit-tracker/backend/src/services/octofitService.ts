import { Activity, Team, User, Workout } from '../models/index.js';
import { Types } from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isRecord(_input)) {
    throw httpError(400, 'Activity input must be an object');
  }
  const { userId, teamId, type, minutes } = _input;

  if (typeof userId !== 'string' || !Types.ObjectId.isValid(userId)) {
    throw httpError(400, 'Activity input must include a valid user ID');
  }
  if (typeof teamId !== 'string' || !Types.ObjectId.isValid(teamId)) {
    throw httpError(400, 'Activity input must include a valid team ID');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
  throw httpError(400, 'Activity input must include a type string');
}
if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
  throw httpError(400, 'Activity input must include a positive minutes number');
}

  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),  
  ]);

  if (!user) throw httpError(400, 'Activity input must include a valid user ID');
  if (!team) throw httpError(400, 'Activity input must include a valid team ID');
  
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!isRecord(_input)) {
    throw httpError(400, 'Team input must be an object');
  }
  const { name, mascot } = _input;

  if (typeof name !== 'string') {
    throw httpError(400, 'Team input must include a name string');
  }
  if (typeof mascot !== 'string') {
    throw httpError(400, 'Team input must include a mascot string');
  }

  const rawMembers: unknown = _input.members;
  if (!Array.isArray(rawMembers)) {
    throw httpError(400, 'Team input must include a members array');
  }

  const membersIds: string[] = [];
  for (const member of rawMembers) {
    if (typeof member !== 'string' || !Types.ObjectId.isValid(member)) {
      throw httpError(400, 'Team input must include valid member IDs');
    }
    membersIds.push(member);
  }

  const members = await User.find({ _id: { $in: membersIds } });
  const uniqueMemberIds = new Set(membersIds);
if (members.length !== uniqueMemberIds.size) {
    throw httpError(400, 'Team input must include valid member IDs');
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: membersIds,
  });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select({ name: 1 }).lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);


  const pointsByTeam = new Map(
    totals.map((item) => [String(item._id), item.totalPoints]),
  );

  return teams.map((team) => ({
    teamName: team.name,
    totalPoints: pointsByTeam.get(String(team._id)) ?? 0,
  }))
  .sort(
    (a, b) => b.totalPoints - a.totalPoints ||
    a.teamName.localeCompare(b.teamName),
  )
  .map((item, index) => ({ ...item, rank: index + 1 }));
}

function focusFromActivityType(type: string): string {
  const normalized = type.trim().toLowerCase();

  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking'].includes(normalized)) {
    return 'endurance';
  }
  return normalized;
}

export async function suggestWorkouts(_userEmail: string) {
  const userEmail = _userEmail.trim().toLowerCase();
  const user = await User.findOne({
  email: _userEmail.trim().toLowerCase(),});
  if (!user) throw httpError(404, 'User not found');

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();

    const goal = String(user.fitnessGoal ?? '').trim();
    const recentType = recentActivities[0]?.type ?? '';
    const preferredFocus = goal
  ? goal.toLowerCase()
  : focusFromActivityType(recentType);

    const workouts = await Workout.find().lean();
    const matching = workouts.filter(
      (workout) => 
        String(workout.focus).toLowerCase() === preferredFocus.toLowerCase()
    );
    const selected = matching.length > 0 ? matching : workouts.slice(0, 1);

    const reason = recentType
  ? `Recommended based on your recent ${recentType} activity and ${preferredFocus} focus.`
  : `Recommended based on your ${preferredFocus} goal.`;

    return selected.map((workout) => ({
      ...workout,
      reason,
    }));
}

export { User };
