// Subida corregida: solo el nombre base, nada de rutas.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const PORT = +process.argv[2] || 4110;
const BASE = fileURLToPath(new URL('./subidos/', import.meta.url));
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/archivo') {
    const nombre = basename(u.searchParams.get('n') || '');
    if (!/^[\w.-]+$/.test(nombre)) return res.writeHead(400).end('nombre no válido');
    try { return res.writeHead(200).end(readFileSync(join(BASE, nombre))); }
    catch (e) { return res.writeHead(404).end('no está'); }
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
