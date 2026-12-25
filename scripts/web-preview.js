// Serves the Expo web preview with the two headers expo-sqlite needs in a browser.
// Development only: the phone app does not use this. Start Expo first with `npm run web`.
const http = require('http');
const net = require('net');

const TARGET = Number(process.env.TARGET ?? 8082);
const PORT = Number(process.env.PORT ?? 8083);

const server = http.createServer((req, res) => {
  const upstream = http.request({ host: 'localhost', port: TARGET, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${TARGET}`, origin: `http://localhost:${TARGET}` } }, (r) => {
    res.writeHead(r.statusCode, { ...r.headers, 'cross-origin-embedder-policy': 'credentialless', 'cross-origin-opener-policy': 'same-origin' });
    r.pipe(res);
  });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('Expo is not running yet.'); });
  req.pipe(upstream);
});

// Live reload uses web sockets.
server.on('upgrade', (req, socket, head) => {
  const upstream = net.connect(TARGET, 'localhost', () => {
    const headers = { ...req.headers, host: `localhost:${TARGET}`, origin: `http://localhost:${TARGET}` };
    upstream.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`);
    upstream.write(head);
    upstream.pipe(socket).pipe(upstream);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
});

server.listen(PORT, 'localhost', () => console.log(`Preview: http://localhost:${PORT}`));
