# Protocolo 1.1

**Del 25 de diciembre de 2026, por la noche,** antes de la primera persona. Rige todo el [protocolo 1.0](protocol-1.0.md), que no se edita, salvo lo que dice esta página. Las huellas están en [`fingerprints.json`](fingerprints.json).

## Qué cambia

Solo el diseño de la pantalla del aviso, la que cada persona lee y acepta antes de las tarjetas (`app/public/cards.html`): un dibujo, un ícono por frase, y una casilla y un botón más grandes. **El texto es el mismo, palabra por palabra.**

## Por qué

La persona responsable aprobó el texto del aviso y pidió mejorar su presentación. No es una corrección: el 1.0 funcionaba. El [ADR-0006](../../docs/adr/0006-protocolo-congelado.md) pensaba en versiones nuevas por fallos, y esta se declara como excepción. Se acepta porque nadie había participado: todas las personas verán la misma pantalla.

## Qué no cambia

- Las tarjetas, sus opciones, el sorteo del orden, la regla de tropiezo, los plazos y la forma de comparar.
- Los resultados del modelo, que nunca ve el aviso. No hay que repetir nada.
- El bucle. Por eso las trazas y los archivos siguen diciendo `protocol.version` 1.0, también los de las personas.

## Cómo se comprobó

Las ocho tarjetas se abrieron con la página anterior y con la nueva, en una ventana de 1280 × 680 y con el alias `test`. En las ocho coinciden el contenido, las medidas, las letras y los colores.

La página anterior está en Git, en `085c0ca`, y su huella se conserva en `fingerprints.json` como `before`.
