# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción               |
| --------- | -------------------- |
| `←` `→`   | Rotar nave           |
| `↑`       | Propulsar            |
| `Espacio` | Disparar             |
| `S`       | Abrir selector skins |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande         | 20     |
| Mediano        | 50     |
| Pequeño        | 100    |
| Estrella fugaz | 250    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad**: aparece aleatoriamente al destruir asteroides y duplica la velocidad de propulsión durante 5 segundos
- Power-up **Triple Shot**: aparece aleatoriamente al destruir asteroides y permite disparar 3 balas simultáneas en línea recta durante 5 segundos (acumulable con Velocidad y Escudo)
- Power-up **Escudo**: aparece aleatoriamente al destruir asteroides y envuelve la nave durante 8 segundos, repeliendo asteroides/estrellas fugaces y bloqueando proyectiles enemigos
- Asteroide especial **Estrella fugaz**: aparece aleatoriamente desde un borde al destruir asteroides normales, cruza a gran velocidad dejando una estela dorada, se desvanece tras 6 segundos y otorga 250 puntos con mayor probabilidad de soltar un power-up
- **Sistema de skins**: 6 apariencias vectoriales para la nave (`Clásica`, `Víbora`, `Fantasma`, `Carmesí`, `Solar` y `Morada`) con silueta, color de propulsor, disparos y explosión propios, persistidas en `localStorage`. La nave `Morada` es el doble de grande y otorga el doble de puntos (`x2`)
