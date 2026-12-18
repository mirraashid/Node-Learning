const express = require('express');
const path = require('path');

const app = express();

const adminData = require('./routes/admin');
const shopRoutes = require('./routes/shop');
const authRoutes = require('./routes/auth');

const errorController = require('./controllers/error');
const { loadUser, requireAuth } = require('./controllers/auth');

const db = require('./utils/db');

app.set('view engine', 'ejs');
app.set('views', 'views');

async function testConnection() {
  try {
    const res = await db.$queryRaw`SELECT NOW()`;
    console.log('PostgreSQL connected successfully at:', res[0].now);
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }
}

testConnection();


// Parse JSON payloads
app.use(express.json());

// Parse URL-encoded form payloads
app.use(express.urlencoded({ extended: true }));

// To serve static files like CSS, images, etc.
app.use(express.static(path.join(__dirname, 'public')));

//Runs on all page routes to populate res.locals.isAuthenticated & res.locals.user
app.use(loadUser);

// Public routes
app.use(authRoutes);
app.use(shopRoutes);

// Protected routes
app.use('/admin', requireAuth, adminData.routes);

app.use(errorController.get404);

app.listen(3000);