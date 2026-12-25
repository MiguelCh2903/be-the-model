# Plan

Horas de Lima. El cierre es el **28 de diciembre a las 2:59 a. m.**

## Calendario

| Día | Resultado al terminar |
|---|---|
| **Jue 24** | Tarjetas conectadas al bucle y a Sentry, protocolo 1.0 congelado, el modelo hace las tareas principales y se eligen los momentos con la regla |
| **Vie 25** | Se terminan las tarjetas y empiezan las sesiones con quien pueda, porque es Navidad |
| **Sáb 26** | Últimas sesiones por la mañana, un arreglo, prueba con tareas reservadas, capturas, video y borrador |
| **Dom 27** | Revisión, publicación antes de las 18:00 y comprobación de enlaces |

**Ojo con la hora.** Los momentos solo se pueden repetir con todo el contexto el mismo día UTC en que el modelo hizo las tareas, porque «7 días de pronóstico» cambia de fechas. En Lima ese día termina a las **19:00**. Las tareas y las repeticiones empezaron el jueves 24 a las 12:14 y deben acabar ese día antes de esa hora.

El margen entre las 18:00 del domingo y el cierre es para imprevistos, no para funciones nuevas.

## Puntos de decisión

| Cuándo | Pregunta | Si la respuesta es no |
|---|---|---|
| **P1.** Jue 24 | ¿La [prueba técnica](arquitectura.md#primera-prueba-técnica) cumple sus cuatro puntos? | **Cerrado:** sí, los cuatro |
| **P2.** Jue 24 | ¿El modelo acierta entre 2 y 5 de las 6 tareas piloto? | **Cerrado:** no. Se mantienen modelo y tareas, y se comparan decisiones sueltas ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)) |
| **P3.** Vie 25, noche | ¿Hay al menos un momento en que la comparación con personas señale qué arreglar? | Pasar al plan B |
| **P4.** Sáb 26, noche | ¿El arreglo funcionó en las tareas reservadas? | Publicar el resultado negativo con su explicación |

**Plan B: herramientas placebo.** El mismo agente recibe herramientas de apoyo reales y otras vacías con la misma forma, para medir cuáles ayudan. Quedó segunda en ambas evaluaciones y reutiliza el bucle, las tareas y la instrumentación.

## Estado al 24 de diciembre

**En marcha.** La persona responsable probó las tarjetas, le gustaron y eligió seguir con ellas ([ADR-0011](adr/0011-decisiones-en-tarjetas.md)). Ya están en `app/`, usan el mismo bucle que el modelo y llegan a Sentry ([cómo abrirlas](../app/README.md#usar)). Desde el 25 de diciembre tienen los 8 momentos definitivos, ya sellados.

- **P1, cumplido.** Sentry recibe trazas de los dos ocupantes. Del modelo, una tarea completa y 120 decisiones sueltas. De la silla humana, una sola decisión de prueba, que pulsó el asistente de IA. **Todavía no ha decidido ninguna persona.**
- **Sentry ya señala dónde tropezó el agente,** también cuando la herramienta no dio error ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md)). Comprobado en el entorno `test` con dos tareas y tres repeticiones de la farmacia: la consulta y los archivos coinciden. Los pilotos nunca llegaron a Sentry, así que las primeras trazas que cuentan serán las de las tareas principales.
- **Modelo medido en tres momentos de ensayo.** Tropieza en el pronóstico y en la farmacia, y menos cuando ve la tarjeta ([resultado](experimento.md#ensayo-del-24-de-diciembre)).
- **P2, cerrado.** El modelo termina resolviendo todas las tareas, así que no se comparan aciertos finales, sino en qué decisiones tropieza. Se retira la recomendación de usar un modelo más pequeño.
- **Prueba sin `geocoding`, hecha.** La confusión entre las dos herramientas pasó de 24 llamadas a ninguna, pero el modelo acierta lo mismo ([resultado](experimento.md#tareas)). Sirve como hallazgo secundario, no como historia principal.
- **Pista principal: `weather_forecast`.** En los pilotos falla en más de una de cada cuatro llamadas. En el ensayo, el modelo tropezó en 17 de 20 intentos: 8 trajeron el clima de hoy sin aviso y 6 dieron error porque no se explica qué fechas van juntas. **Aclarar solo las fechas no bastaría como arreglo.** La persona lee las mismas descripciones y podría tropezar igual.

**Las tareas principales se corren con las 12 herramientas originales**, también `geocoding`. El arreglo se elige después de comparar a las personas con el modelo y se prueba con las tareas reservadas.

**Protocolo 1.0 congelado** el 24 de diciembre ([reglas](../experiment/protocol/protocol-1.0.md)).

**Lo que sigue**
- [x] Terminar el sorteo de las tareas reservadas y añadir su huella
- [x] **Jue 24, desde las 12:14:** el modelo hace las 12 tareas principales, 5 intentos. Pausada a las 12:43 por la caída de Overpass y terminada a las 13:59: 60 corridas, 47 correctas. Las 4 que fallaron por el servicio se repitieron a las 16:06 y salieron bien: quedan 51 de 60
- [x] Buscar los candidatos en Sentry, comprobar el conteo con los archivos y repetirlos 20 veces. Terminado a las 17:01 del jueves: [5 momentos con tropiezo y 3 de comparación](experimento.md#momentos-elegidos)
- [x] Escribir las 8 tarjetas y guardar sus huellas antes de la primera persona. Escritas el jueves a las 17:10 ([cómo](experimento.md#cómo-se-escribieron-las-tarjetas)), aprobadas y selladas el viernes 25
- [x] El modelo responde cada tarjeta 20 veces. Terminado el viernes 25 a las 13:54: con la tarjeta sigue tropezando en 3 de los 5 momentos ([resultado](experimento.md#el-modelo-ante-las-tarjetas))
- [ ] Medir con la primera persona cuánto se tarda. Se estiman 5 minutos

**Falta programar**, y necesita autorización
- [x] **Encontrar los momentos en Sentry.** Cada llamada lleva una marca con lo que el código comprobó, y una consulta da la ejecución y la decisión ([ADR-0012](adr/0012-los-momentos-salen-de-sentry.md))
- [ ] **Preparar las tarjetas.** El resumen y las opciones se siguen escribiendo a mano
- [x] **Probar un arreglo.** El programa está listo y ensayado desde el viernes 25 ([pasos](../app/README.md#probar-el-arreglo)). Falta elegir el arreglo, cuando terminen las sesiones
- [ ] **La demo pública** para el jurado

## Riesgos

| Riesgo | Probabilidad | Respuesta |
|---|---|---|
| Las personas no tropiezan donde el modelo | Media | También es un diagnóstico: se empieza por el modelo o sus instrucciones |
| Ningún momento señala nada claro | Media | P3 y plan B |
| La tarjeta da pistas que el modelo no tuvo | **Confirmado** | Pasó en el ensayo. Las personas se comparan con el modelo en tarjeta y se declara la diferencia |
| La regla de elegir momentos no cabe en el viernes | Media | Ya solo se repiten las decisiones que tropezaron: unos 20 minutos en vez de dos horas (estimación). Lo que más tarda ahora es escribir las tarjetas a mano |
| Un arreglo de una frase no alcanza | Media | Describir el cambio completo antes de probarlo y publicar el resultado aunque no mejore |
| No se entiende para qué sirve la silla | **Alta** | Ya pasó con la persona responsable. El artículo explica el porqué antes que el cómo, y termina con un arreglo medido |
| Pocos participantes por las fiestas | Media | Las tarjetas piden mucho menos tiempo. Bastan 2 personas a ciegas si se declara. Si no hay ninguna el sábado a mediodía, plan B |
| Faltan capturas o muestran conteos incompletos | Media | Sentry ya recibe trazas. Falta tomar las capturas, y nunca mientras la vista diga «Estimated» |
| Los servicios públicos de mapas fallan o limitan | **Alta** | Pasó el 24 al mediodía con Overpass. Una petición por segundo, guardar respuestas y repetir solo lo afectado: 3 de las 12 tareas principales lo usan |
| El modelo no cabe bien en 8 GB | Baja | Bajar de tamaño según el [ADR-0002](adr/0002-modelo-local.md) |
| Alcance de más | Alta | Lo que no esté en el [planteamiento](planteamiento.md#dentro-del-alcance) no entra |

## Lo que necesito de ti

**Cuanto antes**
- [ ] Revisar las decisiones marcadas como *Propuesta* en los [ADR](adr/README.md): de la 0003 a la 0008
- [x] Autorizar la instalación de la tabla de abajo
- [x] **Primero:** crear una cuenta en [Sentry](https://sentry.io/signup/) (el plan gratuito basta) y un proyecto de Node.js
- [ ] Tener una cuenta en [DEV](https://dev.to/)

**Para el viernes 25**
- [ ] Invitar a 5 adultos o más, 2 como mínimo, unos minutos cada uno, **sin contarles de qué trata ni para qué sirve** hasta que terminen, y sin mostrarles las tarjetas de prueba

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
