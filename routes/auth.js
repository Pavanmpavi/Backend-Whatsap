const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database'); // your db connection
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';

// ✅ Register user
router.post('/register', async (req, res) => {
  try {
const { display_name, email, password, whatsapp_msisdn } = req.body;

    // hash password
const hashedPassword = await bcrypt.hash(password, 10);

    // check if email already exists
    const existingUser = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // insert new user (matching your DB columns)
    const result = await db.query(
  'INSERT INTO users (display_name, email, password_hash, whatsapp_msisdn, created_at, last_seen_at) VALUES ($1, $2, $3, $4, NOW(), NOW())',
  [display_name, email, hashedPassword, whatsapp_msisdn]
);

    res.json({ message: 'User registered successfully', user: result.rows[0] });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});


// ✅ Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });

    res.json({
      token,
      user: {
        id: user.id,
        display_name: user.display_name,
        email: user.email,
        role:["user"]
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});


// ✅ Protected route example
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const result = await db.query('SELECT id, name, email FROM users WHERE id = $1', [decoded.id]);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = { router };
