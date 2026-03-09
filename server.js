import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8081;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_life_rpg_key_change_me_in_prod';

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files (the SPA)
app.use(express.static(__dirname));

// Database Setup
const db = new Database('lifeRPG.db');
db.pragma('journal_mode = WAL');

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS game_state (
    user_id INTEGER PRIMARY KEY,
    state_json TEXT NOT NULL,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Prepared statements
const insertUser = db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
const getUserByUsername = db.prepare('SELECT * FROM users WHERE username = ?');
const getGameState = db.prepare('SELECT state_json FROM game_state WHERE user_id = ?');
const upsertGameState = db.prepare(`
  INSERT INTO game_state (user_id, state_json, last_updated) 
  VALUES (?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(user_id) DO UPDATE SET 
    state_json = excluded.state_json,
    last_updated = CURRENT_TIMESTAMP
`);

// Authentication Middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) return res.status(401).json({ error: 'Missing token' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid or expired token' });
        req.user = user;
        next();
    });
}

// ── API Routes ─────────────────────────────────────────────────────────────

app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    try {
        const hash = await bcrypt.hash(password, 10);
        const result = insertUser.run(username, hash);
        res.status(201).json({ message: 'User registered successfully', userId: result.lastInsertRowid });
    } catch (err) {
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            res.status(409).json({ error: 'Username already exists' });
        } else {
            console.error(err);
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

    try {
        const user = getUserByUsername.get(username);
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });

        // Also fetch their state to return immediately on login to speed up boot
        const stateRow = getGameState.get(user.id);
        const stateData = stateRow ? JSON.parse(stateRow.state_json) : null;

        res.json({ token, username: user.username, state: stateData });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/state', authenticateToken, (req, res) => {
    try {
        const row = getGameState.get(req.user.id);
        if (row) {
            res.json({ state: JSON.parse(row.state_json) });
        } else {
            res.json({ state: null });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/state', authenticateToken, (req, res) => {
    const { state } = req.body;
    if (!state) return res.status(400).json({ error: 'No state provided' });

    try {
        upsertGameState.run(req.user.id, JSON.stringify(state));
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Ascend running on http://localhost:${PORT}`);
});
