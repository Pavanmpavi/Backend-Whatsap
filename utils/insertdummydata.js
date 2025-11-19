const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'food_ordering',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

const dummyData = {
  // 1. Users (WhatsApp customers)
  users: [
    {
      whatsapp_msisdn: '+919876543210',
      display_name: 'Rahul Sharma'
    },
    {
      whatsapp_msisdn: '+919876543211',
      display_name: 'Priya Patel'
    },
    {
      whatsapp_msisdn: '+919876543212',
      display_name: 'Amit Kumar'
    },
    {
      whatsapp_msisdn: '+919876543213',
      display_name: 'Neha Gupta'
    }
  ],

  // 2. Menu Categories for Pizza Palace
  pizzaPalaceCategories: [
    { name: 'Veg Pizzas', veg_flag: true },
    { name: 'Non-Veg Pizzas', veg_flag: false },
    { name: 'Garlic Breads', veg_flag: true },
    { name: 'Pasta', veg_flag: true },
    { name: 'Beverages', veg_flag: true },
    { name: 'Desserts', veg_flag: true }
  ],

  // 3. Menu Items for Pizza Palace
  pizzaPalaceItems: [
    // Veg Pizzas
    {
      name: 'Margherita Pizza',
      description: 'Classic cheese pizza with tomato sauce',
      veg_flag: true,
      price_paise: 29900,
      category_index: 0
    },
    {
      name: 'Farmhouse Pizza',
      description: 'Pizza with capsicum, onion, tomato, mushroom',
      veg_flag: true,
      price_paise: 39900,
      category_index: 0
    },
    {
      name: 'Paneer Tikka Pizza',
      description: 'Pizza with spicy paneer cubes and onions',
      veg_flag: true,
      price_paise: 44900,
      category_index: 0
    },
    {
      name: 'Veg Supreme Pizza',
      description: 'Pizza with all vegetable toppings',
      veg_flag: true,
      price_paise: 49900,
      category_index: 0
    },

    // Non-Veg Pizzas
    {
      name: 'Chicken Supreme Pizza',
      description: 'Pizza with chicken toppings and vegetables',
      veg_flag: false,
      price_paise: 54900,
      category_index: 1
    },
    {
      name: 'Pepperoni Pizza',
      description: 'Classic pepperoni pizza with extra cheese',
      veg_flag: false,
      price_paise: 49900,
      category_index: 1
    },
    {
      name: 'BBQ Chicken Pizza',
      description: 'Pizza with BBQ sauce and grilled chicken',
      veg_flag: false,
      price_paise: 59900,
      category_index: 1
    },

    // Garlic Breads
    {
      name: 'Plain Garlic Bread',
      description: 'Fresh baked garlic bread sticks',
      veg_flag: true,
      price_paise: 12900,
      category_index: 2
    },
    {
      name: 'Cheese Garlic Bread',
      description: 'Garlic bread with mozzarella cheese',
      veg_flag: true,
      price_paise: 17900,
      category_index: 2
    },
    {
      name: 'Stuffed Garlic Bread',
      description: 'Garlic bread stuffed with cheese and herbs',
      veg_flag: true,
      price_paise: 22900,
      category_index: 2
    },

    // Pasta
    {
      name: 'White Sauce Pasta',
      description: 'Pasta in creamy white sauce',
      veg_flag: true,
      price_paise: 24900,
      category_index: 3
    },
    {
      name: 'Red Sauce Pasta',
      description: 'Pasta in tangy tomato sauce',
      veg_flag: true,
      price_paise: 22900,
      category_index: 3
    },
    {
      name: 'Penne Arabiata',
      description: 'Penne pasta in spicy tomato sauce',
      veg_flag: true,
      price_paise: 26900,
      category_index: 3
    },

    // Beverages
    {
      name: 'Coca Cola',
      description: '330ml can',
      veg_flag: true,
      price_paise: 5000,
      category_index: 4
    },
    {
      name: 'Pepsi',
      description: '330ml can',
      veg_flag: true,
      price_paise: 5000,
      category_index: 4
    },
    {
      name: 'Mineral Water',
      description: '1 litre bottle',
      veg_flag: true,
      price_paise: 2000,
      category_index: 4
    },
    {
      name: 'Fresh Lime Soda',
      description: 'Refreshing lime drink',
      veg_flag: true,
      price_paise: 6000,
      category_index: 4
    },

    // Desserts
    {
      name: 'Chocolate Lava Cake',
      description: 'Warm chocolate cake with molten center',
      veg_flag: true,
      price_paise: 18900,
      category_index: 5
    },
    {
      name: 'Brownie with Ice Cream',
      description: 'Chocolate brownie with vanilla ice cream',
      veg_flag: true,
      price_paise: 22900,
      category_index: 5
    }
  ],

  // 4. Menu Categories for Burger Palace
  burgerPalaceCategories: [
    { name: 'Veg Burgers', veg_flag: true },
    { name: 'Chicken Burgers', veg_flag: false },
    { name: 'Fries & Sides', veg_flag: true },
    { name: 'Beverages', veg_flag: true },
    { name: 'Shakes', veg_flag: true }
  ],

  // 5. Menu Items for Burger Palace
  burgerPalaceItems: [
    // Veg Burgers
    {
      name: 'Classic Veg Burger',
      description: 'Burger with veg patty and fresh vegetables',
      veg_flag: true,
      price_paise: 12900,
      category_index: 0
    },
    {
      name: 'Cheese Veg Burger',
      description: 'Veg burger with cheese slice',
      veg_flag: true,
      price_paise: 15900,
      category_index: 0
    },
    {
      name: 'Paneer Burger',
      description: 'Burger with grilled paneer patty',
      veg_flag: true,
      price_paise: 18900,
      category_index: 0
    },
    {
      name: 'Veg Supreme Burger',
      description: 'Burger with double patty and extra cheese',
      veg_flag: true,
      price_paise: 22900,
      category_index: 0
    },

    // Chicken Burgers
    {
      name: 'Classic Chicken Burger',
      description: 'Burger with grilled chicken patty',
      veg_flag: false,
      price_paise: 19900,
      category_index: 1
    },
    {
      name: 'Crispy Chicken Burger',
      description: 'Burger with crispy fried chicken',
      veg_flag: false,
      price_paise: 22900,
      category_index: 1
    },
    {
      name: 'BBQ Chicken Burger',
      description: 'Burger with BBQ sauce and chicken',
      veg_flag: false,
      price_paise: 24900,
      category_index: 1
    },
    {
      name: 'Double Chicken Burger',
      description: 'Burger with double chicken patties',
      veg_flag: false,
      price_paise: 29900,
      category_index: 1
    },

    // Fries & Sides
    {
      name: 'French Fries',
      description: 'Regular salted fries',
      veg_flag: true,
      price_paise: 7900,
      category_index: 2
    },
    {
      name: 'Cheesy Fries',
      description: 'Fries with cheese sauce',
      veg_flag: true,
      price_paise: 12900,
      category_index: 2
    },
    {
      name: 'Peri Peri Fries',
      description: 'Fries with peri peri seasoning',
      veg_flag: true,
      price_paise: 9900,
      category_index: 2
    },
    {
      name: 'Chicken Nuggets',
      description: '6 pieces of crispy chicken nuggets',
      veg_flag: false,
      price_paise: 19900,
      category_index: 2
    },

    // Beverages
    {
      name: 'Coca Cola',
      description: '500ml bottle',
      veg_flag: true,
      price_paise: 6000,
      category_index: 3
    },
    {
      name: 'Sprite',
      description: '500ml bottle',
      veg_flag: true,
      price_paise: 6000,
      category_index: 3
    },
    {
      name: 'Iced Tea',
      description: 'Refreshing iced tea',
      veg_flag: true,
      price_paise: 8000,
      category_index: 3
    },

    // Shakes
    {
      name: 'Chocolate Shake',
      description: 'Creamy chocolate milkshake',
      veg_flag: true,
      price_paise: 14900,
      category_index: 4
    },
    {
      name: 'Vanilla Shake',
      description: 'Classic vanilla milkshake',
      veg_flag: true,
      price_paise: 13900,
      category_index: 4
    },
    {
      name: 'Strawberry Shake',
      description: 'Fresh strawberry milkshake',
      veg_flag: true,
      price_paise: 15900,
      category_index: 4
    }
  ],

  // 6. Sample Orders - FIXED INDICES
  orders: [
    {
      user_index: 0,
      restaurant_id: 1, // Pizza Palace
      status: 'COMPLETED',
      payment_status: 'SUCCESS',
      items: [
        { menu_item_index: 0, qty: 1, restaurant: 'pizza' }, // Margherita Pizza
        { menu_item_index: 7, qty: 1, restaurant: 'pizza' }, // Plain Garlic Bread
        { menu_item_index: 13, qty: 2, restaurant: 'pizza' } // Coca Cola
      ]
    },
    {
      user_index: 1,
      restaurant_id: 1, // Pizza Palace
      status: 'STARTED',
      payment_status: 'SUCCESS',
      items: [
        { menu_item_index: 4, qty: 1, restaurant: 'pizza' }, // Chicken Supreme Pizza
        { menu_item_index: 8, qty: 1, restaurant: 'pizza' }, // Cheese Garlic Bread
        { menu_item_index: 18, qty: 1, restaurant: 'pizza' } // Brownie with Ice Cream
      ]
    },
    {
      user_index: 2,
      restaurant_id: 2, // Burger Palace
      status: 'CONFIRMED',
      payment_status: 'SUCCESS',
      items: [
        { menu_item_index: 4, qty: 2, restaurant: 'burger' }, // Classic Chicken Burger
        { menu_item_index: 8, qty: 1, restaurant: 'burger' }, // French Fries
        { menu_item_index: 16, qty: 1, restaurant: 'burger' }  // Chocolate Shake
      ]
    },
    {
      user_index: 3,
      restaurant_id: 2, // Burger Palace
      status: 'PENDING_PAYMENT',
      payment_status: 'INITIATED',
      items: [
        { menu_item_index: 2, qty: 1, restaurant: 'burger' }, // Paneer Burger
        { menu_item_index: 9, qty: 1, restaurant: 'burger' }  // Cheesy Fries
      ]
    }
  ]
};

async function insertDummyData() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    console.log('Starting to insert dummy data...');

    // Get restaurant IDs
    const restaurantsResult = await client.query('SELECT id, name FROM restaurants ORDER BY id');
    const pizzaPalaceId = restaurantsResult.rows.find(r => r.name === 'Pizza Palace')?.id;
    const burgerPalaceId = restaurantsResult.rows.find(r => r.name === 'Burger Palace')?.id;

    if (!pizzaPalaceId || !burgerPalaceId) {
      throw new Error('Restaurants not found. Please make sure Pizza Palace and Burger Palace exist in the restaurants table.');
    }

    console.log(`Pizza Palace ID: ${pizzaPalaceId}`);
    console.log(`Burger Palace ID: ${burgerPalaceId}`);

    // 1. Insert Users
    console.log('Inserting users...');
    const userIds = [];
    for (const user of dummyData.users) {
      const result = await client.query(
        `INSERT INTO users (whatsapp_msisdn, display_name) 
         VALUES ($1, $2) 
         ON CONFLICT (whatsapp_msisdn) DO NOTHING
         RETURNING id`,
        [user.whatsapp_msisdn, user.display_name]
      );
      if (result.rows[0]) {
        userIds.push(result.rows[0].id);
      }
    }
    console.log(`Inserted ${userIds.length} users`);

    // 2. Insert Categories and Items for Pizza Palace
    console.log('Inserting Pizza Palace menu...');
    const pizzaCategoryIds = [];
    for (const category of dummyData.pizzaPalaceCategories) {
      const result = await client.query(
        'INSERT INTO menu_categories (restaurant_id, name, veg_flag) VALUES ($1, $2, $3) RETURNING id',
        [pizzaPalaceId, category.name, category.veg_flag]
      );
      pizzaCategoryIds.push(result.rows[0].id);
    }

    const pizzaItemIds = [];
    for (const item of dummyData.pizzaPalaceItems) {
      const result = await client.query(
        `INSERT INTO menu_items (restaurant_id, category_id, name, description, veg_flag, price_paise) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [pizzaPalaceId, pizzaCategoryIds[item.category_index], item.name, item.description, item.veg_flag, item.price_paise]
      );
      pizzaItemIds.push(result.rows[0].id);
    }
    console.log(`Inserted ${pizzaItemIds.length} items for Pizza Palace`);

    // 3. Insert Categories and Items for Burger Palace
    console.log('Inserting Burger Palace menu...');
    const burgerCategoryIds = [];
    for (const category of dummyData.burgerPalaceCategories) {
      const result = await client.query(
        'INSERT INTO menu_categories (restaurant_id, name, veg_flag) VALUES ($1, $2, $3) RETURNING id',
        [burgerPalaceId, category.name, category.veg_flag]
      );
      burgerCategoryIds.push(result.rows[0].id);
    }

    const burgerItemIds = [];
    for (const item of dummyData.burgerPalaceItems) {
      const result = await client.query(
        `INSERT INTO menu_items (restaurant_id, category_id, name, description, veg_flag, price_paise) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [burgerPalaceId, burgerCategoryIds[item.category_index], item.name, item.description, item.veg_flag, item.price_paise]
      );
      burgerItemIds.push(result.rows[0].id);
    }
    console.log(`Inserted ${burgerItemIds.length} items for Burger Palace`);

    // 4. Insert Sample Orders - FIXED VERSION
    console.log('Inserting sample orders...');
    let ordersInserted = 0;
    
    for (const orderData of dummyData.orders) {
      try {
        // Calculate order total
        let subtotal = 0;
        const orderItems = [];
        
        for (const item of orderData.items) {
          let menuItemId, unitPrice;
          
          if (item.restaurant === 'pizza') {
            if (item.menu_item_index >= pizzaItemIds.length) {
              console.log(`Skipping invalid pizza item index: ${item.menu_item_index}`);
              continue;
            }
            menuItemId = pizzaItemIds[item.menu_item_index];
            unitPrice = dummyData.pizzaPalaceItems[item.menu_item_index].price_paise;
          } else {
            if (item.menu_item_index >= burgerItemIds.length) {
              console.log(`Skipping invalid burger item index: ${item.menu_item_index}`);
              continue;
            }
            menuItemId = burgerItemIds[item.menu_item_index];
            unitPrice = dummyData.burgerPalaceItems[item.menu_item_index].price_paise;
          }
          
          const lineTotal = unitPrice * item.qty;
          subtotal += lineTotal;
          
          orderItems.push({
            menu_item_id: menuItemId,
            qty: item.qty,
            unit_price_paise: unitPrice,
            line_total_paise: lineTotal
          });
        }

        // Skip if no valid items
        if (orderItems.length === 0) {
          console.log('Skipping order with no valid items');
          continue;
        }

        const tax = Math.round(subtotal * 0.05); // 5% tax
        const total = subtotal + tax;
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

        // Insert order
        const orderResult = await client.query(
          `INSERT INTO orders (restaurant_id, user_id, order_number, status, subtotal_paise, tax_paise, total_paise, payment_status, eta_minutes) 
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
          [
            orderData.restaurant_id,
            userIds[orderData.user_index],
            orderNumber,
            orderData.status,
            subtotal,
            tax,
            total,
            orderData.payment_status,
            orderData.status === 'PENDING_PAYMENT' ? null : 30
          ]
        );

        const orderId = orderResult.rows[0].id;

        // Insert order items
        for (const item of orderItems) {
          await client.query(
            `INSERT INTO order_items (order_id, menu_item_id, qty, unit_price_paise, line_total_paise) 
             VALUES ($1, $2, $3, $4, $5)`,
            [orderId, item.menu_item_id, item.qty, item.unit_price_paise, item.line_total_paise]
          );
        }

        // Insert payment record for completed orders
        if (orderData.payment_status === 'SUCCESS') {
          await client.query(
            `INSERT INTO payments (order_id, provider, provider_txn_id, amount_paise, status) 
             VALUES ($1, $2, $3, $4, $5)`,
            [orderId, 'UPI', `TXN${Date.now()}`, total, 'SUCCESS']
          );
        }

        // Insert events
        await client.query(
          'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
          [orderId, 'ORDER_CREATED', JSON.stringify({ order_number: orderNumber })]
        );

        ordersInserted++;
        console.log(`Created order ${orderNumber} with ${orderItems.length} items`);

      } catch (error) {
        console.error(`Error creating order: ${error.message}`);
        // Continue with next order
      }
    }

    console.log(`Successfully inserted ${ordersInserted} orders`);

    await client.query('COMMIT');
    console.log('✅ All dummy data inserted successfully!');
    console.log('🎯 You now have:');
    console.log(`   - ${userIds.length} users`);
    console.log(`   - 2 restaurants`);
    console.log(`   - ${pizzaItemIds.length} menu items in Pizza Palace`);
    console.log(`   - ${burgerItemIds.length} menu items in Burger Palace`);
    console.log(`   - ${ordersInserted} sample orders`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error inserting dummy data:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

// Check if we have the required restaurants first
async function checkRestaurants() {
  try {
    const result = await pool.query('SELECT id, name FROM restaurants ORDER BY id');
    console.log('Available restaurants:');
    result.rows.forEach(row => {
      console.log(`   - ${row.id}: ${row.name}`);
    });
    
    if (result.rows.length === 0) {
      console.log('No restaurants found. Please create restaurants first.');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error checking restaurants:', error);
    return false;
  }
}

// Run the script
async function main() {
  const hasRestaurants = await checkRestaurants();
  if (hasRestaurants) {
    await insertDummyData();
  } else {
    console.log('Please create restaurants first using the POST /api/restaurants endpoint');
    await pool.end();
  }
}

main();