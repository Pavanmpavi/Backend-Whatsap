const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all menu categories with items
router.get('/:restaurantId', async (req, res) => {
  try {
    const { restaurantId } = req.params;
    
    // Get categories
    const categoriesResult = await db.query(
      `SELECT mc.*, 
              COUNT(mi.id) as item_count
       FROM menu_categories mc
       LEFT JOIN menu_items mi ON mc.id = mi.category_id AND mi.is_active = true
       WHERE mc.restaurant_id = $1
       GROUP BY mc.id
       ORDER BY mc.name`,
      [restaurantId]
    );

    // Get items for each category
    const categoriesWithItems = await Promise.all(
      categoriesResult.rows.map(async (category) => {
        const itemsResult = await db.query(
          `SELECT id, name, description, veg_flag, price_paise, meta_json
           FROM menu_items 
           WHERE category_id = $1 AND is_active = true
           ORDER BY name`,
          [category.id]
        );
        
        return {
          ...category,
          items: itemsResult.rows.map(item => ({
            ...item,
            price: item.price_paise / 100 // Convert paise to rupees
          }))
        };
      })
    );

    res.json(categoriesWithItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get menu by category type (veg/non-veg)
router.get('/:restaurantId/:type', async (req, res) => {
  try {
    const { restaurantId, type } = req.params;
    const vegFlag = type.toLowerCase() === 'veg';
    
    const result = await db.query(
      `SELECT mi.*, mc.name as category_name
       FROM menu_items mi
       JOIN menu_categories mc ON mi.category_id = mc.id
       WHERE mi.restaurant_id = $1 AND mi.veg_flag = $2 AND mi.is_active = true
       ORDER BY mc.name, mi.name`,
      [restaurantId, vegFlag]
    );

    const items = result.rows.map(item => ({
      ...item,
      price: item.price_paise / 100
    }));

    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;