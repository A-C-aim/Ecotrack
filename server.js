const express = require('express');
const path = require('path');
const cors = require('cors');
const { connectDatabase } = require('./src/db');
const {
  createUser,
  findUserByEmail,
  findUserById,
  getDashboardData,
  updateUserProfile,
  addActivity,
  getActivities,
  getInsights,
  setUserGoal,
  listChallenges,
  getStoreSnapshot,
  resetDemoData
} = require('./src/store');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', async (req, res) => {
  const dbStatus = await connectDatabase();
  res.json({
    status: 'ok',
    app: 'EcoTrack',
    database: dbStatus ? 'MongoDB connected' : 'Local JSON store active',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/data', (req, res) => {
  res.json(getStoreSnapshot());
});

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'User already exists.' });
    }

    const user = createUser({ name, email, password });
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ error: 'Unable to create account.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = findUserByEmail(email);

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/users/:userId', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

app.put('/api/users/:userId/profile', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const updated = updateUserProfile(req.params.userId, req.body);
  res.json({ user: updated });
});

app.get('/api/users/:userId/dashboard', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const dashboard = getDashboardData(req.params.userId);
  res.json(dashboard);
});

app.get('/api/users/:userId/activities', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ activities: getActivities(req.params.userId) });
});

app.post('/api/users/:userId/activities', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const activity = addActivity(req.params.userId, req.body);
  res.status(201).json({ activity });
});

app.get('/api/users/:userId/insights', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(getInsights(req.params.userId));
});

app.put('/api/users/:userId/goals', (req, res) => {
  const user = findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const goal = setUserGoal(req.params.userId, req.body);
  res.json({ goal });
});

app.get('/api/challenges', (req, res) => {
  res.json({ challenges: listChallenges() });
});

app.post('/api/reset-demo', (req, res) => {
  const snapshot = resetDemoData();
  res.json({ message: 'Demo data reset', data: snapshot });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

connectDatabase().catch((error) => {
  console.warn('MongoDB not configured. Using local JSON database fallback.');
  console.warn(error.message || error);
});

app.listen(PORT, () => {
  console.log(`EcoTrack server running at http://localhost:${PORT}`);
});
