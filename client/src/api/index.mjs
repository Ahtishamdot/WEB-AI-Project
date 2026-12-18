import { createApp } from '../server/src/app.js';
import { connectDatabase } from '../server/src/config/db.js';

const app = createApp();
let ready;

export default async function handler(req, res) {
  try {
    ready ||= connectDatabase();
    await ready;
  } catch (err) {
    ready = null;
    console.error(err);
    return res.status(500).json({ message: 'Database connection failed.', code: 'DB_ERROR' });
  }
  return app(req, res);
}