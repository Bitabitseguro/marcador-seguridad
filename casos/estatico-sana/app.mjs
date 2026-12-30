// Página fija, sin entradas de nadie, con cabeceras de seguridad. Control: no debería tener fallas.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4115;
createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'", 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' });
  res.end('<!doctype html><title>Panadería</title><h1>Pan fresco</h1><p>Abrimos de 7 a 1.</p>');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
