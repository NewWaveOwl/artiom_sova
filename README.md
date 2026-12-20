# Artiom Sova · Playable portfolio

[**Play the portfolio**](https://newwaveowl.github.io/artiom_sova/) · [View the Figma designs](https://www.figma.com/design/WXOpEnnAJmpNLTRKAmWuk4/emailer?node-id=79-52696)

Explore my games, apps, design work and art across ten vaults on a map from [New Dawn](https://github.com/NewWaveOwl/New_Dawn_godot).

## Explore

1. Press **Space** or tap to enter. Select the robot in the fog to wake it up.
2. Choose **Move**, then select a flag. When you arrive, choose **Open vault**.
3. Drag to pan and pinch or scroll to zoom. **Atlas** reopens visited vaults.

Use **Vaults** to browse every project directly, or select the **owl** to read about me.

## Copyright

© 2026 Artiom Sova. [All rights reserved](LICENSE.txt). Reusing my original code, artwork or designs requires my prior written permission, even with credit. Third-party materials retain their own licenses.

## Run locally

Use Node.js 24.19+ and npm.

```sh
npm ci
npm run dev
```

Open `/artiom_sova/` on the local server. Run `node --test` for tests or `npm run build` followed by `npm run preview` to check the production build.

Built with Astro, React and GSAP. The map uses [PixiJS](https://newwaveowl.github.io/artiom_sova/?renderer=pixi) on mobile and the [classic renderer](https://newwaveowl.github.io/artiom_sova/?renderer=classic) on desktop.

## Credits

RND Transit map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Asset licenses include [Kenney](src/assets/game/Kenney-LICENSE.txt), [Lucide](src/assets/game/Lucide-LICENSE.txt), [Pixelarticons](src/assets/game/Pixelarticons-LICENSE.txt) and [LINE Seed](public/LINE-Seed-LICENSE.txt).
