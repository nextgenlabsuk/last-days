# The Alder Road Outbreak

An autonomous zombie apocalypse world simulator. You watch; the people living there are the story.

**Status: phase 6 of 6, expansion: winter, the countryside, the long haul and a working farm.** A small British town on both banks of a river: 44 homes, two shops, two pubs, a cafe, a fish bar, surgery, police station, school, warehouse, garage and two greens, joined by a road bridge and a footbridge, with 163 residents who run their own lives.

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
| Next or previous person | People arrows | `N`, `Shift+N` |
| Next or previous zombie | Zombies arrows | `Z`, `Shift+Z` |
| Pause | Pause button | Space |
| Director camera | Film button, Director | `C` |
| Hide all buttons | Film button, Hide buttons | `H`, `Esc` to leave |

**Residents** (top left) finds anyone by name, job or address, and also has tabs for events, survivor groups and weapons. **Life** on a person's card shows their needs, personality, relationships and memories. Skipping ahead, weather, cutaways and restarting are under More. **Back to day 1** resets the same people to the first Monday; **New people** generates a different population. The town saves itself in your browser.

People inside a building with its roof on show as a cream outline, and the dead as a red one. **Indoors** under More turns the outlines off.

Sound starts with your first tap or key press, because browsers do not allow it sooner. The speaker button mutes it and sound and music volumes are under More.

## What is real

Everything below comes from the simulation. No person has a script.

- **Decisions:** each resident scores the things they could do now by need, duty, time of day, personality, weather and ambition, then walks there and does it (utility AI, no AI service calls).
- **Needs:** hunger, thirst, tiredness, stress, loneliness, boredom, grubbiness, plus illness and injury.
- **Work and school:** 46 jobs in town with real shifts and workplaces. Others commute by car or bus. Small children are walked to school.
- **Homes:** food runs out, so someone has to shop. Someone cooks and the household eats it.
- **Relationships:** every pair of people who have met has a history. Talking, comforting and arguing change it. People become friends, fall out, get together and split up.
- **Memories:** important events stay, trivial ones fade. They start with a generated past that matches their family, job and friends.

**Not built yet:** the rest of phase 6: survivors arriving from other towns. Births, ageing, money and crime are not simulated.

## The outbreak

Two or three random adult residents are bitten within the first few days. Every later case comes from someone being bitten or scratched, except that if the town contains it early, another resident may be bitten later. Once the town has fallen, infected strangers and herds also wander in from outside.

- **Infection:** a bad bite takes 2 to 6 hours, a limb bite 8 to 24, and a scratch may not infect. Age and illness shorten it. Some people hide the bite.
- **Fighting back:** depends on personality, weapon, health and who the attacker used to be. People freeze, run, fight, rescue others or shut the door on them.
- **Sight:** the dead see about 130 degrees in front of them, less at night and in rain, and notice what is close or noisy behind. Tap one to see its field of view.
- **Staying in:** once the news is serious, households keep the lights low and send one person out at a time, in daylight, when the street looks clear.
- **Barricades:** people nail boards over doors and windows with whatever wood they have, break up furniture and fetch planks. The dead look for the weakest way in and can climb through smashed windows.
- **Weapons:** stashes at the police station, garage, warehouse, shops, school and pub, plus gun cabinets and one hidden crate in random homes. Guns run out and their noise draws the dead. Weapons are dropped, picked up and shared.
- **The town:** 999 calls, police, news, panic buying, looting, boarding up, car escapes and crashes, an evacuation bus, power and water failure, and a temporary army checkpoint. These respond to what has happened so far.
- **The dead:** fast for the first couple of hours after turning, drawn to noise and to each other, and some get up again unless they are finished off with a gunshot.
- **Under-16s** are never attacked or infected. They hide, get taken in, or are evacuated by bus.

Outcomes vary from a contained scare to nobody left. `npm run check -- 7` prints one.

## Afterwards

Once the power, water and shops are gone, the people left have to keep themselves alive.

- **Hunger and thirst** can kill adults. People haul river water, fish, search empty homes and grow vegetables, which take about three days here.
- **Groups** form when people need each other. They vote for a leader, share supplies, take daily jobs and move somewhere stronger when a house is too small.
- **Trust** in a leader depends on temperament, food, water and deaths. People fall out, walk out, split off or vote the leader down.
- **Neighbours** trade what they have spare. A hungry group with a hard leader may raid instead, which can end in talk, theft or a fight.
- **Wounds** need medicine. A bitten arm can sometimes be taken off in time.
- **The dead** are buried in marked graves with the name of who lies there and who dug it.
- **Under-16s** are fed first and never starve.

How long people last varies a lot between towns: in 13 test runs on normal settings, between nobody and 21 were still alive after two weeks.

The **Events** box keeps the last 200 things that happened, newest at the top. Tap one to go there. It can be made bigger, hidden, or cut down to big news only.

Whoever you are following shows as a faint outline when something is in front of them.

## The farm

- **Wheat** grows in the two big fields south of Farm Lane: bare soil, shoots, tall, ripe, then cut stubble. It takes about a week, less with rain or watering. Hard frost kills young wheat and deep snow flattens ripe wheat.
- **Work** is done strip by strip: digging, sowing, watering, cutting with a scythe, then carrying the crop to the barn or home. Each has its own movement.
- **The tractor** ploughs the second field while the farmer is alive to drive it.
- **Survivors** near enough and hungry enough come for the wheat. If somebody lives at the farm they may get caught, and it sours things between the groups.

The code is in `js/farm.js`.

## The long haul

- **Food** goes off about a day after the power fails, sooner in warm weather. What is left in empty buildings spoils a little every day. People eat less when supplies are low.
- **The dead** keep coming. Strays and herds build up for about two weeks, and herds get bigger.
- **Buildings full of the dead:** strangers who hid together can all turn. They stand still in the dark until something disturbs them.
- **Ammunition and medicine** are scarcer. People who last get better at fighting.
- **The long haul** setting makes all of this easier or brutal.

The code is in `js/haul.js`.

## Life after

A group of three or more that lasts more than about a day starts to build, if it has food and somebody willing.

- **Walls:** timber is stripped from empty houses and carried home. The wall goes up a piece at a time, then the gate shuts. The dead have to break the gate, and people fight them from behind it.
- **Works:** rain barrels, a lookout tower, a sick bay and a radio mast. Each one does something: water, warning and better aim, healing, and contact.
- **Rules:** everyone votes on strangers, food and the bitten. The rules change what the group does. A new leader means a new vote.
- **Stealing:** some people take food at night. If they are caught, the others decide whether to put them out.
- **Radio:** settlements can reach each other, hear about herds early, and raise people in Harrowby and Kirkfield, who may then come.
- **A name:** a place that is walled, lived in and has works of its own gets a name.

The Groups list shows what each has built and its rules. Small terraced gardens only have room for one or two works. The code is in `js/hold.js`.

## Playing as someone

**Play as someone** on the start menu, **Play as** on a person's card, or **More > Play as**. Watching the town still works exactly as before.

- **Make a character:** name, body, age, skin, hair, clothes, one of six backgrounds and two strengths. On day 1 they take over a house where somebody lives alone; later they arrive as a newcomer. The last character you made is remembered for the next town.
- **Or be a resident:** anyone over 18 who is in town.
- You choose whether the first bites come on day 1, about day 3 or after a week. Until then there is a shop with a daily limit, sheds, cupboards, tools and timber, and paid work for some backgrounds.
- What you can do depends on where you stand: eat, drink, sleep, search, buy, steal (people notice), board up, hold a door, go up and down stairs, talk, warn people, share food and weapons, finish off a body, wait for the evacuation bus or drive out.
- You live by the town's rules: the same hunger, thirst, tiredness, cold, stamina, bites and infection as everybody else. There is no cure to find.
- If you die or get out, carry on as somebody else in the same town, make somebody new, or watch.

| | Xbox controller | Keyboard and mouse | Touch |
|---|---|---|---|
| Walk, run | Left stick, push right over to run | WASD or arrows left and right, Shift | Left thumb, push further to run. Or tap the ground, twice to run |
| Do the highlighted thing | A | E | Tap it |
| Choose another | D-pad up, down | Up, down arrows | Tap it |
| Hit, shove, break free | X | Space or click | Hit button, or tap one of the dead |
| Aim | Hold LT, point with the right stick | Hold right mouse, point with the mouse | Hold the red button and drag |
| Shoot | RT | Click while aiming, or F for the nearest | Let go. Or just tap for the nearest |
| Hide, bag | B, Y | C, I | Buttons |
| Switch weapon | LB, RB | Q | Tap the weapon |
| Build, stop building | View, B | B, C | Build, Done buttons |
| Choose a piece, turn it, place it | D-pad, X, A | Up, down arrows, R, E | Tap the piece, Turn, Place. Tap the ground to move it |
| Eat, medical pack | D-pad left, right | 1, 3 | Bag |
| Look, zoom | Right stick | Mouse wheel | Right thumb, pinch |

A controller also works in the menus and while watching: left stick moves the camera, right stick zooms, bumpers switch people, triggers switch zombies, A plays as whoever you are following. Embedded pages can be refused controller access by the browser; the GitHub Pages address is not embedded.

## Weapons and aiming

Whatever you carry is in your hands: 14 weapons and tools, each with its own shape (`js/arms3d.js`). Aim and you can walk one way while pointing another. The dotted line shows where the shot will go, and the two lines beside it how far it may stray: hold still and they close up. It turns red when something is in the way of it. Every shot uses a bullet and makes a noise, hit or miss. Bullets pass by living people.

## Animals

Sheep and hens at Mill Farm, rabbits in the fields, deer and a fox in each wood. They graze, keep to their herds, and run from people, loud noises, cars and the dead. Creep up and you get closer. Foxes come out at night and hunt rabbits and hens, and the dead kill whatever they catch.

You can hunt them, and butcher them with a knife, cleaver or axe for meat. Killing the farm's animals is stealing if you are seen. Hungry residents may walk out and kill a sheep too. Wild animals slowly come back; the farm's do not. The code is in `js/wildlife.js` and `js/beasts.js`.

## Building

Press **Build** while playing. Cut down trees with an axe for planks (4 to 8 a tree). Axes turn up in sheds and the shop, and the joiner starts with one. Chopping and hammering are loud.

| Piece | Planks | |
|---|---|---|
| Foundation | 4 | Two metres square. They snap together, up to 80 |
| Wall, doorway, window wall | 2 each | Fit on the edge of a foundation |
| Ceiling | 2 | Needs a wall or another ceiling next to it |
| Bed, crate | 2 each | Go on a foundation |
| Fence, gate, barricade | 2 each | Go anywhere outdoors. You can see and fight over a barricade |
| Campfire | 2 | Keeps you warm for eight hours, longer if you feed it |

A shelter with walls all round, a door and a ceiling over every foundation is warm, and hides you from the dead unless they see you through a window. The dead cannot open doors or gates, but they batter whatever is in the way and it does give out. Pieces can be mended or taken down. Everything is saved with the town.

You cannot build in occupied gardens, on the river, on a road that cars still use, or in a way that shuts other people in. Cars smash through what they hit. Shelters are one storey. Only the person you play builds; residents board up houses as before. The code is in `js/build.js`.

## Step in

The **Step in** button lets you set things off. You choose what and where; what people and the dead do about it is up to them.

- **Drop food, medicine or weapons:** a crate comes down by parachute. People who saw it may go for it, and may fight over it.
- **Flare:** people on their own may come to see who else does. The dead come too.
- **Car alarm:** tap a parked or abandoned car. Somebody may go out and stop it.
- **Radio message:** tap a public building. Each household decides whether to believe it.
- **School bell:** pulls the dead across town to the school, even from a door they are hammering on.

It works before the outbreak as well. Everything goes in the events and the diary. The code is in `js/hand.js`.

## Hard choices

Nothing here is scripted. Each person weighs it with their own character and what they feel for whoever it is about.

- **Somebody is bitten:** once the household knows, the adults there decide whether to look after them, shut them in a room or turn them out. The leader's voice counts for more. They may argue about it, and somebody who loves them may leave with them.
- **Shut in a room:** if they turn, somebody goes in ready for it.
- **Running:** people who flee while the dead have hold of someone they know are remembered for it.
- **Going back:** when family are in trouble, people may go back for them. A friend can talk them out of it. Some stay put and have to live with that.
- **Breaking point:** strain builds while things are bad. Some break down, some snap and shout (which carries), some panic and run outside, some take food and leave. A friend may sit with them.

Under-16s are never bitten and never reach breaking point. The code is in `js/choices.js`.

## Getting out

- **Roadblocks:** police close Harrowby Road and Kirkfield Road at the edge of town. Drivers may be turned back, try to ram it, or leave the car and walk.
- **Jams:** an abandoned car stays where it stopped. The next one stops behind it, and so does a bus. Horns draw the dead.
- **Evacuation buses** can crash, meet the dead on the road, get stuck behind abandoned cars, or have somebody on board who is hiding a bite. Everyone gets off where it stopped, and that road has no more buses.
- **Cut off in the city:** some commuters never get back. Others walk home days later to find their family. A few are bitten on the way.
- **Left behind:** a frightened household may drive off without somebody. It is remembered.
- **Afterwards** the police give up and go, or are overrun. A weapon is left in the car.

Children can be frightened or separated, but are never hurt. The setting is Getting out: Easy, Risky or Nearly shut. Only roads east are closed; cars can still leave to the west. The code is in `js/exodus.js`.

## Close fighting

- **Grabs:** a lunge that lands is a hold, not an instant bite. There is a struggle, and the person gets loose, gets pulled free by somebody else, or gets bitten.
- **Knocked down:** people caught off guard, outnumbered or worn out can end up on the ground, which is harder to get out of.
- **Shoves and knockdowns:** breaking free pushes them back. Heavy blows can put them on the floor for a moment.
- **Stamina:** running, struggling and swinging use it up; rest brings it back. Tired people run slower, fight worse and fall back. It is on the Life card once the outbreak has started.
- **Doors:** when the dead hammer on an outside door, somebody brave enough inside may hold it shut. It lasts longer, until they tire or it breaks and throws them back.
- **Crawlers:** one whose legs are ruined keeps coming on its front. Slow, easy to miss, and it goes for the ankles.

Under-16s are still never grabbed or hurt. The code is in `js/fights.js`.

## Survivors from outside

Once the town has fallen, people start walking in from Harrowby and Kirkfield, alone, in pairs, as families or as friends, by day.

- **Each one is a full person** with a past, a character, relationships, a job they used to do, and whatever they could carry. Their card and Story say where they came from.
- **They decide what to do:** ask at a group's gate, or take over an empty house. Children stay with their family.
- **At the gate** the leader weighs food, space, weapons, skills, children and their own character, then lets them in or turns them away. Both sides remember it.
- **Some hide a bite.** A careful leader may find it. Otherwise it goes in with them.
- **The number is limited.** Each town has between 14 and 27 people left who could come.

They come on foot; there are no cars yet. The setting is Survivors from outside: None, Some or Many. The code is in `js/arrivals.js`.

## The countryside

The three roads carry on east out of town, about 90 metres each, between dry stone walls.

- **Harrowby Road, Farm Lane and Kirkfield Road** lead past fields, two woods, a footpath, the river bank and a lay-by. Harrowby and Kirkfield themselves are not built; the fingerposts point off the map.
- **Mill Farm** has food, firewood and a gun cabinet. In new towns a couple called Thackray live and work there. Groups can move in later.
- **People** walk out there in peacetime, drive out on it, crash on it, and leave town on foot along it.
- **Herds** and strays now mostly come down these roads, so they can be seen before they reach town.

## Winter

Winter comes a week after the start unless you change it in the settings. It can start now, in three weeks, or never. It lasts about two and a half weeks.

- **Weather** runs by itself from the town's own number and date: temperature, rain, fog, snow, blizzards and cold snaps. The Weather buttons override it; Natural hands it back.
- **Snow** builds up, melts, and keeps footprints and tyre marks until fresh snow fills them. The river freezes. Days are shorter.
- **Cold** only bites once the power is off. Adults can freeze to death. People cut firewood, light fires indoors, burn furniture when there is no wood, and look for warm clothes. Under-16s get cold but never freeze.
- **Food** gets harder: frost kills crops, nothing can be planted, and fishing is slower through the ice.
- **The dead** slow down below zero, to about a third of their speed in the worst of it.

The code is in `js/season.js` and `js/tracks.js`.

## Start menu and settings

The start menu offers Continue, New simulation and Settings, with a copy of the town running behind it. What you saved is not touched by that copy. Add `?play` to the address to skip the menu.

- **The dead:** how far they see (about 8 to 36 metres by day), hearing, speed, toughness, how long infection takes, and arrivals from outside town. These can be changed at any time.
- **The people:** nerve, kindness and how readily they form groups. These shift everyone, and each person keeps their own character. They can be changed at any time.
- **The town:** when the first bites happen, how many first cases, food, and guns. These are chosen when a simulation starts. Getting out and Survivors from outside can be changed at any time.

Presets: Normal, Slow burn, Nightmare, Dog eat dog, Quiet town (no outbreak). The choices are saved with the town. Every setting changes a number the simulation already uses, listed in `js/rules.js`.

## Stories and numbers

- **Story**, on a person's card, is everything that has happened to them, day by day, with the people involved linked. It can be copied as text.
- **Town** (top of the screen) has the population over time, causes of death and records, a town diary, and the people with the most in their stories so far.

Every line is something the simulation did. Nothing is added for effect. Towns saved before phase 5 only have their recent history.

## Filming

- **Director** picks shots by itself from whatever is going on, follows fights and big events, and shows ordinary life when it is quiet. It never causes anything. "Slow it down" drops to normal speed during action.
- **Move** plays a smooth camera move between two views you set, over 5 to 40 seconds.
- **Frame** crops to 16:9, 9:16 or 2.39:1. **Captions** name people and events in the picture.
- **Record** saves a video with sound, without the buttons, for up to 5 minutes. It is made on the device and nothing is uploaded. MP4 where the browser supports it, otherwise WebM.

### Clips that film themselves

**Film > Find clips for me** runs the town ahead and films good moments in 9:16 (1080 by 1920, or 720 by 1280 on slower devices), about 20 to 35 seconds each, up to 10 in one go.

- The simulation knows some things before they happen: when a bite will turn, whether a gate is about to give, whether a bus will make it. So filming starts just before, not after.
- It looks for hidden bites being found, people turning, bodies getting up, ambushes, sieges, gates breaking, bus crashes, arguments over a bite, people turned out, people going back for somebody, strangers at the gate, breakdowns, and people walking home. It never causes any of them. A take that comes to nothing is thrown away. It does not choose under-16s as the subject.
- Each clip has a title for the first few seconds, captions, the day and the number left alive, and a question at the end. Night scenes are brightened in the video only.
- **My clips** lists them to watch, save, share, or delete, with post text to copy. Up to 20 are kept in the browser's own storage. Nothing is uploaded or posted.
- When a town is finished it starts a new one. **Put my town back** returns to the town as it was before.
- The page has to stay open and in front. If the tab is hidden, that take is dropped.

## Layout

    index.html         page and interface
    js/plans.js        town map, floor plans, buildings (data)
    js/world.js        turns the plans into tiles, sprites, lights and activity spots
    js/people.js       households, names, looks, traits, jobs, first memories
    js/sim.js          decisions, needs, conversations, relationships, saving
    js/nav.js          pathfinding and walking
    js/traffic.js      cars and the bus
    js/arms.js         weapons, stashes, boarding up and breaking in
    js/outbreak.js     infection, the dead, fighting back, and how the town reacts
    js/farm.js         wheat, farm work, the farmers and the tractor
    js/groups.js       survivor groups, leaders, trade, raids, burials, farming
    js/arrivals.js     survivors walking in from Harrowby and Kirkfield
    js/hold.js         walls, works, rules, radio and named settlements
    js/hand.js         the things you can set off with Step in
    js/choices.js      bitten people, running, going back and breaking point
    js/exodus.js       roadblocks, jams, evacuation buses and people walking home
    js/fights.js       grabs, shoves, stamina, holding doors and crawlers
    js/haul.js         food running out, the dead building up, and buildings full of them
    js/season.js       weather, temperature, snow, short days and what the cold does to people
    js/tracks.js       footprints and tyre marks in the snow
    js/rules.js        every setting, its presets and the numbers behind them
    js/menu.js         start menu and settings screen
    js/chronicle.js    the permanent record: events, personal journals, hourly counts
    js/book.js         story, diary and numbers screens
    js/director.js     automatic camera and planned moves
    js/recorder.js     video recording, framing and captions
    js/arms3d.js       the shape of every weapon and tool
    js/wildlife.js     how the animals behave
    js/beasts.js       how the animals are drawn
    js/build.js        foundations, walls, fences, fires and felled trees
    js/hero.js         the person you play: movement, actions, bag, fighting, character creation
    js/control.js      controller, keyboard, mouse and touch input
    js/playui.js       the play screen, bag, character maker and end screen
    js/clips.js        finds moments and films them, and stores the finished clips
    js/figures.js      the 3D people: skinned meshes, blended poses, faces, clothes, shadows
    js/music.js        the generated piano and strings score
    js/theme.js        the start menu's track, which fades out when the game starts
    js/sound.js        positional sound: what you hear depends on where the camera is
    js/sounds.js       where each recorded sound starts in audio/real.mp3 (written by tools/bake/sfx.py)
    js/synth.js        makes the few sounds with no recording, and stands in if the recordings do not load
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
    python flat.py && python build.py && python props.py props && python props.py green && python cars.py && python civic.py && python camp.py && python country.py && python farm.py
    python people.py c0 c1 c2 c3 c4 c5 c6 c7 c8 c9 c10 c11 c12 c13 c14 c15 c16 c17 z0 z1 z2 z3 z4 z5 z6 z7
    # the MakeHuman system clothes, shoes and hair named in wardrobe.py go in tools/bake/mhc/ (npm package makehuman-data has them)
    python wardrobe.py && python people3d.py
    python pack.py

`people3d.py` writes the skinned people (`art/people3d.json`). The older sprite versions of people that `people.py` and `pack.py` also make are no longer used.

Run `node used-sprites.mjs` before `pack.py` if the town uses new sprites.

## Credits

Sound effects: recordings released under CC0 by [Kenney](https://kenney.nl), authors on [OpenGameArt](https://opengameart.org) and [Freesound](https://freesound.org) authors through FSD50K, trimmed, layered and re-pitched here. Every source file is listed in `audio/credits.txt`.

Start menu track: "Breath Behind The Door" (`audio/menu.mp3`), supplied by the repository owner.

Fonts: Barlow and Barlow Condensed (SIL Open Font License, `art/barlow-OFL.txt`). All buildings, furniture, vehicles, plants and their textures are original and generated by the scripts here. Body meshes, clothes, shoes, hairstyles and the zombie walk capture come from [MakeHuman](https://github.com/makehumancommunity/makehuman) (assets released under CC0), fitted, recoloured and re-textured here. Not affiliated with Project Zomboid; it contains none of that game's assets or code.
