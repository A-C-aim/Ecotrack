from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'ecotrack.db')
PUBLIC_DIR = os.path.join(BASE_DIR, 'public')

app = Flask(__name__, static_folder=PUBLIC_DIR, static_url_path='')


def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_db_connection()
    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT UNIQUE,
            password TEXT,
            age_range TEXT,
            city TEXT,
            household_size INTEGER,
            preferred_units TEXT,
            transport_info TEXT,
            electricity_kwh REAL,
            previous_month_kwh REAL,
            lpg_cylinder_size REAL,
            lpg_frequency_days INTEGER,
            eco_points INTEGER,
            gps_enabled INTEGER,
            privacy_mode INTEGER,
            created_at TEXT
        )
        '''
    )

    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS activities (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            category TEXT,
            activity_type TEXT,
            quantity REAL,
            unit TEXT,
            activity_date TEXT,
            estimated_co2e REAL,
            mode TEXT,
            vehicle_name TEXT,
            diet_profile TEXT
        )
        '''
    )

    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS goals (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            target_reduction REAL,
            start_date TEXT,
            end_date TEXT,
            progress REAL,
            status TEXT
        )
        '''
    )

    conn.execute(
        '''
        CREATE TABLE IF NOT EXISTS monthly_history (
            month TEXT PRIMARY KEY,
            transportation REAL,
            electricity REAL,
            lpg REAL,
            food REAL,
            flight REAL,
            total REAL
        )
        '''
    )

    count = conn.execute('SELECT COUNT(*) as c FROM users').fetchone()['c']
    if count == 0:
        demo_user = {
            'id': 'demo-user',
            'name': 'Aarav Mehta',
            'email': 'demo@ecotrack.test',
            'password': 'demo123',
            'age_range': '25-34',
            'city': 'Pune, India',
            'household_size': 3,
            'preferred_units': 'metric',
            'transport_info': 'mixed',
            'electricity_kwh': 120,
            'previous_month_kwh': 132,
            'lpg_cylinder_size': 14.2,
            'lpg_frequency_days': 30,
            'eco_points': 520,
            'gps_enabled': 1,
            'privacy_mode': 1,
            'created_at': datetime.utcnow().isoformat()
        }
        conn.execute(
            '''INSERT INTO users (id, name, email, password, age_range, city, household_size, preferred_units,
            transport_info, electricity_kwh, previous_month_kwh, lpg_cylinder_size, lpg_frequency_days,
            eco_points, gps_enabled, privacy_mode, created_at)
            VALUES (:id, :name, :email, :password, :age_range, :city, :household_size, :preferred_units,
            :transport_info, :electricity_kwh, :previous_month_kwh, :lpg_cylinder_size, :lpg_frequency_days,
            :eco_points, :gps_enabled, :privacy_mode, :created_at)''',
            demo_user,
        )

        demo_activities = [
            ('act-1', 'demo-user', 'electricity', 'electricity', 120, 'kWh', '2026-09-07', 98.4, None, None, None),
            ('act-2', 'demo-user', 'transport', 'motorcycle', 28, 'km', '2026-09-09', 18.2, 'Motorcycle', 'Royal Enfield Classic', None),
            ('act-3', 'demo-user', 'transport', 'bus', 15, 'km', '2026-09-12', 1.6, 'Bus', None, None),
            ('act-4', 'demo-user', 'lpg', 'lpg', 1, 'cylinder', '2026-09-14', 42.3, None, None, None),
            ('act-5', 'demo-user', 'food', 'food', 1, 'diet', '2026-09-16', 430, None, None, 'vegetarianDairy'),
            ('act-6', 'demo-user', 'transport', 'car', 35, 'km', '2026-09-18', 17.8, 'Car', 'Swift DZire', None),
        ]
        conn.executemany(
            '''INSERT INTO activities (id, user_id, category, activity_type, quantity, unit, activity_date,
            estimated_co2e, mode, vehicle_name, diet_profile)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            demo_activities,
        )

        default_goal = {
            'id': 'goal-1',
            'user_id': 'demo-user',
            'target_reduction': 10,
            'start_date': '2026-09-01',
            'end_date': '2026-09-30',
            'progress': 18.2,
            'status': 'active',
        }
        conn.execute(
            '''INSERT INTO goals (id, user_id, target_reduction, start_date, end_date, progress, status)
            VALUES (:id, :user_id, :target_reduction, :start_date, :end_date, :progress, :status)''',
            default_goal,
        )

    history_count = conn.execute('SELECT COUNT(*) as c FROM monthly_history').fetchone()['c']
    if history_count == 0:
        monthly_history = [
            ('2026-06', 140, 94, 52, 58, 0, 344),
            ('2026-07', 155, 78, 46, 60, 0, 339),
            ('2026-08', 163, 88, 54, 62, 0, 367),
            ('2026-09', 149, 98, 42, 43, 0, 332),
        ]
        conn.executemany(
            '''INSERT INTO monthly_history (month, transportation, electricity, lpg, food, flight, total)
            VALUES (?, ?, ?, ?, ?, ?, ?)''',
            monthly_history,
        )

    conn.commit()
    conn.close()


def row_to_dict(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    if row is None:
        return None
    return {key: row[key] for key in row.keys()}


def user_row_to_dict(row):
    data = row_to_dict(row)
    if data is None:
        return None
    data['gpsEnabled'] = bool(data.pop('gps_enabled'))
    data['privacyMode'] = bool(data.pop('privacy_mode'))
    data['ageRange'] = data.pop('age_range')
    data['householdSize'] = data.pop('household_size')
    data['preferredUnits'] = data.pop('preferred_units')
    data['transportInfo'] = data.pop('transport_info')
    data['electricityKwh'] = data.pop('electricity_kwh')
    data['previousMonthKwh'] = data.pop('previous_month_kwh')
    data['lpgCylinderSize'] = data.pop('lpg_cylinder_size')
    data['lpgFrequencyDays'] = data.pop('lpg_frequency_days')
    data['ecoPoints'] = data.pop('eco_points')
    data['createdAt'] = data.pop('created_at')
    return data


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM users WHERE lower(email) = lower(?)', (email,)).fetchone()
    conn.close()
    return user_row_to_dict(row)


def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()
    conn.close()
    return user_row_to_dict(row)


def create_user(name: str, email: str, password: str) -> Dict[str, Any]:
    user_id = f'user-{int(datetime.utcnow().timestamp() * 1000)}'
    conn = get_db_connection()
    conn.execute(
        '''INSERT INTO users (id, name, email, password, age_range, city, household_size, preferred_units,
        transport_info, electricity_kwh, previous_month_kwh, lpg_cylinder_size, lpg_frequency_days,
        eco_points, gps_enabled, privacy_mode, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            user_id,
            name,
            email,
            password,
            '25-34',
            'Not set',
            1,
            'metric',
            'mixed',
            120,
            0,
            14.2,
            30,
            120,
            1,
            1,
            datetime.utcnow().isoformat(),
        ),
    )
    conn.commit()
    conn.close()
    return get_user_by_id(user_id)


def update_user_profile(user_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_db_connection()
    current = get_user_by_id(user_id)
    if not current:
        conn.close()
        return None

    updated = {**current, **payload}
    conn.execute(
        '''UPDATE users SET
            name = ?, age_range = ?, city = ?, household_size = ?, preferred_units = ?, transport_info = ?,
            electricity_kwh = ?, previous_month_kwh = ?, lpg_cylinder_size = ?, lpg_frequency_days = ?,
            eco_points = ?, gps_enabled = ?, privacy_mode = ?
            WHERE id = ?''',
        (
            updated.get('name'),
            updated.get('ageRange'),
            updated.get('city'),
            updated.get('householdSize'),
            updated.get('preferredUnits'),
            updated.get('transportInfo'),
            updated.get('electricityKwh'),
            updated.get('previousMonthKwh'),
            updated.get('lpgCylinderSize'),
            updated.get('lpgFrequencyDays'),
            updated.get('ecoPoints'),
            1 if updated.get('gpsEnabled') else 0,
            1 if updated.get('privacyMode') else 0,
            user_id,
        ),
    )
    conn.commit(); conn.close()
    return get_user_by_id(user_id)


def compute_breakdown(activities: List[Dict[str, Any]]) -> Dict[str, float]:
    totals = {'transportation': 0.0, 'electricity': 0.0, 'lpg': 0.0, 'food': 0.0, 'flight': 0.0}
    for item in activities:
        category = item.get('category')
        value = float(item.get('estimatedCO2e') or item.get('estimated_co2e') or 0)
        if category == 'transport':
            totals['transportation'] += value
        elif category == 'electricity':
            totals['electricity'] += value
        elif category == 'lpg':
            totals['lpg'] += value
        elif category == 'food':
            totals['food'] += value
        elif category == 'flight':
            totals['flight'] += value
    return totals


def get_activities_for_user(user_id: str) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    rows = conn.execute('SELECT * FROM activities WHERE user_id = ? ORDER BY datetime(activity_date) DESC', (user_id,)).fetchall()
    conn.close()
    return [
        {
            'id': row['id'],
            'userId': row['user_id'],
            'category': row['category'],
            'activityType': row['activity_type'],
            'quantity': row['quantity'],
            'unit': row['unit'],
            'date': row['activity_date'],
            'estimatedCO2e': row['estimated_co2e'],
            'mode': row['mode'],
            'vehicleName': row['vehicle_name'],
            'dietProfile': row['diet_profile'],
        }
        for row in rows
    ]


def add_activity_for_user(user_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    activity_id = f'act-{int(datetime.utcnow().timestamp() * 1000)}'
    conn = get_db_connection()
    conn.execute(
        '''INSERT INTO activities (id, user_id, category, activity_type, quantity, unit, activity_date,
        estimated_co2e, mode, vehicle_name, diet_profile)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
        (
            activity_id,
            user_id,
            payload.get('category'),
            payload.get('activityType') or payload.get('category'),
            payload.get('quantity') or 0,
            payload.get('unit') or 'units',
            payload.get('date') or datetime.utcnow().isoformat(),
            payload.get('estimatedCO2e') or 0,
            payload.get('mode'),
            payload.get('vehicleName'),
            payload.get('dietProfile'),
        ),
    )
    conn.execute('UPDATE users SET eco_points = eco_points + 25 WHERE id = ?', (user_id,))
    conn.commit()
    conn.close()
    return get_activity_by_id(activity_id)


def get_activity_by_id(activity_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM activities WHERE id = ?', (activity_id,)).fetchone()
    conn.close()
    if row is None:
        return None
    return {
        'id': row['id'],
        'userId': row['user_id'],
        'category': row['category'],
        'activityType': row['activity_type'],
        'quantity': row['quantity'],
        'unit': row['unit'],
        'date': row['activity_date'],
        'estimatedCO2e': row['estimated_co2e'],
        'mode': row['mode'],
        'vehicleName': row['vehicle_name'],
        'dietProfile': row['diet_profile'],
    }


def delete_activity(user_id: str, activity_id: str) -> bool:
    conn = get_db_connection()
    cursor = conn.execute('DELETE FROM activities WHERE id = ? AND user_id = ?', (activity_id, user_id))
    conn.commit()
    conn.close()
    return cursor.rowcount > 0


def compute_insights(user_id: str, breakdown: Dict[str, float]) -> Dict[str, Any]:
    largest_key, largest_value = max(breakdown.items(), key=lambda item: item[1])
    label_map = {
        'transportation': 'Transportation',
        'electricity': 'Electricity',
        'lpg': 'LPG',
        'food': 'Food/Lifestyle',
        'flight': 'Flights',
    }
    recommendations = {
        'transportation': [
            'Consider public transport for selected trips and combine errands into one journey.',
            'Walk or cycle for short distances where practical and safe.',
            'Maintain proper tyre pressure and vehicle efficiency for lower fuel use.'
        ],
        'electricity': [
            'Reduce unnecessary appliance usage and switch off devices when not required.',
            'Track monthly electricity consumption to spot gradual increases early.',
            'Move to energy-efficient appliances when replacements are needed.'
        ],
        'lpg': [
            'Use lids while cooking and match flame size to cookware to reduce gas waste.',
            'Batch-cook meals to reduce repeated heating cycles.',
            'Maintain cooking appliances regularly for efficient fuel use.'
        ],
        'food': [
            'Increase plant-based meals where practical and reduce meat-heavy dishes.',
            'Focus on seasonal and local food choices when possible.',
            'Avoid food waste to lower your overall footprint.'
        ],
        'flight': [
            'Replace some flights with rail or bus when practical.',
            'Plan destination travel in a more efficient way.',
            'Keep track of distance and trip count to watch progress over time.'
        ],
    }
    return {
        'largestSource': {'key': largest_key, 'value': largest_value},
        'largestLabel': label_map.get(largest_key, 'Your activities'),
        'recommendations': recommendations,
    }


def get_dashboard_for_user(user_id: str) -> Dict[str, Any]:
    activities = get_activities_for_user(user_id)
    breakdown = compute_breakdown(activities)
    total = sum(breakdown.values())

    conn = get_db_connection()
    history = conn.execute('SELECT * FROM monthly_history ORDER BY month ASC').fetchall()
    conn.close()
    history_list = [
        {
            'month': row['month'],
            'transportation': row['transportation'],
            'electricity': row['electricity'],
            'lpg': row['lpg'],
            'food': row['food'],
            'flight': row['flight'],
            'total': row['total'],
        }
        for row in history
    ]

    last_month_total = history_list[-2]['total'] if len(history_list) >= 2 else total
    change = ((total - last_month_total) / max(last_month_total, 1)) * 100
    comparison = {
        'changePercent': round(change, 1),
        'direction': 'decrease' if change < 0 else 'increase' if change > 0 else 'stable',
    }

    goal = get_latest_goal(user_id)
    latest_goal = {'targetReduction': 10, 'progress': 0}
    if goal:
        latest_goal = {'targetReduction': goal.get('targetReduction', 10), 'progress': goal.get('progress', 0)}

    dashboard = {
        'total': round(total, 1),
        'breakdown': {key: round(value, 1) for key, value in breakdown.items()},
        'comparison': comparison,
        'recentActivities': activities[:6],
        'monthlyHistory': history_list,
        'insights': compute_insights(user_id, breakdown),
        'goal': latest_goal,
    }
    return dashboard


def save_goal(user_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    goal_id = f'goal-{int(datetime.utcnow().timestamp() * 1000)}'
    target_reduction = float(payload.get('targetReduction') or 10)
    start_date = payload.get('startDate') or datetime.utcnow().date().isoformat()
    end_date = payload.get('endDate') or (datetime.utcnow() + timedelta(days=30)).date().isoformat()
    progress = float(payload.get('progress') or 0)
    conn = get_db_connection()
    conn.execute('DELETE FROM goals WHERE user_id = ?', (user_id,))
    conn.execute(
        '''INSERT INTO goals (id, user_id, target_reduction, start_date, end_date, progress, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)''',
        (goal_id, user_id, target_reduction, start_date, end_date, progress, 'active'),
    )
    conn.commit(); conn.close()
    return {'id': goal_id, 'userId': user_id, 'targetReduction': target_reduction, 'startDate': start_date, 'endDate': end_date, 'progress': progress, 'status': 'active'}


def get_latest_goal(user_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    row = conn.execute('SELECT * FROM goals WHERE user_id = ? ORDER BY start_date DESC LIMIT 1', (user_id,)).fetchone()
    conn.close()
    if row is None:
        return None
    return {
        'id': row['id'],
        'userId': row['user_id'],
        'targetReduction': row['target_reduction'],
        'startDate': row['start_date'],
        'endDate': row['end_date'],
        'progress': row['progress'],
        'status': row['status'],
    }


@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'app': 'EcoTrack', 'database': 'SQLite ready'})


@app.route('/api/data')
def data_snapshot():
    conn = get_db_connection()
    users = conn.execute('SELECT * FROM users').fetchall()
    activities = conn.execute('SELECT * FROM activities').fetchall()
    goals = conn.execute('SELECT * FROM goals').fetchall()
    history = conn.execute('SELECT * FROM monthly_history').fetchall()
    conn.close()
    return jsonify({
        'users': [user_row_to_dict(row) for row in users],
        'activities': [
            {
                'id': row['id'], 'userId': row['user_id'], 'category': row['category'], 'activityType': row['activity_type'],
                'quantity': row['quantity'], 'unit': row['unit'], 'date': row['activity_date'], 'estimatedCO2e': row['estimated_co2e'],
                'mode': row['mode'], 'vehicleName': row['vehicle_name'], 'dietProfile': row['diet_profile']
            }
            for row in activities
        ],
        'goals': [
            {
                'id': row['id'], 'userId': row['user_id'], 'targetReduction': row['target_reduction'],
                'startDate': row['start_date'], 'endDate': row['end_date'], 'progress': row['progress'], 'status': row['status']
            }
            for row in goals
        ],
        'monthlyHistory': [
            {
                'month': row['month'], 'transportation': row['transportation'], 'electricity': row['electricity'],
                'lpg': row['lpg'], 'food': row['food'], 'flight': row['flight'], 'total': row['total']
            }
            for row in history
        ],
    })


@app.route('/api/auth/signup', methods=['POST'])
def signup():
    payload = request.get_json(silent=True) or {}
    name = (payload.get('name') or '').strip()
    email = (payload.get('email') or '').strip()
    password = (payload.get('password') or '').strip()
    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required.'}), 400
    if get_user_by_email(email):
        return jsonify({'error': 'User already exists.'}), 409
    user = create_user(name, email, password)
    return jsonify({'user': user}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    payload = request.get_json(silent=True) or {}
    email = (payload.get('email') or '').strip()
    password = (payload.get('password') or '').strip()
    user = get_user_by_email(email)
    if not user or user.get('password') != password:
        return jsonify({'error': 'Invalid email or password.'}), 401
    user.pop('password', None)
    return jsonify({'user': user})


@app.route('/api/users/<user_id>', methods=['GET'])
def user_detail(user_id):
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    user.pop('password', None)
    return jsonify({'user': user})


@app.route('/api/users/<user_id>/profile', methods=['PUT'])
def update_profile(user_id):
    payload = request.get_json(silent=True) or {}
    user = update_user_profile(user_id, payload)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    user.pop('password', None)
    return jsonify({'user': user})


@app.route('/api/users/<user_id>/activities', methods=['GET'])
def get_activities(user_id):
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'activities': get_activities_for_user(user_id)})


@app.route('/api/users/<user_id>/activities', methods=['POST'])
def create_activity(user_id):
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    payload = request.get_json(silent=True) or {}
    activity = add_activity_for_user(user_id, payload)
    return jsonify({'activity': activity}), 201


@app.route('/api/users/<user_id>/activities/<activity_id>', methods=['DELETE'])
def delete_activity_route(user_id, activity_id):
    ok = delete_activity(user_id, activity_id)
    if not ok:
        return jsonify({'error': 'Activity not found'}), 404
    return jsonify({'deleted': True})


@app.route('/api/users/<user_id>/dashboard', methods=['GET'])
def dashboard(user_id):
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    dashboard_data = get_dashboard_for_user(user_id)
    return jsonify(dashboard_data)


@app.route('/api/users/<user_id>/insights', methods=['GET'])
def insights(user_id):
    user = get_user_by_id(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    breakdown = compute_breakdown(get_activities_for_user(user_id))
    return jsonify(compute_insights(user_id, breakdown))


@app.route('/api/users/<user_id>/goals', methods=['PUT'])
def save_user_goal(user_id):
    payload = request.get_json(silent=True) or {}
    return jsonify({'goal': save_goal(user_id, payload)})


@app.route('/api/challenges')
def challenges():
    return jsonify({
        'challenges': [
            {'id': 'first-step', 'title': 'First Step', 'description': 'Complete your environmental profile.', 'points': 25, 'completed': True},
            {'id': 'seven-day-tracker', 'title': '7-Day Tracker', 'description': 'Log activities for seven days in a row.', 'points': 50, 'completed': True},
            {'id': 'transport-habit', 'title': 'Public Transport Booster', 'description': 'Use public transportation twice this week.', 'points': 60, 'completed': False},
            {'id': 'goal-aim', 'title': 'Monthly Improver', 'description': 'Reduce your footprint compared with last month.', 'points': 100, 'completed': False},
        ]
    })


@app.route('/api/reset-demo', methods=['POST'])
def reset_demo():
    init_db()
    return jsonify({'message': 'Demo data reset'})


@app.route('/')
def index():
    return send_from_directory(PUBLIC_DIR, 'index.html')


@app.after_request
def add_cache_header(response):
    response.headers['Cache-Control'] = 'no-store'
    return response


if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=3000)
