
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Routes
const { router: authRouter } = require('./routes/auth');
const restaurantsRouter = require('./routes/restaurents');
const ordersRouter = require('./routes/orders');
const menuRouter = require('./routes/menu');
const usersRouter = require('./routes/users');
const paymentsRouter = require('./routes/payments');
const whatsappRouter = require('./routes/whatsapp');

app.use('/api/auth', authRouter);
app.use('/api/restaurants', restaurantsRouter);
app.use('/orders', ordersRouter);
app.use('/api/menu', menuRouter);
app.use('/api/users', usersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/whatsapp', whatsappRouter);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});