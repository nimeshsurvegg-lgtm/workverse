import 'dotenv/config';
import path from 'path';
import os from 'os';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';

import authRoutes from './routes/auth.routes';
import candidateRoutes from './routes/candidate.routes';
import recruiterRoutes from './routes/recruiter.routes';
import providerRoutes from './routes/provider.routes';
import companyRoutes from './routes/company.routes';
import recruitmentRoutes from './routes/recruitment.routes';
import deskshareRoutes from './routes/deskshare.routes';
import dashboardRoutes from './routes/dashboard.routes';
import adminRoutes from './routes/admin.routes';
import ecosystemRoutes from './routes/ecosystem.routes';
import operationsRoutes from './routes/operations.routes';
import { accountRouter, supportRouter } from './routes/module10.routes';
import coreEngineRoutes from './routes/coreEngine.routes';
import advancedDeskOpsRoutes from './routes/advancedDeskOps.routes';
import { getFeaturedWorkspaces, getPlatformOverview, getPublicPlans } from './controllers/publicRead.controller';
import { errorHandler } from './middleware/errorHandler';
import { prisma } from './utils/prisma';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));
const uploadsStaticDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'uploads')
  : path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsStaticDir));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

app.get('/api/health', async (_req, res) => {
  let database: 'connected' | 'unreachable' = 'unreachable';
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'connected';
  } catch {
    database = 'unreachable';
  }
  res.json({
    status: 'ok',
    service: 'WORKVERSE API',
    database,
    environment: process.env.VERCEL ? 'vercel' : process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/candidate', candidateRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/provider', providerRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/recruitment', recruitmentRoutes);
app.use('/api/deskshare', deskshareRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ecosystem', ecosystemRoutes);
app.use('/api/ops', operationsRoutes);
app.use('/api/account', accountRouter);
app.use('/api/support', supportRouter);
app.use('/api/engine', coreEngineRoutes);
app.use('/api/deskops', advancedDeskOpsRoutes);
app.get('/api/public/workspaces/featured', getFeaturedWorkspaces);
app.get('/api/public/platform-overview', getPlatformOverview);
app.get('/api/public/plans', getPublicPlans);

app.use(errorHandler);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`WORKVERSE API running on http://localhost:${PORT}`);
  });
}

export default app;
