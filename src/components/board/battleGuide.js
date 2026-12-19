import { bases, rival } from '../../actions/startGame.js';
import { point } from '../../utils/hexCoordinates.js';
import { constrain } from '../../utils/cameraBounds.js';

// Preview the real pieces without changing selection, sight or action points.
export function battleGuide(game, step) {
  if (!game.side || game.dead || game.winner || step === null) return null;
  const enemy = rival(game.side);
  const unit = game.pilots[step];
  const last = game.pilots.length;
  return {
    step,
    last,
    side: game.side,
    enemy,
    at: unit?.at ?? bases[enemy],
    pilot: unit?.id,
    icon: !unit ? 'attack' : unit.kind === 'Breacher' ? 'displace' : 'shield',
  };
}

export function briefingView(at, width, height) {
  const { left, top } = point(at);
  const scale = Math.min(1.4, Math.max(1, height / 600));
  // On short landscapes the instructions sit beside the subject.
  const beside = height <= 520 && width >= 500;
  return constrain(
    {
      scale,
      left: left + (beside ? ((left > 0 ? -1 : 1) * width * 0.22) / scale : 0),
      top: top + (beside ? -22 : Math.min(60, height * 0.08)) / scale,
    },
    width,
    height,
  );
}
