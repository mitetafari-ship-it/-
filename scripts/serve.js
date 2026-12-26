const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT) || 5173;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const served = ['web', 'minigame'].map((dir) => path.join(root, dir) + path.sep);

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/') {
      res.writeHead(302, { Location: '/web/index.html' }).end();
      return;
    }
    const file = path.join(root, path.normalize(pathname));
    if (!served.some((dir) => file.startsWith(dir))) {
      res.writeHead(404).end('Not found');
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404).end('Not found');
        return;
      }
      const type = types[path.extname(file)] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
      res.end(data);
    });
  })
  .listen(port, () => console.log(`http://localhost:${port}`));
