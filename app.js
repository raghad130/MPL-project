const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = 8080;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(cookieParser());
app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: false
}));

app.use((req, res, next) => {
  res.locals.currentUser = (req.session && req.session.user) || null;
  res.locals.currentPage = '';
  next();
});

// TEMPORARY DEV ONLY — remove or replace with real auth before submission
app.get('/dev-login', (req, res) => {
  req.session.user = {
    id: 'user-1', // matches the sample booking in data/tempBookings.js
    name: 'Test Patient',
    email: 'patient@example.com',
    role: 'user'
  };

  const target = req.session.returnTo || '/bookings/my';
  delete req.session.returnTo;
  res.redirect(target);
});

app.get('/dev-logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/bookings/new');
  });
});
// TEMPORARY DEV ONLY — remove once teammates finish /login
app.get('/login', (req, res) => {
  res.redirect('/dev-login');
});

const homeRoutes = require('./routes/home');
const clinicRoutes = require('./routes/clinics');
const aboutRoutes = require('./routes/about');
const bookingsRouter = require('./routes/bookings');
const searchRoutes = require('./routes/search');
const dashboardRoutes = require('./routes/dashboard');



app.use('/', homeRoutes);
app.use('/clinics', clinicRoutes);
app.use('/', aboutRoutes);
app.use('/bookings', bookingsRouter);
app.use('/search', searchRoutes);
app.use('/dashboard', dashboardRoutes);


app.use((req, res) => {
  res.status(404).render('404', {
     title: '404 - Page Not Found',
    message: 'The page you requested could not be found.'
   });
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});