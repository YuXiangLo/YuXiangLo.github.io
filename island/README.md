# Yu Xiang's Island

A personal website as a small 3D game.

```sh
npm install
npm run dev           # work on it, with live reload
npm run build         # type-check and build into dist/
npm run preview       # look at the built site
npm test              # movement, layout and content
npm run test:browser  # play the built site in Chrome (run the build first)
```

## Where to change things

| To change | Edit |
|---|---|
| Text, jobs, links, dates | `src/content.ts` (updates the cards and the resume page together) |
| Positions of buildings, trees, paths, toys | `src/world/layout.ts` (then run `npm test`) |
| How buildings look | `src/world/landmarks.ts` |
| Goose, robot, toys | `src/world/characters.ts` |
| Music | Put the WAV in `audio-src/`, run `scripts/music.sh <name> <dB>`, set the length in `src/audio.ts`. The current track has added layers: `scripts/music-fuller.py c` makes it again |
| Hoodie colours and jokes | `src/world/hoodies.ts` |
| Avatar colours | `src/world/avatar.ts`. The shape is `src/assets/avatar.bin`, a cut and reduced version of an AI-generated model (Tripo). The original is `avatar-src/source.glb` |
| What the robot says, and when | `src/world/robot.ts` |
| Colours and layout of the interface | `src/ui/style.css` |

Add `?go=arcade` (or any stop id) to the address to start at that stop.

## Publishing

`dist/` is a plain folder of files and works at the root of a site or in a folder.
The live site is served from the `gh-pages` branch.

```sh
npm run deploy   # test, build and replace the live homepage
```

Pushing `main` saves the source but does not change the site. Do not run `npm run deploy` in `../github.io/`: it puts the old site back.

`public/webgl/` is a copy of the Bubblo build. Fonts: Fredoka and Lilita One, both under the SIL Open Font License.
