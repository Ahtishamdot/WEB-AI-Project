import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import festivalRoutes from './routes/festivalRoutes.js';
import userRoutes from './routes/userRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import { AppError } from './utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  if (env.CORS_ORIGIN) {
    app.use(
      cors({
        origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      })
    );
  } else {
    app.use(cors());
  }

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, profileId: 'P08' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/festival', festivalRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/registration', registrationRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ message: 'API route not found.', code: 'NOT_FOUND' });
  });

  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
      });
    }
    if (err?.code === 11000) {
      const duplicateKey = Object.keys(err.keyPattern || {})[0] || 'record';
      return res.status(409).json({
        message: `Duplicate ${duplicateKey}: a record with this value already exists.`,
        code: 'DUPLICATE_KEY',
      });
    }
    if (err?.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors || {})[0]?.message || 'Validation failed.';
      return res.status(400).json({
        message: firstMsg,
        code: 'VALIDATION_ERROR',
      });
    }
    console.error('Unhandled error:', err);
    return res.status(500).json({
      message: 'An unexpected server error occurred.',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}
