import { neighbors } from '../utils/hexCoordinates.js';

// Resolve the first passing sentry once per step. Damage is a preview so
// recruiters can always keep exploring, even after repeated encounters.
export function advanceTurn(game, to) {
  const { selected, enemies, units, shield } = game;
  const from = units[selected];
  const source = Object.entries(enemies).find(
    ([name, id]) =>
      name.startsWith('Sunlight') &&
      (neighbors(id).includes(to) || neighbors(id).includes(from)),
  );
  const hit = source && (neighbors(source[1]).includes(to) ? to : from);
  const damage = shield && selected === 'Breacher' ? 5 : 10;
  return {
    ...game,
    units: { ...units, [selected]: to },
    turn: game.turn + 1,
    shield: false,
    beam: source && [source[1], hit],
    message: source
      ? 'Sunlight · Line Damage −' +
        damage +
        (damage === 5 ? ' · Shield absorbed 50%' : '')
      : '',
  };
}
