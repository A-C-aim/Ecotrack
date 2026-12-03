const fs = require('fs');
const path = require('path');

const dataFile = path.join(__dirname, '..', 'data', 'db.json');

function ensureDataFile() {
  const dir = path.dirname(dataFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    const seed = {
      users: [
        {
          id: 'demo-user',
          name: 'Aarav Mehta',
          email: 'demo@ecotrack.test',
          password: 'demo123',
          ageRange: '25-34',
          city: 'Pune, India',
          householdSize: 3,
          preferredUnits: 'metric',
          transportInfo: 'mixed',
          electricityKwh: 120,
          previousMonthKwh: 132,
          lpgCylinderSize: 14.2,
          lpgFrequencyDays: 30,
          ecoPoints: 520,
          gpsEnabled: true,
          privacyMode: true,
          createdAt: new Date().toISOString()
        }
      ],
      activities: [
        { id: 'act-1', userId: 'demo-user', category: 'electricity', activityType: 'electricity', quantity: 120, unit: 'kWh', date: '2026-09-07', estimatedCO2e: 98.4 },
        { id: 'act-2', userId: 'demo-user', category: 'transport', activityType: 'motorcycle', quantity: 28, unit: 'km', date: '2026-09-09', mode: 'Motorcycle', vehicleName: 'Royal Enfield Classic', estimatedCO2e: 18.2 },
        { id: 'act-3', userId: 'demo-user', category: 'transport', activityType: 'bus', quantity: 15, unit: 'km', date: '2026-09-12', mode: 'Bus', estimatedCO2e: 1.6 },
        { id: 'act-4', userId: 'demo-user', category: 'lpg', activityType: 'lpg', quantity: 1, unit: 'cylinder', date: '2026-09-14', estimatedCO2e: 42.3 },
        { id: 'act-5', userId: 'demo-user', category: 'food', activityType: 'food', quantity: 1, unit: 'diet', date: '2026-09-16', estimatedCO2e: 430, dietProfile: 'vegetarianDairy' },
        { id: 'act-6', userId: 'demo-user', category: 'transport', activityType: 'car', quantity: 35, unit: 'km', date: '2026-09-18', mode: 'Car', vehicleName: 'Swift DZire', estimatedCO2e: 17.8 }
      ],
      goals: [
        { id: 'goal-1', userId: 'demo-user', targetReduction: 10, startDate: '2026-09-01', endDate: '2026-09-30', progress: 18.2, status: 'active' }
      ],
      completedChallenges: ['first-step', 'seven-day-tracker'],
      monthlyHistory: [
        { month: '2026-06', transportation: 140, electricity: 94, lpg: 52, food: 58, flight: 0, total: 344 },
        { month: '2026-07', transportation: 155, electricity: 78, lpg: 46, food: 60, flight: 0, total: 339 },
        { month: '2026-08', transportation: 163, electricity: 88, lpg: 54, food: 62, flight: 0, total: 367 },
        { month: '2026-09', transportation: 149, electricity: 98, lpg: 42, food: 43, flight: 0, total: 332 }
      ]
    };
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2));
  }
}

function readStore() {
  ensureDataFile();
  const raw = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(raw);
}

function writeStore(state) {
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
}

function getStoreSnapshot() {
  return readStore();
}

function resetDemoData() {
  const state = readStore();
  const reset = JSON.parse(JSON.stringify({
    users: state.users.slice(0, 1),
    activities: state.activities,
    goals: state.goals,
    completedChallenges: state.completedChallenges,
    monthlyHistory: state.monthlyHistory
  }));
  writeStore(reset);
  return reset;
}

function findUserByEmail(email) {
  const store = readStore();
  return store.users.find((item) => item.email.toLowerCase() === String(email).toLowerCase()) || null;
}

function findUserById(userId) {
  const store = readStore();
  return store.users.find((item) => item.id === userId) || null;
}

function createUser({ name, email, password }) {
  const store = readStore();
  const newUser = {
    id: `user-${Date.now()}`,
    name,
    email,
    password,
    ageRange: '25-34',
    city: 'Not set',
    householdSize: 1,
    preferredUnits: 'metric',
    transportInfo: 'mixed',
    electricityKwh: 120,
    previousMonthKwh: 0,
    lpgCylinderSize: 14.2,
    lpgFrequencyDays: 30,
    ecoPoints: 120,
    gpsEnabled: true,
    privacyMode: true,
    createdAt: new Date().toISOString()
  };
  store.users.push(newUser);
  writeStore(store);
  return newUser;
}

function updateUserProfile(userId, updates) {
  const store = readStore();
  const index = store.users.findIndex((user) => user.id === userId);
  if (index === -1) return null;
  store.users[index] = { ...store.users[index], ...updates };
  writeStore(store);
  return store.users[index];
}

function getActivities(userId) {
  const { activities } = readStore();
  return activities.filter((item) => item.userId === userId);
}

function addActivity(userId, payload) {
  const store = readStore();
  const estimate = Number(payload.estimatedCO2e || 0);
  const activity = {
    id: `act-${Date.now()}`,
    userId,
    category: payload.category,
    activityType: payload.activityType || payload.category,
    quantity: Number(payload.quantity || 0),
    unit: payload.unit || 'units',
    date: payload.date || new Date().toISOString(),
    estimatedCO2e: estimate,
    mode: payload.mode || null,
    vehicleName: payload.vehicleName || null,
    dietProfile: payload.dietProfile || null
  };

  store.activities.push(activity);
  const userIndex = store.users.findIndex((user) => user.id === userId);
  if (userIndex >= 0) {
    store.users[userIndex].ecoPoints = (store.users[userIndex].ecoPoints || 0) + 25;
  }
  writeStore(store);
  return activity;
}

function getDashboardData(userId) {
  const store = readStore();
  const activities = store.activities.filter((item) => item.userId === userId);
  const totals = { transportation: 0, electricity: 0, lpg: 0, food: 0, flight: 0 };
  activities.forEach((item) => {
    if (item.category === 'transport') totals.transportation += Number(item.estimatedCO2e || 0);
    if (item.category === 'electricity') totals.electricity += Number(item.estimatedCO2e || 0);
    if (item.category === 'lpg') totals.lpg += Number(item.estimatedCO2e || 0);
    if (item.category === 'food') totals.food += Number(item.estimatedCO2e || 0);
    if (item.category === 'flight') totals.flight += Number(item.estimatedCO2e || 0);
  });

  const total = Object.values(totals).reduce((sum, item) => sum + item, 0);
  const lastMonthTotal = store.monthlyHistory[store.monthlyHistory.length - 2]?.total || total;
  const percentageChange = ((total - lastMonthTotal) / Math.max(lastMonthTotal, 1)) * 100;

  return {
    total,
    breakdown: totals,
    comparison: {
      changePercent: Number(percentageChange.toFixed(1)),
      direction: percentageChange < 0 ? 'decrease' : percentageChange > 0 ? 'increase' : 'stable'
    },
    recentActivities: activities.slice(-6).reverse(),
    monthlyHistory: store.monthlyHistory
  };
}

function getInsights(userId) {
  const store = readStore();
  const activities = store.activities.filter((item) => item.userId === userId);
  const totals = { transportation: 0, electricity: 0, lpg: 0, food: 0, flight: 0 };
  activities.forEach((item) => {
    if (item.category === 'transport') totals.transportation += Number(item.estimatedCO2e || 0);
    if (item.category === 'electricity') totals.electricity += Number(item.estimatedCO2e || 0);
    if (item.category === 'lpg') totals.lpg += Number(item.estimatedCO2e || 0);
    if (item.category === 'food') totals.food += Number(item.estimatedCO2e || 0);
    if (item.category === 'flight') totals.flight += Number(item.estimatedCO2e || 0);
  });
  const largestKey = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];

  return {
    largestSource: {
      key: largestKey[0],
      value: largestKey[1]
    },
    recommendations: {
      transportation: [
        'Consider public transport for selected trips and combine errands into one journey.',
        'Walk or cycle for short distances where practical and safe.',
        'Maintain proper tyre pressure and vehicle efficiency for lower fuel use.'
      ],
      electricity: [
        'Reduce unnecessary appliance usage and switch off devices when not required.',
        'Track monthly electricity consumption to spot gradual increases early.',
        'Move to energy-efficient appliances when replacements are needed.'
      ],
      lpg: [
        'Improve cooktop efficiency by using lids and matching flame size to cookware.',
        'Batch-cook meals to reduce repeated heating cycles.',
        'Maintain cooking appliances regularly for efficient fuel use.'
      ],
      food: [
        'Increase plant-based meals where practical and reduce meat-heavy dishes.',
        'Focus on seasonal and local food choices when possible.',
        'Avoid food waste to lower your overall footprint.'
      ],
      flight: [
        'Replace some flights with rail or bus when practical.',
        'Plan destination travel in a more efficient way.',
        'Keep track of distance and trip count to watch progress over time.'
      ]
    }
  };
}

function setUserGoal(userId, payload) {
  const store = readStore();
  const targetReduction = Number(payload.targetReduction || 10);
  const goal = {
    id: `goal-${Date.now()}`,
    userId,
    targetReduction,
    startDate: payload.startDate || new Date().toISOString(),
    endDate: payload.endDate || new Date(Date.now() + 30 * 86400000).toISOString(),
    progress: Number(payload.progress || 0),
    status: 'active'
  };
  store.goals = store.goals.filter((item) => item.userId !== userId);
  store.goals.push(goal);
  writeStore(store);
  return goal;
}

function listChallenges() {
  return [
    { id: 'first-step', title: 'First Step', description: 'Complete your environmental profile.', points: 25, completed: true },
    { id: 'seven-day-tracker', title: '7-Day Tracker', description: 'Log activities for seven days in a row.', points: 50, completed: true },
    { id: 'transport-habit', title: 'Public Transport Booster', description: 'Use public transportation twice this week.', points: 60, completed: false },
    { id: 'goal-aim', title: 'Monthly Improver', description: 'Reduce your footprint compared with last month.', points: 100, completed: false }
  ];
}

module.exports = {
  getStoreSnapshot,
  resetDemoData,
  findUserByEmail,
  findUserById,
  createUser,
  updateUserProfile,
  getActivities,
  addActivity,
  getDashboardData,
  getInsights,
  setUserGoal,
  listChallenges
};
