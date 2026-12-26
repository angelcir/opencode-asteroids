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

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `E`       | Activar escudo (3s, 5s de cooldown) |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- **Power-up Velocidad:** al destruir un asteroide, puede aparecer un objeto cian con la letra "W" que otorga el **doble de velocidad por 5 segundos**. Si se activa mientras está activo, se reinicia el contador de tiempo. Visualmente muestra estelas de velocidad de color cian y un indicador en la interfaz.
<<<<<<< HEAD
- **Escudo protector:** presiona `E` para activar un escudo que te protege de asteroides y estrellas fugaces durante 3 segundos (5 segundos de cooldown). Solo disponible **una vez por nivel**. El escudo muestra un círculo cian con sombra y destruye los enemigos al impactar. Al iniciar una nueva partida o nivel, el escudo vuelve a estar disponible.
- **Power-up Triple disparo:** al destruir un asteroide, también puede aparecer un objeto amarillo con el número "3". Al recogerlo, la nave dispara 3 balas en abanico (±10°) durante 5 segundos. Las balas son de color amarillo para diferenciarlas de las normales. Si se recoge otro mientras está activo, se reinicia el contador a 5 s. El indicador `×3 TRIPLE  X.0s` aparece en la HUD. Visualmente las balas salen en estela amarilla desde el morro de la nave.
>>>>>>> triple-shot
