const twilio = require('twilio');
const db = require('../config/database');

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

class WhatsAppBot {
  
  // Process incoming messages
  async processMessage(from, message) {
    try {
      const whatsappNumber = from.replace('whatsapp:', '');
      
      // Find or create user
      const user = await this.findOrCreateUser(whatsappNumber);
      
      // Get user session context
      const session = await this.getUserSession(user.id);
      
      // Process the message based on context
      const response = await this.generateResponse(user.id, message, session);
      
      // Update session
      await this.updateUserSession(user.id, message, response.context);
      
      return response;
      
    } catch (error) {
      console.error('Error processing message:', error);
      return {
        message: 'Sorry, I encountered an error. Please try again.',
        context: {}
      };
    }
  }

  // Find or create user
  async findOrCreateUser(whatsappNumber) {
    const result = await db.query(
      `INSERT INTO users (whatsapp_msisdn, display_name) 
       VALUES ($1, $2) 
       ON CONFLICT (whatsapp_msisdn) 
       DO UPDATE SET last_seen_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [whatsappNumber, `User-${whatsappNumber}`]
    );
    return result.rows[0];
  }

  // Get user session
  async getUserSession(userId) {
    const result = await db.query(
      'SELECT * FROM sessions WHERE user_id = $1',
      [userId]
    );
    
    if (result.rows.length > 0) {
      return result.rows[0].context_json || {};
    }
    
    return {};
  }

  // Update user session
  async updateUserSession(userId, lastMessage, context) {
    try {
      const updateResult = await db.query(
        `UPDATE sessions 
         SET last_message = $1, context_json = $2, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $3`,
        [lastMessage, context, userId]
      );

      if (updateResult.rowCount === 0) {
        await db.query(
          `INSERT INTO sessions (user_id, last_message, context_json) 
           VALUES ($1, $2, $3)`,
          [userId, lastMessage, context]
        );
      }
    } catch (error) {
      console.error('Error updating session:', error);
      await db.query(
        `INSERT INTO sessions (user_id, last_message, context_json) 
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) 
         DO UPDATE SET last_message = $2, context_json = $3, updated_at = CURRENT_TIMESTAMP`,
        [userId, lastMessage, context]
      ).catch(e => {
        console.log('Session update failed, but continuing...');
      });
    }
  }

  // Generate response based on message and context
  async generateResponse(userId, message, context) {
    const lowerMessage = message.toLowerCase().trim();
    
    // Reset context if user says start or hi
    if (lowerMessage.includes('hi') || lowerMessage.includes('hello') || lowerMessage.includes('start')) {
      return await this.showRestaurantList(userId);
    }

    // Handle restaurant selection
    if (context.step === 'restaurant_selection' && this.isNumber(lowerMessage)) {
      return await this.handleRestaurantSelection(userId, message, context);
    }

    // Handle menu category selection (Veg/Non-Veg)
    if (context.step === 'menu_category' && (lowerMessage.includes('veg') || lowerMessage.includes('non') || lowerMessage === '1' || lowerMessage === '2')) {
      return await this.handleMenuCategorySelection(userId, message, context);
    }

    // Handle menu item selection
    if (context.step === 'menu_items') {
      return await this.handleMenuItemSelection(userId, message, context);
    }

    // Handle quantity input (removed as now handled together)
    // Removed separate quantity_input step

    // Handle add more items or checkout
    if (context.step === 'add_more') {
      if (lowerMessage.includes('yes') || lowerMessage === '1') {
        // Return to menu with existing cart
        return await this.showMenuItems(
          userId, 
          context.selected_restaurant, 
          context.selected_category,
          context.selected_category ? 'Vegetarian' : 'Non-Vegetarian',
          context.cart
        );
      } else if (lowerMessage.includes('no') || lowerMessage === '2' || lowerMessage.includes('checkout')) {
        return await this.showOrderSummary(userId, context);
      }
    }

    // Handle order confirmation
    if (context.step === 'order_review' && (lowerMessage.includes('confirm') || lowerMessage.includes('yes') || lowerMessage === '1')) {
      return await this.confirmOrder(userId, context);
    }

    // Handle cancel
    if (lowerMessage.includes('cancel') || lowerMessage.includes('back') || lowerMessage.includes('restart')) {
      return await this.showRestaurantList(userId);
    }

    // Handle help
    if (lowerMessage.includes('help') || lowerMessage.includes('support')) {
      return this.showHelp();
    }

    // Default response
    return this.showDefaultResponse();
  }

  // Show restaurant list (initial step after "hi")
  async showRestaurantList(userId) {
    const restaurants = await db.query(
      'SELECT id, name FROM restaurants WHERE is_active = true ORDER BY name'
    );

    if (restaurants.rows.length === 0) {
      return {
        message: "Sorry, no restaurants are available at the moment. Please try again later.",
        context: { step: 'no_restaurants' }
      };
    }

    let response = `🍕 *Welcome to FoodBot!* 🍔\n\n🏪 *Select a Restaurant:*\n\n`;

    restaurants.rows.forEach((restaurant, index) => {
      response += `${index + 1}️⃣ *${restaurant.name}*\n`;
    });

    response += `\nPlease reply with the number of your choice (1-${restaurants.rows.length})`;

    return {
      message: response,
      context: { 
        step: 'restaurant_selection',
        restaurants: restaurants.rows.map((r, idx) => ({ ...r, index: idx + 1 }))
      }
    };
  }

  // Handle restaurant selection
  async handleRestaurantSelection(userId, message, context) {
    const selectedNumber = parseInt(message.trim());
    const restaurant = context.restaurants.find(r => r.index === selectedNumber);

    if (!restaurant) {
      return {
        message: `Please select a valid restaurant number (1-${context.restaurants.length})`,
        context: context
      };
    }

    const response = `✅ *${restaurant.name}* selected!\n\n🍽️ *Choose Menu Type:*\n\n1️⃣ Vegetarian\n2️⃣ Non-Vegetarian\n\nReply with 1 or 2`;

    return {
      message: response,
      context: {
        step: 'menu_category',
        selected_restaurant: restaurant,
        cart: []
      }
    };
  }

  // Handle menu category selection
  async handleMenuCategorySelection(userId, message, context) {
    const lowerMessage = message.toLowerCase().trim();
    let isVeg = false;
    let categoryName = '';

    if (lowerMessage === '1' || lowerMessage.includes('veg') && !lowerMessage.includes('non')) {
      isVeg = true;
      categoryName = 'Vegetarian';
    } else if (lowerMessage === '2' || lowerMessage.includes('non')) {
      isVeg = false;
      categoryName = 'Non-Vegetarian';
    } else {
      return {
        message: "Please reply with:\n1️⃣ for Vegetarian\n2️⃣ for Non-Vegetarian",
        context: context
      };
    }

    return await this.showMenuItems(userId, context.selected_restaurant, isVeg, categoryName, context.cart);
  }

  // Show menu items from selected restaurant and category
  async showMenuItems(userId, restaurant, isVeg, categoryName, cart = []) {
    const menuItems = await db.query(
      `SELECT id, name, description, price_paise
       FROM menu_items
       WHERE restaurant_id = $1 AND veg_flag = $2 AND is_active = true
       ORDER BY name
       LIMIT 20`,
      [restaurant.id, isVeg]
    );

    if (menuItems.rows.length === 0) {
      return {
        message: `Sorry, no ${isVeg ? 'vegetarian' : 'non-vegetarian'} items available at ${restaurant.name}.`,
        context: {
          step: 'menu_category',
          selected_restaurant: restaurant,
          cart: cart
        }
      };
    }

    let response = `🍽️ *${restaurant.name}*\n${categoryName || (isVeg ? 'Vegetarian' : 'Non-Vegetarian')} Menu:\n\n`;

    menuItems.rows.forEach((item, index) => {
      response += `${index + 1}️⃣ *${item.name}* - ₹${item.price_paise / 100}\n`;
      if (item.description) {
        response += `   _${item.description}_\n`;
      }
    });

    // Show current cart if not empty
    if (cart && cart.length > 0) {
      response += `\n🛒 *Current Cart:*\n${this.formatCart(cart)}\n`;
    }

    response += `\n📝 *Select multiple items at once!*\n\nFormat: *item-qty, item-qty, ...*\nExample: *1-2, 3-1, 5-3*\n\nThis means:\n• 2x Item #1\n• 1x Item #3  \n• 3x Item #5\n\n✨ You can select multiple items in one message!`;

    return {
      message: response,
      context: {
        step: 'menu_items',
        selected_restaurant: restaurant,
        selected_category: isVeg,
        menu_items: menuItems.rows.map((item, idx) => ({ ...item, index: idx + 1 })),
        cart: cart
      }
    };
  }

  // Handle menu item selection (multiple items with quantities)
  async handleMenuItemSelection(userId, message, context) {
    const input = message.trim().toLowerCase();
    
    // Parse format: "1-2, 3-1, 5-3" (item_number-quantity pairs)
    const selections = [];
    const parts = input.split(',').map(p => p.trim());
    
    for (const part of parts) {
      const match = part.match(/^(\d+)-(\d+)$/);
      if (match) {
        const itemNumber = parseInt(match[1]);
        const quantity = parseInt(match[2]);
        
        if (quantity < 1 || quantity > 5) {
          return {
            message: "⚠️ Quantity must be between 1 and 5.\n\nPlease try again with format: *item-qty, item-qty*\nExample: *1-2, 3-1, 5-3*",
            context: context
          };
        }
        
        const menuItem = context.menu_items.find(item => item.index === itemNumber);
        if (!menuItem) {
          return {
            message: `⚠️ Item number ${itemNumber} not found.\n\nPlease use valid item numbers (1-${context.menu_items.length})`,
            context: context
          };
        }
        
        selections.push({
          menuItem,
          quantity
        });
      } else {
        return {
          message: "⚠️ Invalid format!\n\nPlease use: *item-qty, item-qty*\nExample: *1-2, 3-1, 5-3*\n\nWhere:\n• First number = item number\n• Second number = quantity (1-5)\n• Separate multiple items with commas",
          context: context
        };
      }
    }
    
    if (selections.length === 0) {
      return {
        message: "⚠️ No valid selections found.\n\nFormat: *item-qty, item-qty*\nExample: *1-2, 3-1*",
        context: context
      };
    }
    
    // Add all selections to cart
    const cart = context.cart || [];
    let addedItems = '';
    
    for (const selection of selections) {
      const itemTotal = (selection.menuItem.price_paise / 100) * selection.quantity;
      
      // Check if item already exists in cart
      const existingIndex = cart.findIndex(item => item.menu_item_id === selection.menuItem.id);
      
      if (existingIndex >= 0) {
        // Update existing item quantity
        cart[existingIndex].quantity += selection.quantity;
        cart[existingIndex].total = cart[existingIndex].unit_price * cart[existingIndex].quantity;
        addedItems += `• Updated: ${cart[existingIndex].quantity}x ${selection.menuItem.name}\n`;
      } else {
        // Add new item to cart
        cart.push({
          menu_item_id: selection.menuItem.id,
          name: selection.menuItem.name,
          quantity: selection.quantity,
          unit_price: selection.menuItem.price_paise / 100,
          total: itemTotal
        });
        addedItems += `• Added: ${selection.quantity}x ${selection.menuItem.name}\n`;
      }
    }

    const response = `✅ *Items Added to Cart!*\n\n${addedItems}\n🛒 *Current Cart:*\n${this.formatCart(cart)}\n\n*What next?*\n1️⃣ Add more items\n2️⃣ Proceed to checkout\n\nReply with 1 or 2`;

    return {
      message: response,
      context: {
        ...context,
        step: 'add_more',
        cart: cart
      }
    };
  }

  // Handle quantity input
  async handleQuantityInput(userId, message, context) {
    const quantity = parseInt(message.trim());

    if (isNaN(quantity) || quantity < 1 || quantity > 5) {
      return {
        message: "Please enter a valid quantity between 1 and 5",
        context: context
      };
    }

    const menuItem = context.selected_item;
    const itemTotal = (menuItem.price_paise / 100) * quantity;

    // Add to cart
    const cart = context.cart || [];
    cart.push({
      menu_item_id: menuItem.id,
      name: menuItem.name,
      quantity: quantity,
      unit_price: menuItem.price_paise / 100,
      total: itemTotal
    });

    const response = `✅ Added *${quantity}x ${menuItem.name}* to cart!\n\n🛒 *Current Cart:*\n${this.formatCart(cart)}\n\n*What next?*\n1️⃣ Add more items\n2️⃣ Proceed to checkout\n\nReply with 1 or 2`;

    return {
      message: response,
      context: {
        ...context,
        step: 'add_more',
        cart: cart
      }
    };
  }

  // Show order summary
  async showOrderSummary(userId, context) {
    if (!context.cart || context.cart.length === 0) {
      return {
        message: "Your cart is empty. Let's start ordering!",
        context: { step: 'welcome' }
      };
    }

    const subtotal = context.cart.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * 0.05; // 5% tax
    const total = subtotal + tax;

    const response = `🛒 *Order Summary*\n\n📍 Restaurant: *${context.selected_restaurant.name}*\n\n${this.formatCart(context.cart)}\n\n💰 *Subtotal:* ₹${subtotal.toFixed(2)}\n💰 *Tax (5%):* ₹${tax.toFixed(2)}\n💰 *Total:* ₹${total.toFixed(2)}\n\n*Confirm your order?*\n1️⃣ Yes, confirm\n2️⃣ Cancel\n\nReply with 1 or 2`;

    return {
      message: response,
      context: {
        ...context,
        step: 'order_review',
        order_total: total,
        order_subtotal: subtotal,
        order_tax: tax
      }
    };
  }

  // Format cart items
  formatCart(cart) {
    return cart.map(item => 
      `• ${item.quantity}x ${item.name} - ₹${item.total.toFixed(2)}`
    ).join('\n');
  }

 async confirmOrder(userId, context) {
    if (!context.cart || context.cart.length === 0) {
      return {
        message: "No items in cart. Please start a new order.",
        context: { step: 'welcome' }
      };
    }

    try {
      const restaurantId = context.selected_restaurant.id;
      
      // Create order in database
      const orderResult = await db.query(
        `INSERT INTO orders (restaurant_id, user_id, order_number, status, subtotal_paise, tax_paise, total_paise, payment_status) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [
          restaurantId,
          userId,
          `ORD-${Date.now()}`,
          'PENDING_PAYMENT',
          Math.round(context.order_subtotal * 100),
          Math.round(context.order_tax * 100),
          Math.round(context.order_total * 100),
          'INITIATED'
        ]
      );

      const order = orderResult.rows[0];

      // Create order items
      for (const item of context.cart) {
        await db.query(
          `INSERT INTO order_items (order_id, menu_item_id, qty, unit_price_paise, line_total_paise) 
           VALUES ($1, $2, $3, $4, $5)`,
          [
            order.id,
            item.menu_item_id,
            item.quantity,
            Math.round(item.unit_price * 100),
            Math.round(item.total * 100)
          ]
        );
      }

      const response = `✅ *Order Confirmed!*\n\n📋 Order #: *${order.order_number}*\n💰 Total: *₹${context.order_total.toFixed(2)}*\n\nTo complete your order, please send payment to:\n\n📱 *UPI ID:* restaurant@upi\n\nOr use this payment link:\n${process.env.PAYMENT_URL || 'https://payment.example.com'}\n\nOnce payment is confirmed, we'll start preparing your order! 🍕\n\nType *HI* to start a new order.`;

      return {
        message: response,
        context: { 
          step: 'payment_pending', 
          order_id: order.id,
          order_number: order.order_number
        }
      };

    } catch (error) {
      console.error('Error creating order:', error);
      return {
        message: "Sorry, there was an error creating your order. Please try again.",
        context: context
      };
    }
  }

  // NEW METHOD: Send order status update notification
  async sendOrderStatusUpdate(orderId, newStatus) {
    try {
      // Get order details with user information
      const orderResult = await db.query(
        `SELECT o.*, u.whatsapp_msisdn, u.display_name, r.name as restaurant_name
         FROM orders o
         JOIN users u ON o.user_id = u.id
         JOIN restaurants r ON o.restaurant_id = r.id
         WHERE o.id = $1`,
        [orderId]
      );

      if (orderResult.rows.length === 0) {
        console.error('Order not found:', orderId);
        return;
      }

      const order = orderResult.rows[0];
      const userWhatsApp = `whatsapp:${order.whatsapp_msisdn}`;

      let message = '';
      
      switch (newStatus) {
        case 'IN_QUEUE':
          message = `👨‍🍳 *Order Update*\n\n📋 Order #: ${order.order_number}\n🏪 Restaurant: ${order.restaurant_name}\n\n✅ Your order has been accepted and is now in the preparation queue!\n\nWe'll notify you when we start preparing your order.`;
          break;
          
        case 'STARTED':
          message = `👨‍🍳 *Order Update*\n\n📋 Order #: ${order.order_number}\n🏪 Restaurant: ${order.restaurant_name}\n\n🔥 We've started preparing your order!\n\nOur chefs are now working on your delicious meal. You'll get another notification when it's ready for pickup.`;
          break;
          
        case 'COMPLETED':
          // Get order items for the summary
          const itemsResult = await db.query(
            `SELECT mi.name, oi.qty, oi.line_total_paise
             FROM order_items oi
             JOIN menu_items mi ON oi.menu_item_id = mi.id
             WHERE oi.order_id = $1`,
            [orderId]
          );
          
          let itemsSummary = itemsResult.rows.map(item => 
            `• ${item.qty}x ${item.name} - ₹${(item.line_total_paise / 100).toFixed(2)}`
          ).join('\n');
          
          message = `🎉 *Your Order is Ready!*\n\n📋 Order #: ${order.order_number}\n🏪 Restaurant: ${order.restaurant_name}\n\n${itemsSummary}\n\n💰 Total: ₹${(order.total_paise / 100).toFixed(2)}\n\n📍 *Pickup Instructions:*\nPlease come to the counter to collect your order.\n\n⏰ *Pickup Time:* Within 15 minutes\n\nThank you for your order! 🙏`;
          break;
          
        case 'CANCELLED':
          message = `❌ *Order Cancelled*\n\n📋 Order #: ${order.order_number}\n\nYour order has been cancelled. If this was a mistake, please contact the restaurant directly.\n\nWe hope to serve you better next time!`;
          break;
          
        default:
          console.log('No specific notification for status:', newStatus);
          return;
      }

      // Send the notification
      await this.sendMessage(userWhatsApp, message);
      console.log(`Status update sent for order ${order.order_number}: ${newStatus}`);

      // Log the notification event
      await db.query(
        'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
        [orderId, 'WHATSAPP_NOTIFICATION_SENT', JSON.stringify({ status: newStatus, message: message })]
      );

    } catch (error) {
      console.error('Error sending order status notification:', error);
      
      // Log the failure
      try {
        await db.query(
          'INSERT INTO events (order_id, type, payload_json) VALUES ($1, $2, $3)',
          [orderId, 'WHATSAPP_NOTIFICATION_FAILED', JSON.stringify({ error: error.message })]
        );
      } catch (logError) {
        console.error('Failed to log notification error:', logError);
      }
    }
  }

  // NEW METHOD: Send payment confirmation notification
  async sendPaymentConfirmation(orderId) {
    try {
      const orderResult = await db.query(
        `SELECT o.*, u.whatsapp_msisdn, r.name as restaurant_name
         FROM orders o
         JOIN users u ON o.user_id = u.id
         JOIN restaurants r ON o.restaurant_id = r.id
         WHERE o.id = $1`,
        [orderId]
      );

      if (orderResult.rows.length === 0) return;

      const order = orderResult.rows[0];
      const userWhatsApp = `whatsapp:${order.whatsapp_msisdn}`;

      const message = `💳 *Payment Confirmed!*\n\n📋 Order #: ${order.order_number}\n🏪 Restaurant: ${order.restaurant_name}\n💰 Amount: ₹${(order.total_paise / 100).toFixed(2)}\n\n✅ Your payment has been received and your order is now being processed!\n\nWe'll notify you when your order status changes.`;

      await this.sendMessage(userWhatsApp, message);
      console.log(`Payment confirmation sent for order ${order.order_number}`);

    } catch (error) {
      console.error('Error sending payment confirmation:', error);
    }
  }

  // NEW METHOD: Send estimated preparation time
  async sendPreparationTimeEstimate(orderId, estimatedMinutes) {
    try {
      const orderResult = await db.query(
        `SELECT o.*, u.whatsapp_msisdn, r.name as restaurant_name
         FROM orders o
         JOIN users u ON o.user_id = u.id
         JOIN restaurants r ON o.restaurant_id = r.id
         WHERE o.id = $1`,
        [orderId]
      );

      if (orderResult.rows.length === 0) return;

      const order = orderResult.rows[0];
      const userWhatsApp = `whatsapp:${order.whatsapp_msisdn}`;

      const message = `⏰ *Preparation Time Update*\n\n📋 Order #: ${order.order_number}\n🏪 Restaurant: ${order.restaurant_name}\n\nEstimated preparation time: *${estimatedMinutes} minutes*\n\nWe're working hard to prepare your order. You'll get a notification when it's ready!`;

      await this.sendMessage(userWhatsApp, message);
      console.log(`Preparation time estimate sent for order ${order.order_number}`);

    } catch (error) {
      console.error('Error sending preparation time estimate:', error);
    }
  }

  // ... (keep all other existing methods the same)

  // Show help
  showHelp() {
    const response = `🆘 *Help & Support*\n\nI can help you with:\n\n• 🏪 Selecting restaurants\n• 📋 Browsing menu items\n• 🛒 Adding items to cart\n• 💳 Placing orders\n• 🔔 Order status updates\n\n*Quick Commands:*\n• "Hi" - Start new order\n• "Cancel" - Cancel current order\n• "Help" - Show this help\n• "Status" - Check order status\n\n*How to Order:*\n1. Select restaurant by number\n2. Choose Veg/Non-Veg\n3. Select items by number\n4. Enter quantity (1-5)\n5. Add more or checkout\n\nYou'll receive automatic updates about your order status!`;

    return {
      message: response,
      context: { step: 'help' }
    };
  }

  // Show default response
  showDefaultResponse() {
    const response = `I'm here to help you order food! 🍕\n\nType *HI* to start ordering or *HELP* for assistance.\n\nYou'll receive automatic notifications when your order status changes!`;

    return {
      message: response,
      context: { step: 'default' }
    };
  }

  // Check if message is a number
  isNumber(message) {
    return /^\d+$/.test(message.trim());
  }

  // Send message via Twilio
  async sendMessage(to, message) {
    try {
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_WHATSAPP_NUMBER,
        to: to
      });
      
      console.log('Message sent:', result.sid);
      return result;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // Show default response
  showDefaultResponse() {
    const response = `I'm here to help you order food! 🍕\n\nType *HI* to start ordering or *HELP* for assistance.`;

    return {
      message: response,
      context: { step: 'default' }
    };
  }

  // Check if message is a number
  isNumber(message) {
    return /^\d+$/.test(message.trim());
  }

  // Send message via Twilio
  async sendMessage(to, message) {
    try {
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_WHATSAPP_NUMBER,
        to: to
      });
      
      console.log('Message sent:', result.sid);
      return result;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }
}

module.exports = WhatsAppBot;
