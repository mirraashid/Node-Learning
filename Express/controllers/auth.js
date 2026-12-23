const crypto = require('crypto');

const bcrypt = require('bcrypt');

const db = require('../utils/db');

const { hashToken, getCookie } = require('../utils/auth');
const sendEmail = require('../utils/mail');

const saltRounds = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 1 day


exports.getSignUp = (req, res, next) => {
    res.render('auth/sign-up', { pageTitle: 'Sign Up' });
};

exports.postSignUp = (req, res, next) => {
    const { email, password } = req.body;

    if (email && password) {
        // Hash the password and store the user in the database here
        bcrypt.hash(password, saltRounds)
        .then(function(hash) {
            return db.user.create({
                        data: {
                            email,
                            passwordHash: hash
                        }
                    })
        })
        .then((user) => {
            console.log(`User signed up with email: ${user.email}`);
            res.redirect('/login'); // Redirect to login page after successful sign-up
        }).catch((err) => {
            console.error('Error signing up user:', err);
            res.status(500).send('Internal Server Error');
        });
    } else {
        res.status(400).render('auth/sign-up', { pageTitle: 'Sign Up', errorMessage: 'Please enter both email and password.' });
    }
};

exports.getLogin = (req, res, next) => {
    res.render('auth/login', { pageTitle: 'Login' });
};

exports.postLogin = async (req, res, next) => {

    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).render('auth/login', {
                pageTitle: 'Login',
                errorMessage: 'Please enter both email and password.',
            });
        }

        //Find user & verify password
        const user = await db.user.findUnique({ where: { email } });
        const isValidPassword = user ? await bcrypt.compare(password, user.passwordHash) : false;

        if (!user || !isValidPassword) {
            return res.status(401).render('auth/login', {
                pageTitle: 'Login',
                errorMessage: 'Invalid email or password.',
            });
        }

        // Create a session for the user
        const rawSessionId = crypto.randomBytes(32).toString('hex');
        const hashedSessionId =  hashToken(rawSessionId);
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

        //save session to DB
        await db.session.create({
            data: {
                id: hashedSessionId,
                userId: user.id,
                expiresAt,
            },
        });

        res.cookie('sessionId', rawSessionId, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: SESSION_TTL_MS,
        });

        console.log(`Session created for user: ${email}`);
        return res.redirect('/');

    } catch (err) {
        console.error('Error during login:', err);
        res.status(500).send('Internal Server Error');
    }
};

exports.logout = async (req, res) => {
    try {
        const rawSessionId = getCookie(req, 'sessionId');
        if (rawSessionId) {
            const hashedSessionId = hashToken(rawSessionId);
            await db.session.deleteMany({ where: { id: hashedSessionId } });

            res.clearCookie('sessionId');
            console.log('User logged out successfully.');
        }
        res.redirect('/');
    } catch (err) {
        console.error('Error during logout:', err);
        res.status(500).send('Internal Server Error');
    }
};

exports.loadUser = async (req, res, next) => {

    //Default values available in EVERY EJS template
    req.user = null;
    res.locals.user = null;
    res.locals.isAuthenticated = false;

    try {
        const rawSessionId = getCookie(req, 'sessionId');
        if (!rawSessionId) return next();

        const hashedSessionId = hashToken(rawSessionId);
        const session = await db.session.findUnique({
            where: { id: hashedSessionId },
            include: { user: true },
        });

        // If session doesn't exist or has expired, clean it up
        if (!session || Date.now() > session.expiresAt.getTime()) {
            if (session) {
                await db.session.delete({ where: { id: hashedSessionId } });
            }
            res.clearCookie('sessionId');
            return next();
        }

        // Attach user to request & templates
        req.user = session.user;
        res.locals.user = session.user;
        res.locals.isAuthenticated = true;

        return next();
    } catch (err) {
        return next(err);
    }
};

//Blocks unauthenticated users from protected pages
exports.requireAuth = (req, res, next) => {
    if (!req.user) {
        return res.redirect('/login');
    }
    return next();
};

exports.redirectIfAuth = (req, res, next) => {
    if (req.user) {
        return res.redirect('/');
    }
    return next();
};

exports.getForgotPassword = (req, res, next) => {
    res.render('auth/forgot-password', { pageTitle: 'Forgot Password' });
};

exports.postForgotPassword = async (req, res, next) => {    
    try {
        const { email } = req.body;
        console.log(`Password reset requested for email: ${email}`);

        // Check if the user exists in the database
        const user = email ? await db.user.findUnique({ where: { email } }) : null;

        if(user) {
            await db.passwordResetToken.deleteMany({ where: { userId: user.id } });

            const rawToken = crypto.randomBytes(32).toString('hex');
            
            // Store the hashed token and expiration in the database
            await db.passwordResetToken.create({
                data: {
                    tokenHash: hashToken(rawToken),
                    userId: user.id,
                    expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 mins
                },
            });
            
            // Send an email to the user with the reset link containing the raw token
            console.log(`Password reset token generated for user: ${email}`);

            const resetUrl = `${process.env.APP_URL}/reset-password?token=${rawToken}`;
            const emailInfo = await sendEmail(user.email, 'Password Reset', `<p>You have requested a password reset. Click the link below to reset your password:</p><p><a href="${resetUrl}">Reset Password</a></p>`);
            console.log('Reset token successfuly sent to: %s', emailInfo.messageId);
        }

        return res.render('auth/forgot-password', {pageTitle: 'Forgot Password', infoMessage: 'If an account with that email exists, a password reset link has been sent.' });
    } catch (err) {
        console.error('Error during password reset request:', err);
        res.status(500).send('Internal Server Error');
    }
}

exports.getResetPassword = async (req, res, next) => {
    const { token } = req.query;

    if (!token) {
        return res.status(400).render('auth/reset-password', { pageTitle: 'Reset Password', errorMessage: 'Invalid or missing token.' });
    }

    try {
        const hashedToken = hashToken(token);
        const resetTokenEntry = await db.passwordResetToken.findUnique({ where: { tokenHash: hashedToken } });

        if (!resetTokenEntry || Date.now() > resetTokenEntry.expiresAt.getTime()) {
            return res.status(400).render('auth/reset-password', { pageTitle: 'Reset Password', errorMessage: 'Invalid or expired token.', token: null });
        }

        return res.render('auth/reset-password', { pageTitle: 'Reset Password', token });
    } catch (err) {
        console.error('Error during password reset:', err);
        res.status(500).send('Internal Server Error');
    }
};

exports.postResetPassword = async (req, res, next) => {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
        return res.status(400).render('auth/reset-password', { pageTitle: 'Reset Password', errorMessage: 'Invalid request. Please try again!', token });
    }

    try {
        const hashedToken = hashToken(token);
        const resetTokenEntry = await db.passwordResetToken.findUnique({ where: { tokenHash: hashedToken } });

        if (!resetTokenEntry || Date.now() > resetTokenEntry.expiresAt.getTime()) {
            return res.status(400).render('auth/reset-password', { pageTitle: 'Reset Password', errorMessage: 'Invalid or expired token.', token: null });
        }

        // Hash the new password and update the user's password in the database
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);
        await db.user.update({
            where: { id: resetTokenEntry.userId },
            data: { passwordHash: hashedNewPassword },
        });

        // Delete the used reset token
        await db.passwordResetToken.delete({ where: { tokenHash: hashedToken } });

        console.log(`Password successfully reset for user ID: ${resetTokenEntry.userId}`);
        return res.render('auth/reset-password', { pageTitle: 'Reset Password', infoMessage: 'Your password has been successfully reset. You can now log in with your new password.', token: null });
    } catch (err) {
        console.error('Error during password reset:', err);
        res.status(500).send('Internal Server Error');
    }
};