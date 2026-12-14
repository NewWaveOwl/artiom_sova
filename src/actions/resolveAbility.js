import { neighbors } from '../utils/hexCoordinates.js';

export function resolveAbility(game) {
  const { units, enemies, selected, turn } = game;
  const adjacent = neighbors(units[selected]);
  const fail = (message) => ({ ...game, message, beam: null });
  const next = { ...game, turn: turn + 1, beam: null, shield: false };
  if (selected === 'Protectors') {
    if (!adjacent.includes(units.Breacher))
      return fail('Move next to Breacher to shield it.');
    return {
      ...next,
      shield: true,
      message: 'Shield AOE · Breacher takes half damage on the next step.',
    };
  }
  // As in GameplayController, take the first walkable, empty neighbor
  // of the adjacent enemy. Never push onto another sprite.
  const target = Object.keys(enemies).find((key) =>
    adjacent.includes(enemies[key]),
  );
  if (!target) return fail('Move next to a hostile to use Displace.');
  const destination = neighbors(enemies[target], units, enemies).find(
    (id) => !game.beacons.includes(id),
  );
  if (!destination) return fail('No open hex beside this hostile.');
  return {
    ...next,
    enemies: { ...enemies, [target]: destination },
    message: 'Displaced ' + target.replace(/\d/, ''),
  };
}
