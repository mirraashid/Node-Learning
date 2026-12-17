const crypto = require('crypto');

const bcrypt = require('bcrypt');

const db = require('../utils/db');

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
        const hashedSessionId = crypto.createHash('sha256').update(rawSessionId).digest('hex');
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