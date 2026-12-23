const express = require('express');

const router  = express.Router();

const authController = require('../controllers/auth');

const { redirectIfAuth } = require('../controllers/auth');

router.get('/sign-up', redirectIfAuth, authController.getSignUp);
router.post('/sign-up', authController.postSignUp);

router.get('/login', redirectIfAuth, authController.getLogin);
router.post('/login', authController.postLogin);

router.get('/logout', authController.logout);

router.get('/forgot-password', authController.getForgotPassword);

router.post('/forgot-password', authController.postForgotPassword);

router.get('/reset-password', authController.getResetPassword);

router.post('/reset-password', authController.postResetPassword);

module.exports = router;