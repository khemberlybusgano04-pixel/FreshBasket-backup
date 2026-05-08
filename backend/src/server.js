// Express app: CORS, JSON body, API routes, MongoDB, global error handler.
import express from 'express';
import cors from 'cors';
// Optional hardening (uncomment if you add the helmet package).
// import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/database.js';

// Load .env (PORT, MONGODB_URI, CORS_ORIGIN, API_PREFIX, …)
dotenv.config();

// Import routes
import healthRoutes from './routes/health.routes.js';
import productRoutes from './routes/product.routes.js';
import userRoutes from './routes/user.routes.js';
import orderRoutes from './routes/order.routes.js';

// Initialize express app
const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',');

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API prefix
const apiPrefix = process.env.API_PREFIX || '/api/v1';

// Routes
app.use(`${apiPrefix}/health`, healthRoutes);
app.use(`${apiPrefix}/products`, productRoutes);
app.use(`${apiPrefix}/users`, userRoutes);
// Requirement endpoints:
// POST /api/orders, GET /api/orders, GET /api/orders/:userId
app.use('/api/v1/orders', orderRoutes);
// app.use('/api/users', userRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}${process.env.API_PREFIX || '/api/v1'}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
});

export default app;
