import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { runSeed } from './seed.js';

const isLocalPreview = process.argv.includes('--local-preview');

async function startServer() {
  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production.');
  }

  await connectDatabase(null, { useInMemory: isLocalPreview });

  if (isLocalPreview && env.NODE_ENV !== 'production') {
    await runSeed({ skipConnect: true });
    console.log(`Local preview ready with seeded emails from .env (${process.env.SEED_ADMIN_EMAIL || ''})`);
  }

  const app = createApp();

  app.listen(env.PORT, () => {
    console.log(`UTF P08 server listening on port ${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
