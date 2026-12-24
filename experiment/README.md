# experiment

Todo lo necesario para repetir el experimento. Reglas en [docs/experimento.md](../docs/experimento.md).

| Carpeta | Contenido | Cuándo se crea |
|---|---|---|
| `tasks/` | Tareas piloto, principales y reservadas, con su semilla | Antes de congelar |
| `protocol/` | Protocolo 1.0 y huellas de los archivos | Al congelar |
| `results/` | Una ejecución por archivo, sin editar, en `<grupo>/<ocupante>/` | Al correr |
| `results/<grupo>-recheck.json` | Las mismas respuestas evaluadas con el verificador corregido, junto al veredicto original | Si cambia el verificador |
| `private/` | Notas que no deben publicarse; Git la ignora | Si hace falta |
