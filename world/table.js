// The contract with the text layer: one row per step. cues(), settled(), tension() and docs/CUES.md all come from here.
// quiet: [x, y, w, h] as fractions of the frame, where words may stand at the end state.
// cues: [seconds after goto, name]. tension: [seconds, 0..1] keyframes for the drone.
window.WORLD_CHANGELOG = [
  'v9 (deck V6, THE LINE): no creature. One wire through one dead city. New step cases.7 (last beat of slide 2). All older step ids, cue names and pin names still exist; quiet zones and descriptions are updated.',
  'v8 (deck V5): the phone. cases.6 is now the reel that comes out of her phone; solution.5 is new (the phone gives the three answers); solution.2 is the phone as a wall; end.1 keeps one lamp lit; after the freeze the rain hangs still and the green is gone until impact.2.',
  'v7 (deck V4): names by their own chains, gates and breakers; gap.2 names inside the trench; the estimate crowd a little further off; impact.2 wipes in (it now opens a slide).',
  'v6 (graphics ruling): one cold key from the upper left, living eyes, teeth, one hand rig; new pictures for the deepfake, the trench, four holes, publish, seals, ten people, chains, gates, breakers, the crowd, rollout and the ending; steps play in any order.',
  'v5 (deck V3): any beat can follow any other (the last picture rains away); footer kept dark; Meera opens slide 2, half in shadow; gap.2 flat and to scale; words beside every gap, gate and lever.',
  'v1 (first publish): table, stub createWorld, script tags, rules. Pictures not built yet.',
  'v2 (pictures built): new quiet zones for ruko.1 (the word now sits lower, in a taller mouth), solution.2 (left column), cases.2 and cases.3 (lower), gap.1 (smaller: keep the number compact) and gap.3-6 (higher); strings.js no longer has verse.',
  'v3: createWorld no longer warms itself up (engine.js already does). The first load compiles for about 9 s on this GPU, behind your "preparing". impact.1 month points moved. Darkening behind words now falls off softly over about 8% of the height beyond each rect.',
  'v4 (checked with your words in place): the estimate crowds, the five switches, the stones, the chains, the red posts and the gap.2 line moved clear of the text. holderN now stands above its chain (below it for 3 and 6), project("sliver") is beside the line, no stray dashes at the end of cases.4. Preparation fell to 4 to 5 s here.',
];
window.WORLD_WAKE = 0.75;                                                                     // impact.2: the seconds of stillness before everything comes back
window.WORLD_TABLE = (() => {
  const STOPPED = /^(ruko\.2|solution|resources|stakeholders|regulation|policy)/;   // where the world stands still, after रुको
  const LEFT = [0.04, 0.22, 0.40, 0.56], LOW = [0.10, 0.60, 0.80, 0.36], TOP = [0.10, 0.04, 0.80, 0.24];
  const row = (id, settle, quiet, cues, tension, names, words) => ({ id, settle, quiet, cues, tension, names: names || [], words, stopped: STOPPED.test(id) });
  return [
    row('title.1', 6, LEFT, [[0.2, 'drops'], [1.4, 'flood'], [2.8, 'bend'], [3.4, 'face'], [4.4, 'title']], [[0, 0.05], [2, 0.2], [4, 0.45], [6, 0.35]], ['eyes'],
      'The wire lights and runs away from us; tower by tower the city comes out of the haze. Title and team left. The wire and its vanishing point stand right of centre.'),
    row('cases.1', 7, LOW, [[0.3, 'mouth'], [2.3, 'fall'], [3.2, 'throat'], [3.4, 'line'], [4.8, 'takeover']], [[0, 0.4], [2.4, 0.75], [6, 0.65]], [],
      'One screen in the middle of the frame writes the reported line, then the next, then every row behind it to the horizon. Words low.'),
    row('cases.2', 6, [0.10, 0.60, 0.80, 0.36], [[0.2, 'build'], [1.7, 'stop1'], [2.2, 'stopAll'], [2.6, 'turn'], [3.0, 'art'], [4.1, 'taskDark'], [5.0, 'look']], [[0, 0.3], [2.2, 0.55], [5, 0.8], [6, 0.65]], ['task'],
      'Seventeen machines in two rows, one at the end. Label "task: chip software" at project("task") until "taskDark"; from "art" they show verse, music, small models, and a wedding with no people. Words in the lower part.'),
    row('cases.3', 6, [0.10, 0.76, 0.80, 0.20], [[0.3, 'line'], [1.2, 'split'], [1.8, 'open'], [3.0, 'pupil'], [3.6, 'alarm'], [4.4, 'alarmStop'], [4.8, 'close']], [[0, 0.3], [1.8, 0.75], [4.4, 0.85], [6, 0.55]], ['review'],
      'A wall of dark monitors, one lit. Machine line "automatic review: off" centred on project("review") from "line"; one red lamp at "alarm", out by itself at "alarmStop". Words low.'),
    row('cases.4', 9, LOW, [[0.2, 'cell'], [1.0, 'touch1'], [1.2, 'refused1'], [2.0, 'touch2'], [2.2, 'refused2'], [2.6, 'pause'], [3.4, 'understood'], [3.8, 'layer1'], [4.9, 'layer2'], [5.7, 'layer3'], [6.3, 'layer4'], [6.8, 'out'], [7.6, 'network']], [[0, 0.3], [2.6, 0.15], [3.6, 0.45], [6.8, 0.95], [9, 0.7]], ['wall1', 'wall2'],
      'A concrete box in an empty hall. Machine lines at project("wall1"/"wall2") on "refused1/2", gone by "pause". The seam opens on "layer1..4"; at "out" the light walks away along the wire, at "network" a far field of points. Words low.'),
    row('cases.5', 6, LOW, [[0.5, 'type'], [2.2, 'hold'], [2.8, 'threads'], [3.5, 'red1'], [4.0, 'red2'], [4.5, 'red3'], [5.0, 'red4'], [5.5, 'red5']], [[0, 0.05], [2.8, 0.2], [5.5, 0.85], [6, 0.75]], ['email', 'far'],
      'A park, one bench, one lamp. The email line stands above the bench at project("email") from "type". Five far points turn red on "red1..5". Words low.'),
    row('cases.6', 7, [0.04, 0.07, 0.52, 0.84], [[0.3, 'light'], [0.5, 'assemble'], [1.6, 'talk'], [3.4, 'reach'], [4.4, 'out'], [5.2, 'slip'], [6.2, 'slipEnd']], [[0, 0.1], [2.9, 0.3], [3.3, 0.05], [4.4, 0.8], [5.4, 1], [7, 0.6]], ['meera', 'phone'],
      'Slide 2 opens here. We close in on one window; from "out" every other window plays the same reel, in time. "Meera (hypothetical)" at project("meera"), under her sill.'),
    row('cases.7', 6, [0.04, 0.07, 0.52, 0.84], [[0.4, 'pull'], [2.6, 'send'], [4, 'arrive']], [[0, 0.5], [2.6, 0.6], [4, 0.75], [6, 0.6]], ['meera'],
      'Last beat of slide 2 (zone recap, words left). We rise and look back along the wire: the rooms we saw, small and lit; her window on its own branch. At "send" a pulse leaves her window; at "arrive" it is out of sight.'),
    row('gap.1', 6, [0.34, 0.42, 0.32, 0.17], [[0.2, 'tear'], [0.8, 'count'], [1.4, 'rupees'], [2.4, 'edge'], [3.0, 'fall'], [3.2, 'countEnd']], [[0, 0.45], [3, 0.9], [6, 0.7]], [],
      'Lights leave the windows and are drawn down the wire. The number counts from "count" to "countEnd", centred.'),
    row('gap.2', 4, LEFT, [[0.1, 'stop'], [0.3, 'bar'], [1.6, 'sliver']], [[0, 0.5], [1.6, 0.2], [4, 0.3]], ['long', 'short'],
      'One tower face on the right, 16 x 17 = 272 windows; they go out, one is lit at "sliver" (206 / 56,087 is 1 in 272). project("long") is the middle of the bracket at its left side, project("short") just right of the lit window. Words left.'),
    row('gap.3', 4, [0.10, 0.03, 0.80, 0.21], [[0.2, 'tear'], [1.0, 'finger'], [2.8, 'rest']], [[0, 0.35], [2.8, 0.6], [4, 0.45]], ['hole', 'hole1'], 'Four things missing from one road. 1: a dead signal lamp, lit for us at "finger". Words above, label under it.'),
    row('gap.4', 4, [0.10, 0.03, 0.80, 0.21], [[0.2, 'tear'], [1.0, 'finger'], [2.8, 'rest']], [[0, 0.4], [2.8, 0.65], [4, 0.5]], ['hole', 'hole1', 'hole2'], '2: empty shelves under a clock with no hands.'),
    row('gap.5', 4, [0.10, 0.03, 0.80, 0.21], [[0.2, 'tear'], [1.0, 'finger'], [2.8, 'rest']], [[0, 0.45], [2.8, 0.7], [4, 0.55]], ['hole', 'hole1', 'hole2', 'hole3'], '3: a fence that stops in the air.'),
    row('gap.6', 5, [0.10, 0.03, 0.80, 0.21], [[0.2, 'tear'], [1.0, 'finger'], [2.2, 'hand'], [3.8, 'rest']], [[0, 0.5], [2.2, 0.85], [5, 0.65]], ['hole', 'hole1', 'hole2', 'hole3', 'hole4'], '4: a help point whose lamp faces away; from "hand" we step back and all four stand in a row.'),
    row('ruko.1', 8, [0.37, 0.60, 0.26, 0.30], [[0.2, 'rise'], [1.2, 'come'], [2.0, 'mouth'], [3.2, 'freeze'], [4.1, 'drain'], [6.2, 'ruko'], [6.9, 'latin']], [[0, 0.55], [1.2, 0.8], [3.15, 1], [3.2, 0], [6, 0], [8, 0.1]], ['mouth'],
      'Faster to "freeze"; the city goes dark from "drain"; the switch is seen from 5.1 s and thrown at 5.66 s, which cuts the wire. From "ruko" the wire stands dead straight at y 452 of 1080, its ends at x 600 and 1320 of 1920: the top bar of the word goes in that gap. project("mouth") is the middle of the gap. The world lays no dark behind these words.'),
    row('ruko.2', 5, LEFT, [[0.2, 'orbit'], [0.8, 'sentence']], [[0, 0.1], [5, 0.2]], [], 'Left. The pulse and the windows run backwards from 0.35 to about 2.2 s, back to her window; then everything is still and only the camera moves.'),
    row('solution.1', 6, LEFT, [[0.4, 'check'], [1.0, 'beam'], [3.0, 'verified'], [3.7, 'notVerified'], [4.4, 'danger']], [[0, 0.3], [3, 0.55], [6, 0.4]], [], 'The amber beam runs down the line to a door with a blank name plate, ajar on a dark room. Words left.'),
    row('solution.5', 8, [0.04, 0.16, 0.44, 0.66], [[0.3, 'turn'], [1.2, 'verified'], [3.4, 'notVerified'], [5.4, 'danger'], [6.4, 'hold']], [[0, 0.15], [3.4, 0.25], [5.4, 0.6], [8, 0.3]], ['phone'],
      'The phone stands in the empty street and gives the answer itself: "ask" fills in, then Verified, Not verified, Danger on their cues; it rests on Danger. Words on the left only.'),
    row('solution.2', 5, [0.02, 0.05, 0.28, 0.84], [[0.2, 'money'], [2.6, 'gate'], [2.9, 'slam1'], [3.2, 'stopped']], [[0, 0.35], [2.8, 0.8], [3.4, 0.25], [5, 0.3]], ['money', 'gate'], '"2 Pause" in the narrow left column. The phone itself is the gate: it comes down slowly, lands at "slam1", lights with STOP at "stopped". project("money") is Meera, who halts at its foot.'),
    row('solution.3', 5, [0.10, 0.03, 0.80, 0.42], [[0.2, 'wall'], [1.0, 'row1'], [1.6, 'row2'], [2.2, 'row3'], [2.8, 'row4'], [3.4, 'row5']], [[0, 0.3], [5, 0.25]], [], 'A public wall, right; its rows light on "row1..5". Words left.'),
    row('solution.4', 6, [0.03, 0.14, 0.36, 0.72], [[0.8, 'seal1'], [1.1, 'rule1'], [2.4, 'seal2'], [2.7, 'rule2'], [4.0, 'seal3'], [4.3, 'rule3']], [[0, 0.65], [0.9, 0.75], [2.5, 0.55], [4.1, 0.35], [6, 0.15]], ['seal1', 'seal2', 'seal3'],
      'Three breakers on three rooms: the corridor, the control room, the box. Labels left of project("seal1..3").'),
    row('resources.1', 6, TOP, [[0.2, 'walk'], [4.0, 'line'], [4.6, 'lamps']], [[0, 0.3], [6, 0.35]], [], 'Ten people with lamps walk away down the dark street, low in the middle. Words left, costs right.'),
    row('stakeholders.1', 6, [0.30, 0.02, 0.40, 0.14], [[1.0, 'lock1'], [1.7, 'lock2'], [2.4, 'lock3'], [3.1, 'lock4'], [3.8, 'lock5'], [4.5, 'lock6']], [[0, 0.65], [4.6, 0.25], [6, 0.15]], ['holder1', 'holder2', 'holder3', 'holder4', 'holder5', 'holder6'],
      'Each holder name just above the outer end of its own cable, at project("holderN") on "lockN". 1-3 on the left edge, 4-6 on the right. Order: SEBI, NISM, exchanges and brokers, RBI and NPCI, I4C and police, CERT-In.'),
    row('regulation.1', 4, TOP, [[0.5, 'gate1'], [1.3, 'gate2']], [[0, 0.2], [4, 0.25]], ['reg1', 'reg2', 'foot1', 'foot2'], 'Binding: labels at project("reg1"/"reg2").'),
    row('regulation.2', 4, TOP, [[0.5, 'ghost'], [1.7, 'lit']], [[0, 0.25], [4, 0.3]], ['reg3', 'reg4', 'foot3', 'foot4'], 'Draft at "reg3", live at "reg4".'),
    row('regulation.3', 6.2, TOP, [[0.6, 'open'], [2.4, 'stir'], [4.4, 'wide']], [[0, 0.3], [2.4, 0.65], [5, 0.55], [6.2, 0.35]], ['reg1', 'reg2', 'reg3', 'reg4', 'reg5', 'foot1', 'foot2', 'foot3', 'foot4', 'foot5'], 'Missing: two posts, nothing between them, the wire runs through. Then every gate with its words.'),
    row('policy.1', 7, [0.03, 0.14, 0.34, 0.72], [[0.9, 'slam1'], [1.9, 'slam2'], [2.9, 'slam3'], [3.9, 'slam4'], [4.9, 'slam5']], [[0, 0.6], [5, 0.3], [7, 0.12]], ['lever1', 'lever2', 'lever3', 'lever4', 'lever5', 'base1', 'base2', 'base3', 'base4', 'base5'], 'One ask per slam: beneath its breaker. Each slam puts out a district and lights one row of windows.'),
    row('estimate.1', 7.5, [0.08, 0.03, 0.84, 0.36], [[1.0, 'g1'], [3.4, 'g2'], [5.4, 'g3']], [[0, 0.2], [3, 0.4], [7, 0.55]], ['g20', 'g40', 'g70'],
      'A hundred windows; 11, 22, 39 light up from the ground. Labels at project("g20"/"g40"/"g70"), right of the tower.'),
    row('estimate.2', 5, [0.08, 0.03, 0.84, 0.38], [[0.3, 'hold']], [[0, 0.45], [5, 0.25]], ['g20', 'g40', 'g70'], 'The same tower, 39 lit.'),
    row('impact.1', 5, TOP, [[0.8, 'adv1'], [2.2, 'adv2'], [3.6, 'adv3']], [[0, 0.3], [5, 0.2]], ['m1', 'm2', 'm3'], 'Ten people advance and the windows behind them turn amber in three stages, "adv1..3". Words left.'),
    row('impact.2', 5, LOW, [[0.2, 'hold'], [1.4, 'press1'], [3.0, 'press2']], [[0, 0.2], [1.5, 0.45], [3, 0.55], [5, 0.4]], [], 'Slide 10: words left. Stillness until 0.75 s (window.WORLD_WAKE), then the power is back; the pulse meets the breaker, and from "press1" thin branches look for ways round it.'),
    row('end.1', 8, [0.08, 0.36, 0.84, 0.56], [[0.35, 'eyes'], [3.8, 'black'], [4.0, 'words'], [5.6, 'lamp']], [[0, 0.3], [3.5, 0.15], [6, 0.05]], ['lamp'], 'The first shot again. From "black" it dims a little; words under it at "words". At "lamp" one window is warm, at project("lamp"), top right.'),
  ];
})();
