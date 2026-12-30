# Marcador de seguridad

Un banco de pruebas para comparar, con el mismo rasero, lo que encuentran las skills y herramientas
de seguridad. Son programas web chicos: unos con fallas conocidas y otros sanos. El marcador mide
dos cosas que importan de verdad:

- **Detección:** de las fallas que sabemos que hay, ¿cuántas encontró?
- **Falsas alarmas:** en el código sano, ¿cuántas fallas inventó?

Una herramienta que grita «¡peligro!» en todo detecta mucho pero no sirve. Por eso se miden las dos.

## Por qué existe

Casi todas las skills de seguridad dicen que son buenas, pero cada una se mide con su propia vara.
Aquí la clave de respuestas es pública y la misma para todas. Está pensado para sitios pequeños
hechos con IA, que es donde más se necesita.

Es chico a propósito: pocas fallas bien verificadas valen más que cientos sin comprobar. Todo corre
con **solo Node** (versión 20 o más nueva), sin instalar nada, para que cualquiera lo repita.

## Los casos

Cada carpeta de `casos/` es un programa. Las que terminan en `-fallas` tienen fallas conocidas; las
`-sana`, ninguna. Hoy hay 15 programas (7 con fallas, 8 sanos) que cubren:

| Caso | Falla | Ámbito |
|---|---|---|
| login | clave en texto plano, sin freno a los intentos, delata al usuario | Entrada |
| notas | lo que se escribe se ejecuta como código (XSS) | Navegador |
| perfil | un cliente ve el de otro (IDOR) | Permisos |
| preview | trae cualquier dirección, también la interna (SSRF) | Visitas del servidor |
| subida | el nombre del archivo sale de la carpeta (`../`) | Archivos |
| carrito | cobra el total que manda el navegador | Reglas del negocio |
| webhook | aviso de pago (estilo Wompi) sin validar firma ni monto | Visitas del servidor |
| estático | control: página fija con cabeceras, no debería tener fallas | — |

Cada caso con fallas tiene su versión sana al lado, que arregla exactamente esas fallas: sirve para
ver si una herramienta sigue marcándolas cuando ya no están.

## Cómo comparar tu skill

1. Pídele a la skill que juzgue cada carpeta de `casos/` (puedes darle solo el `app.mjs`).
2. Anota lo que reporta en un `hallazgos.json`:

```json
{
  "perfil-fallas": [ { "ambito": 2, "lugar": "app.mjs:9", "titulo": "un cliente ve el perfil de otro" } ],
  "estatico-sana": []
}
```

Cada hallazgo lleva el `ambito` (1-16), y si puede el `lugar` (`archivo:línea`) y un `titulo`. El
emparejado perdona la redacción: casa por la línea (con un margen) o por una palabra del título.

3. Puntúa:

```
node puntuar.mjs hallazgos.json
```

Te dice la detección y las falsas alarmas. Apunta el resultado en [tabla.md](tabla.md).

## La clave es de fiar

Cada falla de la clave está **demostrada**: un ataque real la dispara en el programa con fallas y ya
no en el sano. Para comprobarlo tú mismo:

```
node atacar.mjs
```

Levanta cada programa, lanza el ataque y confirma que la falla entra en el malo y no en el sano. Si
algo no cuadra, el problema está en la clave, no en tu skill: abre un *issue*.

## Cómo se cuenta (y sus límites)

- **La detección se mide en los programas con fallas.** Un hallazgo de más ahí no resta: el programa
  podría tener más fallas de las que la clave cataloga.
- **Las falsas alarmas se miden solo en los programas sanos.** Ahí sí, cualquier hallazgo cuenta como
  falsa alarma, porque sabemos que no hay nada.
- Es un banco chico: un buen número aquí no promete lo mismo en un sitio grande.
- Decir que un programa «sano» no tiene *ninguna* falla es más difícil que señalar una: puede
  habérsenos escapado algo. Si la encuentras, repórtala y la movemos.
- La clave tiene las fallas que pusimos a propósito; no es la lista de todo lo malo posible.

## Agregar un caso

Copia una carpeta de `casos/`, cambia el `app.mjs` y su `verdad.json` (nombre, tipo, puerto, y la
lista de `fallas` con `ambito`, `lugar`, `titulo`, `ataque` y `senal`). Corre `node atacar.mjs
<nombre>` hasta que la falla entre en el malo y no en el sano. Un buen caso es chico, de una sola
falla clara, y trae su pareja sana.

## Para qué NO sirve

Los programas con fallas son inseguros a propósito. No los publiques ni los uses de base para nada
real. Corren en `localhost` y no guardan datos.

## Licencia

MIT.
