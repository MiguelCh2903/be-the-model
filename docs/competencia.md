# Competencia

Corte: madrugada del 24 de diciembre de 2026. Se listaron 614 publicaciones con la etiqueta y se analizó el texto completo de 612 (dos ya no existían). Los porcentajes salen de búsquedas de palabras clave sobre las 534 que usan la plantilla oficial, así que son aproximados.

## Cómo es una postulación típica

| Rasgo | Postulaciones |
|---|---|
| Tiene imágenes | 96 % |
| Tiene alguna tabla | 90 % |
| Menciona Conversations | 59 % |
| Habla de tokens desperdiciados | 56 % |
| Enlaza un video | 48 % |
| Menciona datos no vistos o reservados | 10 % |

La mediana es de unas 1.340 palabras y 5 imágenes.

**Dónde destacar:** video, datos reservados y una idea que no sea "gastaba demasiados tokens".

## El hueco

- Nadie pone a una persona en el lugar del modelo.
- Lo más cercano es [un agente que registra a la dueña o dueño de la tienda como herramienta](https://dev.to/teo_furlan/my-agents-trace-blamed-the-human-for-48-seconds-the-gpu-did-it-4lgc): el papel contrario. Conviene citarlo.
- Fuera de DEV existen comparaciones con personas en pruebas de IA. **No hay que decir que somos los primeros.**

## A quién mirar

| Postulación | Por qué importa |
|---|---|
| [Tool Hospital](https://dev.to/malbolged/my-agents-traces-said-its-tool-calls-worked-the-mcp-server-had-failed-115-of-115-446f) | Uso muy completo de Sentry; encontró dos fallos en una integración suya |
| [Evidence incomplete](https://dev.to/wst2002rk/the-tool-said-evidence-incomplete-my-agent-answered-anyway-597b) | Rigor: datos reservados y tres versiones comparadas |
| [AWS cleanup](https://dev.to/sarvar_04/i-gave-an-ai-agent-delete-rights-in-my-aws-account-it-went-for-prod-6-times-15d0) | Consecuencias reales y evidencia externa |
| [Microwave](https://dev.to/kakeroth/my-phone-felt-the-microwave-running-my-agent-read-the-numbers-and-said-it-didnt-know-4a1c) | Historia física que se entiende en segundos |
| [Chess agent](https://dev.to/zkasuran/my-chess-agent-won-its-model-played-1-move-in-125-2c7b) | De un ganador del reto anterior de Sentry |
| [Game master](https://dev.to/jonathansolvesstuff/my-ai-game-master-rolled-13-dice-and-told-the-player-nothing-sentry-kept-every-roll-1g81) | De un ganador del reto anterior de Sentry |
| [Trazas como música](https://dev.to/vladimirradev/my-agents-trace-had-80-steps-all-ok-played-as-music-it-got-stuck-on-one-note-15fm) | La forma más original de presentar una traza |

## Lo que enseñan los ganadores anteriores

En el [reto anterior patrocinado por Sentry](https://dev.to/devteam/congrats-to-the-summer-bug-smash-winners-50ei), los tres premios "Best Use of Sentry":
- tenían entre 3 y 5 reacciones: la popularidad no decidió;
- investigaron fallos del propio SDK de Sentry;
- contaron también lo que les salió mal.

Aquel reto trataba de arreglar errores, así que no se puede copiar la fórmula. Sí conviene: **si encontramos un fallo real en Sentry mientras instrumentamos, se reporta y se cuenta.**
