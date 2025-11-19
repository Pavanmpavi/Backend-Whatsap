const express = require('express');
const router = express.Router();
const WhatsAppBot = require('../controllers/whatsappBot'); // Import the class

// Create an instance of WhatsAppBot
const whatsappBot = new WhatsAppBot();

// Twilio webhook for incoming messages
router.post('/webhook', async (req, res) => {
  try {
    const { From, Body } = req.body;
    
    console.log('Received WhatsApp message:', { From, Body });

    // Process the message
    const response = await whatsappBot.processMessage(From, Body);

    // Send response back via Twilio
    await whatsappBot.sendMessage(From, response.message);

    res.status(200).send('OK');
    
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Error processing message');
  }
});

// Test endpoint to send messages
router.post('/send', async (req, res) => {
  try {
    const { to, message } = req.body;
    
    const result = await whatsappBot.sendMessage(to, message);
    
    res.json({ 
      success: true, 
      message_id: result.sid 
    });
    
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: error.message });
  }
});

// NEW ENDPOINT: Trigger order status notifications
router.post('/notify/status', async (req, res) => {
  try {
    const { orderId, status } = req.body;
    
    if (!orderId || !status) {
      return res.status(400).json({ 
        error: 'orderId and status are required' 
      });
    }
    
    await whatsappBot.sendOrderStatusUpdate(orderId, status);
    
    res.json({ 
      success: true, 
      message: 'Status notification sent' 
    });
    
  } catch (error) {
    console.error('Status notification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// NEW ENDPOINT: Send payment confirmation
router.post('/notify/payment', async (req, res) => {
  try {
    const { orderId } = req.body;
    
    if (!orderId) {
      return res.status(400).json({ 
        error: 'orderId is required' 
      });
    }
    
    await whatsappBot.sendPaymentConfirmation(orderId);
    
    res.json({ 
      success: true, 
      message: 'Payment confirmation sent' 
    });
    
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// NEW ENDPOINT: Send preparation time estimate
router.post('/notify/prep-time', async (req, res) => {
  try {
    const { orderId, estimatedMinutes } = req.body;
    
    if (!orderId || !estimatedMinutes) {
      return res.status(400).json({ 
        error: 'orderId and estimatedMinutes are required' 
      });
    }
    
    await whatsappBot.sendPreparationTimeEstimate(orderId, estimatedMinutes);
    
    res.json({ 
      success: true, 
      message: 'Preparation time estimate sent' 
    });
    
  } catch (error) {
    console.error('Prep time notification error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;