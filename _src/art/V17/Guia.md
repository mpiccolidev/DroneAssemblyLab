# Estudio 17 · Prueba de armado para PC

En **Armar**, usá el selector **Fácil ⇄** para pasar a **Realista**. Cada recorrido mantiene su propio paso. Las herramientas, el puntaje y el estado de carga se comparten. Reiniciar vacía ambos recorridos con confirmación. Historial permite volver al estado anterior al último reinicio.

## Recorrido realista

1. Tocá **Cargar 6S** o la pantalla del cargador. El balanceo simulado dura un minuto y se calcula a partir de la hora de inicio guardada. Se puede seguir montando en paralelo.
2. Arrastrá cada pieza desde el aro ámbar al verde. Los tornillos quedan presentados.
3. Seleccioná la punta en el estuche según la indicación del monitor. Arrastrá el mango hasta el tornillo o elegí **Tomar destornillador** y pulsá el objetivo. **⌖** acerca la cámara y permite volver a la vista general.
4. En la fase de contactos del ESC, encendé la estación, tocá el rollo para desplegar el estaño y acercalo a la placa. Abrí el flux y llevá la punta al frasco. Con el soldador caliente, apuntá a cada contacto verde. El botón **Tomar soldador** permite apuntar desde el acercamiento.
5. Volvé a tomar flux entre contactos. Usá la esponja para limpiar la punta cuando se ensucie. **Al soporte** devuelve el soldador. Soltarlo caliente en la mesa puede dejar marcas y descontar puntos.
6. Al completar el montaje aparecen la notebook y los controles de USB, perfil y encendido virtual.

## Alcance

El modelo de referencia aporta doce uniones de motor en el ESC. Las funciones eléctricas y las puntas asignadas son convenciones de juego. No hay un esquema eléctrico verificado ni detección de continuidad o de cortocircuitos. Los mazos integrados conservan su geometría de conjunto. La batería virtual y sus tiempos son ilustrativos.

## Pruebas locales

Con el servidor de Vite en el puerto 5217 y Microsoft Edge disponible, ejecutar desde la carpeta del proyecto.

```sh
node check17.mjs
node test17.mjs http://localhost:5217/taller.html
node real17.mjs
node manual17.mjs
node suite17.mjs
```

El recorrido completo de prueba usa eventos de puntero y prepara por código las puntas y los consumibles. La prueba manual automatizada empieza en el primer contacto y usa los controles del taller para preparar la soldadura. Los accesos de diagnóstico se inyectan en la página de prueba mediante Playwright y no forman parte de la compilación.
