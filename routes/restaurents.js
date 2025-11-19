const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all restaurants
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM restaurants WHERE is_active = true ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get restaurant by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      'SELECT * FROM restaurants WHERE id = $1 AND is_active = true',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE NEW RESTAURANT
router.post('/', async (req, res) => {
  try {
    console.log('Received POST request to create restaurant:', req.body);
    
    const { name, it_park_id, location_text, upi_vpa, is_active } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({ error: 'Restaurant name is required' });
    }

    const result = await db.query(
      `INSERT INTO restaurants (name, it_park_id, location_text, upi_vpa, is_active) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [name, it_park_id || null, location_text || null, upi_vpa || null, is_active !== false]
    );

    console.log('Restaurant created successfully:', result.rows[0]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating restaurant:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;