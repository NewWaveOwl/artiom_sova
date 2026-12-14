export function startGame(vaults) {
  return {
    units: { Breacher: '0,0', Protectors: '0,-2' },
    selected: 'Breacher',
    turn: 1,
    beacons: vaults.map((v) => v.id),
    enemies: {
      Sunlight: '2,0',
      Sunlight2: '1,3',
      Hawk: '-1,-5',
      Protectors: '-3,3',
    },
  };
}
