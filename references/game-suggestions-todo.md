# TO DO · Juegos sugeridos

Lista mantenida por el agente `game-planner`. Marca o mueve líneas a mano si quieres: el agente lo respeta en su próxima ejecución.

Última actualización: 2026-12-06

## Recomendado ahora

- [ ] **PASILLOS** (`pasillos`, LABERINTO, coste M) · laberinto con puntos, pastillas y tres sombras que persiguen (estilo comecocos clásico, portado de `pacman(G)`) · spec `specs/15-juego-pasillos.md` (Borrador)

## Pendientes de decidir

- [ ] **INVASORES** (`invasores`, DISPAROS, coste S–M) · formación que baja y dispara; cañón que se mueve y dispara desde abajo (portado de `invaders(G)`) · sugerido 2026-12-01
- [ ] **ALUNIZAJE** (`alunizaje`, ARCADE, coste M) · posar un módulo con gravedad, inercia y combustible limitado en plataformas con multiplicador (estilo Lunar Lander, descripción libre) · sugerido 2026-12-01
- [ ] **RAQUETAS** (`raquetas`, ARCADE, coste S) · pala contra la CPU en modo supervivencia con 3 vidas (estilo Pong, descripción libre; se parece a LADRILLOS) · sugerido 2026-12-01
- [ ] **ANDAMIOS** (`andamios`, ARCADE, coste L) · subir vigas y escaleras esquivando barriles que ruedan (estilo Donkey Kong, descripción libre; pide propuesta PNG de sprites) · sugerido 2026-12-01
- [ ] **CUBOS** (`cubos`, ARCADE, coste S) · atrapar con 3 cubos apilados las bombas que suelta un bombardero (estilo Kaboom!, descripción libre; propuesto como BOMBAS y renombrado para no chocar con el de LABERINTO) · sugerido 2026-12-01
- [ ] **PIRÁMIDE** (`piramide`, ARCADE, coste M–L) · saltar por una pirámide isométrica cambiando el estado de cada cubo (estilo Q\*bert, descripción libre; riesgo: el original depende del color) · sugerido 2026-12-01
- [ ] **DEFENSA** (`defensa`, DISPAROS, coste M) · defender 6 ciudades de misiles con contramisiles que estallan en círculos, con ratón o teclado (estilo Missile Command, descripción libre) · sugerido 2026-12-01
- [ ] **CIEMPIÉS** (`ciempies`, DISPAROS, coste M) · ciempiés que baja en zigzag por un campo de setas y se parte al darle (estilo Centipede, descripción libre; confirmar nombre) · sugerido 2026-12-01
- [ ] **ENJAMBRE** (`enjambre`, DISPAROS, coste M–L) · formación que se mece y lanza naves en picado (estilo Galaxian/Galaga, descripción libre; excluyente con INVASORES) · sugerido 2026-12-01
- [ ] **ARENA** (`arena`, DISPAROS, coste M) · oleadas de robots en una arena; mover con WASD y disparar con flechas (estilo Robotron, descripción libre; hueco de motor: W/S en crudo) · sugerido 2026-12-01
- [ ] **PATRULLA** (`patrulla`, DISPAROS, coste L) · nave sobre terreno con scroll que dispara, bombardea y recoge combustible (estilo Scramble, descripción libre; hueco de motor: tecla de bomba) · sugerido 2026-12-01
- [ ] **TUBERÍAS** (`tuberias`, PUZLE, coste M) · colocar tramos de tubería antes de que el líquido fluya y se derrame (estilo Pipe Mania, descripción libre) · sugerido 2026-12-01
- [ ] **MINAS** (`minas`, PUZLE, coste S–M) · tableros de minas encadenados con nivel creciente (estilo Buscaminas, descripción libre; hueco de motor: tecla de bandera) · sugerido 2026-12-01
- [ ] **JOYAS** (`joyas`, PUZLE, coste M) · columnas de 3 gemas que caen; 3 iguales en línea desaparecen, gemas por forma (estilo Columns, descripción libre; estética al límite) · sugerido 2026-12-01
- [ ] **FICHAS** (`fichas`, PUZLE, coste L) · retirar parejas de fichas libres de una pila por capas (estilo Shanghai, descripción libre) · sugerido 2026-12-01
- [ ] **ALMACÉN** (`almacen`, PUZLE, coste M) · empujar cajas hasta sus marcas (estilo Sokoban, descripción libre; encaja mal con récords; hueco de motor: tecla de reinicio) · sugerido 2026-12-01
- [ ] **BOMBAS** (`bombas`, LABERINTO, coste M) · poner bombas que explotan en cruz, romper bloques y eliminar enemigos (estilo Bomberman, descripción libre) · sugerido 2026-12-01
- [ ] **MINERO** (`minero`, LABERINTO, coste M–L) · cavar una cueva recogiendo gemas mientras caen rocas (estilo Boulder Dash, descripción libre) · sugerido 2026-12-01
- [ ] **CUADROS** (`cuadros`, LABERINTO, coste S–M) · recorrer las aristas de una rejilla rellenando rectángulos entre patrulleros (estilo Amidar, descripción libre) · sugerido 2026-12-01
- [ ] **TÚNELES** (`tuneles`, LABERINTO, coste L) · excavar túneles e inflar enemigos o aplastarlos con piedras (estilo Dig Dug, descripción libre) · sugerido 2026-12-01
- [ ] **HIELO** (`hielo`, LABERINTO, coste M) · empujar bloques de hielo que se deslizan y aplastan enemigos (estilo Pengo, descripción libre; excluyente con BOMBAS) · sugerido 2026-12-01

## Elegidos (spec en curso)

- [ ] **CRUCE** (`cruce`, ARCADE, coste M) · un erizo cruza carriles de tráfico y un río saltando de casilla en casilla hasta los refugios (estilo Frogger, descripción libre; game-jam en `specs/game-jam/cruce/`, variante A) · specs/23-juego-cruce.md (Borrador)

## Implementados

- [x] **ASTEROIDES** (`asteroides`) · spec 07
- [x] **BLOQUES** (`bloques`) · spec 12
- [x] **LADRILLOS** (`ladrillos`) · spec 13
- [x] **CULEBRA** (`culebra`) · spec 14

## Descartados
