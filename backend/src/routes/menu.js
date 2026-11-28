const express = require('express');
const db = require('../db');
const { requireAuth, allowRoles } = require('../auth');

function createMenuRouter() {
  const router = express.Router();

  router.get('/menu', async (req, res) => {
    try {
      const { category, available } = req.query;
      let sql = 'SELECT id, name, category, description, price, rating, available, veg, image FROM menu_items';
      const params = [];
      const where = [];
      if (category) { where.push('category = ?'); params.push(category); }
      if (available === 'true') where.push('available = 1');
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' ORDER BY rating DESC, id ASC';

      const [rows] = await db.query(sql, params);
      return res.json(rows);
    } catch (error) {
      console.error('Could not load menu:', error);
      return res.status(500).json({ message: 'Could not load menu' });
    }
  });

  router.get('/menu/:id', async (req, res) => {
    try {
      const [rows] = await db.query(
        'SELECT id, name, category, description, price, rating, available, veg, image FROM menu_items WHERE id = ?',
        [req.params.id]
      );
      if (!rows.length) return res.status(404).json({ message: 'Menu item not found' });
      return res.json(rows[0]);
    } catch (error) {
      console.error('Could not load menu item:', error);
      return res.status(500).json({ message: 'Could not load menu item' });
    }
  });

  router.post('/menu', requireAuth, allowRoles('ADMIN'), async (req, res) => {
    try {
      const {
        name, category, description = '', price, rating = 4.5,
        available = true, veg = true, image = ''
      } = req.body;
      if (!name || !category || price == null) {
        return res.status(400).json({ message: 'name, category and price are required' });
      }
      const [result] = await db.query(
        `INSERT INTO menu_items (name, category, description, price, rating, available, veg, image)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, category, description, Number(price), Number(rating), Boolean(available), Boolean(veg), image]
      );
      return res.status(201).json({ id: result.insertId, message: 'Menu item created' });
    } catch (error) {
      console.error('Could not create menu item:', error);
      return res.status(500).json({ message: 'Could not create menu item' });
    }
  });

  router.put('/menu/:id', requireAuth, allowRoles('ADMIN'), async (req, res) => {
    try {
      const { name, category, description, price, rating, available, veg, image } = req.body;
      const [result] = await db.query(
        `UPDATE menu_items SET name=?, category=?, description=?, price=?, rating=?, available=?, veg=?, image=? WHERE id=?`,
        [name, category, description || '', Number(price), Number(rating || 4.5),
          Boolean(available), Boolean(veg), image || '', req.params.id]
      );
      if (!result.affectedRows) return res.status(404).json({ message: 'Menu item not found' });
      return res.json({ message: 'Menu item updated' });
    } catch (error) {
      console.error('Could not update menu item:', error);
      return res.status(500).json({ message: 'Could not update menu item' });
    }
  });

  router.patch('/menu/:id/availability',
    requireAuth, allowRoles('ADMIN', 'STAFF', 'KITCHEN'), async (req, res) => {
      try {
        const available = Boolean(req.body.available ?? req.query.available);
        const [result] = await db.query(
          'UPDATE menu_items SET available=? WHERE id=?',
          [available, req.params.id]
        );
        if (!result.affectedRows) return res.status(404).json({ message: 'Menu item not found' });
        return res.json({ message: 'Availability updated', available });
      } catch (error) {
        console.error('Could not update menu availability:', error);
        return res.status(500).json({ message: 'Could not update availability' });
      }
    }
  );

  router.delete('/menu/:id', requireAuth, allowRoles('ADMIN'), async (req, res) => {
    try {
      const [result] = await db.query('DELETE FROM menu_items WHERE id=?', [req.params.id]);
      if (!result.affectedRows) return res.status(404).json({ message: 'Menu item not found' });
      return res.json({ message: 'Menu item deleted' });
    } catch (error) {
      console.error('Could not delete menu item:', error);
      return res.status(500).json({ message: 'Could not delete menu item' });
    }
  });

  return router;
}

module.exports = { createMenuRouter };
