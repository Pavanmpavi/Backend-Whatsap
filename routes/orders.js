const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const whatsappBot = require("../controllers/whatsappBot")
// Create new order
router.post('/', async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const {
      restaurant_id,
      user_id,
      items,
      notes = ''
    } = req.body;

    // Calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const menuItemResult = await client.query(
        'SELECT price_paise FROM menu_items WHERE id = $1 AND is_active = true',
        [item.menu_item_id]
      );

      if (menuItemResult.rows.length === 0) {
        throw new Error(`Menu item ${item.menu_item_id} not found`);
      }

      const unitPrice = menuItemResult.rows[0].price_paise;
      const lineTotal = unitPrice * item.qty;
      subtotal += lineTotal;

      orderItems.push({
        menu_item_id: item.menu_item_id,
        qty: item.qty,
        unit_price_paise: unitPrice,
        line_total_paise: lineTotal,
        options_json: item.options_json || {}
      });
    }

    const tax = Math.round(subtotal * 0.05); // 5% tax
    const total = subtotal + tax;
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Create order
    const orderResult = await client.query(
      `INSERT INTO orders (
        restaurant_id, user_id, order_number, status, 
        subtotal_paise, tax_paise, total_paise, payment_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [restaurant_id, user_id, orderNumber, 'PENDING_PAYMENT', 
       subtotal, tax, total, 'INITIATED']
    );

    const order = orderResult.rows[0];

    // Create order items
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id, menu_item_id, qty, unit_price_paise, 
          line_total_paise, options_json
        ) VALUES ($1, $2, $3, $4, $5, $6)`,
        [order.id, item.menu_item_id, item.qty, 
         item.unit_price_paise, item.line_total_paise, item.options_json]
      );
    }

    // Create event
    await client.query(
      'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
      [order.id, 'ORDER_CREATED', JSON.stringify({ order_number: order.order_number })]
    );

    await client.query('COMMIT');

    res.status(201).json({
      ...order,
      subtotal: order.subtotal_paise / 100,
      tax: order.tax_paise / 100,
      total: order.total_paise / 100
    });

  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Get orders for restaurant console
router.get('/restaurant/:restaurantId', async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { status } = req.query;

    let query = `
      SELECT o.*, u.whatsapp_msisdn, u.display_name,
             JSON_AGG(
               JSON_BUILD_OBJECT(
                 'name', mi.name,
                 'qty', oi.qty,
                 'unit_price', oi.unit_price_paise / 100,
                 'line_total', oi.line_total_paise / 100,
                 'options', oi.options_json
               )
             ) as items
      FROM orders o
      JOIN users u ON o.user_id = u.id
      JOIN order_items oi ON o.id = oi.order_id
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      WHERE o.restaurant_id = $1
    `;

    const params = [restaurantId];
    
    if (status) {
      query += ' AND o.status = $2';
      params.push(status);
    }

    query += ' GROUP BY o.id, u.id ORDER BY o.created_at DESC';

    const result = await db.query(query, params);

    const orders = result.rows.map(order => ({
      ...order,
      subtotal: order.subtotal_paise / 100,
      tax: order.tax_paise / 100,
      total: order.total_paise / 100
    }));

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.patch('/:orderId/status', async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { orderId } = req.params;
    const { status } = req.body;

    const result = await client.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = result.rows[0];

    // Create event
    await client.query(
      'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
      [order.id, 'STATUS_UPDATED', JSON.stringify({ status })]
    );

    // Send WhatsApp notification based on status
    // if (['IN_QUEUE', 'STARTED', 'COMPLETED', 'CANCELLED'].includes(status)) {
    //   // This will run in background, don't await
    //   whatsappBot.sendOrderStatusUpdate(order.id, status).catch(error => {
    //     console.error('Failed to send WhatsApp notification:', error);
    //   });
    // }

    // If order is completed, also trigger WhatsApp notification
    if (status === 'COMPLETED') {
      await client.query(
        'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
        [order.id, 'READY_FOR_PICKUP', JSON.stringify({})]
      );
    }

    await client.query('COMMIT');

    res.json({
      ...order,
      subtotal: order.subtotal_paise / 100,
      tax: order.tax_paise / 100,
      total: order.total_paise / 100
    });

  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});


// Get order by ID
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    const orderResult = await db.query(
      `SELECT o.*, u.whatsapp_msisdn, u.display_name, r.name as restaurant_name
       FROM orders o
       JOIN users u ON o.user_id = u.id
       JOIN restaurants r ON o.restaurant_id = r.id
       WHERE o.id = $1`,
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await db.query(
      `SELECT oi.*, mi.name, mi.description
       FROM order_items oi
       JOIN menu_items mi ON oi.menu_item_id = mi.id
       WHERE oi.order_id = $1`,
      [orderId]
    );

    const order = orderResult.rows[0];
    const response = {
      ...order,
      subtotal: order.subtotal_paise / 100,
      tax: order.tax_paise / 100,
      total: order.total_paise / 100,
      items: itemsResult.rows.map(item => ({
        ...item,
        unit_price: item.unit_price_paise / 100,
        line_total: item.line_total_paise / 100
      }))
    };

    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
