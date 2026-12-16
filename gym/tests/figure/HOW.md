# How to write a pose

Every exercise has one entry in `gym/data/poses.json`, under the exercise's id. The figure works out everything else: the limbs, the clothes, the shading, the framing and the timing. Most entries need a starting position and two short keys.

## The steps

1. Find the nearest exercise in `poses.json` and copy it. That is faster than starting from nothing.
2. Change what differs.
3. Run `node gym/tests/figure/check.mjs your-id`. It says what a body couldn't do, and lists the joint angles.
4. Look at it. Run `node gym/tests/server.mjs` and open `/gym/tests/figure/gallery.html?id=your-id`.
5. Run `node --test gym/tests/figure/figure.test.mjs` before you finish.

The checks find a broken body. They can't tell a good squat from a poor one, so step 4 matters.

## Measurements

Everything is in centimetres and degrees. `x` is forward, the way he faces (to the right from the side). `y` is up, with the floor at 0. `z` is the distance out from his middle, the same for both sides.

| Length | cm | Useful heights, standing | cm |
|---|---|---|---|
| Thigh | 43.5 | Hip | 94.5 |
| Shin | 43 | Shoulder | 143 |
| Upper arm | 32 | Hip above a bench or floor he is lying on | 11 to 12 |
| Forearm | 26 | Arm's reach, shoulder to fist | 64 |

**Directions of a limb**, as if he were standing: 0 hangs straight down, 90 points forward, 180 points up, and a minus number points behind him.

**Lean** is the direction of his back: 0 upright, 90 face down, -90 on his back, 180 upside down.

## The pose

| Word | What it does |
|---|---|
| `base` | Where he starts: `stand` (the usual), `hinge`, `squat`, `seat`, `bench`, `incline`, `decline`, `floor` (on his back), `prone`, `plank`, `forearms`, `hang`, `support`, `kneel`, `fours`, `sidelie` |
| `view` | `side` (the usual), `front`, `back` or `top`. Use the front when the arms or legs move out to the sides |
| `keys` | The positions. `t` 0 is the start and `t` 1 the finish. Each key carries on from the one before, so give only what changes |
| `kit` | What he uses, in a list. See below |
| `tempo` | `reps` (the usual), `hold` (one key, he breathes) or `cycle` (goes round, for walking and cycling) |
| `first` | `"lower"` when the first half is the lowering half, as in a squat or a push-up. It makes that half the slow one |
| `secs` | Seconds for a whole rep or a whole turn of a cycle |
| `palm` | `fist` (the usual), `flat` on the floor, `wall`, `open` or `turned`. Two in a list are right then left |
| `focus` | Which muscles in a part light up, such as `{"arms": ["triceps"]}`. The parts themselves come from the exercise |
| `only` | `"R"` or `"L"` when just one side works |
| `mirror` | `true` in a cycle: write the right side, and the left does the same half a turn later |
| `orbit` | Pedals: the centre `x, y`, then how wide and how tall the circle is |
| `floor` | `false` for no floor line, or its height if it isn't at 0 |
| `still` | The moment, 0 to 1, that shows the move best in a list. Only needed when the finish doesn't, as in a get-up |
| `inside` | `true` when the arms go between the legs |
| `depth` | Looks from a little above and to one side, such as `[-0.36, 0.3]`. Only for moves that can't be read from the side or the front |

Muscles for `focus`: chest, lats, traps, delts, biceps, triceps, forearms, abs, glutes, quads, hams, inner, calves.

## The keys

The right side is the near one from the side. Add `R` or `L` to give one limb alone: `handR`, `footL`, `armR`, `legL`, `standR`, `kneelL`, `flareR`, `heelL`.

**Legs, pick one way**

| Word | Use it when |
|---|---|
| `stand: [thigh, knee]` | His feet are on the floor. The hip is worked out from the feet up, so nothing can slip. Best for squats, hinges and planks |
| `feet: [x, y, z]` with `hip: [x, y]` | You know where both are. Keep the hip 86 or less from the ankle |
| `legs: [thigh, knee, out]` | His feet are in the air |
| `kneel: [x, thigh]` | A knee is on the floor at `x` |

**Arms, pick one way**

| Word | Use it when |
|---|---|
| `hands: [x, y, z]` | The hand stays somewhere: the floor, a bar, a handle |
| `hands: "goblet"` | It stays on his body: `goblet`, `chest`, `hips`, `head`, `belly`, `shoulders`, `lap`, `front`, `back` |
| `arms: [upper, elbow, out]` | The arm swings. Best for curls, raises and flyes, because the hand follows a true arc |

**Fine touches**: `lean`, `spine` (rounds his back), `twist`, `side`, `head` (plus looks up), `shrug`, `reach` (shoulders forward), `flare` (elbows out), `splay` (toes out), `heel` (heel up, toes down), `sole` (toes up), `ankle` (feet in the air: 90 square, more is pointed), `shoulders: [x, y]` (fixes his shoulders and works out the hip, for bridges), `straight: 1` (moves the hip so the arms just reach).

## The kit

Each one is `{"k": "name"}`, with a little more if it needs it. Most place themselves by his hands, hips or feet.

- **Held:** `dumbbells` (`grip`: `flat`, `neutral`, `fore`, `up`; `hand`: one side; `two`: both hands on one), `barbell`, `kettlebell` (`hang`: `down` or `rest`), `plate`, `ball`, `band` (`from`), `rope`, `towel`, `stick`, `ab-wheel`
- **Under or beside him:** `bench`, `seat`, `box`, `mat`, `chair`, `table`, `wall`, `sidewall`, `doorway`, `doorframe`, `post`, `anchor`, `handles`
- **Racks and bars:** `rack`, `smith`, `pullup-bar`, `dip-bars`, `rings`, `landmine`
- **Machines:** `cable` (`x`, `y` of the pulley; `grip`: `bar`, `rope`, `handle`, `ankle`), `lat-pulldown`, `seated-row`, `press`, `pec-deck`, `leg-press`, `leg-lever`, `hip-abductor`, `calf-machine`, `back-extension`, `assist`, `preacher`
- **Cardio:** `treadmill` (`slope`), `bike`, `elliptical`, `stairs`, `rower`, `ski-erg`

Things with a fixed place take `at`: `[from x, to x, height]` for a bench, box or table, `[from x, to x]` for a mat.

## Ten worked examples

The tests read these and run every one.

**1. Dumbbell curl.** The smallest entry there is. He stands, and only the elbow changes.

```json
{"kit": [{"k": "dumbbells"}], "focus": {"arms": ["biceps"]},
 "keys": [{"t": 0, "arms": [2, 8, 4]}, {"t": 1, "arms": [14, 132, 4]}]}
```

**2. Bodyweight squat.** `stand` bends the thigh and the knee, and the hips follow. He lowers first.

```json
{"first": "lower",
 "keys": [{"t": 0, "feet": [0, 0, 15], "splay": 20, "stand": [4, 7], "arms": [18, 14]},
          {"t": 1, "stand": [98, 120], "lean": 38, "head": 18, "arms": [84, 6]}]}
```

**3. Push-up.** `stand` again, tipped right over: -70 leans the legs back, and `lean` carries the same line through his back. The hands are fixed, so the elbows bend by themselves.

```json
{"base": "plank", "first": "lower", "focus": {"arms": ["triceps"]},
 "keys": [{"t": 0, "hands": [136, 0, 24], "stand": [-70, 0], "lean": 70, "heel": 70, "head": 8},
          {"t": 1, "stand": [-87, 0], "lean": 87, "heel": 86, "flare": 45}]}
```

**4. Lat pulldown.** On a machine, say where the hands go. The stack, the seat and the cable follow.

```json
{"base": "seat", "kit": [{"k": "lat-pulldown"}], "focus": {"arms": ["biceps"]},
 "keys": [{"t": 0, "hip": [0, 60], "feet": [40, 0, 12], "lean": -6, "hands": [14, 170, 34], "shrug": 3, "flare": 60},
          {"t": 1, "lean": -16, "hands": [12, 113], "shrug": 0, "flare": 50}]}
```

**5. One arm dumbbell row.** Each side does its own thing. `only` keeps the light on the working side.

```json
{"palm": ["fist", "flat"], "only": "R", "focus": {"arms": ["biceps"]},
 "kit": [{"k": "bench", "at": [-32, 84, 45]}, {"k": "dumbbells", "grip": "neutral", "hand": "R"}],
 "keys": [{"t": 0, "kneelL": [18, 12, 51], "footR": [5, 0, 18], "lean": 76, "handL": [62, 45, 16], "head": 8, "handR": [56, 43, 20], "flareR": 8},
          {"t": 1, "handR": [33, 86, 22]}]}
```

**6. Lateral raise.** The arms go out to the sides, so look from the front. The third number in `arms` is how far out.

```json
{"view": "front", "kit": [{"k": "dumbbells", "grip": "fore"}],
 "keys": [{"t": 0, "arms": [2, 10, 6]}, {"t": 1, "arms": [12, 14, 84]}]}
```

**7. Plank.** A hold has one key.

```json
{"base": "forearms", "tempo": "hold", "kit": [{"k": "mat", "at": [-14, 196]}],
 "keys": [{"t": 0, "stand": [-80, 0], "lean": 80, "heel": 80}]}
```

**8. Goblet squat.** The hands stay on a place on his body, so they travel with him. `inside` puts the elbows between the knees.

```json
{"first": "lower", "inside": true, "kit": [{"k": "dumbbells", "grip": "up", "hand": "R", "two": true}],
 "keys": [{"t": 0, "feet": [0, 0, 15], "splay": 20, "hands": "goblet", "stand": [4, 6], "lean": 3},
          {"t": 1, "stand": [102, 124], "lean": 32, "head": 18}]}
```

**9. Farmer's carry.** A cycle with `mirror`: only the right foot is written. It lands at `t` 0, slides back to 0.5 as he walks over it, then swings through. Leave out `t` 1, because it joins back to the start.

```json
{"mirror": true, "tempo": "cycle", "secs": 1.5, "kit": [{"k": "dumbbells", "grip": "neutral", "r": 8}],
 "keys": [{"t": 0, "hip": [0, 90.5], "arms": [0, 4, 7], "footR": [24, 0], "soleR": 10}, {"t": 0.12, "footR": [16, 0], "soleR": 0},
          {"t": 0.5, "footR": [-24, 0], "heelR": 22}, {"t": 0.64, "footR": [-22, 7], "heelR": 46}, {"t": 0.85, "footR": [14, 7], "heelR": 4, "soleR": 6}]}
```

**10. Open book.** He lies on his side, seen from above: a side view with `lean` -90, no floor line, and a mat with four numbers, which draws it flat underneath him.

```json
{"base": "floor", "palm": "open", "secs": 5, "floor": false, "kit": [{"k": "mat", "at": [-96, 68, -34, 62]}],
 "keys": [{"t": 0, "hip": [0, 12], "lean": -90, "legs": [178, 90, 0], "armL": [180, 4, 0], "armR": [180, 4, 0], "twist": 0},
          {"t": 0.5, "armR": [184, 6, 80], "twist": 24}, {"t": 1, "armR": [186, 8, 152], "twist": 50}]}
```

## When the check complains

| It says | Do this |
|---|---|
| A hand or foot can't reach | Move the hand in, or bring the hip closer. If it only happens half way, use `arms` instead of `hands` |
| A knee bends the wrong way | The hip is too low or too far forward for that foot. Raise it, or use `stand` |
| An ankle is past its limit | Raise `heel`, or for a foot in the air change `ankle` |
| Through the floor | Raise the hip. Lying down needs 11 or 12 |
| Isn't a word a key knows | A spelling slip, or a pose word put inside a key |
| Knees bent when they should be straight | The hip is too close to the ankle. It should be 86 away |
