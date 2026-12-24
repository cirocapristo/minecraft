# Blocklands

Juego de bloques 3D en primera persona hecho con Three.js. El mundo se genera por chunks de 16 × 16 bloques alrededor del jugador: puedes seguir caminando en cualquier dirección horizontal sin llegar a un borde. Los chunks lejanos se descargan de la escena y los bloques que cambias se conservan en la partida.

El terreno tiene colinas, algunas montañas con cimas rocosas o nevadas, árboles, cuevas, aldeas generadas con casas, caminos, pozo y aldeanos, y capas desde Y = −48 hasta Y = 64. Los diamantes aparecen a partir de Y = −20. También hay carbón, hierro, pizarra profunda y roca madre. La primera aldea está cerca del punto de aparición, hacia X 24 / Z 16.

## Paisajes y recursos

El mundo infinito alterna **llanuras, desiertos, bosques, tierras nevadas y tierras rojizas**. Desde la primera aldea, el desierto está hacia el este, la nieve al oeste, el bosque al sur y las tierras rojizas al norte. La barra superior muestra el bioma actual.

En el desierto hay arena, arenisca, cactus y arbustos secos; en la zona nevada hay nieve, hielo, abetos y arbustos de bayas; en las tierras rojizas hay arena roja, arenisca roja, terracota y mineral de cobre. Los bosques tienen robles, abedules de follaje claro y sauces con ramas colgantes, además de helechos y arbustos. En las llanuras crecen arbustos y lavanda. Estas plantas se pueden recoger y colocar. También puedes colocar los palos de pie sobre un bloque sólido o sobre otro palo. Puedes fabricar arenisca con cuatro unidades de arena, hacer tablones con troncos de abeto y fundir cobre bruto en un horno.

En las cuevas aparecen telarañas con hilos claros y huecos transparentes. Se pueden atravesar, pero frenan mucho el movimiento y la caída del jugador y dificultan el paso de las criaturas. Al romperlas obtienes hilo; las espadas las cortan más rápido. En creativo puedes colocarlas desde el inventario.

Cada casa de la aldea tiene un **cofre con botín**. Haz clic derecho sobre él para abrirlo: pulsa sobre un objeto para llevártelo, clic derecho para coger una unidad o pulsa sobre tus objetos para guardarlos. También puedes arrastrar pilas. Lo que saques se conserva en la partida y no reaparece al volver. Si rompes el cofre en supervivencia, recoges el cofre y lo que quedaba dentro.

Los bloques usan un atlas de texturas de 16 × 16 píxeles dibujado para el juego: césped con tierra en los laterales, vetas en los troncos, juntas en tablones y adoquines, y minerales diferenciados. Las criaturas tienen caras sombreadas y detalles cúbicos propios.

## Ejecutar

```bash
npm install
npm run dev
```

Abre la dirección local que muestre Vite. La primera entrada requiere un clic para capturar el ratón. Se recomienda un navegador de escritorio con WebGL.

## Controles

| Acción | Control |
| --- | --- |
| Moverse | WASD |
| Mirar | Ratón |
| Saltar | Espacio |
| Correr | Shift |
| Agacharse / levantarse | Botón Agacharse o tecla C |
| Activar o dejar el vuelo en creativo | Doble pulsación de Espacio |
| Subir / bajar mientras vuelas | Espacio / Shift |
| Nadar hacia arriba / abajo | Espacio / Shift dentro del agua |
| Picar un bloque | Mantener clic izquierdo |
| Atacar | Clic izquierdo sobre una criatura |
| Disparar con el arco | Clic izquierdo rápido o mantener y soltar clic derecho para cargar |
| Colocar un bloque, abrir una puerta o comer | Clic derecho |
| Dormir y fijar reaparición en una cama | Clic derecho sobre la cama |
| Subir por cuerda o escalera de mano | Espacio o W al estar dentro |
| Bajar por cuerda o escalera de mano | S o Shift al estar dentro |
| Elegir barra rápida | Teclas 1–9 o rueda del ratón |
| Inventario y fabricación | E |
| Pausa | Esc |

Al agacharte, la cámara baja, caminas más despacio y no avanzas fuera del borde de un bloque. Si hay un techo bajo, el juego no te deja levantarte hasta que salgas de debajo.

## Inventario

Pulsa **E** para abrir el inventario y la mochila grande. Cuando escribes en el buscador, la **E** se escribe normalmente y no cierra el inventario; pulsa **Esc** para cerrarlo. Puedes buscar objetos y recetas, filtrar categorías y mostrar solo las recetas disponibles. Selecciona una ranura de la barra rápida y haz clic en un objeto para equiparlo; también puedes arrastrarlo a la ranura. La barra tiene nueve casillas con iconos de píxeles y muestra la cantidad de cada material. Al recoger un bloque nuevo, el juego lo asigna a una casilla libre si la hay.

La **mochila grande tiene 54 casillas** con pilas de hasta 64 objetos; los picos ocupan una casilla cada uno. Pulsa **Guardar** en un objeto o arrástralo a una casilla para pasarlo del inventario a la mochila. `Shift` + clic en un objeto guarda todo lo que quepa. Si quieres quitarte un objeto equipado, selecciona su casilla de la barra rápida y pulsa **Guardar ranura**, o arrastra esa casilla a la mochila; funciona también en creativo. Un clic en una casilla de la mochila devuelve la pila al inventario; clic derecho devuelve una unidad. Arrastra pilas entre casillas para moverlas, combinarlas o intercambiarlas. También puedes arrastrar una pila de la mochila al inventario o a una ranura rápida. Los objetos guardados no se pueden usar ni fabricar hasta devolverlos al inventario. En creativo, **Guardar** crea una pila sin consumir objetos.

Para reaparecer siempre en tu construcción, ponte sobre suelo firme, abre el inventario y pulsa **Fijar reaparición aquí**. El punto se guarda con la partida. En partidas anteriores se usa la última posición guardada hasta que fijes otro punto.

Al romper un bloque recibes el material correspondiente. El césped, las hojas y los bloques de la aldea se pueden recoger y volver a colocar. Los minerales necesitan el pico adecuado para soltar su recurso; si usas uno inferior, recibes el bloque de mineral.

Puedes fabricar cuerdas, escaleras de mano, puertas, escaleras de madera y piedra, losas y cercas. Las puertas y las escaleras se orientan hacia donde miras al colocarlas; las puertas ocupan dos bloques y se abren o cierran con clic derecho. Las cuerdas y escaleras de mano se pueden trepar; todas estas piezas se conservan al guardar la partida.

Ahora crecen amapolas, dientes de león, orquídeas azules, setas, hierba alta y nenúfares que puedes recoger y colocar. En el fondo del mar hay depósitos de arcilla y grava. Con los materiales nuevos puedes fabricar ladrillos, bloques de ladrillo, piedra labrada, alfombra roja, faroles y hogueras. El farol, la antorcha y la hoguera iluminan el entorno al colocarlos. Con una seta roja, una marrón y tablones puedes preparar sopa de setas.

El catálogo incluye más de 200 bloques colocables: andesita pulida, adoquín musgoso, piedra agrietada y cincelada, arenisca lisa, maderas claras y oscuras, bloques de cobre, hierro y diamante, estanterías, lana y alfombras de colores, terracotas, muros, barrotes, cercas, losas y escaleras de varios materiales. También puedes fabricar ladrillos de prismarino y bloques, pilares, piezas cinceladas, escaleras y losas de cuarzo. Las nuevas escaleras miran hacia donde apuntas y conservan su orientación al guardar. En los bosques crecen abedules y sandías; en las llanuras aparecen calabazas. Puedes preparar pastel de calabaza y rodajas de sandía para comer.

Para construir con madera hay bloques de corteza, vigas y baldosas de roble, abeto y abedul, además de tablones de abeto y losas de abedul. Se fabrican con los troncos y tablones de cada árbol en la mesa de trabajo; los tres tipos de madera tienen colores y vetas diferentes. Las hachas los cortan más rápido.

Puedes fabricar trampillas de roble, abeto, abedul y hierro, además de puertas de cerca de tres maderas, una cerca oscura y nuevas escaleras, losas y muros. Las trampillas y puertas de cerca se orientan hacia donde miras al colocarlas. Haz clic derecho para abrirlas o cerrarlas; la posición se guarda con la partida. Al romperlas recuperas la pieza correspondiente.

También hay **pistones pegajosos, perchas de pared y lámparas de redstone**. Coloca una palanca encendida o un bloque de redstone junto a un cable para llevar energía hasta una lámpara o un pistón; el cable puede atravesar varios bloques. La lámpara ilumina mientras recibe energía. El pistón empuja un bloque al activarse y lo atrae al apagarse. Haz clic derecho sobre una palanca para cambiar su estado. En una percha, haz clic derecho con un objeto equipado para colgarlo y otra vez para recuperarlo; el objeto expuesto se guarda con la partida.

El **botón de piedra** emite un pulso de un segundo al pulsarlo con clic derecho. La **placa de presión** mantiene la señal mientras un personaje o una criatura la pisa. Ambos activan los mismos cables, lámparas, pistones y dispensadores.

Para construir una **escalera mecánica**, coloca dos pistones pegajosos en la misma fila y deja cuatro huecos entre ellos. Pon una escalera delante de cada pistón, una lámpara de redstone encima de cada uno y un gancho pequeño horizontalmente en el lateral de cada lámpara. Equipa hilo y haz clic derecho en el primer gancho y luego en el segundo para unirlos; también puedes apuntar a las lámparas si los ganchos son difíciles de seleccionar. Al conectar el hilo, los pistones se orientan hacia el hueco y las escaleras se colocan delante de ellos si hay espacio libre, conservando la orientación que les diste. El hilo conectado se ve blanco y dorado y enciende las lámparas para indicar que el mecanismo está preparado. Al tocarlo o atravesarlo con el cuerpo se pone verde y extiende los pistones para juntar las escaleras con una animación suave. Pasados 2,5 segundos las escaleras vuelven suavemente a su posición y las lámparas siguen encendidas mientras el hilo esté conectado. Si ya habías guardado el montaje, se orientará al volver a cargarlo. El hilo y sus posiciones se guardan con la partida.

También puedes enganchar **las pinzas directamente**, sin hilo: con la mano vacía o una pinza equipada, haz clic izquierdo sobre un pistón que ya tenga pinza. Se conectará a la pinza alineada más cercana, hasta 12 bloques de distancia y con un desnivel máximo de cuatro bloques. La unión metálica se ve entre ambas pinzas, alterna los pistones y se guarda con la partida. Al retirar o romper una pinza, desaparecen sus uniones.

Hay 16 colores de tinte para hacer lana, alfombras, terracota, hormigón y vidrio teñido. El vidrio teñido deja ver el mundo a través de él. En las cuevas aparecen granito, diorita, andesita, toba, calcita, basalto y minerales de oro, esmeralda, lapislázuli y redstone. También puedes construir con barro, cobre oxidado, prismarino, obsidiana y otros materiales; la linterna marina y la piedra luminosa dan luz. El vidrio se funde con arena y carbón, y la piedra con adoquín y carbón.

La **cama** se fabrica con tres tablones y tres lanas en la mesa de trabajo. Ocupa dos bloques y apunta hacia donde miras al colocarla. Haz clic derecho sobre ella para fijar la reaparición en un espacio seguro cercano; de noche también avanzarás hasta la mañana. La cama y el punto de reaparición se guardan.

La categoría **Armas** contiene espadas y hachas de madera, piedra, hierro y diamante, además del arco y las flechas. Las espadas atacan rápido; las hachas hacen más daño por golpe y cortan madera con mayor rapidez. Mantén pulsado el clic derecho para tensar el arco: un disparo cargado llega más lejos y hace más daño. El clic izquierdo dispara rápido con menos fuerza. Las flechas visibles se detienen en las paredes. En supervivencia cada disparo consume una flecha; en creativo la munición es ilimitada. Los impactos muestran partículas, daño y una breve reacción de la criatura.

Empieza cortando troncos. Convierte madera en tablones y palos, fabrica una mesa de trabajo y después un pico de madera. Para obtener adoquín hace falta al menos un pico de madera; para hierro, uno de piedra; para diamantes, uno de hierro. Funde hierro bruto con carbón usando un horno. La mesa y el horno pueden estar en el inventario activo o colocados cerca del jugador.

## Modos y supervivencia

En el menú puedes cambiar entre **Supervivencia** y **Creativo**. En supervivencia tienes vida y hambre, ciclo de día y noche, animales, enemigos nocturnos y combate. Hay más animales por bioma: zorros, loros y pandas en bosques; cabras y osos polares en nieve; camellos, armadillos y tortugas en desiertos, además de los animales de las llanuras. Los animales animan las patas al caminar y las aves mueven las alas. Al derrotar una oveja obtienes carne y lana; las vacas dan carne y cuero; las gallinas dan carne, huevo y pluma. Los botines pasan directamente al inventario y a una ranura rápida libre. Las hojas pueden soltar manzanas. La comida se consume con clic derecho y la carne se puede cocinar en un horno. Si mueres, reapareces con los objetos conservados.

Al entrar en supervivencia puedes elegir terreno **plano** o **con relieve**, y jugar **con vegetación** o **sin vegetación natural**. Esta última opción quita árboles, cactus, flores, arbustos y plantas acuáticas generadas por el mundo; los bloques que coloques tú permanecen. Puedes cambiar ambas opciones después desde el menú: las construcciones se guardan en las mismas coordenadas y aparecen en todas las variantes. El relieve se despeja alrededor de las construcciones hechas en plano para que no queden enterradas.

También puedes cocinar carne cruda en una hoguera: selecciónala en la barra rápida y haz clic derecho sobre la hoguera. En supervivencia se consume una pieza de carne cruda y recibes una cocinada.

En creativo puedes volar, romper bloques al instante y usar cualquier objeto del inventario sin gastar unidades. El tiempo sigue avanzando, pero no pierdes vida ni hambre.

Con nueve bolas de slime puedes fabricar un bloque de slime. Se coloca junto a otros bloques, se adhiere a ellos cuando lo mueve un pistón pegajoso y frena el movimiento como el bloque de miel. Si caes encima, rebotas y no recibes daño por la caída.

Pulsa **IR AL MAR** en el menú para llegar directamente al océano y cargarlo al instante; el viaje no cambia tu punto de reaparición. También puedes explorarlo cerca de **X 184, Z 176**. Tiene agua transparente, fondo de arena con arcilla y grava, hierba marina, algas, coral y algunos nenúfares en la superficie. Aparecen peces, calamares, ajolotes, tortugas y delfines. En el agua nadas más despacio: usa Espacio para subir y Shift para bajar. La vista toma un tono azul al sumergirte.

La superficie tiene un oleaje suave y reflejos de luz; el agua es más clara cerca de la costa y más oscura sobre las zonas profundas. Una espuma fina marca algunas orillas. Bajo el agua cambian la luz y la distancia de visión según la profundidad, y las algas y la hierba marina se balancean suavemente.

El agua vertida cae por gravedad, busca la salida cuesta abajo más cercana y forma corrientes de altura decreciente sobre suelo firme. El agua ya extendida permanece al recoger o quitar el bloque de origen, también después de guardar y cargar la partida. Las caídas se dibujan como cortinas continuas y estrechas, sin bloques apilados. La simulación sigue usando celdas y fuentes de agua, así que no reproduce la conservación exacta del volumen de un líquido real.

La costa tiene detalles propios: conchas y cantos rodados en el fondo, madera a la deriva en aguas poco profundas y cangrejos que recorren el lecho marino. Puedes recoger esos objetos y fabricar un farol de conchas que emite una luz suave.

Al nadar aparecen pequeñas burbujas frente a ti. Suben suavemente y desaparecen al llegar a la superficie.

El tiempo cambia de forma natural: después de un rato despejado llega una lluvia que oscurece el cielo gradualmente. Las gotas caen alrededor del jugador, chocan con bloques y tejados, y dejan pequeñas salpicaduras. Durante la lluvia puede aparecer un breve resplandor de relámpago. La barra superior muestra el estado del tiempo.

Al romper o colocar un bloque saltan pequeños fragmentos de su color. Los fragmentos giran, caen y rebotan brevemente antes de desaparecer.

La vista en primera persona muestra la mano izquierda y el objeto de la ranura activa, incluso si la mano está vacía. La mano se balancea al golpear o colocar y repite el movimiento mientras mantienes pulsado para picar. También puedes picar bloques con una espada equipada.

## Criaturas

El catálogo contiene **91 tipos** distribuidos en animales, criaturas neutrales, enemigos y dos jefes. Gorriones, gaviotas y águilas vuelan de forma natural sobre sus biomas y baten las alas. Las criaturas solo aparecen en supervivencia; al pasar a creativo desaparecen, incluidos los aldeanos, y dejan de generarse. Hay un máximo de 24 criaturas activas para limitar el trabajo gráfico.

En supervivencia aparecen de forma natural los animales y enemigos compatibles con el terreno de superficie, con un límite menor de criaturas simultáneas. Todas las criaturas pasean por su cuenta e ignoran al jugador: no lo persiguen ni lo atacan, incluso si reciben daño. Las criaturas parpadean, respiran ligeramente y proyectan una sombra suave; giran con suavidad al cambiar de dirección. Los tipos acuáticos, de Nether y de End se pueden invocar en creativo; sus biomas, dimensiones y mecánicas completas aún no existen en este mundo. Los modelos y el comportamiento son aproximaciones originales de bloques.

El terreno modificado, el inventario, las 54 casillas de la mochila, la barra rápida, el modo, la vida, el hambre, la hora y la posición se guardan en `localStorage`. **Crear un mundo nuevo** borra esa partida local.

## Estructura

- `src/world.js`: generación procedural, cuevas, chunks, texturas y selección de bloques.
- `src/player.js`: cámara, movimiento, gravedad y colisiones.
- `src/crafting.js`: objetos, recetas y niveles de herramientas.
- `src/survival.js`: vida, hambre y ciclo de día y noche.
- `src/mobs.js`: catálogo de criaturas, modelos, aparición, movimiento y combate.
- `src/backpack.js`: pilas, transferencias y almacenamiento persistente.
- `src/icons.js`: iconos de píxeles originales para la barra y el inventario.
- `src/main.js`: interacción, inventario, interfaz y guardado.
- `src/style.css`: interfaz.
- `tests/game.test.js`: pruebas de generación, persistencia y fabricación.

```bash
npm test
npm run build
```

El juego reproduce mecánicas de un sandbox de bloques. No contiene los gráficos, sonidos, marcas ni todo el contenido de Minecraft.
