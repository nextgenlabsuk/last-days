# The Last Days

An autonomous zombie apocalypse world simulator. You watch; the people living there are the story.

**Status: phase 3 of 6, the outbreak.** A small British town on both banks of a river: 44 homes, two shops, two pubs, a cafe, a fish bar, surgery, police station, school, warehouse, garage and two greens, joined by a road bridge and a footbridge, with 163 residents who run their own lives.

## Run it

No build step. The page loads modules and art over HTTP, so opening `index.html` directly from disk will not work.

    npm start

Needs a browser with WebGL 2. It also works on any static host.

## Controls

| Action | Touch | Mouse and keyboard |
| --- | --- | --- |
| Move | Drag | Drag, arrow keys or WASD |
| Zoom | Pinch | Wheel, `+` and `-` |
| Look inside a house | Tap it (downstairs, upstairs, outside) | Click it |
| Follow someone | Tap them | Click them, `Esc` to stop |
| Pause | Pause button | Space |

**Residents** (top left) finds anyone by name, job or address, and lists recent happenings. **Life** on a person's card shows their needs, personality, relationships and memories. Skipping ahead, weather, cutaways and restarting are under More. **Back to day 1** resets the same people to the first Monday; **New people** generates a different population. The town saves itself in your browser.

Sound starts with your first tap or key press, because browsers do not allow it sooner. The speaker button mutes it and sound and music volumes are under More.

## What is real

Everything below comes from the simulation. No person has a script.

- **Decisions:** each resident scores the things they could do now by need, duty, time of day, personality, weather and ambition, then walks there and does it (utility AI, no AI service calls).
- **Needs:** hunger, thirst, tiredness, stress, loneliness, boredom, grubbiness, plus illness and injury.
- **Work and school:** 46 jobs in town with real shifts and workplaces. Others commute by car or bus. Small children are walked to school.
- **Homes:** food runs out, so someone has to shop. Someone cooks and the household eats it.
- **Relationships:** every pair of people who have met has a history. Talking, comforting and arguing change it. People become friends, fall out, get together and split up.
- **Memories:** important events stay, trivial ones fade. They start with a generated past that matches their family, job and friends.

**Not built yet:** long-term survival, starvation, settlements and trade (phase 4); the full event journal and statistics (phase 5). Births, ageing, money and crime are not simulated.

## The outbreak

One random adult resident is bitten within the first few days. Every later case comes from someone being bitten or scratched, except that if the town contains it early, another resident may be bitten later.

- **Infection:** a bad bite takes 2 to 6 hours, a limb bite 8 to 24, and a scratch may not infect. Age and illness shorten it. Some people hide the bite.
- **Fighting back:** depends on personality, weapon, health and who the attacker used to be. People freeze, run, fight, rescue others or shut the door on them.
- **The town:** 999 calls, police, news, panic buying, looting, boarding up, car escapes and crashes, an evacuation bus, power and water failure, and a temporary army checkpoint. These respond to what has happened so far.
- **The dead:** fast for the first couple of hours after turning, drawn to noise and to each other, and some get up again unless they are finished off with a gunshot.
- **Under-16s** are never attacked or infected. They hide, get taken in, or are evacuated by bus.

Outcomes vary from a contained scare to nobody left. `npm run check -- 7` prints one.

## Layout

    index.html         page and interface
    js/plans.js        town map, floor plans, buildings (data)
    js/world.js        turns the plans into tiles, sprites, lights and activity spots
    js/people.js       households, names, looks, traits, jobs, first memories
    js/sim.js          decisions, needs, conversations, relationships, saving
    js/nav.js          pathfinding and walking
    js/traffic.js      cars and the bus
    js/outbreak.js     infection, the dead, fighting back, and how the town reacts
    js/figures.js      the 3D people: skinned meshes, blended poses, faces, clothes, shadows
    js/music.js        the generated piano and strings score
    js/sound.js        positional sound: what you hear depends on where the camera is
    js/synth.js        generates every sound effect from scratch (no recordings)
    js/lighting.js     lamps, daylight indoors, sun shadows
    js/render.js       WebGL 2 sprite renderer
    js/main.js         loop, camera, input, interface
    art/               generated sprite atlases
    tools/bake/        Blender scripts that generate the art

`npm run check` simulates the town without a browser. Add a number of days: `npm run check -- 7`.

## Rebuilding the art

    pip install bpy OpenEXR opencv-python-headless pillow rectpack
    cd tools/bake
    git clone --depth 1 https://github.com/makehumancommunity/makehuman
    python flat.py && python build.py && python props.py props && python props.py green && python cars.py && python civic.py
    python people.py c0 c1 c2 c3 c4 c5 c6 c7 c8 c9 c10 c11 c12 c13 c14 c15 c16 c17 z0 z1 z2 z3 z4 z5 z6 z7
    python people3d.py
    python pack.py

`people3d.py` writes the skinned people (`art/people3d.json`). The older sprite versions of people that `people.py` and `pack.py` also make are no longer used.

Run `node used-sprites.mjs` before `pack.py` if the town uses new sprites.

## Credits

All buildings, furniture, vehicles, plants, clothing and textures are original and generated by the scripts here. Body meshes and the zombie walk capture come from [MakeHuman](https://github.com/makehumancommunity/makehuman) (assets released under CC0). Not affiliated with Project Zomboid; it contains none of that game's assets or code.
