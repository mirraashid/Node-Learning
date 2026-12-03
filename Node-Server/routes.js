const fs = require('fs');


function handleRoutes(req, res){
    switch(req.url){
        case '/':
            res.write('<html>');
            res.write('<head><title>Add User</title><head>');
            res.write('<body><form action="/create-user" method="POST"><input type="text" name="username"><button type="submit">Send</button></form></body>');
            res.write('</html>');
            return res.end();
        case '/users':
            res.write('<html>');
            res.write('<head><title>Users</title></head>');
            res.write('<body>');
            res.write('<ul>');
            const users = fs.existsSync('users.txt') ? fs.readFileSync('users.txt', 'utf8').split('\n') : [];
            users.pop();
            for(const user of users){
                res.write(`<li>${user}</li>`);
            }
            res.write('</ul>');
            res.write('</body>');
            res.write('</html>');
            return res.end();
        case '/create-user':
            if(req.method === 'POST'){
                const body = [];
                req.on('data', (chunk) => {
                    body.push(chunk);
                });
                req.on('end', () => {
                    const parsedBody = Buffer.concat(body).toString();
                    const username = parsedBody.split('=')[1];
                    fs.appendFileSync('users.txt', username + '\n');
                    res.statusCode = 302;
                    res.setHeader('Location', '/users');
                    return res.end();
                });
            }
            break;
        default:
            res.setHeader('Content-Type', 'text/html');
            res.write('<html>');
            res.write('<head><title>Page Not Found</title></head>');
            res.write('<body><h1>Page Not Found</h1></body>');
            res.write('</html>');
            return res.end();   
    }
}

module.exports = handleRoutes