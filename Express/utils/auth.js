const crypto = require('crypto');


function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

function getCookie(req, name) {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) return null;

    const match = cookieHeader
        .split(';')
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${name}=`));

    return match ? decodeURIComponent(match.split('=')[1]) : null;
}

module.exports = { hashToken, getCookie };