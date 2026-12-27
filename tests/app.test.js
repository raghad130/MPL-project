const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const app = require('../app');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const clinics = require('../data/clinics');
const dbName = 'mpl_test_' + new mongoose.Types.ObjectId();
let server, base;
before(async () => {
  await mongoose.connect(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017', {
    dbName, serverSelectionTimeoutMS: 5000
  });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) server.close();
  if (mongoose.connection.name === dbName && mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

function browser() {
  const cookies = new Map();
  return async (path, status = 200, data, target) => {
    const response = await fetch(base + path, {
      redirect: 'manual', headers: { cookie: [...cookies.values()].join('; ') },
      ...(data && { method: 'POST', body: new URLSearchParams(data) })
    });
    for (const line of response.headers.getSetCookie()) {
      cookies.set(line.split('=')[0], line.split(';')[0]);
    }
    assert.equal(response.status, status, path);
    if (target) assert.equal(response.headers.get('location'), target);
    return response.text();
  };
}

test('Public pages, server search and cookie preference', async () => {
  const visit = browser();
  for (const path of ['/', '/clinics', '/clinics/1', '/booking-guide', '/about', '/contactUs', '/register', '/login']) await visit(path);
  await visit('/clinics/999', 404);
  const page = await visit('/clinics?q=dental&availability=open');
  assert.match(page, /Hope Dental/);
  assert.doesNotMatch(page, /Al-Amal/);
  assert.match(await visit('/clinics?q=dental&availability=full'), /No matching/);
  await visit('/preferences', 302, { textSize: 'large', page: '/about' }, '/about');
  assert.match(await visit('/'), /class="large-text"/);
  await visit('/preferences', 302, { textSize: 'normal' });
  assert.doesNotMatch(await visit('/'), /class="large-text"/);
});

test('Support validates and saves a message once', async () => {
  const visit = browser();
  await visit('/contactUs', 400, {});
  await visit('/contactUs', 302, { fullName: 'Demo User', email: 'test@example.org', subject: 'general', message: 'Test' });
  assert.match(await visit('/contactUs'), /Message saved/);
  assert.equal(await Message.countDocuments(), 1);
});

test('Login, booking CRUD, validation, account isolation and logout', async () => {
  const a = browser(), b = browser();
  const user = { email: 'a@example.org', fullName: 'Demo A', password: 'demo12345', confirmPassword: 'demo12345' };
  const other = { ...user, email: 'b@example.org' };
  const url = '/bookings/new?clinicName=' + encodeURIComponent(clinics[0].name);
  await a('/account', 302, null, '/login');
  await a(url, 302, null, '/login');
  await a('/register', 400, { ...user, confirmPassword: 'wrong' });
  await a('/register', 302, user);
  await b('/register', 400, user);
  await a('/login', 401, { ...user, password: 'wrong' });
  await a('/login', 302, user, url);
  assert.match(await a(url), /Community Clinic" selected/);
  await a('/account');
  const data = { clinicName: clinics[0].name, preferredDate: '2099-01-02', patientAge: '23', contactEmail: user.email, notes: 'First' };
  for (const invalid of [{ preferredDate: '2020-01-01' }, { preferredDate: '2099-02-30' }, { clinicName: clinics[2].name }, { patientAge: '121' }]) {
    await a('/bookings/new', 400, { ...data, ...invalid });
  }
  await a('/bookings/new', 302, data, '/bookings/my');
  const booking = await Booking.findOne();
  const path = '/bookings/' + booking.id;
  assert.ok((await a('/bookings/my')).includes(path));
  assert.match(await a(path + '/edit'), /First/);
  await b('/register', 302, other);
  await b('/login', 302, other);
  assert.ok(!(await b('/bookings/my')).includes(path));
  await b(path + '/edit', 404);
  await b(path + '/edit', 404, data);
  await b(path + '/delete', 404, {});
  await a(path + '/edit', 302, { ...data, notes: 'Revised', clinicName: clinics[1].name });
  assert.match(await a(path + '/edit'), /Revised/);
  assert.match(await a('/bookings/my'), /Dental Care/);
  await a(path + '/delete', 302, {});
  assert.equal(await Booking.countDocuments(), 0);
  await a('/logout', 302, {});
  await a('/account', 302, null, '/login');
});

test('Dashboard shows the nearest requested day, counts only owned requests and preserves invalid input', async () => {
  const a = browser(), b = browser();
  for (const [client, email] of [[a,'one@example.com'],[b,'two@example.com']]) {
    const credentials = { fullName: 'Sample User', email, password:'fictional123', confirmPassword:'fictional123' };
    await client('/register',302,credentials);
    await client('/login',302,credentials);
  }
  const data = { from:'dashboard', clinicName:clinics[0].name, preferredDate:'2099-12-15', contactEmail:'one@example.com', patientAge:'22' };
  assert.match(await a('/account'), /No upcoming requests/);
  assert.match(await a('/bookings/new',400,{...data,patientAge:'150'}), /highlighted fields/);
  await a('/bookings/new',302,data,'/account');
  await a('/bookings/new',302,{...data,preferredDate:'2099-03-01'},'/account');
  const page = await a('/account');
  assert.match(page,/rounded-pill">2</);
  assert.match(page,/datetime="2099-03-01"/);
  assert.match(await b('/account'),/rounded-pill">0</);
  const path = page.match(/href="(\/bookings\/\w+)\/edit"/)[1];
  await a(path + '/delete',302,{});
  assert.match(await a('/account'),/datetime="2099-12-15"/);
});

test('Specialty works together with name and availability', async () => {
  const visit = browser();
  const results = await visit('/clinics?specialty=Dental%20Care&availability=open&q=hope');
  assert.match(results, /Hope Dental/);
  assert.doesNotMatch(results, /Al-Amal/);
  assert.match(await visit('/clinics?specialty=Pediatrics&availability=open'),/No matching/);
  const page = await visit('/search?specialty=Pediatrics');
  assert.match(page, /Search clinics/);
  assert.match(page, /CareBridge/);
  assert.doesNotMatch(page, /Al-Amal/);
});

test('Theme and size persist across pages and reset together', async () => {
  const visit = browser();
  assert.match(await visit('/preferences'), /Display settings/);
  await visit('/preferences', 302, { theme:'dark', textSize:'large' }, '/preferences');
  assert.match(await visit('/search'), /data-bs-theme="dark" class="large-text"/);
  await visit('/preferences', 302, { textSize:'normal', page:'/about' });
  assert.match(await visit('/about'), /data-bs-theme="dark" class=""/);
  await visit('/preferences', 400, { theme:'invalid', textSize:'large' });
  await visit('/preferences', 302, { action:'reset' }, '/preferences');
  assert.match(await visit('/'), /data-bs-theme="light" class=""/);
});
