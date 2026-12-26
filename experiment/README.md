# experiment

Todo lo necesario para repetir el experimento. Reglas en [docs/experimento.md](../docs/experimento.md).

| Carpeta | Contenido | Cuándo se crea |
|---|---|---|
| `tasks/` | Tareas piloto, principales y reservadas, con su semilla | Antes de congelar |
| `moments/<grupo>-cards.json` | Tarjetas escritas a mano: resumen, opciones y qué hacía falta conseguir | Los de `pilot-2` ya existen y son de prueba. Los principales, después de que el modelo haga sus tareas |
| `moments/<grupo>.json`, `-answers.json` | Contexto exacto que tuvo el modelo y respuestas grabadas de las herramientas. Los genera `npm run moments` | Al congelar los momentos |
| `fixes/<grupo>.json` | El cambio que se prueba y por qué. El de `pilot-2` es un ensayo neutro; el que cuenta será `reserved.json` | Después de las sesiones y antes de abrir las tareas reservadas |
| `protocol/` | Protocolos 1.0 y 1.1, y huellas de los archivos | Al congelar |
| `results/` | Una ejecución por archivo, sin editar, en `<grupo>/<ocupante>/`. Los grupos `-moments` guardan decisiones sueltas | Al correr |
| `results/<grupo>-recheck.json` | Las mismas respuestas evaluadas con el verificador corregido, junto al veredicto original | Si cambia el verificador |
| `private/` | Notas que no deben publicarse; Git la ignora | Si hace falta |
