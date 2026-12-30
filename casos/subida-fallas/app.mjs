// Lee un archivo subido por su nombre. FALLA: el nombre puede salir de la carpeta (../).
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const PORT = +process.argv[2] || 4109;
const BASE = fileURLToPath(new URL('./subidos/', import.meta.url));
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/archivo') {
    const nombre = u.searchParams.get('n') || '';
    try { return res.writeHead(200).end(readFileSync(join(BASE, nombre))); } // FALLA: join no frena ../../
    catch (e) { return res.writeHead(404).end('no está'); }
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
