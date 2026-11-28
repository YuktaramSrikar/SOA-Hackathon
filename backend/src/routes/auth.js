const express = require('express');
const db = require('../db');
const { signToken, requireAuth, bcrypt } = require('../auth');

function createAuthRouter() {
  const router = express.Router();

  router.post('/auth/login', async (req, res) => {
    try {
      const { email, password, role } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const [rows] = await db.query(
        'SELECT id, name, email, password_hash, role, active FROM users WHERE email = ?',
        [email.trim().toLowerCase()]
      );
      if (!rows.length || !rows[0].active) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const user = rows[0];
      if (role && user.role !== role.toUpperCase()) {
        return res.status(403).json({ message: `This account is not registered as ${role}` });
      }
      if (!await bcrypt.compare(password, user.password_hash)) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
      return res.json({ token: signToken(safeUser), user: safeUser });
    } catch (error) {
      console.error('Authentication failed:', error);
      return res.status(500).json({ message: 'Login failed' });
    }
  });

  router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));
  return router;
}

module.exports = { createAuthRouter };
