# EcoTrack Project Guide

## 1. What languages are used?

This project uses a simple full-stack web app architecture:

- Python
  - Main backend logic
  - Runs the web server using Flask
  - Handles API routes and database operations
- HTML
  - Builds the web page structure
- CSS
  - Styles the app and makes it responsive
- JavaScript
  - Connects frontend to backend
  - Handles screen switching, forms, and dashboard updates
- SQLite
  - Stores user data, activities, goals, and monthly history

### Main files
- `app.py` – Python backend server and DB logic
- `public/index.html` – front-end layout
- `public/styles.css` – page styling and animation
- `public/app.js` – browser logic and API calls
- `ecotrack.db` – SQLite database file
- `requirements.txt` – Python dependency list

---

## 2. How the app works

### Frontend flow
1. The browser loads `public/index.html`.
2. The page loads `public/styles.css` for design.
3. The page loads `public/app.js` for interaction logic.
4. JavaScript calls backend API endpoints such as:
   - `/api/auth/login`
   - `/api/users/demo-user/dashboard`
   - `/api/users/demo-user/activities`
5. The user sees results on the dashboard without reloading the page.

### Backend flow
1. `app.py` creates a Flask app.
2. It connects to SQLite using `sqlite3`.
3. It defines routes like:
   - `/api/health`
   - `/api/data`
   - `/api/auth/login`
   - `/api/auth/signup`
   - `/api/users/<user_id>/dashboard`
   - `/api/users/<user_id>/activities`
4. The backend fetches data, inserts activities, updates profile and calculates totals.
5. The dashboard data is returned as JSON.

### Database flow
The app stores data in tables such as:
- `users`
- `activities`
- `goals`
- `monthly_history`

Each activity record contains:
- user id
- category
- activity type
- quantity
- unit
- date
- estimated CO₂ value

---

## 3. Project architecture summary

Python + Flask handles the server and business logic.
JavaScript handles the interface and API calls.
SQLite stores the data.
HTML and CSS create the UI.

So the app is a classic client-server structure:

- Client: browser + JavaScript + HTML + CSS
- Server: Flask in Python
- Database: SQLite

---

## 4. How the code structure works

### `app.py`
This file is the heart of the project.
It does the following:
- sets up the Flask app
- creates the database
- seeds demo data
- defines API routes
- reads and writes user records
- calculates carbon-footprint breakdowns
- returns dashboard insights

Important functions:
- `init_db()` – creates tables and demo data
- `create_user()` – creates account
- `get_user_by_email()` – login check
- `add_activity_for_user()` – saves new activity
- `compute_breakdown()` – calculates categories like transportation and electricity
- `get_dashboard_for_user()` – builds JSON for dashboard

### `public/index.html`
This file contains all screens:
- splash screen
- login/signup screen
- onboarding screen
- home dashboard
- track activities
- insights
- challenges
- profile

### `public/styles.css`
This file styles the app:
- colors
- layout
- buttons
- cards
- responsiveness
- animations

### `public/app.js`
This file manages the user experience:
- screen navigation
- login and signup actions
- dashboard rendering
- form creation and saving of activities
- API requests and display updates

---

## 5. All commands and what they do

### 1. Install project dependencies
```bash
python3 -m pip install -r requirements.txt
```
Explanation:
- Installs Flask from `requirements.txt`
- Required before running the app

### 2. Run the project
```bash
python3 app.py
```
Explanation:
- Starts the Flask server
- Opens the app on http://127.0.0.1:3000

### 3. Check if the server is alive
```bash
curl http://127.0.0.1:3000/api/health
```
Explanation:
- Sends a request to the backend health endpoint
- Returns JSON status like `ok`

### 4. Get the dashboard data
```bash
curl http://127.0.0.1:3000/api/users/demo-user/dashboard
```
Explanation:
- Fetches the current carbon footprint summary for the demo user
- Shows total CO₂, category totals, insights, and recent activities

### 5. Add a new activity
```bash
curl -X POST http://127.0.0.1:3000/api/users/demo-user/activities \
  -H "Content-Type: application/json" \
  -d '{"category":"transport","activityType":"Bus","quantity":25,"unit":"km","date":"2026-09-22","estimatedCO2e":2.6,"mode":"Bus"}'
```
Explanation:
- Sends a new activity record to the database
- Updates the user's emission totals automatically

### 6. Login to the app
The app uses demo credentials:
- Email: `demo@ecotrack.test`
- Password: `demo123`

When the browser sends:
```bash
curl -X POST http://127.0.0.1:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@ecotrack.test","password":"demo123"}'
```
It returns the user JSON.

---

## 6. How the API works

### Example endpoint
`/api/users/<user_id>/dashboard`

This endpoint:
1. checks whether the user exists
2. loads all activities of that user
3. calculates category totals
4. compares with past month data
5. returns a JSON dashboard object

### Example response structure
```json
{
  "total": 2142,
  "breakdown": {
    "transportation": 158,
    "electricity": 1427,
    "lpg": 127,
    "food": 430
  },
  "comparison": {
    "changePercent": 483.7,
    "direction": "increase"
  }
}
```

---

## 7. Why this app works

This project is a small but complete web application because:
- the browser shows the UI
- JavaScript makes API calls
- Flask handles logic
- SQLite stores the data
- calculations happen in Python

That is the standard structure of modern lightweight web apps.

---

## 8. How to run the project on your machine

1. Open terminal in the project folder.
2. Run:
```bash
python3 -m pip install -r requirements.txt
```
3. Start the app:
```bash
python3 app.py
```
4. Open in browser:
```text
http://127.0.0.1:3000
```
5. Login with demo account:
- Email: `demo@ecotrack.test`
- Password: `demo123`

---

## 9. Troubleshooting

### Problem: app does not start
Check if Flask is installed:
```bash
python3 -m pip install -r requirements.txt
```

### Problem: page loads but nothing updates
Check that the API is responding:
```bash
curl http://127.0.0.1:3000/api/health
```

### Problem: dashboard shows zero
This means the database may not have activities yet or the API call is failing.
Use:
```bash
curl http://127.0.0.1:3000/api/users/demo-user/dashboard
```

---

## 10. Final summary

EcoTrack is built with:
- Python for backend and calculations
- Flask for the web server
- SQLite for database storage
- HTML for layout
- CSS for design and animation
- JavaScript for frontend behavior

This combination is lightweight, fast, and easy to run on a local machine.

If you want to extend the project further, you can add:
- login with password hashing
- graphs with Chart.js
- user registration with real authentication
- deployment on Render or Heroku
- MongoDB or PostgreSQL migration for production
