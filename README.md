# Artiom Sova — playable portfolio

An Astro static site with React for the interactive New Dawn board. Unit Orbit on Glacier Relay is the playable site. The earlier Figma studies are recorded below.

## Run locally

Use Node.js 24.19 or later and npm. Run `npm ci` and `npm run dev`, then open the printed local URL at `/artiom_sova/`. Run `npm run build` to generate `dist/`. Use `npm run preview` to serve that build at the same base path. The site and base in `astro.config.mjs` match this repository’s GitHub Pages address.

## Portfolio controls

Select Breacher or Protectors, choose Move, then click an outlined hex. Each step or successful ability advances one turn. Switching is free. Shield an adjacent ally, or walk northeast and use Displace next to Sunlight. Reactions preview damage and never end a visit. Open vault appears on a flag. A frozen pass connects Design Summit to the landing area.

Drag to pan, use the wheel or + and − to zoom, and choose Center to return to the robot. Keyboard controls include Tab, Enter, arrow keys, +, − and Escape. Vaults opens all nine brochures directly. Atlas focuses the camera without moving either unit. Choose the portrait for the biography.

Run `node --test src/actions/game.test.js` to check routes, targeting and turn resolution. The terrain layer and controls are local Figma exports. The units and terrain sprites come from New Dawn.

## Figma design history

The current Figma review compares four interfaces on Glacier Relay and Ember Coast. Each flow opens with Protectors standing on the New Dawn vault, so the same movement, ability, unit-switch and brochure actions can be compared. The portfolio name on the map, loading screen and atlas is Artiom Sova.

[Compare all four layouts in Figma](https://www.figma.com/design/WXOpEnnAJmpNLTRKAmWuk4/emailer?node-id=79-52696)

- [Unit Orbit](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=78-15518&starting-point-node-id=78%3A15518&scaling=scale-down) on Glacier Relay places circular actions above the selected robot. Click the robot to open or close its menu.
- [Command Cards](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=78-15652&starting-point-node-id=78%3A15652&scaling=scale-down) on Ember Coast illustrates the available actions in a small deck.
- [Field Orders](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=78-15790&starting-point-node-id=78%3A15790&scaling=scale-down) on Glacier Relay shows the pilot and available orders in a left-hand panel.
- [Tile Prompts](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=78-15920&starting-point-node-id=78%3A15920&scaling=scale-down) on Ember Coast puts movement arrows on reachable hexes and the open prompt beside the occupied vault.

## Ground terrain studies

The selected concept now opens with an animated owl and spawns the player into a full-screen New Dawn world. The four color studies share nine vaults in the Game Foundry, Software Docks, Design Summit and Personal Grove.

- [Ember Coast](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=72-26852&starting-point-node-id=72%3A26852&scaling=scale-down)
- [Ion Basin](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=72-27032&starting-point-node-id=72%3A27032&scaling=scale-down)
- [Glacier Relay](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=72-27212&starting-point-node-id=72%3A27212&scaling=scale-down)
- [Violet Dusk](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=72-27392&starting-point-node-id=72%3A27392&scaling=scale-down)

Click an outlined hex to walk. Select the other friendly robot to take control. At the lookout, the Sunlight encounter previews Line Damage and the Breacher can use Displace. Protectors can use Shield AOE. Open the atlas to explore another biome, or open a vault while standing on it to read the brochure. The field guide covers the shipped roster and identifies unfinished game abilities.

The owl is a temporary vector mark. The terrain uses original New Dawn sprites. The Figma flows demonstrate discrete movements, encounters and two camera scales.

## Earlier concept exploration

| Direction | How visitors discover the work |
| --- | --- |
| [Dawn Patrol](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=61-86&starting-point-node-id=61%3A86&scaling=scale-down) | Walk a New Dawn unit across the original textured hex terrain. |
| [Field Manual](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=61-1180&starting-point-node-id=61%3A1180&scaling=scale-down) | Use a paper-style field index beside a terrain map. |
| [Signal Lines](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=61-2568&starting-point-node-id=61%3A2568&scaling=scale-down) | Follow a transit diagram between seven playable stations. |
| [Studio Walk](https://www.figma.com/proto/WXOpEnnAJmpNLTRKAmWuk4/emailer?page-id=52%3A2552&node-id=61-3200&starting-point-node-id=61%3A3200&scaling=scale-down) | Enter through a pair of original artworks beside a gallery map. |

Click a marked tile to move there. **Open tile** brings its project drawer in from the right. **Keep moving** follows the concept’s seven-stop route. The third scripted turn previews a Hawk recon ability. The portrait expands into the biography. **Project index** offers direct access to every drawer. Each concept is a desktop interaction prototype with a finite set of turns.

The portfolio shell uses MuseoModerno and Noto Sans from the existing [Design code porfolio online group](https://www.figma.com/design/WXOpEnnAJmpNLTRKAmWuk4/emailer?node-id=55-2648). The game art comes from New Dawn. The portrait uses the Breacher unit as an avatar.

## Project colors

| Project | Main | Accent | Source |
| --- | --- | --- | --- |
| New Dawn | `#39295C` | `#706491` | [Game icon](https://github.com/NewWaveOwl/New_Dawn_godot/blob/main/assets/textures/ui/NewDawn.png) |
| RNDTransitMTL | `#0076B3` | `#FFBA00` | [Transit theme](https://github.com/NewWaveOwl/RNDTransitMTL/blob/main/shared/src/commonMain/kotlin/com/example/rnd_transit_mtl/ui/theme/Color.kt) |
| TravelTracker | `#3E4F3D` | `#FFC075` | [Project mark](https://github.com/NewWaveOwl/TravelTracker/blob/milestone_5/src/TravelTracker.Frontend/wwwroot/assets/logo.svg) |
| ConnectAllSpeakers (AllConnect) | `#75485E` | `#51A3A3` | [AllConnect theme](https://github.com/NewWaveOwl/ConnectAllSpeakers/blob/main/shared/src/commonMain/kotlin/com/example/connectallspeakers/ui/theme/Theme.kt) |
| VaultRace | `#031D44` | White title lettering | Title-screen artwork in the private Group 2 project. The drawer shows its development status. |

The design tile links to [RND Transit](https://www.figma.com/design/EBOrT92jIVwFv0mB8jeeVY/RndTransit_main?node-id=86-9), [TravelTracker](https://www.figma.com/design/7eOFtBm64Ep9fQXr0TtUSC/TravelTracker?node-id=181-2898), and [JAC Hacks 2026 and 2027](https://www.figma.com/design/U7B6UaSUjTXzjTMxDLeNE7/JacHacks2026?node-id=0-1). The art tile features *Teacup* and *Flower deconstruction*.

## Source layout

The original directory plan follows. Parenthesized filenames were suggestions during prototyping.

```text
astro.config.mjs                Static output, Pages base, React integration
package.json                    Development, build and preview commands
package-lock.json               Reproducible dependency versions
src/
  pages/
    index.astro                 Static HTML entry and document metadata
  config/
    animation.js                Anime.js and GSAP imports
                                (boardConfig.js, motionPreferences.js)
  actions/                      (moveUnit.js, advanceTurn.js, resolveAbility.js)
  components/
    Portfolio.jsx               React root
    board/                      (HexBoard.jsx, HexTile.jsx, UnitSprite.jsx)
    hud/                        (TurnBar.jsx, ProfilePortrait.jsx, TileActions.jsx)
    panels/                     (ProjectDrawer.jsx, ProfilePanel.jsx, ArtGallery.jsx)
    navigation/                 (ProjectIndex.jsx)
  data/
    projects/                   One record per project or gallery, with links and colors
  motion/                       (animatePortrait.js, animateDrawer.js, animateUnit.js)
  utils/                        (hexCoordinates.js, adjacentTiles.js)
  styles/                       (tokens.css, global.css)
  assets/
    game/                       Terrain, unit sprites and ability effects
    projects/                   Project logos and screenshots
    design/                     Interface and event-identity work
    art/                        Original artwork selected for the gallery
```

Keep each component, action, animation and project record in its own file. Place component-specific CSS beside the component. The React board supports keyboard and pointer movement. GSAP animates drawers and unit steps. Anime.js animates the portrait. Reduced motion skips these transitions.

## Assignment handoff

The December 11, 2026 submission requires a text file on LEA containing the published portfolio URL. The final content needs professional background and skills, clear links to at least three public project repositories with descriptive READMEs, and relevant work or community material. The Figma concepts use the profile, project drawers and JAC Hacks design work for those sections. Deployment and the LEA submission belong to the finished-site stage.
