import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/index.js';
import { initRedis } from './lib/redis.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';

// Route imports
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import onboardingRoutes from './routes/onboarding.routes.js';
import accountRoutes from './routes/account.routes.js';
import transferRoutes from './routes/transfer.routes.js';
import ledgerRoutes from './routes/ledger.routes.js';
import adminRoutes from './routes/admin.routes.js';

export const app = express();

// Security Middlewares
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow any origin: allows Vercel deployments, localhost, and custom domains
      callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Idempotency-Key'],
  })
);
app.options('*', cors());

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (config.env !== 'test') {
  app.use(morgan('combined'));
}

// Health & Operational Readiness
app.use('/', healthRoutes);

// API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/admin', adminRoutes);

// Catch-all 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint ${req.method} ${req.originalUrl} does not exist.`,
    },
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

// Server Startup (Only when not in test mode)
if (config.env !== 'test') {
  const startServer = async () => {
    await initRedis();
    const port = typeof config.port === 'number' && !isNaN(config.port) && config.port > 0 ? config.port : 10000;
    app.listen(port, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🚀 BalanceVault Server running on port ${port}`);
      console.log(`📊 Mode: ${config.env}`);
      console.log(`🌐 Health check: http://localhost:${port}/health`);
      console.log(`🔍 Readiness check: http://localhost:${port}/ready`);
      console.log(`=======================================================`);
    });
  };

  startServer().catch((err) => {
    console.error('Fatal startup error:', err);
    process.exit(1);
  });
}

