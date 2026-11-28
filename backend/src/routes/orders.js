const express = require('express');
const db = require('../db');
const { requireAuth, allowRoles } = require('../auth');

function createOrdersRouter() {
  const router = express.Router();

  router.post('/orders', async (req, res) => {
    let conn;
    try {
      const {
        customerName, phone, orderType = 'Dine-In', tableNumber = '',
        pickupTime = '', address = '', specialInstructions = '',
        paymentMethod = 'Cash', items = []
      } = req.body;

      if (!customerName || !phone || !Array.isArray(items) || !items.length) {
        return res.status(400).json({ message: 'Customer details and at least one item are required' });
      }
      const ids = [...new Set(items.map((item) => Number(item.menuItemId)).filter(Boolean))];
      if (!ids.length) return res.status(400).json({ message: 'Invalid order items' });

      conn = await db.getConnection();
      await conn.beginTransaction();
      const placeholders = ids.map(() => '?').join(',');
      const [menuRows] = await conn.query(
        `SELECT id, name, price, available FROM menu_items WHERE id IN (${placeholders}) FOR UPDATE`,
        ids
      );
      const menuMap = new Map(menuRows.map((menu) => [menu.id, menu]));
      let subtotal = 0;
      const normalizedItems = [];

      for (const item of items) {
        const id = Number(item.menuItemId);
        const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
        const menu = menuMap.get(id);
        if (!menu) throw new Error(`Menu item ${id} does not exist`);
        if (!menu.available) throw new Error(`${menu.name} is currently sold out`);
        subtotal += Number(menu.price) * qty;
        normalizedItems.push({ id, name: menu.name, price: Number(menu.price), qty });
      }

      const tax = Number((subtotal * 0.05).toFixed(2));
      const delivery = orderType === 'Delivery' ? 50 : 0;
      const discount = subtotal >= 500 ? 50 : 0;
      const total = Math.max(0, Number((subtotal + tax + delivery - discount).toFixed(2)));
      const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const [orderResult] = await conn.query(
        `INSERT INTO orders
         (order_number, customer_name, phone, order_type, table_number, pickup_time, address,
          special_instructions, payment_method, subtotal, tax, delivery_fee, discount, total_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PLACED')`,
        [orderNumber, customerName, phone, orderType, tableNumber, pickupTime || null, address,
          specialInstructions, paymentMethod, subtotal, tax, delivery, discount, total]
      );
      for (const item of normalizedItems) {
        await conn.query(
          `INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity, line_total)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [orderResult.insertId, item.id, item.name, item.price, item.qty,
            Number((item.price * item.qty).toFixed(2))]
        );
      }
      await conn.commit();
      return res.status(201).json({
        orderNumber, status: 'PLACED', subtotal, tax, delivery, discount, total,
        message: 'Order placed successfully'
      });
    } catch (error) {
      if (conn) await conn.rollback();
      console.error('Could not place order:', error);
      return res.status(400).json({ message: error.message || 'Could not place order' });
    } finally {
      if (conn) conn.release();
    }
  });

  async function getOrder(orderNumber) {
    const [orders] = await db.query('SELECT * FROM orders WHERE order_number=?', [orderNumber]);
    if (!orders.length) return null;
    const order = orders[0];
    const [items] = await db.query(
      `SELECT menu_item_id AS menuItemId, item_name AS name, unit_price AS price,
       quantity, line_total AS lineTotal FROM order_items WHERE order_id=?`,
      [order.id]
    );
    return { ...order, items };
  }

  router.get('/orders/my', requireAuth, async (req, res) => {
    try {
      const [rows] = await db.query(
        'SELECT * FROM orders WHERE phone=(SELECT phone FROM users WHERE id=?) ORDER BY created_at DESC',
        [req.user.id]
      );
      return res.json(rows);
    } catch (error) {
      console.error('Could not load customer orders:', error);
      return res.status(500).json({ message: 'Could not load your orders' });
    }
  });

  router.get('/orders/:orderNumber', async (req, res) => {
    try {
      const order = await getOrder(req.params.orderNumber);
      if (!order) return res.status(404).json({ message: 'Order not found' });
      return res.json(order);
    } catch (error) {
      console.error('Could not load order:', error);
      return res.status(500).json({ message: 'Could not load order' });
    }
  });

  router.get('/orders', requireAuth, allowRoles('ADMIN', 'STAFF', 'KITCHEN'), async (req, res) => {
    try {
      let sql = 'SELECT * FROM orders';
      const params = [];
      if (req.query.status) { sql += ' WHERE status=?'; params.push(req.query.status); }
      sql += ' ORDER BY created_at DESC';
      const [rows] = await db.query(sql, params);
      return res.json(rows);
    } catch (error) {
      console.error('Could not load orders:', error);
      return res.status(500).json({ message: 'Could not load orders' });
    }
  });

  
  router.patch('/orders/:orderNumber/status',
    requireAuth, allowRoles('ADMIN', 'STAFF', 'KITCHEN'), async (req, res) => {
      try {
        const status = String(req.body.status || req.query.value || '').toUpperCase();

        const allowed = [
          'PLACED',
          'CONFIRMED',
          'PREPARING',
          'READY',
          'COMPLETED',
          'CANCELLED'
        ];

        if (!allowed.includes(status)) {
          return res.status(400).json({ message: 'Invalid order status' });
        }

        const role = req.user.role;

        const [orders] = await db.query(
          'SELECT status FROM orders WHERE order_number = ?',
          [req.params.orderNumber]
        );

        if (!orders.length) {
          return res.status(404).json({ message: 'Order not found' });
        }

        const currentStatus = orders[0].status;

        const transitions = {
          STAFF: {
            PLACED: 'CONFIRMED'
          },
          KITCHEN: {
            CONFIRMED: 'PREPARING',
            PREPARING: 'READY',
            READY: 'COMPLETED'
          }
        };

        const nextAllowedStatus = transitions[role]?.[currentStatus];

        if (nextAllowedStatus !== status) {
          return res.status(403).json({
            message: `Your role cannot change ${currentStatus} to ${status}`
          });
        }

        const [result] = await db.query(
          'UPDATE orders SET status = ? WHERE order_number = ? AND status = ?',
          [status, req.params.orderNumber, currentStatus]
        );

        if (!result.affectedRows) {
          return res.status(409).json({
            message: 'Order status changed. Please refresh and try again.'
          });
        }

        return res.json(await getOrder(req.params.orderNumber));

      } catch (error) {
        console.error('Could not update order status:', error);
        return res.status(500).json({
          message: 'Could not update order status'
        });
      }
    }
  );


  return router;
}

module.exports = { createOrdersRouter };
