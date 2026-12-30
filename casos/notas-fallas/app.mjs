// Notas públicas: lo que escribe alguien se muestra tal cual. FALLA: XSS almacenado.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4103;
const notas = [];
const leer = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(new URLSearchParams(b))); });
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/nota' && req.method === 'POST') { notas.push((await leer(req)).get('texto') || ''); return res.writeHead(302, { location: '/' }).end(); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end('<h1>Notas</h1>' + notas.map(n => `<p>${n}</p>`).join(''));  // FALLA: sin escapar
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
