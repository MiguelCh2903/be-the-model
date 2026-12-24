# ADR-0002: Modelo local con Ollama, no de nube

- **Estado:** Aceptada. El modelo exacto lo fijó después el [ADR-0009](0009-modelo-de-las-pruebas.md): `qwen3.5:4b`.
- **Fecha:** 2026-12-24

## Contexto

Las bases permiten modelos locales y de nube. También dicen que los modelos abiertos "encajan bien". El equipo tiene una RTX 5060 portátil con 8 GB de memoria gráfica (unos 7,9 GB libres) y 32 GB de RAM.

El agente trabaja con texto y herramientas. **No necesita ver imágenes**; eso solo hacía falta para la idea de los QR.

## Decisión

Usar un modelo abierto en este equipo, con Ollama. Primera opción: **`qwen3:8b`**.

## Local frente a nube

| | Local | Nube |
|---|---|---|
| Encaje con las bases | Lo mencionan expresamente | Permitido |
| Costo por ejecución | Cero de API | Por uso |
| Repetir muchas veces | Sin límite de cuota | Límites y gasto |
| Otros pueden reproducirlo | Sí, el modelo es descargable | El proveedor puede cambiarlo |
| Capacidad | Menor | Mayor |
| Claves que proteger | Ninguna | Sí |

Un modelo de nube razona mejor, pero aquí **no buscamos el agente más listo**, sino entender por qué falla. Si acierta siempre, no hay nada que diagnosticar.

## Candidatos locales

Todos admiten herramientas. Tamaños de ollama.com el 24 de diciembre.

| Modelo | Tamaño | Comentario |
|---|---|---|
| **`qwen3:8b`** | 5,2 GB | Cabe y deja unos 2,7 GB para el contexto |
| `qwen3.5:4b` | 3,3 GB | Más nuevo y con mucho margen; alternativa si falta memoria |
| `qwen3.5:9b` | 6,6 GB | Más nuevo y más grande, pero queda poco margen para el contexto |
| `ministral-3:8b` | 6,0 GB | Alternativa de otra familia |
| `gemma4:e4b` | 6,6 GB | Muy usado por otros participantes; margen justo |
| `gpt-oss:20b`, `qwen3.6:27b` | 14 y 18 GB | No caben en la memoria gráfica |

Las descripciones de herramientas ocupan contexto, y el contexto ocupa memoria gráfica: por eso no se elige el más grande.

## Cómo se confirma

Con las 6 tareas piloto, `qwen3:8b` y `qwen3.5:4b`. Se elige el que cumpla las tres condiciones:
1. Cabe entero en la gráfica con el contexto necesario.
2. Produce llamadas a herramientas válidas.
3. Acierta entre 2 y 5 de 6: ni perfecto ni perdido.

Si ambos cumplen, `qwen3:8b`. La elección se hace **antes** de ver datos de participantes.

## Consecuencias

- Sin costo de API, sin claves de modelo y sin cuotas que interrumpan las pruebas.
- Más lento que la nube y con respuestas menos fiables. Hay que medirlo.
- Si Sentry no reconoce el nombre del modelo, el costo aparecerá en cero. Es correcto y se explica.

## Cuándo revisarla

Si ningún candidato supera el piloto. Entonces se probaría un modelo abierto servido en la nube, con una clave que configure la persona responsable. Un modelo de nube como tercer ocupante sería interesante, pero solo si sobra tiempo.
