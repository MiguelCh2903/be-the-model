# Plan

Horas de Lima. El cierre es el **28 de diciembre a las 2:59 a. m.**

## Calendario

| Día | Resultado al terminar |
|---|---|
| **Jue 24** | Planteamiento aprobado, programas instalados, prueba técnica superada, silla lista, protocolo 1.0 congelado |
| **Vie 25** | Sesiones con participantes; el modelo hace las mismas tareas; primera comparación |
| **Sáb 26** | Un arreglo, prueba con tareas reservadas, capturas, video y borrador |
| **Dom 27** | Revisión, publicación antes de las 18:00 y comprobación de enlaces |

El margen entre las 18:00 del domingo y el cierre es para imprevistos, no para funciones nuevas.

## Puntos de decisión

| Cuándo | Pregunta | Si la respuesta es no |
|---|---|---|
| **P1.** Jue 24 | ¿La [prueba técnica](arquitectura.md#primera-prueba-técnica) cumple sus cuatro puntos? | Cambiar la pieza que falla; si Sentry no admite a la persona como modelo, usar un nombre de agente distinto |
| **P2.** Jue 24 | ¿El modelo acierta entre 2 y 5 de las 6 tareas piloto? | Subir o bajar la dificultad, o cambiar de modelo, antes de congelar |
| **P3.** Vie 25, noche | ¿Hay al menos una divergencia o un fallo compartido que merezca contarse? | Pasar al plan B |
| **P4.** Sáb 26, noche | ¿El arreglo funcionó en las tareas reservadas? | Publicar el resultado negativo con su explicación |

**Plan B: herramientas placebo.** El mismo agente recibe herramientas de apoyo reales y otras vacías con la misma forma, para medir cuáles ayudan. Quedó segunda en ambas evaluaciones y reutiliza el bucle, las tareas y la instrumentación.

## Estado al 24 de diciembre

**En pausa** por decisión de la persona responsable, después del segundo piloto.

- **P1, a medias.** Faltan los dos puntos que dependen de ver las trazas en Sentry.
- **P2, la respuesta es no.** Los tres modelos aciertan casi todo en el primer piloto ([ADR-0009](adr/0009-modelo-de-las-pruebas.md)) y `qwen3.5:4b` resuelve también las 6 tareas de varios pasos ([segundo piloto](experimento.md#tareas)).

**Decisión abierta: qué ajustar antes de congelar**

| Opción | Qué implica |
|---|---|
| Modelo más pequeño (recomendada) | Descargar `qwen3.5:2b` y repetir las mismas seis tareas, sin cambiarlas |
| Comparar los pasos | Seguir con `qwen3.5:4b` y contar intentos y pasos, no solo tareas. Cambia la regla de diagnóstico |
| Primero Sentry | Conectar el proyecto y revisar las trazas antes de decidir |

No se recomienda endurecer más las tareas hasta que el modelo falle: se acercaría a provocar el fallo.

**Falta para congelar el protocolo 1.0**
- [ ] Elegir una de las opciones anteriores
- [ ] Decidir el idioma de los encargos: el español ayuda a los participantes, pero el jurado vería las capturas en español
- [ ] Definir las plantillas de los grupos principal y reservado (12 tareas cada uno) y sortearlos
- [ ] Guardar el protocolo y las huellas en `experiment/protocol/`

## Riesgos

| Riesgo | Probabilidad | Respuesta |
|---|---|---|
| Persona y modelo hacen casi lo mismo | Media | P3 y plan B |
| Parece un truco simpático sin consecuencias | Media | El arreglo guiado por la comparación es obligatorio en el artículo |
| Pocos participantes por las fiestas | Media | Con 2 personas a ciegas sigue siendo válido si se declara |
| Los servicios públicos de mapas fallan o limitan | Media | Una petición por segundo, guardar respuestas y repetir solo lo afectado |
| El modelo no cabe bien en 8 GB | Baja | Bajar de tamaño según el [ADR-0002](adr/0002-modelo-local.md) |
| Alcance de más | Alta | Lo que no esté en el [planteamiento](planteamiento.md#dentro-del-alcance) no entra |

## Lo que necesito de ti

**Para empezar a desarrollar**
- [ ] Revisar las decisiones marcadas como *Propuesta* en los [ADR](adr/README.md)
- [x] Autorizar la instalación de la tabla de abajo
- [ ] Crear una cuenta en [Sentry](https://sentry.io/signup/) (el plan gratuito basta) y un proyecto de Node.js
- [ ] Tener una cuenta en [DEV](https://dev.to/)

**Para el viernes 25**
- [ ] Invitar de 3 a 5 adultos, 20 minutos cada uno, **sin contarles de qué trata**

**Antes de publicar**
- [ ] Confirmar que participar no incumple ninguna política de tu empleador
- [ ] Decidir si el repositorio será público
- [ ] Leer el artículo completo y dar el visto bueno

## Instalación

Hecha el 24 de diciembre.

| Programa | Para qué | Dónde quedó |
|---|---|---|
| Node.js LTS 26.15.1 | Ejecutar la aplicación y las herramientas | `%USERPROFILE%\.local\node-v26.15.1-win-x64`, paquete oficial sin administrador |
| Ollama 0.40.25 | Ejecutar el modelo local | Instalador oficial, solo para este usuario |
| Git 2.56.1 | Historial y publicación del código | `C:\Program Files\Git` |
| `qwen3.5:4b`, `mimo-v2.6:9b`, `qwen3:8b` | Candidatos a ocupar la silla | 15 GB en `%USERPROFILE%\.ollama`; se pueden borrar los que no se usen |
