const express = require('express');

const router  = express.Router();

const authController = require('../controllers/auth');

router.get('/sign-up', authController.getSignUp);
router.post('/sign-up', authController.postSignUp);

router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);

module.exports = router;