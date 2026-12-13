# Mi coche

Aplicación web independiente para guardar la última ubicación del coche en el navegador del teléfono y abrir una ruta a pie en Google Maps. Este proyecto está preparado para publicarse como un repositorio propio de GitHub Pages, sin mezclarlo con otras aplicaciones.

## Uso

1. Publica el repositorio en GitHub con GitHub Pages y abre su dirección HTTPS en el teléfono. Abrir el archivo directamente o usar una dirección HTTP de la red local puede impedir el acceso al GPS. En el ordenador también funciona desde `localhost` para hacer pruebas.
2. Al aparcar, activa la ubicación precisa y pulsa **Guardar GPS**. La aplicación intenta obtener una precisión estimada de 10 metros o mejor durante 25 segundos. Si no lo consigue, muestra un aviso y conserva la ubicación anterior. Si hay una ubicación guardada, la pantalla muestra su fecha y hora.
3. Pulsa **Cómo llegar** para abrir una ruta a pie en Google Maps. Las coordenadas del coche se envían a Google Maps.

La precisión es una estimación del teléfono, no una garantía: puede empeorar en garajes, entre edificios o con señal débil. Para mejorarla, espera al aire libre con la ubicación precisa activada.

La ubicación se guarda al instante en el almacenamiento local de Safari, asociada a esta web y a este iPhone; no se sube a una cuenta ni a Drive. Para mostrar la calle o localidad, la aplicación envía las coordenadas a OpenStreetMap (Nominatim). La dirección resultante también se guarda localmente. Borrar solo cookies no es lo mismo que borrar el almacenamiento local, pero **borrar los datos del sitio o los datos de navegación puede eliminar la ubicación**. La navegación privada y otros navegadores tampoco comparten esos datos.

Para guardar una copia independiente en el iPhone, pulsa **Guardar copia en Archivos** y elige **Guardar en Archivos** en el menú de compartir. Puedes escoger una carpeta de **En mi iPhone** o **iCloud Drive**. Si Safari pierde la ubicación, pulsa **Recuperar desde archivo** y selecciona esa copia JSON. La copia no se actualiza sola: crea una nueva después de cada cambio de aparcamiento. Conserva el archivo en un lugar privado; contiene las coordenadas del coche.

## Publicación

El workflow de GitHub Actions despliega el contenido del repositorio a GitHub Pages al actualizar la rama `main`. Tras el primer push, comprueba que Pages esté configurado para usar **GitHub Actions** en la configuración del repositorio.
