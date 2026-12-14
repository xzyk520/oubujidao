# 尾声 · 心跳里的回忆

In StoryPlayer, the platformer opens after `6.8-merge.mp4` and plays over the existing ending music. Restore all 16 memories, then jump up the four spikes above the highest picture and walk right onto the title path. The spirit sits on 「岛」 before the camera zooms in and fades automatically to the closing chapter card.

For a standalone preview, run `npm run dev` and open `/minigames/epilogue.html` on the local server. The standalone version offers a replay after completion.

## Controls

- **A / D** or **← / →** to move.
- **↑** or **Space** to jump. Tap for a short hop or hold to reach a higher spike.
- Jump up the alternating ECG spikes. Landing on a picture’s tilted top edge starts its watercolor reveal, including when you drop onto it. The last restored picture acts as a checkpoint.
- On touchscreens, use the on-screen buttons.

## Media and replacements

Runtime assets live in `public/assets/epilogue/` and are already prepared from the files in `尾声/`.

- The ECG is a fixed line drawn by `makePulse` in `public/minigames/epilogue.js`. Its angled segments, including the small spikes, are one-way landing surfaces.
- **`character_sheet.png`** comes from `发光小精灵动作图.png`. The runtime atlas is a 4-column by 3-row grid of 192 px square frames. Frames are numbered 1–12, left to right and top to bottom. Run uses 1–4, jump uses 6, fall uses 7, and restoring a picture uses 11.
- **`character_idle.png`** is the supplied standing pose. The renderer crops to the character and blends the black backing out while retaining the glow. To replace it with artwork of a different size, update the source crop and foot position in `drawPlayer`.
- **`watercolor/01.mp4` through `watercolor/16.mp4`** use the clips in `Oubujidao_Watercolor_Memories/` in order, alternating left and right from the bottom up. Each numbered clip has a matching first-frame `.webp` and a final `-end.webp` that holds the painted result after playback. Replace all three files together when changing a memory.
