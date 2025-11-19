const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Initiate payment
router.post('/initiate', async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { order_id, provider, amount_paise } = req.body;

    // Verify order exists and is in pending payment
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 AND status = $2',
      [order_id, 'PENDING_PAYMENT']
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found or already processed' });
    }

    const order = orderResult.rows[0];

    // Create payment record
    const paymentResult = await client.query(
      `INSERT INTO payments (order_id, provider, amount_paise, status) 
       VALUES ($1, $2, $3, $4) 
       RETURNING *`,
      [order_id, provider, amount_paise || order.total_paise, 'INITIATED']
    );

    // Generate payment link (in real implementation, integrate with payment gateway)
    const paymentLink = `https://payment.example.com/pay?order_id=${order.order_number}&amount=${order.total_paise / 100}`;

    await client.query('COMMIT');

    res.json({
      payment: paymentResult.rows[0],
      payment_link: paymentLink,
      upi_id: process.env.UPI_ID || 'restaurant@upi'
    });

  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

// Payment webhook (for payment gateway callbacks)
router.post('/webhook', async (req, res) => {
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { order_id, provider_txn_id, status, amount_paise, payload_json } = req.body;

    // Update payment status
    await client.query(
      'UPDATE payments SET status = $1, provider_txn_id = $2, payload_json = $3 WHERE order_id = $4',
      [status, provider_txn_id, payload_json, order_id]
    );

    if (status === 'SUCCESS') {
      // Update order status
      await client.query(
        `UPDATE orders 
         SET status = 'CONFIRMED', payment_status = 'SUCCESS', updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [order_id]
      );

      // Generate ETA (30-45 minutes)
      const etaMinutes = Math.floor(Math.random() * 16) + 30;
      
      await client.query(
        'UPDATE orders SET eta_minutes = $1 WHERE id = $2',
        [etaMinutes, order_id]
      );

      // Create events
      await client.query(
        'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
        [order_id, 'PAYMENT_SUCCESS', JSON.stringify({ provider_txn_id, amount_paise })]
      );

      await client.query(
        'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
        [order_id, 'ORDER_CONFIRMED', JSON.stringify({ eta_minutes: etaMinutes })]
      );
    } else if (status === 'FAILED') {
      await client.query(
        `UPDATE orders 
         SET status = 'CANCELLED', payment_status = 'FAILED', updated_at = CURRENT_TIMESTAMP 
         WHERE id = $1`,
        [order_id]
      );

      await client.query(
        'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
        [order_id, 'PAYMENT_FAILED', JSON.stringify({})]
      );
    }

    await client.query('COMMIT');
    res.json({ status: 'processed' });

  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

module.exports = router;