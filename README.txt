GTAD VII
Unofficial fan prototype. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive.
All code, the city and the characters here are original; no assets from their games are used.

Double-click index.html to play (Chrome or Edge, hardware acceleration on).
Everything runs from this folder. No install and no internet needed.

MOUNT / FOLD ROOF GUN   V
DRIVE / WALK   W A S D or arrows      GET IN / OUT   E
AIM / SHOOT    mouse, left click       MINE           X or right click
HANDBRAKE      Space (roll on foot)    NITRO / SPRINT Shift
NEXT GUN       Q (or 1 to 5)          RELOAD         R
HORN           G in a car
SWITCH         Z changes between Zayn and Layla. Each has a place, car, guns, health and clothes. Not while the police are after you
TAXI           G on foot, or Phone > Taxi, or the button on the map: takes you to your waypoint
CLOTHES        Phone > Clothes: outfits, colours, prints, cap, hat, headphones, glasses, backpack. Saved for each of them
MAP M (mouse wheel or + - zooms, click sets a route)   CAMERA C   TIME OF DAY T   RAIN Y   ZOOM mouse wheel
WAYPOINT       open the map, click or tap a place. Tap it again, or Clear waypoint, to remove it. Drag to look around
PHONE          Tab (story, jobs, cars, home, switch, clothes, taxi, map, record, settings)
DEPTH OF FIELD L (off, soft, strong), also in Pause and Phone > Settings
PAUSE P   GRAPHICS O   SOUND N
Gamepads and touch screens work too. In a car, drag left or right with your left thumb to steer.
               Slide your right thumb up for gas or down to brake. Release to coast.
               Press down again when stopped to reverse. Use Slide for the handbrake.

STORY          follow the white dot on the map, or Phone > Story. Progress is saved.
               Tap or press Enter to skip a line of dialogue.
PLANE          parked at the airstrip, north-east on the map. E to get in.
               W throttle, S slow, A D turn, Space climb, Shift dive, click drops a bomb.
               E in the air opens your parachute. C switches the view.
               Phone: Power, Slow, stick to steer and climb, Drop, Out.
               The story belongs to Zayn: switch to him to start a chapter.
CITY           the city, or the endless city: City on the start screen.
TOLL           gates over the main highway (yellow dots on the map). Each pass takes a tenth of your money,
               $50 at least, down to nothing. Three passes you cannot pay bring the police. Police cars and
               ambulances pass free. The amounts are in src/life.js (TOLL).
USE THINGS     E next to a bench to rest and heal, a drinks machine, fruit stall or snack bar to buy food,
               a map board to open the map, a phone box to pay your stars away.
AMBULANCE      when someone dies in the street an ambulance comes, loads the body and drives off. Traffic pulls over for it.

HOME           yellow dot by the canal, or Phone > Home. Step on the green ring at the door to
               heal and save, press E there to sleep. Park any car in the garage and it is
               yours: up to six, repaired, and still there next time you play.
               Money, guns and garage are saved. Phone > Home brings a car to you or sells it.
SWIM           just walk or drive into the water. Shift swims faster. Climb out anywhere.
BOATS          light blue dots are docks. E gets in and out, W throttle, A D steer, Shift boost.
               Jet skis, speedboats, yachts, dhows and abras. Moored boats elsewhere work too.
POLICE         one to four stars are easy to shake off. Five stars is everything they have:
               armoured trucks, road blocks, the helicopter, and patrol boats on the water.

THEFT JOBS (purple and gold on the map, or Phone > Jobs)
  Car theft    walk to the marked car, press E, then press E, Space or Fire when the
               needle is in the green arc, three times. Two slips set off the alarm.
               Drive it to the chop shop. The less damage, the more it pays.
  Gold heist   leave your car, walk up to each glass case to smash and empty it.
               Get away, lose the police, then take the gold to the safehouse.
STUNTS         drift, pass close, jump and smash things. Chain them for more money.
               A hard crash loses the chain.

THE MAP
About 15.6 by 12.9 km, laid out from a real desert city: sea front, canal, creek, highways, metro and
airport. Districts and roads have made-up names. Away from the centre it is traced by hand, so streets
and most buildings are approximate. The city loads around you as you move.
To use the real OpenStreetMap map instead (for example downtown_raw.json from Overpass):
  pip install shapely
  cd tools
  python mkmap.py path\to\downtown_raw.json
Then add this credit wherever you publish: Map data (c) OpenStreetMap contributors.

Where to change things
  src/game.js     jobs, lives, police levels (HEAT; COP in sim.js sets how hard each star is), light and colour (LOOKS), camera height
  src/sim.js      car physics, crashes, weapons, police and traffic driving
  src/people.js   how people move, their size (PSC)
  src/smart.js    dirt, dust and sand on every surface, and textures that never repeat
  src/life.js     toll gates, seats, stalls, buses, indicators, birds, umbrellas
  src/map.js      the city map (made by tools/mkmap.py)
  src/dubai.js    builds the city: roads, bridges, towers, traffic lanes
  src/story.js    chapters, dialogue, characters
  src/tiles.js    loads the city in tiles, special buildings, metro, maps, view from the air
  src/airport.js  runways, stands, terminals, aircraft
  src/sea.js      swimming, boats (BKIND: speed, turning), docks (HARBOUR)
  src/home.js     home, garage, saving
  src/street.js   paving, ground marks and all street props. DEN sets how much there is
  src/plane.js    flying
  src/wits.js     what people say and how they react (TALK sets how often)
  src/green.js    trees, palms, shrubs and the mangroves (crown, mangroves, rasAlKhor)
  src/beams.js    headlights, tail lights and the police searchlight, with their shadows (night only)
  src/leads.js    Zayn and Layla, outfits (OUTFITS), colours (WC), switching
  src/service.js  ambulance and taxi
  src/ui.js       start screen
  src/audio.js    all sound. EK gives each car its engine
  src/photo.js    surface pictures
  src/bodies.js   body models and motion data
  src/models.js   car types, speed, grip and strength (CARS), plants, street furniture
  src/world.js    the endless city: SEED makes a different city, SHAPES are the building types, KINDS the districts
  src/textures.js surfaces and materials
  vendor/three.min.js   three.js 0.188 (MIT licence)

ANDROID
Copy GTAD-VII.apk to the phone, open it, and allow installs from that app when asked.
Needs Android 7 or newer. Plays offline, in landscape.
  Left side    drag horizontally to steer a car, or drag in any direction on foot
  Aim          hold to shoot the nearest enemy, drag to aim yourself
  Car          shows up near a car, boat or plane
  Weapon       tap to change it; in a car it raises or folds the roof gun
  Portrait     tap to switch character. Tap the small map to open the big one
If it is slow or you want sharper graphics: Pause, then Graphics.
android/ holds the app source and build script. Keep android/lowsun.keystore:
updates only install over the old app when signed with the same key.

CREDITS
Brick, plaster, concrete, stone, terrazzo, tile and wood surfaces: Poly Haven (CC0).
Recorded sounds: Kenney and OpenGameArt authors (CC0), from the game-sound-effects collection. Engines are generated.
Lettering: Archivo by Omnibus-Type (SIL Open Font License).
Streets, buildings, canal and parks of Downtown Dubai and Business Bay: map data (c) OpenStreetMap contributors,
available under the Open Database License (openstreetmap.org/copyright). The rest of the city is traced by hand.
Bodies, clothes and hair: MakeHuman (CC0), built with ara3d (MIT).
The motion data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.
