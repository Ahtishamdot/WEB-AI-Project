import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { runSeed } from '../src/seed.js';

let mongoServer;
let app;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-p08';
  mongoServer = await MongoMemoryReplSet.create({replSet:{count:1,args:['--nounixsocket','--wiredTigerCacheSizeGB','0.25']}});
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

async function seedAndSignInAdmin() {
  const passwordHash = await bcrypt.hash('adminpass123', 10);
  await User.create({
    name: 'Admin User',
    email: 'admin@test.edu',
    passwordHash,
    role: 'admin',
  });
  const res = await request(app)
    .post('/api/auth/sign-in')
    .send({ email: 'admin@test.edu', password: 'adminpass123' });
  expect(res.status).toBe(200);
  return res.body.token;
}

async function setupBasicFestival(adminToken, { firstDate = '2027-02-10', initialClock = '2027-02-01T09:00' } = {}) {
  const res = await request(app)
    .put('/api/festival')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      title: 'UTF Test 2027',
      firstDate,
      initialClock,
    });
  expect(res.status).toBe(200);
  return res.body.festival;
}

async function createStaffAndSignIn(adminToken, { name, email, password, role }) {
  const createRes = await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name, email, password, role });
  expect(createRes.status).toBe(201);

  const loginRes = await request(app)
    .post('/api/auth/sign-in')
    .send({ email, password });
  expect(loginRes.status).toBe(200);
  return loginRes.body;
}

describe('P08 University Technology Festival — Full Policy & API Suite', () => {
  it('enforces calendar configuration, PKT 1-min clock advancement, and permanent date locking on first publication', async () => {
    const adminToken = await seedAndSignInAdmin();
    const fest = await setupBasicFestival(adminToken, {
      firstDate: '2027-02-27',
      initialClock: '2027-02-01T09:00',
    });
    expect(fest.dates).toEqual(['2027-02-27', '2027-02-28', '2027-03-01']);
    expect(fest.clockDisplay).toBe('2027-02-01 09:00 PKT');
    expect(fest.datesLocked).toBe(false);

    // Reject equal or earlier clock
    const sameClock = await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-02-01T09:00' });
    expect(sameClock.status).toBe(400);

    const earlierClock = await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-01-31T23:59' });
    expect(earlierClock.status).toBe(400);

    // Reject sub-minute precision
    const badPrecision = await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-02-01T09:05:30' });
    expect(badPrecision.status).toBe(400);

    // Organizer creates a draft closing on 2027-02-26 23:59
    const org = await createStaffAndSignIn(adminToken, {
      name: 'Org One',
      email: 'org1@test.edu',
      password: 'secret',
      role: 'organizer',
    });

    const draftRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        code: 'EVT1',
        title: 'Early Workshop',
        description: 'Workshop before festival.',
        format: 'Workshop',
        capacity: 10,
        entryFee: 0,
        openingTime: '2027-02-10T10:00',
        closingTime: '2027-02-26T23:59',
      });
    expect(draftRes.status).toBe(201);

    // Admin cannot move firstDate to 2027-02-26 because EVT1 closes at 23:59 on 2027-02-26 (>= 00:00 on 2027-02-26)
    const invalidateMove = await request(app)
      .put('/api/festival')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'UTF Test 2027', firstDate: '2027-02-26' });
    expect(invalidateMove.status).toBe(409);

    // Admin CAN move firstDate before first publication when valid
    const validMove = await request(app)
      .put('/api/festival')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'UTF Test 2027', firstDate: '2027-02-28' });
    expect(validMove.status).toBe(200);
    expect(validMove.body.festival.dates).toEqual(['2027-02-28', '2027-03-01', '2027-03-02']);

    // Publish EVT1 -> permanently locks festival dates
    const pubRes = await request(app)
      .post('/api/events/EVT1/publish')
      .set('Authorization', `Bearer ${org.token}`);
    expect(pubRes.status).toBe(200);

    // Even after unpublishing EVT1, dates stay permanently locked
    const unpubRes = await request(app)
      .post('/api/events/EVT1/unpublish')
      .set('Authorization', `Bearer ${org.token}`);
    expect(unpubRes.status).toBe(200);

    const lockedMove = await request(app)
      .put('/api/festival')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Renamed UTF', firstDate: '2027-03-05' });
    expect(lockedMove.status).toBe(409);

    // Title alone can still be updated
    const titleOnly = await request(app)
      .put('/api/festival')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Renamed UTF', firstDate: '2027-02-28' });
    expect(titleOnly.status).toBe(200);
    expect(titleOnly.body.festival.title).toBe('Renamed UTF');
  });

  it('enforces role boundaries, case-insensitive unique emails, participant-only edits, and judge isolation', async () => {
    const adminToken = await seedAndSignInAdmin();
    await setupBasicFestival(adminToken);

    // Public registration rejects non-participant role injection
    const badRoleReg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Sneaky',
        email: 'sneaky@uni.edu',
        password: 'pw',
        university: 'FAST',
        academicDivision: 'A',
        role: 'admin',
      });
    expect(badRoleReg.status).toBe(403);

    // Register valid participant
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Ali Raza',
      email: '  Ali@Uni.Edu ',
      password: 'pw123',
      university: 'NUST',
      academicDivision: 'B',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('participant');
    expect(reg.body.user.email).toBe('ali@uni.edu');

    // Duplicate email across roles rejected
    const dupStaff = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Another Ali',
        email: 'ALI@uni.edu',
        password: 'pw',
        role: 'organizer',
      });
    expect(dupStaff.status).toBe(409);

    // Admin cannot create admin or participant via /api/users
    const badStaffRole = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Second Admin',
        email: 'admin2@test.edu',
        password: 'pw',
        role: 'admin',
      });
    expect(badStaffRole.status).toBe(400);

    // Participant can update name & university only
    const badProfileUpdate = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${reg.body.token}`)
      .send({ name: 'Ali Raza', university: 'GIKI', academicDivision: 'C' });
    expect(badProfileUpdate.status).toBe(400);

    const goodProfileUpdate = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${reg.body.token}`)
      .send({ name: 'Ali R.', university: 'GIKI' });
    expect(goodProfileUpdate.status).toBe(200);
    expect(goodProfileUpdate.body.user.name).toBe('Ali R.');
    expect(goodProfileUpdate.body.user.university).toBe('GIKI');

    // Judge can sign in, view identity, and has zero organizer/admin/participant privileges
    const judge = await createStaffAndSignIn(adminToken, {
      name: 'Dr. Judge',
      email: 'judge@test.edu',
      password: 'jpass',
      role: 'judge',
    });
    const judgeMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${judge.token}`);
    expect(judgeMe.status).toBe(200);
    expect(judgeMe.body.user.role).toBe('judge');

    expect((await request(app).get('/api/events/mine').set('Authorization', `Bearer ${judge.token}`)).status).toBe(403);
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${judge.token}`)).status).toBe(403);
    expect(
      (
        await request(app)
          .patch('/api/users/me')
          .set('Authorization', `Bearer ${judge.token}`)
          .send({ name: 'X', university: 'Y' })
      ).status
    ).toBe(403);
  });

  it('enforces P08 field bounds, assigned competition concurrency constraint, unpublish release, and post-opening edit lock', async () => {
    const adminToken = await seedAndSignInAdmin();
    await setupBasicFestival(adminToken, {
      firstDate: '2027-02-20',
      initialClock: '2027-02-01T08:00',
    });

    const org1 = await createStaffAndSignIn(adminToken, {
      name: 'Org 1',
      email: 'o1@test.edu',
      password: 'p1',
      role: 'organizer',
    });
    const org2 = await createStaffAndSignIn(adminToken, {
      name: 'Org 2',
      email: 'o2@test.edu',
      password: 'p2',
      role: 'organizer',
    });

    // Reject invalid code, capacity 23, fee 4501, closing >= firstDate 00:00
    const badCode = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        code: 'cmp-1',
        title: 'Bad',
        description: 'Bad',
        format: 'Competition',
        capacity: 10,
        entryFee: 500,
        openingTime: '2027-02-02T09:00',
        closingTime: '2027-02-05T09:00',
      });
    expect(badCode.status).toBe(400);

    const badCap = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        code: 'CMP1',
        title: 'Bad Cap',
        description: 'Desc',
        format: 'Competition',
        capacity: 23,
        entryFee: 500,
        openingTime: '2027-02-02T09:00',
        closingTime: '2027-02-05T09:00',
      });
    expect(badCap.status).toBe(400);

    const badFee = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        code: 'CMP1',
        title: 'Bad Fee',
        description: 'Desc',
        format: 'Competition',
        capacity: 22,
        entryFee: 4501,
        openingTime: '2027-02-02T09:00',
        closingTime: '2027-02-05T09:00',
      });
    expect(badFee.status).toBe(400);

    const badClosing = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        code: 'CMP1',
        title: 'Bad Closing',
        description: 'Desc',
        format: 'Competition',
        capacity: 22,
        entryFee: 4500,
        openingTime: '2027-02-02T09:00',
        closingTime: '2027-02-20T00:00',
      });
    expect(badClosing.status).toBe(400);

    // Create 3 competitions with fee 1000: C1 [10:00..14:00), C2 [11:00..15:00), C3 [12:00..16:00)
    const mkEvent = (token, body) =>
      request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send(body);

    expect(
      (
        await mkEvent(org1.token, {
          code: 'C1',
          title: 'Comp One',
          description: 'D1',
          format: 'Competition',
          capacity: 10,
          entryFee: 1000,
          openingTime: '2027-02-05T10:00',
          closingTime: '2027-02-05T14:00',
        })
      ).status
    ).toBe(201);

    // Draft visibility check: public and org2 rejected; org1 and admin allowed
    expect((await request(app).get('/api/events/C1')).status).toBe(403);
    expect((await request(app).get('/api/events/C1').set('Authorization', `Bearer ${org2.token}`)).status).toBe(403);
    expect((await request(app).get('/api/events/C1').set('Authorization', `Bearer ${adminToken}`)).status).toBe(200);

    expect(
      (
        await mkEvent(org2.token, {
          code: 'C2',
          title: 'Comp Two',
          description: 'D2',
          format: 'Competition',
          capacity: 10,
          entryFee: 1000,
          openingTime: '2027-02-05T11:00',
          closingTime: '2027-02-05T15:00',
        })
      ).status
    ).toBe(201);

    expect(
      (
        await mkEvent(org1.token, {
          code: 'C3',
          title: 'Comp Three',
          description: 'D3',
          format: 'Competition',
          capacity: 10,
          entryFee: 1000,
          openingTime: '2027-02-05T12:00',
          closingTime: '2027-02-05T16:00',
        })
      ).status
    ).toBe(201);

    // Touching boundary C4 [14:00..18:00) at fee 1000 -> meets C1 exactly at 14:00 (only C2 & C3 or C2 & C4!)
    expect(
      (
        await mkEvent(org2.token, {
          code: 'C4',
          title: 'Comp Four Touching',
          description: 'D4',
          format: 'Competition',
          capacity: 10,
          entryFee: 1000,
          openingTime: '2027-02-05T14:00',
          closingTime: '2027-02-05T18:00',
        })
      ).status
    ).toBe(201);

    // Publish C1 and C2 -> OK (2 concurrent)
    expect((await request(app).post('/api/events/C1/publish').set('Authorization', `Bearer ${org1.token}`)).status).toBe(200);
    expect((await request(app).post('/api/events/C2/publish').set('Authorization', `Bearer ${org2.token}`)).status).toBe(200);

    // Attempt to publish C3 [12:00..16:00) -> overlaps BOTH C1 and C2 at 12:00..14:00 -> REJECTED 409!
    const failC3 = await request(app)
      .post('/api/events/C3/publish')
      .set('Authorization', `Bearer ${org1.token}`);
    expect(failC3.status).toBe(409);

    // Publish C4 [14:00..18:00) -> meets C1 exactly at 14:00 closing time -> only C2+C4 open during [14:00, 15:00) -> SUCCEEDS!
    expect((await request(app).post('/api/events/C4/publish').set('Authorization', `Bearer ${org2.token}`)).status).toBe(200);

    // Unpublish C2 -> releases its slot so C3 CAN publish!
    expect((await request(app).post('/api/events/C2/unpublish').set('Authorization', `Bearer ${org2.token}`)).status).toBe(200);
    expect((await request(app).post('/api/events/C3/publish').set('Authorization', `Bearer ${org1.token}`)).status).toBe(200);

    // Workshops are exempt: 3 simultaneous Workshops with fee 1000 all publish cleanly
    for (const wCode of ['W1', 'W2', 'W3']) {
      await mkEvent(org1.token, {
        code: wCode,
        title: `Workshop ${wCode}`,
        description: 'Workshop exempt',
        format: 'Workshop',
        capacity: 22,
        entryFee: 1000,
        openingTime: '2027-02-05T10:00',
        closingTime: '2027-02-05T16:00',
      });
      const wPub = await request(app)
        .post(`/api/events/${wCode}/publish`)
        .set('Authorization', `Bearer ${org1.token}`);
      expect(wPub.status).toBe(200);
    }

    // Advance clock to 2027-02-05 11:00 PKT -> C1 is Open, C3 is Upcoming
    await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-02-05T11:00' });

    // Cannot unpublish C1 after opening
    expect((await request(app).post('/api/events/C1/unpublish').set('Authorization', `Bearer ${org1.token}`)).status).toBe(400);

    // Cannot edit C1's fee after opening, ONLY title and description
    const badOpenedEdit = await request(app)
      .put('/api/events/C1')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        title: 'Updated Title',
        description: 'Updated Desc',
        format: 'Competition',
        capacity: 10,
        entryFee: 1200,
        openingTime: '2027-02-05T10:00',
        closingTime: '2027-02-05T14:00',
      });
    expect(badOpenedEdit.status).toBe(400);

    const goodOpenedEdit = await request(app)
      .put('/api/events/C1')
      .set('Authorization', `Bearer ${org1.token}`)
      .send({
        title: 'Updated Comp One',
        description: 'Updated D1',
      });
    expect(goodOpenedEdit.status).toBe(200);
    expect(goodOpenedEdit.body.event.title).toBe('Updated Comp One');
  });

  it('orders public catalog, home deadlines, filters, explicit sorts, and 6-per-page pagination exactly per P08', async () => {
    const adminToken = await seedAndSignInAdmin();
    await setupBasicFestival(adminToken, {
      firstDate: '2027-03-10',
      initialClock: '2027-02-20T09:00',
    });

    const org = await createStaffAndSignIn(adminToken, {
      name: 'Catalog Org',
      email: 'cat@test.edu',
      password: 'catpw',
      role: 'organizer',
    });

    const items = [
      // Closed at 2027-03-01 12:00
      { code: 'CL01', title: 'Closed Alpha', format: 'Workshop', fee: 300, open: '2027-02-21T09:00', close: '2027-02-25T10:00' },
      // Open at 2027-03-01 12:00 (two with identical closingTime to verify descending code tie-break)
      { code: 'OP10', title: 'Open Alpha', format: 'Workshop', fee: 500, open: '2027-02-28T09:00', close: '2027-03-03T18:00' },
      { code: 'OP20', title: 'Open Beta', format: 'Competition', fee: 100, open: '2027-02-28T09:00', close: '2027-03-03T18:00' },
      { code: 'OP05', title: 'Open Gamma', format: 'Workshop', fee: 800, open: '2027-02-28T09:00', close: '2027-03-02T12:00' },
      // Upcoming at 2027-03-01 12:00
      { code: 'UP10', title: 'Upcoming Alpha', format: 'Competition', fee: 200, open: '2027-03-02T09:00', close: '2027-03-04T10:00' },
      { code: 'UP20', title: 'Upcoming Beta', format: 'Workshop', fee: 100, open: '2027-03-02T10:00', close: '2027-03-05T10:00' },
      { code: 'UP30', title: 'Upcoming Gamma', format: 'Workshop', fee: 900, open: '2027-03-02T11:00', close: '2027-03-06T10:00' },
    ];

    for (const item of items) {
      const c = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${org.token}`)
        .send({
          code: item.code,
          title: item.title,
          description: 'Desc',
          format: item.format,
          capacity: 15,
          entryFee: item.fee,
          openingTime: item.open,
          closingTime: item.close,
        });
      expect(c.status).toBe(201);
      const p = await request(app)
        .post(`/api/events/${item.code}/publish`)
        .set('Authorization', `Bearer ${org.token}`);
      expect(p.status).toBe(200);
    }

    // Advance clock to 2027-03-01 12:00 PKT
    await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-03-01T12:00' });

    // Home: totalPublished = 7, next 3 deadlines closing strictly > clock (OP05, OP20, OP10)
    const home = await request(app).get('/api/events/home');
    expect(home.status).toBe(200);
    expect(home.body.totalPublished).toBe(7);
    expect(home.body.upcomingDeadlines.map((e) => e.code)).toEqual(['OP05', 'OP20', 'OP10']);

    // Default catalog page 1 (limit 6): Open (OP05, OP20, OP10), Closed (CL01), Upcoming (UP10, UP20)
    const p1 = await request(app).get('/api/events');
    expect(p1.status).toBe(200);
    expect(p1.body.totalMatching).toBe(7);
    expect(p1.body.totalPages).toBe(2);
    expect(p1.body.events.map((e) => e.code)).toEqual(['OP05', 'OP20', 'OP10', 'CL01', 'UP10', 'UP20']);

    const p2 = await request(app).get('/api/events?page=2');
    expect(p2.body.events.map((e) => e.code)).toEqual(['UP30']);

    // Explicit fee_asc sort replaces state grouping, ties broken by code desc ('UP20' before 'OP20')
    const feeSort = await request(app).get('/api/events?sort=fee_asc&limit=10');
    expect(feeSort.body.events.map((e) => e.code)).toEqual(['UP20', 'OP20', 'UP10', 'CL01', 'OP10', 'OP05', 'UP30']);

    // Combined search (trimmed case-insensitive title) + format + state
    const filtered = await request(app).get('/api/events?search=%20alpha%20&format=Workshop&state=Open');
    expect(filtered.body.totalMatching).toBe(1);
    expect(filtered.body.events[0].code).toBe('OP10');

    // Organizer search by code or title & counts
    const mineByCode = await request(app)
      .get('/api/events/mine?search=op20')
      .set('Authorization', `Bearer ${org.token}`);
    expect(mineByCode.status).toBe(200);
    expect(mineByCode.body.counts).toEqual({
      draft: 0,
      upcoming: 3,
      open: 3,
      closed: 1,
      total: 7,
    });
    expect(mineByCode.body.events.map((e) => e.code)).toEqual(['OP20']);

    // Admin summary totals match organizer & catalog counts
    const adminSummary = await request(app)
      .get('/api/festival/admin-summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminSummary.status).toBe(200);
    expect(adminSummary.body.eventTotals).toEqual({
      draft: 0,
      upcoming: 3,
      open: 3,
      closed: 1,
      total: 7,
    });
    expect(adminSummary.body.userTotals).toEqual({
      participant: 0,
      organizer: 1,
      judge: 0,
      admin: 1,
      total: 2,
    });

    // Admin users search by email & filter by role
    const adminUsersSearch = await request(app)
      .get('/api/users?search=CAT@TEST&role=organizer')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminUsersSearch.status).toBe(200);
    expect(adminUsersSearch.body.totalMatching).toBe(1);
    expect(adminUsersSearch.body.users[0].email).toBe('cat@test.edu');
  });

  it('allows rescheduling a draft after opening passes, rejects immutable code edits, and preserves published records on rejected edits', async () => {
    const adminToken = await seedAndSignInAdmin();
    await setupBasicFestival(adminToken, {
      firstDate: '2027-04-10',
      initialClock: '2027-04-01T09:00',
    });

    const org = await createStaffAndSignIn(adminToken, {
      name: 'Schedule Org',
      email: 'sched@test.edu',
      password: 'spw',
      role: 'organizer',
    });

    // Create draft opening 2027-04-02 09:00
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        code: 'DRF1',
        title: 'Draft One',
        description: 'Draft desc',
        format: 'Competition',
        capacity: 10,
        entryFee: 500,
        openingTime: '2027-04-02T09:00',
        closingTime: '2027-04-04T18:00',
      });

    // Advance clock past DRF1 opening to 2027-04-02 10:00
    await request(app)
      .post('/api/festival/advance-clock')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ clock: '2027-04-02T10:00' });

    // Cannot publish DRF1 without rescheduling
    expect((await request(app).post('/api/events/DRF1/publish').set('Authorization', `Bearer ${org.token}`)).status).toBe(400);

    // Code edit rejected
    expect(
      (
        await request(app)
          .put('/api/events/DRF1')
          .set('Authorization', `Bearer ${org.token}`)
          .send({
            code: 'NEWCODE',
            title: 'Draft One',
            description: 'Draft desc',
            format: 'Competition',
            capacity: 10,
            entryFee: 500,
            openingTime: '2027-04-05T09:00',
            closingTime: '2027-04-07T18:00',
          })
      ).status
    ).toBe(400);

    // Reschedule DRF1 to future window and publish
    expect(
      (
        await request(app)
          .put('/api/events/DRF1')
          .set('Authorization', `Bearer ${org.token}`)
          .send({
            title: 'Draft One Rescheduled',
            description: 'Draft desc',
            format: 'Competition',
            capacity: 10,
            entryFee: 500,
            openingTime: '2027-04-05T09:00',
            closingTime: '2027-04-07T18:00',
          })
      ).status
    ).toBe(200);
    expect((await request(app).post('/api/events/DRF1/publish').set('Authorization', `Bearer ${org.token}`)).status).toBe(200);

    // Publish two competitions with fee 900 during [2027-04-05T09:00, 2027-04-07T18:00)
    for (const c of ['F900A', 'F900B']) {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${org.token}`)
        .send({
          code: c,
          title: `Comp ${c}`,
          description: 'Desc',
          format: 'Competition',
          capacity: 10,
          entryFee: 900,
          openingTime: '2027-04-05T09:00',
          closingTime: '2027-04-07T18:00',
        });
      expect((await request(app).post(`/api/events/${c}/publish`).set('Authorization', `Bearer ${org.token}`)).status).toBe(200);
    }

    // Attempt to edit published Upcoming DRF1's entryFee from 500 to 900 -> violates concurrency -> rejected & original preserved!
    const badEdit = await request(app)
      .put('/api/events/DRF1')
      .set('Authorization', `Bearer ${org.token}`)
      .send({
        title: 'Should Not Persist',
        description: 'Should Not Persist',
        format: 'Competition',
        capacity: 10,
        entryFee: 900,
        openingTime: '2027-04-05T09:00',
        closingTime: '2027-04-07T18:00',
      });
    expect(badEdit.status).toBe(409);

    const checkDrf1 = await request(app).get('/api/events/DRF1');
    expect(checkDrf1.status).toBe(200);
    expect(checkDrf1.body.event.title).toBe('Draft One Rescheduled');
    expect(checkDrf1.body.event.entryFee).toBe(500);
  });

  it('seeds valid P08 live submission data and serves SPA fallback for all 11 routes', async () => {
    process.env.SEED_ADMIN_EMAIL = 'admin.seed@test.edu';
    process.env.SEED_ADMIN_PASSWORD = 'seed-admin-pw';
    process.env.SEED_ORG1_EMAIL = 'org1.seed@test.edu';
    process.env.SEED_ORG1_PASSWORD = 'seed-org1-pw';
    process.env.SEED_ORG2_EMAIL = 'org2.seed@test.edu';
    process.env.SEED_ORG2_PASSWORD = 'seed-org2-pw';
    process.env.SEED_JUDGE_EMAIL = 'judge.seed@test.edu';
    process.env.SEED_JUDGE_PASSWORD = 'seed-judge-pw';

    const fest = await runSeed({ skipConnect: true });
    expect(fest.profileId).toBe('P08');
    expect(fest.dates).toHaveLength(3);
    expect(fest.datesLocked).toBe(true);

    // Verify clock is at least 7 days before firstDate
    const clockMs = new Date(fest.clock).getTime();
    const firstDateMs = new Date(`${fest.firstDate}T00:00:00+05:00`).getTime();
    expect(firstDateMs - clockMs).toBeGreaterThanOrEqual(7 * 24 * 60 * 60 * 1000);

    // Verify 2 organizers, >= 7 published events covering both formats & all 3 states
    const catalog = await request(app).get('/api/events?limit=20');
    expect(catalog.status).toBe(200);
    expect(catalog.body.totalMatching).toBeGreaterThanOrEqual(7);

    const formats = new Set(catalog.body.events.map((e) => e.format));
    const states = new Set(catalog.body.events.map((e) => e.state));
    expect(formats).toEqual(new Set(['Workshop', 'Competition']));
    expect(states).toEqual(new Set(['Open', 'Closed', 'Upcoming']));

    const adminSignIn = await request(app)
      .post('/api/auth/sign-in')
      .send({ email: 'admin.seed@test.edu', password: 'seed-admin-pw' });
    const summary = await request(app)
      .get('/api/festival/admin-summary')
      .set('Authorization', `Bearer ${adminSignIn.body.token}`);
    expect(summary.body.userTotals.organizer).toBe(2);

    // Verify built React SPA fallback serves HTML for direct route navigation / refresh
    for (const viewPath of [
      '/',
      '/events',
      '/events/CP302',
      '/sign-in',
      '/register',
      '/participant',
      '/profile',
      '/organizer',
      '/manage-events',
      '/admin',
      '/users',
    ]) {
      const pageRes = await request(app).get(viewPath);
      expect(pageRes.status).toBe(200);
      expect(pageRes.text).toContain('<div id="root"></div>');
    }
  });
});

describe('P08 Task 2 — registration workflow',()=>{
  const post=(token,path,body={})=>request(app).post('/api/registration'+path).set('Authorization','Bearer '+token).send(body);
  const get=(token,path)=>request(app).get('/api/registration'+path).set('Authorization','Bearer '+token);
  const entry=(p,code)=>post(p.token,'/events/'+code+'/enter');
  const withdraw=(p,e,reason)=>post(p.token,'/entries/'+e._id+'/withdraw',{reason});
  async function setup(){
    const admin=await seedAndSignInAdmin();
    await setupBasicFestival(admin);
    const org=await createStaffAndSignIn(admin,{name:'Organizer',email:'org@test.edu',password:'organizer123',role:'organizer'});
    const other=await createStaffAndSignIn(admin,{name:'Other',email:'other@test.edu',password:'organizer123',role:'organizer'});
    async function person(name,academicDivision='A'){
      const res=await request(app).post('/api/auth/register').send({name,email:name+'@test.edu',password:'participant123',university:'Test University',academicDivision});
      expect(res.status).toBe(201);return res.body;
    }
    let minute=0;
    async function event(code,format='Workshop',capacity=1,closingTime='2027-02-04T09:00',entryFee=100){
      const res=await request(app).post('/api/events').set('Authorization','Bearer '+org.token).send({code,title:code,description:'Private test event',format,capacity,entryFee,openingTime:'2027-02-01T09:'+String(++minute).padStart(2,'0'),closingTime});
      expect(res.status).toBe(201);
      expect((await request(app).post('/api/events/'+code+'/publish').set('Authorization','Bearer '+org.token)).status).toBe(200);
      expect((await clock('2027-02-01T09:'+String(minute).padStart(2,'0'))).status).toBe(200);
    }
    async function clock(clock){return request(app).post('/api/festival/advance-clock').set('Authorization','Bearer '+admin).send({clock});}
    return {admin,org,other,person,event,clock};
  }
  it('serializes simultaneous entries and duplicates; promotes A then C then B, FIFO at the same minute',async()=>{
    const {org,other,person,event}=await setup();await event('W1');
    const [holder,b,c,a1,a2]=await Promise.all([person('holder'),person('b','B'),person('c','C'),person('aone'),person('atwo')]);
    const initial=await Promise.all([entry(holder,'W1'),entry(holder,'W1')]);
    expect(initial.map(r=>r.status).sort()).toEqual([200,409]);
    const held=initial.find(r=>r.status===200).body;
    expect(held.status).toBe('confirmed');
    for(const p of [b,c,a1,a2])expect((await entry(p,'W1')).body.status).toBe('waiting');
    expect((await get(other.token,'/events/W1/claims')).status).toBe(403);
    const claims=(await get(org.token,'/events/W1/claims')).body;
    expect(claims.entries.filter(e=>e.status==='waiting').map(e=>e.division)).toEqual(['A','A','C','B']);
    expect(claims.entries[0].captain).toBe(a1.user.id);
    expect((await withdraw(org,held,'')).status).toBe(400);
    expect((await withdraw(org,held,'Organizer test')).status).toBe(200);
    const a1data=(await get(a1.token,'/me')).body;
    expect(a1data.entries[0].status).toBe('confirmed');
    expect(a1data.entries[0]._id).toBe(claims.entries[0]._id);
    expect(a1data.entries[0].submittedAt).toBe(claims.entries[0].submittedAt);
    expect((await withdraw(holder,held)).status).toBe(200);
    expect((await get(holder.token,'/me')).body.notices.length).toBe(2);
    expect((await withdraw(a1,a1data.entries[0])).status).toBe(200);
    expect((await get(a2.token,'/me')).body.entries[0].status).toBe('confirmed');
    const notices=(await get(a2.token,'/me')).body.notices;
    expect(notices.length).toBe(2);
    expect((await post(a2.token,'/notices/'+notices[0]._id+'/read')).status).toBe(200);
    expect((await get(a2.token,'/me')).body.unread).toBe(1);
    expect((await post(b.token,'/notices/'+notices[0]._id+'/read')).status).toBe(404);
  },20000);
  it('retains blocked priority and settles across events by earliest closing and textual code',async()=>{
    const {person,event,org,clock}=await setup();
    const a=await person('limit'),b=await person('holder'),c=await person('next','C');
    for(let i=1;i<=4;i++){await event('L'+i);expect((await entry(a,'L'+i)).body.status).toBe('confirmed');}
    await event('Z9','Workshop',1,'2027-02-03T11:00');await event('Z10','Workshop',1,'2027-02-03T11:00');await event('EARLY','Workshop',1,'2027-02-03T10:00');
    const holds={};
    for(const code of ['Z9','Z10','EARLY']){holds[code]=(await entry(b,code)).body;expect((await entry(a,code)).body.status).toBe('waiting');}
    await event('FREE');expect((await entry(a,'FREE')).status).toBe(409);
    expect((await get(a.token,'/me')).body.remaining).toBe(0);
    for(const code of ['Z9','Z10','EARLY']){expect((await withdraw(b,holds[code])).status).toBe(200);const d=(await get(org.token,'/events/'+code+'/claims')).body;expect(d.vacancies).toBe(1);expect(d.entries[0].blockingMembers[0].id).toBe(a.user.id);}
    const first=(await get(a.token,'/me')).body.entries.find(e=>e.eventCode==='L1');await withdraw(a,first);
    expect((await get(a.token,'/me')).body.entries.find(e=>e.eventCode==='EARLY').status).toBe('confirmed');
    const second=(await get(a.token,'/me')).body.entries.find(e=>e.eventCode==='L2');await withdraw(a,second);
    expect((await get(a.token,'/me')).body.entries.find(e=>e.eventCode==='Z10').status).toBe('confirmed');
    expect((await entry(c,'Z9')).body.status).toBe('confirmed'); // blocked earlier claim cannot prevent eligible new entry
    expect((await clock('2027-02-04T10:00')).status).toBe(200);
    const final=(await get(a.token,'/me')).body;
    expect(final.confirmed).toBe(4);expect(final.entries.find(e=>e.eventCode==='Z9').status).toBe('expired');
  },20000);
  it('manages invitations, membership, captaincy, locks, snapshots, re-entry and expiration',async()=>{
    const {person,event,org,clock}=await setup();
    const [a,b,c,d,e,f]=await Promise.all(['cap','memberb','memberc','memberd','membere','memberf'].map(n=>person(n)));
    await event('C1','Competition',1);await event('C2','Competition',1,'2027-02-02T10:00',200);
    const form=(p,code,name)=>post(p.token,'/teams',{eventCode:code,name});
    const invite=(p,t,target)=>post(p.token,'/teams/'+t._id+'/invite',{email:target.user.email});
    const respond=(p,i,action)=>post(p.token,'/invitations/'+i._id+'/'+action);
    let team=(await form(a,'C1','Alpha')).body;
    expect((await form(a,'C1','Duplicate')).status).toBe(409);
    const rival=(await form(f,'C1','Rival')).body;
    const otherInvite=(await invite(f,rival,b)).body;
    const ib=(await invite(a,team,b)).body;
    expect((await invite(a,team,b)).status).toBe(409);
    expect((await respond(c,ib,'accept')).status).toBe(403);
    expect((await respond(b,ib,'accept')).body.outcome).toBe('accepted');
    expect((await get(b.token,'/me')).body.invites.find(i=>i._id===otherInvite._id).outcome).toBe('expired');
    expect((await form(b,'C2','Other event')).status).toBe(200);
    expect((await entry(a,'C1')).status).toBe(409);
    const ic=(await invite(a,team,c)).body;
    expect((await respond(c,ic,'decline')).body.outcome).toBe('declined');
    const ic2=(await invite(a,team,c)).body;
    await respond(c,ic2,'accept');
    const id1=(await invite(a,team,d)).body;
    expect((await respond(a,id1,'revoke')).body.outcome).toBe('revoked');
    const ie=(await invite(a,team,e)).body;
    expect((await post(a.token,'/teams/'+team._id+'/leave')).status).toBe(409);
    expect((await post(a.token,'/teams/'+team._id+'/transfer',{memberId:b.user.id})).status).toBe(200);
    expect((await entry(a,'C1')).status).toBe(403);
    let registered=(await entry(b,'C1')).body;
    expect(registered.status).toBe('confirmed');expect(registered.roster.length).toBe(3);
    expect((await get(e.token,'/me')).body.invites.find(i=>i._id===ie._id).outcome).toBe('expired');
    expect((await post(c.token,'/teams/'+team._id+'/leave')).status).toBe(409);
    expect((await withdraw(a,registered)).status).toBe(403);
    expect((await withdraw(org,registered,'Test')).status).toBe(200);
    expect((await post(c.token,'/teams/'+team._id+'/leave')).status).toBe(200);
    const id2=(await invite(b,team,d)).body;await respond(d,id2,'accept');
    const fresh=(await entry(b,'C1')).body;expect(fresh._id).not.toBe(registered._id);
    const history=(await get(c.token,'/me')).body.entries;
    expect(history[0].roster).toEqual(registered.roster);expect(history[0].status).toBe('withdrawn');
    const b2=(await get(b.token,'/me')).body.teams.find(t=>t.eventCode==='C2');
    const pending=(await invite(b,b2,e)).body;
    expect((await clock('2027-02-04T10:00')).status).toBe(200);
    expect((await get(e.token,'/me')).body.invites.find(i=>i._id===pending._id).outcome).toBe('expired');
    expect((await get(b.token,'/me')).body.confirmed).toBe(1);
  },20000);
  it('counts every accepted member, rejects free-place requests over allowance, and expires locked waiting teams',async()=>{
    const {person,event,org,clock}=await setup();
    const [a,b,c,d,e,f,g,h]=await Promise.all(['alpha','beta','gamma','delta','epsilon','zeta','eta','theta'].map(n=>person(n)));
    const form=async(p,name)=>(await post(p.token,'/teams',{eventCode:'TEAM',name})).body;
    const add=async(p,t,target)=>{const inv=await post(p.token,'/teams/'+t._id+'/invite',{email:target.user.email});expect(inv.status).toBe(200);expect((await post(target.token,'/invitations/'+inv.body._id+'/accept')).status).toBe(200);};
    for(let i=0;i<4;i++){await event('W'+i,'Workshop',2);await entry(a,'W'+i);await entry(b,'W'+i);}
    await event('TEAM','Competition',1,'2027-02-02T10:00');
    const first=await form(a,'First');await add(a,first,b);await add(a,first,c);await add(a,first,d);await add(a,first,e);
    expect((await post(a.token,'/teams/'+first._id+'/invite',{email:f.user.email})).status).toBe(409);
    expect((await entry(a,'TEAM')).status).toBe(409);
    const second=await form(f,'Second');await add(f,second,g);await add(f,second,h);
    expect((await entry(f,'TEAM')).body.status).toBe('confirmed');
    for(const p of [f,g,h])expect((await get(p.token,'/me')).body.confirmed).toBe(1);
    const waiting=(await entry(a,'TEAM')).body;expect(waiting.status).toBe('waiting');
    const claims=(await get(org.token,'/events/TEAM/claims')).body;
    expect(claims.entries.find(e=>e._id===waiting._id).blockingMembers.map(m=>m.id).sort()).toEqual([a.user.id,b.user.id].sort());
    expect((await post(c.token,'/teams/'+first._id+'/leave')).status).toBe(409);
    expect((await clock('2027-02-03T09:00')).status).toBe(200);
    const data=(await get(a.token,'/me')).body;
    expect(data.entries.find(e=>e._id===waiting._id).status).toBe('expired');
    expect(data.teams.find(t=>t._id===first._id).locked).toBe(false);
    expect(data.confirmed).toBe(4);
    expect((await get(f.token,'/me')).body.confirmed).toBe(1);
  },20000);

  it('serializes different participants competing for one vacancy and simultaneous requests for the last allowance', async()=>{
    const {person,event}=await setup();
    const [a,b]=await Promise.all([person('concurrenta'),person('concurrentb')]);
    await event('SINGLE');
    const race=await Promise.all([entry(a,'SINGLE'),entry(b,'SINGLE')]);
    expect(race.map(r=>r.body.status).sort()).toEqual(['confirmed','waiting']);
    const winner=race[0].body.status==='confirmed'?a:b;
    await event('MORE1');await event('MORE2');
    expect((await entry(winner,'MORE1')).body.status).toBe('confirmed');
    expect((await entry(winner,'MORE2')).body.status).toBe('confirmed');
    await event('LAST1');await event('LAST2');
    const last=await Promise.all([entry(winner,'LAST1'),entry(winner,'LAST2')]);
    expect(last.map(r=>r.status).sort()).toEqual([200,409]);
    expect((await get(winner.token,'/me')).body.confirmed).toBe(4);
    expect((await get(winner.token,'/me')).body.notices.length).toBe(4);
  },20000);

});

it('ends server-side access on sign-out without ending another session',async()=>{
  const reg=await request(app).post('/api/auth/register').send({name:'Logout test',email:'logout@test.edu',password:'testpw',university:'Test',academicDivision:'A'});
  expect(reg.status).toBe(201);
  const second=await request(app).post('/api/auth/sign-in').send({email:'logout@test.edu',password:'testpw'});
  expect(second.status).toBe(200);
  expect(second.body.token).not.toBe(reg.body.token);
  expect((await request(app).post('/api/auth/sign-out').set('Authorization','Bearer '+reg.body.token)).status).toBe(200);
  expect((await request(app).get('/api/registration/me').set('Authorization','Bearer '+reg.body.token)).status).toBe(401);
  expect((await request(app).get('/api/auth/me').set('Authorization','Bearer '+second.body.token)).status).toBe(200);
});
