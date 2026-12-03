const API_BASE = '/api';

const state = {
  user: null,
  dashboard: null,
  challenges: [],
  currentScreen: 'splash'
};

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove('visible');
  }, 2200);
}

function showScreen(name) {
  document.querySelectorAll('.screen').forEach((screen) => {
    screen.classList.toggle('active', screen.id === `screen-${name}`);
  });

  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('active', button.dataset.screen === name);
  });

  const topbar = document.getElementById('topbar');
  if (name === 'auth' || name === 'splash' || name === 'onboarding') {
    topbar.classList.add('hidden');
  } else {
    topbar.classList.remove('hidden');
  }
}

function setAuthTab(tabName) {
  const login = document.getElementById('auth-login');
  const signup = document.getElementById('auth-signup');
  const pills = document.querySelectorAll('[data-auth-tab]');

  login.classList.toggle('hidden', tabName !== 'login');
  signup.classList.toggle('hidden', tabName !== 'signup');
  pills.forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.authTab === tabName);
  });
}

async function apiFetch(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  let payload = null;
  try { payload = await response.json(); } catch (error) {}

  if (!response.ok) {
    throw new Error(payload?.error || 'Request failed');
  }

  return payload;
}

async function loadDashboard(userId) {
  const data = await apiFetch(`/users/${userId}/dashboard`);
  state.dashboard = data;
  renderDashboard();
  renderInsights();
  renderTrack();
  renderRecentActivities();
  renderChallenges();
  renderProfile();
}

function renderDashboard() {
  if (!state.dashboard) return;

  const total = Number(state.dashboard.total || 0);
  document.getElementById('current-total').textContent = total.toFixed(0);
  document.getElementById('donut-center-total').textContent = total.toFixed(0);

  const { breakdown } = state.dashboard;
  const entries = [
    { name: 'Transportation', value: breakdown.transportation || 0, color: 'var(--primary)' },
    { name: 'Electricity', value: breakdown.electricity || 0, color: '#75d5a0' },
    { name: 'LPG', value: breakdown.lpg || 0, color: '#a7e7c1' },
    { name: 'Food/Lifestyle', value: breakdown.food || 0, color: '#c8f2d6' }
  ];

  const legendList = document.getElementById('legend-list');
  legendList.innerHTML = entries.map((entry) => `
    <div class="legend-item">
      <div class="legend-left">
        <span class="dot" style="background:${entry.color};"></span>
        <span>${entry.name}</span>
      </div>
      <strong>${Math.round((entry.value / Math.max(total, 1)) * 100)}%</strong>
    </div>
  `).join('');

  const statsGrid = document.getElementById('stats-grid');
  statsGrid.innerHTML = entries.map((entry) => `
    <div class="mini-stat">
      <div class="label">${entry.name}</div>
      <div class="value">${entry.value.toFixed(0)} kg</div>
    </div>
  `).join('');

  const comparisonText = document.getElementById('comparison-text');
  const comparisonValue = Math.abs(state.dashboard.comparison.changePercent || 0);
  if (state.dashboard.comparison.direction === 'decrease') {
    comparisonText.textContent = `↓ ${comparisonValue.toFixed(1)}% compared to last month`;
    document.getElementById('trend-chip').textContent = 'Your estimated footprint decreased this month.';
  } else if (state.dashboard.comparison.direction === 'increase') {
    comparisonText.textContent = `↑ ${comparisonValue.toFixed(1)}% compared to last month`;
    document.getElementById('trend-chip').textContent = 'Your estimated footprint increased this month.';
  } else {
    comparisonText.textContent = '≈ 0.0% compared to last month';
    document.getElementById('trend-chip').textContent = 'Your estimated footprint is stable.';
  }

  const history = state.dashboard.monthlyHistory || [];
  const maxValue = Math.max(...history.map((i) => i.total || 0), 1);
  document.getElementById('bar-chart').innerHTML = history.slice(-6).map((item) => {
    const height = (item.total / maxValue) * 100;
    return `
      <div class="bar-col">
        <div class="bar" style="height:${height}%;"></div>
        <div class="bar-label">${item.month.replace('2026-', '')}</div>
      </div>
    `;
  }).join('');
}

function renderTrack() {
  const category = document.getElementById('activity-category')?.value || 'electricity';
  const formWrap = document.getElementById('activity-form');

  let inner = `
    <div class="field">
      <label>Date</label>
      <input id="track-date" type="date" value="${new Date().toISOString().split('T')[0]}" />
    </div>
  `;

  if (category === 'electricity') {
    inner += `
      <div class="field">
        <label>Monthly kWh consumed</label>
        <input id="electricity-quantity" type="number" min="0" value="120" />
      </div>
      <button class="primary-btn" id="save-activity-btn" type="button">Save electricity activity</button>
    `;
  }

  if (category === 'transport') {
    inner += `
      <div class="field">
        <label>Mode</label>
        <select id="transport-mode">
          <option value="Car">Car</option>
          <option value="Motorcycle/Scooter">Motorcycle / Scooter</option>
          <option value="Bus">Bus</option>
          <option value="Train">Train</option>
          <option value="Auto/Rickshaw">Auto / Rickshaw</option>
          <option value="Bicycle">Bicycle</option>
          <option value="Walking">Walking</option>
        </select>
      </div>
      <div class="field">
        <label>Distance (km)</label>
        <input id="transport-distance" type="number" min="0" step="0.1" value="15" />
      </div>
      <button class="primary-btn" id="save-activity-btn" type="button">Save trip</button>
    `;
  }

  if (category === 'lpg') {
    inner += `
      <div class="field">
        <label>Cylinder size (kg)</label>
        <input id="lpg-cylinder-size" type="number" min="1" step="0.1" value="14.2" />
      </div>
      <div class="field">
        <label>Number of cylinders</label>
        <input id="lpg-cylinders" type="number" min="1" step="1" value="1" />
      </div>
      <button class="primary-btn" id="save-activity-btn" type="button">Save LPG usage</button>
    `;
  }

  if (category === 'food') {
    inner += `
      <div class="field">
        <label>Diet profile</label>
        <select id="food-profile">
          <option value="mostlyVegetarian">Mostly vegetarian</option>
          <option value="vegetarianDairy">Vegetarian with dairy</option>
          <option value="occasionalMeat">Occasional meat</option>
          <option value="regularMeat">Regular meat</option>
          <option value="highMeat">High meat consumption</option>
        </select>
      </div>
      <button class="primary-btn" id="save-activity-btn" type="button">Save dietary profile</button>
    `;
  }

  if (category === 'flight') {
    inner += `
      <div class="field">
        <label>Origin</label>
        <input id="flight-origin" type="text" value="Pune" />
      </div>
      <div class="field">
        <label>Destination</label>
        <input id="flight-destination" type="text" value="Delhi" />
      </div>
      <div class="field">
        <label>Distance (km)</label>
        <input id="flight-distance" type="number" min="0" step="10" value="1200" />
      </div>
      <div class="field">
        <label>Trips</label>
        <input id="flight-trips" type="number" min="1" step="1" value="1" />
      </div>
      <button class="primary-btn" id="save-activity-btn" type="button">Save flight</button>
    `;
  }

  formWrap.innerHTML = inner;

  const saveBtn = document.getElementById('save-activity-btn');
  if (saveBtn) saveBtn.addEventListener('click', saveActivity);
}

async function saveActivity() {
  if (!state.user) return;

  const category = document.getElementById('activity-category').value;
  const payload = { category, date: document.getElementById('track-date')?.value || new Date().toISOString() };

  if (category === 'electricity') {
    const value = Number(document.getElementById('electricity-quantity').value || 0);
    payload.activityType = 'electricity';
    payload.quantity = value;
    payload.unit = 'kWh';
    payload.estimatedCO2e = Number((value * 0.82).toFixed(1));
  }

  if (category === 'transport') {
    const mode = document.getElementById('transport-mode').value;
    const distance = Number(document.getElementById('transport-distance').value || 0);
    payload.activityType = mode;
    payload.quantity = distance;
    payload.unit = 'km';
    payload.mode = mode;

    const factorMap = {
      Car: 2.31,
      'Motorcycle/Scooter': 2.31,
      Bus: 0.105,
      Train: 0.041,
      'Auto/Rickshaw': 0.12,
      Bicycle: 0,
      Walking: 0
    };

    const fuelFactor = factorMap[mode] || 0;
    payload.estimatedCO2e = mode === 'Walking' || mode === 'Bicycle' ? 0 : Number((distance * fuelFactor).toFixed(1));
  }

  if (category === 'lpg') {
    const cylinderSize = Number(document.getElementById('lpg-cylinder-size').value || 0);
    const cylinders = Number(document.getElementById('lpg-cylinders').value || 0);
    payload.activityType = 'lpg';
    payload.quantity = cylinders;
    payload.unit = 'cylinder';
    payload.estimatedCO2e = Number((cylinderSize * cylinders * 2.98).toFixed(1));
  }

  if (category === 'food') {
    const profile = document.getElementById('food-profile').value;
    const dietMap = {
      mostlyVegetarian: 350,
      vegetarianDairy: 430,
      occasionalMeat: 540,
      regularMeat: 710,
      highMeat: 900
    };
    payload.activityType = 'food';
    payload.quantity = 1;
    payload.unit = 'diet';
    payload.dietProfile = profile;
    payload.estimatedCO2e = dietMap[profile] || 350;
  }

  if (category === 'flight') {
    const distance = Number(document.getElementById('flight-distance').value || 0);
    const trips = Number(document.getElementById('flight-trips').value || 1);
    payload.activityType = 'flight';
    payload.quantity = distance;
    payload.unit = 'km';
    payload.estimatedCO2e = Number((distance * 0.00018 * trips).toFixed(1));
  }

  try {
    await apiFetch(`/users/${state.user.id}/activities`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    showToast('Activity saved successfully. Your dashboard has been updated.');
    await loadDashboard(state.user.id);
    showScreen('home');
  } catch (error) {
    showToast(error.message || 'Unable to save activity right now.');
  }
}

function renderRecentActivities() {
  if (!state.dashboard) return;

  const container = document.getElementById('recent-activities');
  const items = state.dashboard.recentActivities || [];

  if (!items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No activities yet</strong>
        <p>Start by adding your first eco activity to see your monthly impact.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map((item) => `
    <div class="list-item">
      <div>
        <strong>${item.category.toUpperCase()} • ${item.activityType}</strong>
        <small>${new Date(item.date).toLocaleDateString()} • ${item.quantity} ${item.unit}</small>
      </div>
      <div class="amount">${Number(item.estimatedCO2e || 0).toFixed(0)} kg</div>
    </div>
  `).join('');
}

function renderInsights() {
  if (!state.user || !state.dashboard) return;

  const insights = state.dashboard.insights || {};
  const largestSource = insights.largestSource || { key: 'transportation', value: 0 };
  const labelMap = {
    transportation: 'Transportation',
    electricity: 'Electricity',
    lpg: 'LPG',
    food: 'Food/Lifestyle',
    flight: 'Flights'
  };

  const largestLabel = labelMap[largestSource.key] || 'Your activities';
  document.getElementById('largest-source-box').innerHTML = `
    <div class="section-header">
      <h3>${largestLabel} is currently your largest estimated emission source.</h3>
    </div>
    <p class="meta">Your ${largestLabel.toLowerCase()} activity contributes approximately <span class="strong">${Number(largestSource.value || 0).toFixed(0)} kg CO₂e</span> this month.</p>
  `;

  const recommendations = insights.recommendations || {};
  const chosen = recommendations[largestSource.key] || recommendations.transportation || [];
  document.getElementById('recommendations-box').innerHTML = chosen.slice(0, 3).map((text, index) => `
    <div class="recommendation">
      <h4>Recommendation ${index + 1}</h4>
      <p>${text}</p>
    </div>
  `).join('');

  const goal = state.dashboard.goal || { targetReduction: 10, progress: 0 };
  const target = Number(state.dashboard.total || 0) * (Number(goal.targetReduction || 10) / 100);
  const progress = Math.min(Number(goal.progress || 0), target);

  document.getElementById('goal-card').innerHTML = `
    <div class="section-header">
      <h3>Current goal: ${goal.targetReduction}% reduction</h3>
    </div>
    <p class="meta">Target reduction: <span class="strong">${target.toFixed(1)} kg CO₂e</span></p>
    <div class="meta">Progress: <span class="strong">${progress.toFixed(1)} kg reduced</span></div>
    <div class="bar" style="height:16px;width:${Math.min((progress / Math.max(target, 1)) * 100, 100)}%;background:linear-gradient(90deg,var(--primary),#7cd8a3);border-radius:999px;margin-top:12px;"></div>
  `;
}

function renderChallenges() {
  const list = document.getElementById('challenge-list');
  const achievementList = document.getElementById('achievement-list');
  const challenges = [
    { id: 'first-step', title: 'First Step', description: 'Complete your environmental profile.', points: 25, completed: true },
    { id: 'seven-day-tracker', title: '7-Day Tracker', description: 'Log activities for seven days in a row.', points: 50, completed: true },
    { id: 'transport-habit', title: 'Public Transport Booster', description: 'Use public transportation twice this week.', points: 60, completed: false },
    { id: 'goal-aim', title: 'Monthly Improver', description: 'Reduce your footprint compared with last month.', points: 100, completed: false }
  ];

  list.innerHTML = challenges.map((challenge) => `
    <div class="challenge-card">
      <div class="top">
        <strong>${challenge.title}</strong>
        <span class="points-pill">+${challenge.points}</span>
      </div>
      <div class="meta">${challenge.description}</div>
      <div class="switch-row" style="padding-bottom:0;">
        <span class="badge">${challenge.completed ? 'Completed' : 'Available'}</span>
        <button class="ghost-btn" type="button" style="width:auto;padding:8px 12px;">${challenge.completed ? 'Claimed' : 'Join'}</button>
      </div>
    </div>
  `).join('');

  achievementList.innerHTML = [
    { title: 'First Step', earned: true },
    { title: '7-Day Tracker', earned: true },
    { title: 'Reduction Starter', earned: false },
    { title: 'Eco Explorer', earned: false }
  ].map((item) => `
    <div class="list-item">
      <div>
        <strong>${item.title}</strong>
        <small>${item.earned ? 'Unlocked' : 'In progress'}</small>
      </div>
      <div class="badge">${item.earned ? '✓' : '•'}</div>
    </div>
  `).join('');
}

function renderProfile() {
  if (!state.user) return;

  document.getElementById('profile-summary-name').textContent = state.user.name;
  document.getElementById('profile-location').textContent = state.user.city;
  document.getElementById('eco-points').textContent = state.user.ecoPoints || 0;
  document.getElementById('profile-edit-name').value = state.user.name;
  document.getElementById('profile-edit-age').value = state.user.ageRange;
  document.getElementById('profile-edit-city').value = state.user.city;
  document.getElementById('profile-edit-units').value = state.user.preferredUnits;
}

async function loginUser() {
  try {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();
    const result = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    state.user = result.user;
    await loadDashboard(state.user.id);
    renderRecentActivities();
    showScreen('home');
  } catch (error) {
    showToast(error.message || 'Login failed. Please try again.');
  }
}

async function registerUser() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value.trim();

  if (!name || !email || !password) {
    showToast('Please fill all signup fields.');
    return;
  }

  try {
    const result = await apiFetch('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });

    state.user = result.user;
    showScreen('onboarding');
  } catch (error) {
    showToast(error.message || 'Unable to create account.');
  }
}

async function finishOnboarding() {
  const user = state.user;
  if (!user) return;

  const payload = {
    name: document.getElementById('profile-name').value.trim() || user.name,
    ageRange: document.getElementById('profile-age').value,
    city: document.getElementById('profile-city').value.trim() || 'Unknown',
    householdSize: Number(document.getElementById('profile-household').value || 1),
    preferredUnits: document.getElementById('profile-units').value,
    transportInfo: document.getElementById('profile-transport').value,
    electricityKwh: Number(document.getElementById('electricity-kwh').value || 0),
    previousMonthKwh: Number(document.getElementById('electricity-prev-kwh').value || 0),
    lpgCylinderSize: Number(document.getElementById('lpg-size').value || 14.2),
    lpgFrequencyDays: Number(document.getElementById('lpg-frequency').value || 30)
  };

  try {
    state.user = (await apiFetch(`/users/${user.id}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })).user;

    const initialActivities = [
      {
        category: 'electricity',
        activityType: 'electricity',
        quantity: payload.electricityKwh,
        unit: 'kWh',
        date: new Date().toISOString(),
        estimatedCO2e: Number((payload.electricityKwh * 0.82).toFixed(1))
      },
      {
        category: 'lpg',
        activityType: 'lpg',
        quantity: 1,
        unit: 'cylinder',
        date: new Date().toISOString(),
        estimatedCO2e: Number((payload.lpgCylinderSize * 2.98).toFixed(1))
      }
    ];

    for (const item of initialActivities) {
      await apiFetch(`/users/${state.user.id}/activities`, {
        method: 'POST',
        body: JSON.stringify(item)
      });
    }

    await loadDashboard(state.user.id);
    showScreen('home');
  } catch (error) {
    showToast(error.message || 'Unable to finish setup.');
  }
}

async function saveProfile() {
  if (!state.user) return;

  const payload = {
    name: document.getElementById('profile-edit-name').value.trim(),
    ageRange: document.getElementById('profile-edit-age').value,
    city: document.getElementById('profile-edit-city').value.trim(),
    preferredUnits: document.getElementById('profile-edit-units').value
  };

  try {
    state.user = (await apiFetch(`/users/${state.user.id}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    })).user;
    showToast('Profile updated successfully.');
    renderProfile();
  } catch (error) {
    showToast(error.message || 'Unable to save profile.');
  }
}

async function logoutUser() {
  state.user = null;
  state.dashboard = null;
  showScreen('auth');
}

async function deleteActivityRecords() {
  if (!state.user) return;

  try {
    const result = await apiFetch(`/users/${state.user.id}/activities`);
    const deletes = result.activities || [];
    for (const item of deletes) {
      await fetch(`${API_BASE}/users/${state.user.id}/activities/${item.id}`, { method: 'DELETE' });
    }
    await loadDashboard(state.user.id);
    showToast('Activity records deleted.');
  } catch (error) {
    showToast(error.message || 'Unable to delete activity records.');
  }
}

function bindEvents() {
  document.querySelectorAll('[data-auth-tab]').forEach((button) => {
    button.addEventListener('click', () => setAuthTab(button.dataset.authTab));
  });

  document.getElementById('login-btn').addEventListener('click', loginUser);
  document.getElementById('signup-btn').addEventListener('click', registerUser);
  document.getElementById('finish-onboarding-btn').addEventListener('click', finishOnboarding);
  document.getElementById('save-profile-btn').addEventListener('click', saveProfile);
  document.getElementById('logout-btn').addEventListener('click', logoutUser);
  document.getElementById('delete-data-btn').addEventListener('click', deleteActivityRecords);
  document.getElementById('activity-category').addEventListener('change', renderTrack);
  document.querySelectorAll('.nav-item').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.screen;
      if (target === 'home' && state.user) {
        loadDashboard(state.user.id);
      }
      if (target === 'track') renderTrack();
      if (target === 'insights' && state.user) renderInsights();
      if (target === 'profile' && state.user) renderProfile();
      if (target === 'challenges') renderChallenges();
      showScreen(target);
    });
  });

  document.getElementById('gps-toggle').addEventListener('click', () => {
    const toggle = document.getElementById('gps-toggle');
    toggle.classList.toggle('on');
  });

  document.getElementById('privacy-toggle').addEventListener('click', () => {
    const toggle = document.getElementById('privacy-toggle');
    toggle.classList.toggle('on');
  });
}

async function initializeApp() {
  bindEvents();
  setAuthTab('login');
  setTimeout(() => showScreen('auth'), 1200);

  try {
    const response = await apiFetch('/data');
    if (response.users && response.users.length) {
      const demoUser = response.users[0];
      state.user = demoUser;
      await loadDashboard(demoUser.id);
      renderRecentActivities();
      showScreen('home');
    }
  } catch (error) {
    console.warn('Demo data not available yet.', error.message);
  }
}

document.addEventListener('DOMContentLoaded', initializeApp);
