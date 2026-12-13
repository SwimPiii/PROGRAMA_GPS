# ¿Dónde está mi coche?

Aplicación web independiente para guardar la última ubicación del coche en el navegador del teléfono y abrir una ruta a pie en Google Maps. Este proyecto está preparado para publicarse como un repositorio propio de GitHub Pages, sin mezclarlo con otras aplicaciones.

## Uso

1. Publica el repositorio en GitHub con GitHub Pages y abre su dirección HTTPS en el teléfono. Abrir el archivo directamente o usar una dirección HTTP de la red local puede impedir el acceso al GPS. En el ordenador también funciona desde `localhost` para hacer pruebas.
2. Al aparcar, activa la ubicación y el permiso de ubicación precisa para el navegador. Pulsa **GUARDAR GPS** y mantén la página abierta.
3. La aplicación intenta obtener una precisión estimada de 10 metros o mejor durante 25 segundos. Si no lo consigue, puedes guardar la mejor ubicación obtenida o volver a intentarlo. Hasta que guardes otra, se conserva la ubicación anterior.
4. Pulsa **CÓMO LLEGAR** para abrir una ruta a pie en Google Maps. Al hacerlo, las coordenadas del coche se envían a Google Maps.

La precisión es una estimación del teléfono, no una garantía: puede empeorar en garajes, entre edificios o con señal débil. Para mejorarla, espera al aire libre con la ubicación precisa activada.

La ubicación se guarda únicamente en el almacenamiento local de ese navegador y dispositivo, sin cuenta ni Drive. Puede perderse si borras los datos del navegador, usas navegación privada o cambias de navegador o dispositivo. La página necesita estar disponible para abrirla; la ruta en Google Maps necesita conexión.

## Publicación

El workflow de GitHub Actions despliega el contenido del repositorio a GitHub Pages al actualizar la rama `main`. Tras el primer push, comprueba que Pages esté configurado para usar **GitHub Actions** en la configuración del repositorio.
