const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, 'dist');

http.createServer((req, res) => {

    let file = path.resolve(
        root,
        '.' + decodeURIComponent(req.url.split('?')[0])
    );

    if (!file.startsWith(root + path.sep) && file !== root) {
        res.writeHead(403);
        return res.end();
    }

    if (file === root || file.endsWith(path.sep)) {
        file = path.join(root, 'index.html');
    }

    fs.readFile(file, (err, data) => {

        if (err) {
            res.writeHead(404);
            return res.end('Not found');
        }

        res.setHeader(
            'Content-Type',
            ({
                '.html': 'text/html',
                '.js': 'text/javascript',
                '.css': 'text/css',
                '.svg': 'image/svg+xml'
            })[path.extname(file)] || 'application/octet-stream'
        );

        res.end(data);

    });

}).listen(4180, '127.0.0.1', () => {

    console.log(
        'FoodBridge: http://127.0.0.1:4180'
    );

});
