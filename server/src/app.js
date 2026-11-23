import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { requestZone } from './utils/dates.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import healthRoutes from './routes/health.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import exercisesRoutes from './routes/exercises.js';
import routinesRoutes from './routes/routines.js';
import sessionsRoutes from './routes/sessions.js';
import { mealsRouter, waterRouter, sleepRouter, weightRouter } from './routes/logs.js';
import goalsRoutes from './routes/goals.js';
import dashboardRoutes from './routes/dashboard.js';
import analyticsRoutes from './routes/analytics.js';
import aiRoutes from './routes/ai.js';
import clientErrorRoutes from './routes/clientErrors.js';
import adminRoutes from './admin/routes.js';

export const app = express();

app.set('trust proxy', env.trustProxy);
app.use(helmet());
// maxAge caches CORS preflights (every request now carries the custom X-Time-Zone header).
app.use(cors({ origin: env.clientUrl, credentials: true, maxAge: 600 }));
app.use(express.json({ limit: '1mb' }));
// Run each request in the caller's time zone so date helpers resolve their "today".
app.use((req, res, next) => requestZone.run(req.get('X-Time-Zone') || null, next));
if (env.isDev) app.use(morgan('dev', { skip: (req) => req.originalUrl.startsWith('/api/admin') }));

app.use('/api/health', healthRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/exercises', exercisesRoutes);
app.use('/api/routines', routinesRoutes);
app.use('/api/workouts', sessionsRoutes);
app.use('/api/meals', mealsRouter);
app.use('/api/water', waterRouter);
app.use('/api/sleep', sleepRouter);
app.use('/api/weight', weightRouter);
app.use('/api/goals', goalsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/client-errors', clientErrorRoutes);

app.use(notFound);
app.use(errorHandler);
