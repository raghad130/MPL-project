require('dotenv').config({ quiet: true });
const { randomBytes } = require('node:crypto');
const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const app = express();
const PORT = Number(process.env.PORT || 8080);

const MONGODB_URI = process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/charity_clinics';

const { loadCurrentUser } = require('./middleware/auth');

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// EJS settings
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Cookies
app.use(cookieParser());

// Session settings
app.use(session({
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 2
  }
}));

// Load the current user
app.use(loadCurrentUser);

app.use((req, res, next) => {
  res.locals.path = req.path;
  res.locals.theme = req.cookies.theme === 'dark' ? 'dark' : 'light';
  res.locals.largeText = req.cookies.textSize === 'large';
  res.set('Cache-Control', 'no-store');
  next();
});

app.use('/preferences', require('./routes/preferences'));

// Import routes
const homeRoutes = require('./routes/home');
const clinicRoutes = require('./routes/clinics');
const aboutRoutes = require('./routes/about');
const authRoutes = require('./routes/auth');
const bookingsRouter = require('./routes/bookings');

// Use routes
app.use('/', homeRoutes);
app.use('/clinics', clinicRoutes);
app.get('/search', require('./controllers/search'));
app.use('/', aboutRoutes);
app.use('/', authRoutes);
app.use('/bookings', bookingsRouter);

// 404 page
app.use((req, res) => {
  res.status(404).render('404', {
    title: '404 - Page Not Found',
    message: 'The page you requested could not be found.'
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.name);
  res.status(500).send('Something went wrong. Please try again.');
});

// Connect to MongoDB and start server
module.exports = app;
if (require.main === module) mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });