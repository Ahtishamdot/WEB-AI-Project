import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import './config/env.js';
import { Team, Entry, Invitation, Notice } from './models/Registration.js';
import { Event } from './models/Event.js';
import { Festival } from './models/Festival.js';
import { User } from './models/User.js';
import { normalizeEmail } from './services/authService.js';
import { createEvent, publishEvent } from './services/eventService.js';
import { advanceFestivalClock, saveFestivalConfig } from './services/festivalService.js';

function requireSeedEnv(key) {
  const val = process.env[key];
  if (!val || !val.trim()) {
    throw new Error(`Missing required environment variable for seeding: ${key}`);
  }
  return val.trim();
}

async function ensureUser({ name, email, password, role }) {
  const cleanEmail = normalizeEmail(email);
  let user = await User.findOne({ email: cleanEmail });
  const passwordHash = await bcrypt.hash(password, 10);
  if (!user) {
    user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role,
    });
  } else {
    user.name = name.trim();
    user.passwordHash = passwordHash;
    user.role = role;
    await user.save();
  }
  return user;
}

export async function runSeed({ skipConnect = false } = {}) {
  const adminEmail = requireSeedEnv('SEED_ADMIN_EMAIL');
  const adminPassword = requireSeedEnv('SEED_ADMIN_PASSWORD');
  const org1Email = requireSeedEnv('SEED_ORG1_EMAIL');
  const org1Password = requireSeedEnv('SEED_ORG1_PASSWORD');
  const org2Email = requireSeedEnv('SEED_ORG2_EMAIL');
  const org2Password = requireSeedEnv('SEED_ORG2_PASSWORD');

  const adminName = process.env.SEED_ADMIN_NAME || 'Festival Administrator';
  const org1Name = process.env.SEED_ORG1_NAME || 'Organizer One';
  const org2Name = process.env.SEED_ORG2_NAME || 'Organizer Two';

  if (!skipConnect) {
    await connectDatabase();
  }

  // Clear existing collections for deterministic clean seed
  await Promise.all([Event.deleteMany({}), Festival.deleteMany({}), User.deleteMany({}), Team.deleteMany({}), Entry.deleteMany({}), Invitation.deleteMany({}), Notice.deleteMany({})]);

  await ensureUser({ name: adminName, email: adminEmail, password: adminPassword, role: 'admin' });
  const org1 = await ensureUser({ name: org1Name, email: org1Email, password: org1Password, role: 'organizer' });
  const org2 = await ensureUser({ name: org2Name, email: org2Email, password: org2Password, role: 'organizer' });

  if (process.env.SEED_JUDGE_EMAIL && process.env.SEED_JUDGE_PASSWORD) {
    await ensureUser({
      name: process.env.SEED_JUDGE_NAME || 'Festival Judge',
      email: process.env.SEED_JUDGE_EMAIL,
      password: process.env.SEED_JUDGE_PASSWORD,
      role: 'judge',
    });
  }

  // Configure festival initially with early clock so all seeded events can be validly published before opening
  await saveFestivalConfig({
    title: 'University Technology Festival 2027',
    firstDate: '2027-01-20',
    initialClock: '2027-01-01T09:00',
  });

  const seededSpecs = [
    // Closed once clock advances to 2027-01-10 12:00 PKT
    {
      organizer: org1._id,
      publish: true,
      code: 'WS101',
      title: 'Cloud Architecture Bootcamp',
      description: 'Hands-on workshop introducing scalable microservice patterns and container deployment.',
      format: 'Workshop',
      capacity: 20,
      entryFee: 500,
      openingTime: '2027-01-02T09:00',
      closingTime: '2027-01-05T17:00',
    },
    {
      organizer: org2._id,
      publish: true,
      code: 'CP201',
      title: 'Algorithmic Sprint Qualifier',
      description: 'Team-based problem solving competition covering graph theory and dynamic programming.',
      format: 'Competition',
      capacity: 16,
      entryFee: 1500,
      openingTime: '2027-01-03T10:00',
      closingTime: '2027-01-06T18:00',
    },
    // Open at 2027-01-10 12:00 PKT
    {
      organizer: org1._id,
      publish: true,
      code: 'CP302',
      title: 'Cyber Defense Capture The Flag',
      description: 'Competitive security challenge testing forensics, binary analysis, and web hardening.',
      format: 'Competition',
      capacity: 18,
      entryFee: 2000,
      openingTime: '2027-01-07T09:00',
      closingTime: '2027-01-14T18:00',
    },
    {
      organizer: org2._id,
      publish: true,
      code: 'CP301',
      title: 'Autonomous Robotics Arena',
      description: 'Team engineering contest for line-following and obstacle-avoidance bots.',
      format: 'Competition',
      capacity: 12,
      entryFee: 2000,
      openingTime: '2027-01-08T09:00',
      closingTime: '2027-01-14T18:00',
    },
    {
      organizer: org1._id,
      publish: true,
      code: 'WS401',
      title: 'Open Source Tooling Lab',
      description: 'Free introductory workshop on Git workflows, automated testing, and CI pipelines.',
      format: 'Workshop',
      capacity: 22,
      entryFee: 0,
      openingTime: '2027-01-09T10:00',
      closingTime: '2027-01-16T20:00',
    },
    // Upcoming at 2027-01-10 12:00 PKT
    {
      organizer: org2._id,
      publish: true,
      code: 'CP501',
      title: 'Applied AI Hackathon',
      description: 'Full-stack product engineering competition focused on practical campus software.',
      format: 'Competition',
      capacity: 15,
      entryFee: 4500,
      openingTime: '2027-01-12T09:00',
      closingTime: '2027-01-18T18:00',
    },
    {
      organizer: org1._id,
      publish: true,
      code: 'WS601',
      title: 'Embedded Systems Telemetry Workshop',
      description: 'Practical lab on microcontroller sensors, serial protocols, and live dashboards.',
      format: 'Workshop',
      capacity: 10,
      entryFee: 1200,
      openingTime: '2027-01-13T10:00',
      closingTime: '2027-01-19T23:00',
    },
    // Draft owned by org1
    {
      organizer: org1._id,
      publish: false,
      code: 'DRF901',
      title: 'Quantum Computing Primer',
      description: 'Draft seminar covering qubits, circuits, and quantum simulation.',
      format: 'Workshop',
      capacity: 14,
      entryFee: 800,
      openingTime: '2027-01-14T09:00',
      closingTime: '2027-01-19T18:00',
    },
  ];

  for (const spec of seededSpecs) {
    const { organizer, publish, ...eventData } = spec;
    const created = await createEvent(organizer, eventData);
    if (publish) {
      await publishEvent(created.code, organizer);
    }
  }

  // Advance clock to 10 days before festival firstDate (2027-01-20) -> >= 7 days before
  const finalFestival = await advanceFestivalClock('2027-01-10T12:00');
  console.log(
    `Seed completed: ${finalFestival.title} | Dates: ${finalFestival.dates.join(', ')} | Clock: ${finalFestival.clockDisplay}`
  );
  return finalFestival;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runSeed()
    .then(async () => {
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await disconnectDatabase().catch(() => {});
      process.exit(1);
    });
}
