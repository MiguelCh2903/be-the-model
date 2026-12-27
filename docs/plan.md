# Plan

Horas de Lima. El cierre es el **28 de diciembre a las 2:59 a. m.**

## Calendario

| Día | Resultado al terminar |
|---|---|
| **Jue 24** (hecho) | Tarjetas conectadas al bucle y a Sentry, protocolo 1.0 congelado, el modelo hace las tareas principales y se eligen los momentos con la regla |
| **Vie 25** (hecho) | Tarjetas terminadas y respondidas por el modelo, programa del arreglo ensayado, borrador del artículo |
| **Sáb 26** | Cambio de enfoque: un experto revisa los fallos. Un arreglo, prueba con tareas reservadas, capturas y video |
| **Dom 27** | Revisión, publicación antes de las 18:00 y comprobación de enlaces |

**Ojo con la hora.** El arreglo se mide en 72 corridas que deben caber en el mismo día UTC, que en Lima cambia a las **19:00**. Hay que empezar antes de las 16:30 o después de las 19:00.

El margen entre las 18:00 del domingo y el cierre es para imprevistos, no para funciones nuevas.

## Paso a paso para terminar

Reescrito el sábado 26 de madrugada, al cambiar de enfoque ([ADR-0015](adr/0015-un-experto-revisa-los-fallos.md)). **Ya no depende de reunir a nadie.** Las casillas de lo que falta se marcan aquí.

**Sábado 26: revisión del experto**
- [x] Agrupar los fallos del modelo por causa: 7 causas, 264 de 271 tropiezos
- [x] **1. Aprobar el [protocolo 1.3](../experiment/protocol/protocol-1.3.md).** *(tú)*
- [x] **2. Sellarlo,** después de retirar los cambios del 1.2 que quedaron sin sellar en `experiment/moments/` y `app/`. Hecho el sábado a las 10:06. *(asistente)*
- [ ] **3. Aprobar la redacción** de los casos 1, 2 y 3 en la [revisión](../experiment/review/expert-review.md). *(tú)*
- [ ] **4. Comentar los casos 4, 5, 6 y 7.** Los 4 y 5 son los que hacen falta para el arreglo. *(tú comentas; el asistente solo redacta)*

**Sábado 26: arreglo**
- [ ] **5. Escribir un solo cambio** en los textos de `weather_forecast`, con lo que digan los casos 2 a 5. *(asistente)*
- [ ] **6. Aprobarlo,** y después sellarlo ([pasos](../app/README.md#probar-el-arreglo)). *(tú apruebas; el asistente sella)*
- [ ] **7. Medirlo** con `npm run fix -- qwen3.5:4b`, **antes de las 16:30 o después de las 19:00**. Son 72 corridas, entre una y dos horas, con la laptop enchufada y la tapa abierta. *(asistente)*
- [ ] **8. Guardar en Git** todo lo anterior. *(asistente, con tu visto bueno)*
- [ ] **9. Crear la cuenta de DEV.** Sin ella no se puede publicar. *(tú)*

**Sábado 26, tarde y noche: material**
- [ ] **10. La captura que falta:** antes y después del arreglo. *(asistente)*
- [ ] **11. Video** de menos de dos minutos, con subtítulos en inglés: el fallo en Sentry, el texto que leyó el modelo, tu comentario y el antes y después. Es la demo que piden las bases. *(tú grabas y lo subes; el asistente escribe el guion)*
- [ ] **12. Completar los 7 `[TODO]`** de [`post.md`](../article/post.md) y añadir las cifras nuevas al comprobador. *(asistente)*

**Domingo 27, antes de las 18:00: publicar**
- [ ] **13. Leer el artículo completo** y corregirlo. El pie dice que revisaste el texto y tiene que ser cierto. *(tú)*
- [ ] **14. Decidir si el repositorio será público.** Si es que sí, faltan una licencia, un README en inglés, unir `protocol-1.0` con `main`, revisar que no haya datos personales y crear el repositorio en GitHub. *(tú decides)*
- [ ] **15. Subir imágenes y video a DEV,** repasar las [bases](bases.md#lista-de-verificación-de-la-postulación) y publicar una sola vez. *(tú)*
- [ ] **16. Abrir la publicación sin iniciar sesión** y probar cada enlace, la etiqueta y las imágenes. *(los dos)*

**Por decidir**
- **Cómo se ve la revisión en Sentry.** Hoy el comentario del experto solo está en un documento. El SDK instalado permite enviar comentarios a Sentry; falta probar si se pueden unir a la llamada que falló. Aporta al concurso, pero necesita código nuevo.

**Si algo falla**
- **Si el arreglo no funciona,** se publica el resultado negativo con su explicación.
- **Si no da tiempo a medirlo el sábado antes de las 16:30,** se empieza a las 19:00.
- **Si falta tiempo,** se sacrifican primero el repositorio público y la revisión en Sentry. El arreglo, el video y el artículo no.

## Puntos de decisión

| Cuándo | Pregunta | Si la respuesta es no |
|---|---|---|
| **P1.** Jue 24 | ¿La [prueba técnica](arquitectura.md#primera-prueba-técnica) cumple sus cuatro puntos? | **Cerrado:** sí, los cuatro |
| **P2.** Jue 24 | ¿El modelo acierta entre 2 y 5 de las 6 tareas piloto? | **Cerrado:** no. Se mantienen modelo y tareas, y se comparan decisiones sueltas ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)) |
| **P3.** Sáb 26 | ¿La revisión señala qué arreglar? | Revisar otra herramienta antes de escribir un arreglo |
| **P4.** Al terminar la medición | ¿El arreglo funcionó en las tareas reservadas? | Publicar el resultado negativo con su explicación |

**Plan B, sin uso desde el cambio de enfoque.** Eran herramientas de apoyo reales y otras vacías con la misma forma, para medir cuáles ayudan.

## Estado al 26 de diciembre

- **Enfoque nuevo.** Un experto humano, la persona responsable, revisa los fallos del modelo. El asistente solo redacta sus comentarios ([ADR-0015](adr/0015-un-experto-revisa-los-fallos.md)).
- **Revisión:** 7 causas. La 1, la 2 y la 3 ya tienen comentario, con la redacción por aprobar. Faltan de la 4 a la 7.
- **Qué se arregla:** `weather_forecast`, porque tropezó en 8 de las 9 ejecuciones con respuesta incorrecta. Confundir `geocode` con `geocoding` fue más frecuente, pero nunca cambió el resultado.
- **Listo desde antes:** las tareas principales, las trazas en Sentry, dos capturas, el programa que mide el arreglo y las 12 tareas reservadas, que nadie ha abierto.
- **Protocolo 1.3 aprobado y sellado** el sábado a las 10:06. Las 7 tarjetas del 1.2, que no se usaron, pasaron a `reference/draft-cards-1.2/`.
- **Sin guardar en Git:** el protocolo 1.3, la revisión y toda la documentación de este cambio.

## Historia: del 24 al 25 de diciembre

**Se conserva como registro.** Lo que dice de tarjetas, sesiones y participantes ya no está vigente.

- **P1, cumplido.** Sentry recibe trazas de los dos ocupantes. Del modelo, una tarea completa y 120 decisiones sueltas. De la silla humana, una sola decisión de prueba, que pulsó el asistente de IA. Las tarjetas se retiraron antes de que participara alguien.
- **Sentry ya señala dónde tropezó el agente,** también cuando la herramienta no dio error ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md)). Comprobado en el entorno `test` con dos tareas y tres repeticiones de la farmacia: la consulta y los archivos coinciden. Los pilotos nunca llegaron a Sentry, así que las primeras trazas que cuentan serán las de las tareas principales.
- **Modelo medido en tres momentos de ensayo.** Tropieza en el pronóstico y en la farmacia, y menos cuando ve la tarjeta ([resultado](experimento.md#ensayo-del-24-de-diciembre)).
- **P2, cerrado.** El modelo termina resolviendo todas las tareas, así que no se comparan aciertos finales, sino en qué decisiones tropieza. Se retira la recomendación de usar un modelo más pequeño.
- **Prueba sin `geocoding`, hecha.** La confusión entre las dos herramientas pasó de 24 llamadas a ninguna, pero el modelo acierta lo mismo ([resultado](experimento.md#tareas)). Sirve como hallazgo secundario, no como historia principal.
- **Pista principal: `weather_forecast`.** En los pilotos falla en más de una de cada cuatro llamadas. En el ensayo, el modelo tropezó en 17 de 20 intentos: 8 trajeron el clima de hoy sin aviso y 6 dieron error porque no se explica qué fechas van juntas. **Aclarar solo las fechas no bastaría como arreglo.**

**Las tareas principales se corren con las 12 herramientas originales**, también `geocoding`. El arreglo se prueba con las tareas reservadas.

**Protocolo 1.0 congelado** el 24 de diciembre ([reglas](../experiment/protocol/protocol-1.0.md)). El [1.1](../experiment/protocol/protocol-1.1.md), del 25, solo cambia el diseño del aviso. El [1.2](../experiment/protocol/protocol-1.2.md), del 26, rehacía las tarjetas y no llegó a sellarse.

**Lo que se hizo**
- [x] Terminar el sorteo de las tareas reservadas y añadir su huella
- [x] **Jue 24, desde las 12:14:** el modelo hace las 12 tareas principales, 5 intentos. Pausada a las 12:43 por la caída de Overpass y terminada a las 13:59: 60 corridas, 47 correctas. Las 4 que fallaron por el servicio se repitieron a las 16:06 y salieron bien: quedan 51 de 60
- [x] Buscar los candidatos en Sentry, comprobar el conteo con los archivos y repetirlos 20 veces. Terminado a las 17:01 del jueves: [5 momentos con tropiezo y 3 de comparación](experimento.md#momentos-elegidos)
- [x] Escribir las 8 tarjetas y guardar sus huellas antes de la primera persona. Escritas el jueves a las 17:10 ([cómo](experimento.md#cómo-se-escribieron-las-tarjetas)), aprobadas y selladas el viernes 25
- [x] El modelo responde cada tarjeta 20 veces. Terminado el viernes 25 a las 13:54: con la tarjeta sigue tropezando en 3 de los 5 momentos ([resultado](experimento.md#el-modelo-ante-las-tarjetas))
- [x] Encontrar los momentos en Sentry: cada llamada lleva una marca con lo que el código comprobó ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md))
- [x] Programar y ensayar la prueba de un arreglo ([pasos](../app/README.md#probar-el-arreglo))

## Riesgos

| Riesgo | Probabilidad | Respuesta |
|---|---|---|
| **La revisión es la opinión de una sola persona, que ya conocía el proyecto** | **Segura** | Se declara. La prueba es el arreglo, no la opinión |
| El artículo se parece más a otros sin la comparación con varias personas | Media | Contarlo en primera persona, con las palabras del experto y un arreglo medido |
| Parece que opinó la IA y no el experto | Media | Guardar cada comentario tal como lo dijo y declarar que el asistente lo redactó |
| Un arreglo de una frase no alcanza | Media | Describir el cambio completo antes de probarlo y publicar el resultado aunque no mejore |
| No se entiende para qué sirve la silla | Media | Ya pasó con las tarjetas. El artículo explica el porqué antes que el cómo, y termina con un arreglo medido |
| Faltan capturas o muestran conteos incompletos | Media | Sentry ya recibe trazas. Falta tomar las capturas, y nunca mientras la vista diga «Estimated» |
| Los servicios públicos de mapas fallan o limitan | **Alta** | Pasó el 24 al mediodía con Overpass. Una petición por segundo, guardar respuestas y repetir solo lo afectado: 3 de las 12 tareas principales lo usan |
| El modelo no cabe bien en 8 GB | Baja | Bajar de tamaño según el [ADR-0002](adr/0002-modelo-local.md) |
| Alcance de más | Alta | Lo que no esté en el [planteamiento](planteamiento.md#dentro-del-alcance) no entra |

## Lo que necesito de ti

**Cuanto antes**
- [ ] Revisar las decisiones marcadas como *Propuesta* en los [ADR](adr/README.md): 0003, 0004, 0005 y 0007
- [x] Autorizar la instalación de la tabla de abajo
- [x] **Primero:** crear una cuenta en [Sentry](https://sentry.io/signup/) (el plan gratuito basta) y un proyecto de Node.js
- [ ] Tener una cuenta en [DEV](https://dev.to/)

**Para el sábado 26**
- [x] Aprobar el protocolo 1.3
- [ ] Aprobar la redacción de los casos 1 a 3
- [ ] Comentar los casos 4 a 7
- [ ] Aprobar el arreglo antes de medirlo

**Antes de publicar**
- [x] Confirmar que participar no incumple ninguna política de tu empleador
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
