# ScarzBots for Modern Agar Plus

Agar.io bots (a Chrome extension) by **Scarz** (<https://www.youtube.com/@Scarzbro>), adapted to today's
agar.io and the [Modern Agar Plus](https://github.com/melozito4/modern-agar-plus) userscript.

## Changes from the original

- The Delta loader is gone (`inject-delta.js`, its page bridge `content.js` and background `back.js`, and
  the permissions for deltav4.gitlab.io and pastebin.com): the extension only adds the bots to the
  official site.
- Where the bots go comes from Modern Agar Plus (`window.__maplusBots.mouse()`: where the played cell is
  heading, relative to the map's centre; each bot adds its own map's centre). Without the userscript, the
  game's own mouse packets are read off its socket, as before.
- Delta-specific code (its `window.app` camera lookups, a scan of every `window` property every 250 ms,
  the `delt.io` socket filter) removed.

## Install

1. Install Modern Agar Plus (see its README).
2. Chrome → `chrome://extensions` → *Developer mode* → *Load unpacked* → this folder.
3. Open <https://agar.io/>, join a game, start the bots from their panel.

## Limits

- In parties every connection's map is only shifted: the bots follow exactly. On public servers each
  connection's map is also mirrored and stretched, and the bots only know the shift: they may head the
  wrong way there.
- Bots are against agar.io's terms of service; use them at your own risk.

## Permission

Published with the author's permission, as given to the maintainer:

> Autorizo-te a utilizar o meu código, bem como a publicá-lo, modificá-lo, adaptá-lo e distribuí-lo
> livremente, da forma que entenderes. O código está disponibilizado publicamente no meu canal de
> YouTube, pelo que podes utilizá-lo nos teus projetos, incluindo alterações ao código original, sem
> necessidade de pedir autorização adicional para cada utilização.
>
> — Scarz

All credit for the bots goes to Scarz.
