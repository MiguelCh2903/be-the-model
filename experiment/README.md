# experiment

Todo lo necesario para repetir el experimento. Reglas en [docs/experimento.md](../docs/experimento.md).

| Carpeta | Contenido | Cuándo se crea |
|---|---|---|
| `tasks/` | Tareas piloto, principales y reservadas, con su semilla | Antes de congelar |
| `review/expert-review.md` | Los 7 tipos de fallo, con el comentario del experto palabra por palabra y su redacción | Antes de escribir el arreglo |
| `tasks/case-places.json`, `cases.json` | Lista de lugares y las 21 tareas del protocolo 1.4. `cases-reserved.json` son las 12 que prueban su arreglo, y `cases-reserved-2.json`, las 12 del segundo (protocolo 1.5) | Antes de correrlas |
| `review/answers.json` | Lo que eligió el experto en los ocho casos del 1.4, con la hora | Antes de sortear esas tareas |
| `moments/` | Momentos congelados y tarjetas. **Las tarjetas ya no se usan** ([ADR-0015](../docs/adr/0015-un-experto-revisa-los-fallos.md)); se conservan las del protocolo 1.0, que respondió el modelo. El borrador 1.2 está en [`reference/`](../reference/README.md) | Hecho |
| `moments/<grupo>.json`, `-answers.json` | Contexto exacto que tuvo el modelo y respuestas grabadas de las herramientas. Los genera `npm run moments` | Al congelar los momentos |
| `fixes/<grupo>.json` | El cambio que se prueba y por qué. El de `pilot-2` es un ensayo neutro; el que cuenta será `reserved.json` | Después de la revisión del experto y antes de abrir las tareas reservadas |
| `protocol/` | Protocolos 1.0, 1.1, 1.3, 1.4 y 1.5, congelados; 1.2, que no se usó; y huellas de los archivos | Al congelar |
| `results/` | Una ejecución por archivo, sin editar, en `<grupo>/<ocupante>/`. Los grupos `-moments` guardan decisiones sueltas | Al correr |
| `results/<grupo>-recheck.json` | Las mismas respuestas evaluadas con el verificador corregido, junto al veredicto original | Si cambia el verificador |
| `private/` | Notas que no deben publicarse; Git la ignora | Si hace falta |
