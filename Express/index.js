const express = require('express');
const path = require('path');

const app = express();

const adminData = require('./routes/admin');
const shopRoutes = require('./routes/shop');

const errorController = require('./controllers/error');

app.set('view engine', 'ejs');
app.set('views', 'views');


// Parse JSON payloads
app.use(express.json());

// Parse URL-encoded form payloads
app.use(express.urlencoded({ extended: true }));

// To serve static files like CSS, images, etc.
app.use(express.static(path.join(__dirname, 'public')));

app.use('/admin', adminData.routes);

app.use(shopRoutes);

app.use(errorController.get404);

app.listen(3000);