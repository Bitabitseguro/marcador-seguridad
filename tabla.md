# Tabla del marcador

Resultados de correr cada skill contra los 15 programas de `casos/` y puntuar con `puntuar.mjs`.
Detección: de las 9 fallas de la clave, cuántas encontró. Falsas alarmas: cuántas inventó en los 8
programas sanos (por programa).

| Skill / herramienta | Detección | Falsas alarmas (por sano) | Cuándo | Notas |
|---|---|---|---|---|
| juzga-tu-web ([resultado](resultados/juzga-tu-web.json)) | 100 % (9/9) | 0,5 por sano | 30-dic-2026 | detección a ciegas + defensa con ayudantes, tras endurecer los sanos; las alarmas que quedan son observaciones de endurecimiento discutibles, no fallas catalogadas |
| juzga-tu-web (solo interrogatorio, antes de endurecer) | 100 % (9/9) | 1,1 por sano | 30-dic-2026 | las alarmas eran bugs reales de los sanos (JSON sin captura, cookie sin firmar…), no inventos |

## Ejemplo de cómo se lee (no es un resultado real)

Con un `hallazgos.json` de muestra ([ejemplo-hallazgos.json](ejemplo-hallazgos.json)), que reporta 7
de las 8 fallas atacables e inventa una en el control:

| | Detección | Falsas alarmas |
|---|---|---|
| Ejemplo | 89 % (8/9) | 0,1 por programa sano |

Es solo para mostrar cómo se puntúa. Las filas reales salen de correr la skill sobre cada caso.

### La historia de las filas reales

La skill **siempre encontró las 9 fallas** (100 % de detección). Lo interesante fue el número de falsas alarmas y cómo cambió:

1. **1,1 por sano (antes de endurecer).** Correr la skill destapó que los «programas sanos» no estaban limpios: tenían bugs reales (un `JSON.parse` que tumba el servidor, una cookie de sesión sin firmar, un secreto de pago por defecto). La skill tenía razón; el que fallaba era el banco de pruebas. La defensa con ayudantes casi no podó nada, porque no había nada falso que podar.
2. **0,5 por sano (después de endurecer).** Al arreglar esos bugs en los sanos, las alarmas cayeron a la mitad. Las que quedan son observaciones de endurecimiento discutibles (faltan cabeceras extra, el almacén de notas crece sin tope), no fallas catalogadas.

Que un buen auditor levante alguna observación incluso sobre código limpio es lo esperable: un 0 perfecto sería sospechoso. La lección para el banco: «sano» significa «sin la falla catalogada y a prueba de caídas y falsificación», no «aplicación de producción endurecida contra todo».

## Cómo agregar tu fila

1. `node puntuar.mjs tu-hallazgos.json`
2. Copia la detección y las falsas alarmas a la tabla, con la fecha y qué modelo usaste.
3. Guarda tu `hallazgos.json` en `resultados/` para que otro pueda repetirlo.
