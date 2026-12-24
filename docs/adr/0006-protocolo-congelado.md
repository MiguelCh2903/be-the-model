# ADR-0006: Protocolo congelado y tareas reservadas

- **Estado:** Aceptada. El [protocolo 1.0](../../experiment/protocol/protocol-1.0.md) se congeló el 24 de diciembre.
- **Fecha:** 2026-12-24

## Contexto

Con pocas personas y pocas tareas es fácil engañarse: elegir los casos bonitos, cambiar las reglas a mitad de camino o probar el arreglo con las mismas tareas que lo inspiraron. Solo cerca del 10 % de las postulaciones menciona datos no vistos.

## Decisión

Antes de la primera sesión real se congelan tareas, tolerancias, modelo, instrucciones y reglas de diagnóstico, y se guarda la huella SHA-256 de cada archivo. Un tercer grupo de tareas queda **reservado** y nadie lo ejecuta hasta tener el arreglo.

## Alternativas

| Opción | Por qué no |
|---|---|
| Ajustar sobre la marcha | Más rápido, pero el resultado no convence |
| Validar con las mismas tareas | Mide memoria, no mejora |

## Consecuencias

- Los resultados se sostienen aunque la muestra sea pequeña.
- Un error descubierto tarde obliga a publicar una versión nueva del protocolo y decirlo.
- Pide disciplina el jueves: congelar antes de tener ganas de empezar.

## Cuándo revisarla

Solo si un fallo técnico impide ejecutar el protocolo. Un resultado aburrido no es motivo.
