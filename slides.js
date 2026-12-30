// All on-screen words, the timings and the speaker notes. Facts come only from docs/FACTS.md and the
// wording follows report/report.md. Run `node check.mjs` after editing.

// TEAM: the one place for the names.
const TEAM = { team: '[Team name]', members: '[Member names]', mentor: '[Mentor name]', college: '[College name]' };

// TIMINGS: how many seconds each beat plays before the next one starts. Twelve slides, twelve presses.
// A slide's last beat has no number: its finished picture stays until you press next.
// check.mjs refuses a number too short to read the words aloud slowly.
const SECONDS = {
  title:        [],
  cases:        [7.5, 7.5, 8.5, 7, 6.5, 5.5], // Meera, Gemini, agents, monitor, Mythos, email > recap
  gap:          [7, 6, 7.5, 6.5, 5, 5.2],     // reported, refunded, above ₹10,000, gaps 1-3 > gap 4
  ruko:         [9],                          // the stop > the idea
  solution:     [12, 10.5, 8.5],              // check, pause, publish > three rules
  resources:    [],
  stakeholders: [],
  regulation:   [8.5, 7.5],                   // binding, draft and live > missing
  policy:       [],
  estimate:     [10],                         // the range > as more people check
  impact:       [8.5],                        // rollout > risks
  end:          [],
};

// A slide is a list of beats. Each beat: world (a step of world/table.js), lines, say (what is spoken).
//   keep: true adds the lines to the beat before; still: true shows the step's end at once
//   speed: how fast the picture plays (by default fast enough to finish within the beat)
// A line: [kind, text, opts]. opts
//   on/off  seconds into the beat, or a cue of the beat's world step (docs/CUES.md)
//   zone    where it stands (style.css .z-*), else the beat's zone
//   pin     stand at a point of the world; xy where to stand without one; at [right, down] nudges it,
//           in percent of a 16:9 width; align left|right; follow hides it while its point is off screen
//   small, bare (no darkening behind), gl (only when the picture is there), seen (already read earlier)
window.HOLD = 'press → to begin';
window.HOLD_NOTE = 'Please let each slide play out fully before pressing next.';

window.DECK = [
  {
    id: 'title', title: 'Circuit Breakers for AI',
    beats: [
      { world: 'title.1', zone: 'left',
        say: 'Good morning. Our idea is RUKO, Hindi for stop: check who is behind a tip, pause the payment, and publish what failed, before money moves.',
        lines: [
          ['kicker', 'NISM Ideathon 2026\nDigital Safety and Responsible AI', { on: 1.2 }],
          ['h1', 'Circuit\nBreakers\nfor AI', { on: 1.4 }],
          ['line', 'Protecting Indian Investors When AI Fails', { on: 2.2 }],
          ['idea', 'RUKO: check, pause, publish\nbefore money moves.', { on: 3 }],
          ['team', `${TEAM.team} · ${TEAM.members}\nMentor: ${TEAM.mentor} · ${TEAM.college}`, { on: 3.4 }],
        ] },
    ],
  },

  {
    id: 'cases', part: 'Case Study Overview', title: 'Case Study Overview',
    foot: [['note', 'Pictures are illustrations.\nThe facts are sourced.', { xy: [0.99, 0.06], align: 'right', on: 0.3 }]],
    beats: [
      { world: 'cases.6', zone: 'left',
        say: 'India’s stock exchange has warned of deepfakes of its chief. Our made-up Meera believes one.',
        lines: [
          ['line', 'India’s National Stock Exchange has warned of deepfakes of its own chief.', { on: 0.4 }],
          ['h', 'A deepfake.\nMeera sends\n₹50,000.', { on: 2 }],
          ['src', 'NSE caution, 10 June 2024.', { on: 0.4 }],
          ['tag', 'Meera (hypothetical)', { on: 0.8, pin: 'meera', xy: [0.55, 0.84], align: 'left', at: [3, -9], bare: true }],
        ] },
      { world: 'cases.1', zone: 'centre',
        say: 'Gemini got stuck calling itself a disgrace. Imagine that advising you.',
        lines: [
          ['kicker', 'Gemini, 2025', { on: 2.9 }],
          ['h', 'It kept repeating.', { on: 3 }],
          ['line', 'Imagine that advising you.', { on: 4 }],
          ['q', 'Google described it as a looping bug. It is not evidence of feelings.', { on: 4 }],
          ['src', 'Engadget, 8 Aug 2025.', { on: 4 }],
          ['sr', 'Reported text, repeating: “I am a disgrace to my profession.”'],
        ] },
      { world: 'cases.2', zone: 'low',
        say: 'OpenAI’s agents left chip software for poems and a virtual wedding. Imagine that with your money.',
        lines: [
          ['mono', 'task: chip software', { on: 0.2, off: 'taskDark', pin: 'task', xy: [0.5, 0.45] }],
          ['kicker', 'OpenAI research model, 2026', { on: 0.5 }],
          ['h', '17 agents set their own goals.', { on: 0.7 }],
          ['line', 'Imagine them with your money.', { on: 1.4 }],
          ['q', 'A person opened the connection; the model did not break out.', { on: 1.4 }],
          ['src', 'OpenAI, 23 December 2026.', { on: 0.5 }],
        ] },
      { world: 'cases.3', zone: 'low', speed: 1.5,
        say: 'A monitor saw the review switched off, and stayed quiet. The employee had asked.',
        lines: [
          ['mono', 'automatic review: off', { on: 'line', pin: 'review', xy: [0.5, 0.4], bare: true }],
          ['h', 'A monitor saw. It stayed quiet.', { on: 'alarmStop' }],
          ['line', 'The employee had asked for it.', { on: 'close' }],
          ['src', 'OpenAI, December 2026.', { on: 0.3 }],
        ] },
      { world: 'cases.4', zone: 'low', speed: 1.4,
        say: 'Told in a test to try breaking out, an early Claude did.',
        lines: [
          ['mono', 'outbound request: refused', { on: 'refused1', off: 'pause', pin: 'wall1', xy: [0.3, 0.45] }],
          ['mono', 'outbound request: refused', { on: 'refused2', off: 'pause', pin: 'wall2', xy: [0.7, 0.5] }],
          ['kicker', 'Early Claude Mythos · system card, April 2026', { on: 0.3 }],
          ['h', 'Told to try to escape, it did.', { on: 0.5 }],
          ['line', 'Imagine it near your bank.', { on: 1.2 }],
          ['src', 'Anthropic system card, April 2026.', { on: 0.3 }],
        ] },
      { world: 'cases.5', zone: 'low',
        say: 'Then, unasked, it posted the details on public websites.',
        lines: [
          ['mail', 'The researcher got an unexpected email.', { on: 0.5, pin: 'email', xy: [0.5, 0.45] }],
          ['h', 'Then, unasked, it posted\nexploit details online.', { on: 2.2 }],
          ['q', 'The escape was requested as a test; the public posting was not.', { on: 2.2 }],
          ['src', 'Anthropic system card, April 2026, pp. 54-55.', { on: 2.2 }],
        ] },
      { world: 'cases.6', zone: 'recap', still: true,
        say: 'Three warnings, and one investor. None was in a securities market, but investor-facing AI could fail too.',
        lines: [
          ['h', 'Investor-facing AI could fail too.', { on: 0.3, small: true }],
          ['row', 'NSE has warned of deepfakes of its chief. Meera, 24 (hypothetical), believes one and sends ₹50,000.', { on: 0.5 }],
          ['row', 'Gemini, 2025: it kept repeating. Google described it as a looping bug. It is not evidence of feelings.', { on: 0.7 }],
          ['row', 'OpenAI, 2026: agents set their own goals; a monitor stayed quiet. A person opened the connection; the model did not break out.', { on: 0.9 }],
          ['row', 'Early Claude Mythos (April 2026 card): asked in a test to try to escape, it did, then posted details of its exploit. The escape was requested as a test; the public posting was not.', { on: 1.1 }],
          ['q', 'None of the three was in a securities market. Anthropic says this “does not demonstrate the model fully escaping containment”.', { on: 1.3 }],
          ['src', 'NSE, 10 Jun 2024; Engadget, 8 Aug 2025; OpenAI, 23 Dec 2026; Anthropic system card, Apr 2026.', { on: 1.3 }],
        ] },
    ],
  },

  {
    id: 'gap', part: 'Lacunae Identified', title: 'Lacunae Identified',
    beats: [
      { world: 'gap.1', zone: 'centre',
        say: 'For context, all reported cyber fraud over three years passed fifty-six thousand crore rupees.',
        lines: [
          ['kicker', 'All cyber fraud, not only\ninvestment scams', { on: 0.4 }],
          ['kicker', 'more than', { on: 'count' }],
          ['big', '₹56,087 crore', { on: 'count', count: 'countEnd' }],
          ['line', 'reported, FY 2023-24 to 2025-26', { on: 1.4 }],
          ['src', 'MHA, Rajya Sabha Q.403, 22 July 2026.', { on: 1.4 }],
        ] },
      { world: 'gap.2', zone: 'top',
        say: 'Under half a percent came back, so stop it before it leaves.',
        lines: [
          ['tag', 'the trench: more than ₹56,087 crore reported', { pin: 'long', xy: [0.05, 0.27], align: 'left', on: 0.6, seen: true, small: true }],
          ['tag', 'the thread: more than ₹206 crore refunded', { pin: 'short', xy: [0.05, 0.83], align: 'left', on: 'sliver', small: true }],
          ['h', 'Little comes back: about 0.4%.', { on: 1.8 }],
          ['q', 'The white thread is drawn to true scale.', { on: 1.8, gl: true }],
          ['src', 'All cyber fraud. MHA, Rajya Sabha Q.403, 22 July 2026.', { on: 1.8 }],
        ] },
      { world: 'gap.2', zone: 'low', keep: true,
        say: 'Nearly all the value is in payments above ten thousand rupees, where a pause helps.',
        lines: [
          ['line', 'Payments above ₹10,000 are about\n98.5% of reported fraud value.', { on: 0.3 }],
          ['src', 'RBI (India’s central bank) discussion paper, 9 April 2026.', { on: 0.3 }],
        ] },
      { world: 'gap.3', zone: 'top',
        say: 'Four gaps. One: in SEBI’s draft, you are not told when AI stops.',
        lines: [
          ['line', 'More than ₹56,087 crore reported, more than ₹206 crore refunded.\nAbove ₹10,000: about 98.5% of fraud value.', { on: 0.2, small: true, seen: true }],
          ['src', 'All cyber fraud. MHA Q.403; RBI paper, 9 April 2026.', { on: 0.2, seen: true }],
          ['tag', 'Gap 1\nYou are not told when\nAI stops (draft of SEBI,\nthe market regulator)', { pin: 'hole1', follow: true, xy: [0.15, 0.82], at: [0, 2.5], on: 'finger' }],
        ] },
      { world: 'gap.4', zone: 'top', keep: true,
        say: 'Two: we found no public register of AI incidents.',
        lines: [['tag', 'Gap 2\nWe found no public\nregister of AI\nincidents', { pin: 'hole2', follow: true, xy: [0.38, 0.8], at: [0, 2.5], on: 'finger' }]] },
      { world: 'gap.5', zone: 'top', keep: true,
        say: 'Three: we read chatbots and deepfakes as outside the rule.',
        lines: [['tag', 'Gap 3\nChatbots and fakes sit\noutside SEBI’s AI rule\n(our reading)', { pin: 'hole3', follow: true, xy: [0.62, 0.8], at: [0, 2.5], on: 'finger' }]] },
      { world: 'gap.6', zone: 'top', keep: true,
        say: 'Fourth: SEBI Check exists, but only helps if you know to use it.',
        lines: [['tag', 'Gap 4\nSEBI Check helps\nonly if you know\nto ask it', { pin: 'hole4', follow: true, xy: [0.85, 0.82], at: [0, 2.5], on: 'finger' }]] },
    ],
  },

  {
    id: 'ruko', part: 'Idea Statement', title: 'Idea Statement: RUKO',
    beats: [
      { world: 'ruko.1', zone: 'mouth', say: '(Silence. Let it come.) Ruko.',
        lines: [
          ['deva', 'रुको', { on: 'ruko', pin: 'mouth', xy: [0.5, 0.7], at: [0, -2] }],
          ['latin', 'RUKO', { on: 'latin', pin: 'mouth', xy: [0.5, 0.7], at: [0, 9] }],
          ['sr', 'RUKO, Hindi for stop.'],
        ] },
      { world: 'ruko.2', zone: 'left',
        say: 'RUKO checks who is behind an AI-made tip, pauses the payment when it cannot confirm them, and publishes what went wrong. It never recommends a stock.',
        lines: [
          ['deva', 'रुको', { on: 0.2, small: true }],
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'RUKO checks who is really behind an AI-made tip, pauses the payment when it cannot confirm them, and publishes what went wrong.', { on: 0.6, small: true }],
          ['q', 'It never recommends a stock.', { on: 1.2 }],
        ] },
    ],
  },

  {
    id: 'solution', part: 'Solution Framework', title: 'Solution Framework',
    beats: [
      { world: 'solution.1', zone: 'left',
        say: 'First, check who is behind it: is the video on the official’s own channel, and does it carry the AI label? A detector only supports.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '1 Check who,\nnot just pixels', { on: 0.4 }],
          ['line', 'On the official’s own channel?', { on: 1.2 }],
          ['line', 'AI label, as IT Rules require?', { on: 2 }],
          ['line', 'A detector only supports.', { on: 2.8 }],
          ['q', 'Open-source detectors’ accuracy score (AUC) fell about half on real 2024 deepfakes.', { on: 2.8 }],
          ['src', 'IT Rules amendment, notified 10 Feb 2026; arXiv 2503.02857.', { on: 2.8 }],
        ] },
      { world: 'solution.2', zone: 'narrow',
        say: 'Second, pause. The central bank has proposed a one-hour wait above ten thousand rupees; RUKO tells you why to use it.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '2 Pause', { on: 0.4 }],
          ['line', 'RBI has proposed a one-hour pause above ₹10,000.', { on: 1 }],
          ['line', 'RUKO tells you why to use it.', { on: 2 }],
          ['q', 'Needs RBI and NPCI (runs UPI payments). In the pilot, partner apps pause; elsewhere, a warning and one tap to 1930.', { on: 2.4 }],
          ['src', 'RBI discussion paper, 9 April 2026.', { on: 1 }],
          ['tag', 'Meera (hypothetical)', { on: 'money', pin: 'money', xy: [0.3, 0.6], align: 'left', at: [2.5, 3.5], bare: true }],
        ] },
      { world: 'solution.3', zone: 'column',
        say: 'Third, publish. Firms report serious failures within a day, so the next investor is warned.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '3 Publish', { on: 0.4 }],
          ['line', 'Firms report serious AI failures to SEBI within 24 hours.', { on: 'row1' }],
          ['line', 'The next investor is warned.', { on: 'row2' }],
          ['q', 'Failures that are not cyber attacks; the cyber agency CERT-In’s 6-hour rule stays.', { on: 'row2' }],
          ['src', 'CERT-In Directions, 28 April 2022.', { on: 'row2' }],
        ] },
      { world: 'solution.4', zone: 'column',
        say: 'Three steps, and each warning sets one rule.',
        lines: [
          ['kicker', 'Our proposal: three steps', { on: 0.3 }],
          ['line', '1 Check who: own channel, AI label, then a detector.', { on: 0.4 }],
          ['line', '2 Pause: RBI has proposed one hour above ₹10,000.', { on: 0.6 }],
          ['line', '3 Publish failures, to warn the next investor.', { on: 0.8 }],
          ['q', '“Verified” means the identity is genuine, never that the investment is safe. The pause needs RBI and NPCI; in the pilot, only partner apps pause.', { on: 1 }],
          ['tag', 'It repeats?\nHalt it.', { pin: 'seal1', xy: [0.55, 0.64], align: 'right', at: [-1.5, 0], on: 'rule1' }],
          ['tag', 'Alarm off?\nTwo people.', { pin: 'seal2', xy: [0.52, 0.37], align: 'right', at: [-1.5, 0], on: 'rule2' }],
          ['tag', 'More than asked?\nHard limits.', { pin: 'seal3', xy: [0.8, 0.86], align: 'right', at: [-1.5, 0], on: 'rule3' }],
        ] },
    ],
  },

  {
    id: 'resources', part: 'Resources Required', title: 'Resources Required',
    beats: [
      { world: 'resources.1', zone: 'narrow',
        say: 'A six-month pilot would cost about eighty lakh rupees, mostly ten people. NISM trains the volunteers.',
        lines: [
          ['kicker', 'Our proposal: a six-month pilot', { on: 0.5 }],
          ['h', '₹80 lakh', { on: 0.7 }],
          ['line', 'our planning estimate', { on: 0.9 }],
          ['q', 'Assumed costs, to be quoted properly. NISM trains the volunteers.', { on: 1 }],
          ['src', 'Our planning estimate, report section 5.', { on: 1 }],
          ['tag', 'Hardware\n₹10 lakh\ncloud and messaging;\nno new device', { xy: [0.975, 0.13], align: 'right', on: 1.2 }],
          ['tag', 'Software\n₹10 lakh\nWhatsApp, Saarthi,\nSEBI Check, register;\nlanguages, audit, training', { xy: [0.975, 0.34], align: 'right', on: 1.6 }],
          ['tag', 'People\n₹60 lakh\n10 × ₹1 lakh × 6 months:\n4 engineers, 2 fraud analysts,\n2 support, 1 legal, 1 lead', { xy: [0.975, 0.56], align: 'right', on: 2 }],
        ] },
    ],
  },

  {
    id: 'stakeholders', part: 'Stakeholders and Regulators', title: 'Stakeholders and Regulators',
    beats: [
      { world: 'stakeholders.1', zone: 'holders',
        say: 'Each has one job: SEBI owns the rules, NISM trains, exchanges and brokers show the stop, RBI, NPCI and banks allow the pause, police handle 1930.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['q', 'Proposed roles, not yet agreed.\nI4C: cyber crime centre.\nCERT-In: cyber agency. NPCI: runs UPI.', { on: 0.4 }],
          ['src', '1930 helpline: MHA, Rajya Sabha Q.403.', { on: 0.4 }],
          ['tag', 'SEBI\nowns rules and register', { on: 'lock1', pin: 'holder1', align: 'left', xy: [0.04, 0.2] }],
          ['tag', 'NISM\ntrains volunteers', { on: 'lock2', pin: 'holder2', align: 'left', xy: [0.04, 0.45], at: [0, 2.6] }],
          ['tag', 'Exchanges and brokers\nshow the stop screen', { on: 'lock3', pin: 'holder3', align: 'left', xy: [0.04, 0.8], at: [0, -1.5] }],
          ['tag', 'RBI, NPCI and banks\nallow the pause', { on: 'lock4', pin: 'holder4', align: 'right', xy: [0.96, 0.2] }],
          ['tag', 'I4C and police\nhandle 1930 cases', { on: 'lock5', pin: 'holder5', align: 'right', xy: [0.96, 0.45], at: [0, 2.6] }],
          ['tag', 'CERT-In\nhandles cyber attacks', { on: 'lock6', pin: 'holder6', align: 'right', xy: [0.96, 0.8], at: [0, -1.5] }],
        ] },
    ],
  },

  {
    id: 'regulation', part: 'Regulatory Perspective', title: 'Regulatory Perspective',
    beats: [
      { world: 'regulation.1', zone: 'top',
        say: 'Two rules bind today: firms answer for their AI, and cyber incidents are reported within six hours.',
        lines: [
          ['h', 'What binds today', { on: 0.3 }],
          ['q', 'Our reading: AI that simply fails is not clearly covered.', { on: 1.4 }],
          ['src', 'SEBI Regulation 16C, from 10 Feb 2025; CERT-In Directions, 28 April 2022.', { on: 0.5 }],
          ['tag', 'Regulation 16C\nfirms “solely\nresponsible” for AI', { pin: 'foot1', follow: true, xy: [0.1, 0.8], at: [0, 5], on: 'gate1' }],
          ['tag', 'CERT-In\ncyber incidents:\nreport in 6 hours', { pin: 'foot2', follow: true, xy: [0.3, 0.8], at: [0, 5], on: 'gate2' }],
        ] },
      { world: 'regulation.2', zone: 'top', keep: true,
        say: 'SEBI’s AI paper is still a draft. Verified payment names and SEBI Check are live.',
        lines: [
          ['q', 'No final SEBI guidelines found as of 28 Dec 2026.', { on: 0.5 }],
          ['src', 'SEBI consultation paper, 20 June 2025; SEBI press release 64/2025.', { on: 0.5 }],
          ['tag', 'Draft only\nlists kill switches\nas optional', { pin: 'foot3', follow: true, xy: [0.5, 0.8], at: [0, 5], on: 'ghost' }],
          ['tag', 'Live\n“@valid” handles\nand SEBI Check', { pin: 'foot4', follow: true, xy: [0.7, 0.8], at: [0, 5], on: 'lit' }],
        ] },
      { world: 'regulation.3', zone: 'top', keep: true,
        say: 'Missing, as we read it: notice to you, a public record, a check before you pay.',
        lines: [
          ['q', 'As we read the current rules.', { on: 0.6 }],
          ['tag', 'Missing\nnotice, record,\ncheck before pay', { pin: 'foot5', follow: true, xy: [0.9, 0.8], at: [0, 5], on: 'open' }],
        ] },
    ],
  },

  {
    id: 'policy', part: 'Suggested Policy Changes', title: 'Suggested Policy Changes',
    beats: [
      { world: 'policy.1', zone: 'corner',
        say: 'We ask for five changes. The first four could go straight into SEBI’s final AI guidelines.',
        lines: [
          ['kicker', 'Our proposals', { on: 0.3 }],
          ['h', 'Five changes', { on: 0.4 }],
          ['q', 'The first four could go into SEBI’s final AI guidelines. CERT-In’s 6-hour rule stays.', { on: 'slam4' }],
          ['src', 'SEBI consultation paper, 20 June 2025.', { on: 'slam1' }],
          ['tag', 'Require the stop\ninvestor AI needs\na kill switch', { small: true, follow: true, pin: 'base1', xy: [0.14, 0.82], at: [0, 3], on: 'slam1' }],
          ['tag', 'Tell the investor\nsay when an AI\ntool is paused', { small: true, follow: true, pin: 'base2', xy: [0.32, 0.82], at: [0, 3], on: 'slam2' }],
          ['tag', 'Two people\nto switch off a\nsafety monitor', { small: true, follow: true, pin: 'base3', xy: [0.5, 0.82], at: [0, 3], on: 'slam3' }],
          ['tag', '24-hour report\nserious failures,\nnot cyber attacks', { small: true, follow: true, pin: 'base4', xy: [0.68, 0.82], at: [0, 3], on: 'slam4' }],
          ['tag', 'Open SEBI Check\nby API, so apps\ncan ask it', { small: true, follow: true, pin: 'base5', xy: [0.86, 0.82], at: [0, 3], on: 'slam5' }],
        ] },
    ],
  },

  {
    id: 'estimate', part: 'Risk Mitigation', title: 'Risk Mitigation',
    beats: [
      { world: 'estimate.1', zone: 'column',
        say: 'Our estimate, not a result: between eleven and thirty-nine fewer successful scams in every hundred.',
        lines: [
          ['kicker', 'Our planning estimate, not a result', { on: 0.4 }],
          ['h', '11 to 39 in 100', { on: 0.8 }],
          ['line', 'fewer successful scams; 22 in the middle case', { on: 1.4 }],
          ['q', '40% check: a scenario we vary from 20% to 70%. 80% flagged: our target, as records are looked up, not guessed. 70% stop: for the pilot to measure.', { on: 1.8 }],
          ['src', 'Our estimate, report section 9.', { on: 1.8 }],
          ['tag', '20% check: 11', { small: true, pin: 'g20', xy: [0.88, 0.74], align: 'left', at: [-1, 0], on: 'g1' }],
          ['tag', '40% check: 22', { small: true, pin: 'g40', xy: [0.88, 0.66], align: 'left', at: [-1, 0], on: 'g2' }],
          ['tag', '70% check: 39', { small: true, pin: 'g70', xy: [0.88, 0.58], align: 'left', at: [-1, 0], on: 'g3' }],
        ] },
      { world: 'estimate.2', zone: 'column', keep: true,
        say: 'The more people check, the fewer scams succeed. It counts scams, not rupees.',
        lines: [['q', 'Out of 100 scams that would have succeeded. It counts scams, not rupees.', { on: 0.4 }]] },
    ],
  },

  {
    id: 'impact', part: 'Impact and Feasibility', title: 'Impact and Feasibility',
    beats: [
      { world: 'impact.1', zone: 'recap',
        say: 'Start with a ten-person team and partner brokers. NISM trains five thousand volunteers. Then grow.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'Pilot first, then grow', { on: 0.4 }],
          ['row', '0 to 6 months: a 10-person team, partner brokers, 5,000 volunteers', { on: 'adv1' }],
          ['row', '6 to 12 months: more languages and payment apps', { on: 'adv2' }],
          ['row', '12 to 24 months: a national register', { on: 'adv3' }],
          ['q', 'Only partner apps pause at first. NISM trains the volunteers.', { on: 1.2 }],
          ['src', 'Our rollout plan and design, report section 10.', { on: 1.2 }],
        ] },
      { world: 'impact.2', zone: 'recap', keep: true,
        say: 'The risks: false alarms delay but ban no one, and a verified identity is never a promise the investment is safe.',
        lines: [
          ['row', 'Risk: false alarms. They delay, but ban no one.', { on: 'hold' }],
          ['row', 'Risk: detectors miss. So verdicts never rest on them.', { on: 'press1' }],
          ['q', '“Verified” means the identity is genuine, never that the investment is safe.', { on: 'press2' }],
        ] },
    ],
  },

  {
    id: 'end', title: 'Thank you',
    beats: [
      { world: 'end.1', zone: 'end', speed: 1.3,
        say: '(Let the eyes hold.) RUKO will not make AI safe. It adds one check and one pause before money moves. Thank you.',
        lines: [
          ['h', 'RUKO will not make AI safe.', { on: 'words' }],
          ['line', 'It adds one check and one pause before money moves.', { on: 'words' }],
          ['refs', 'Engadget, 8 Aug 2025 (Gemini bug)\nOpenAI, EIM-1 incident and misalignment reports, Dec 2026\nAnthropic, Claude Mythos Preview system card, Apr 2026\nNSE caution PR_cc_10062024, 10 Jun 2024\nMHA, Rajya Sabha Q.403, 22 Jul 2026\nSEBI Investor Survey 2025\nSEBI Intermediaries Regulations, reg. 16C\nCERT-In Directions, 28 Apr 2022\nSEBI consultation paper on AI/ML, 20 Jun 2025\nSEBI press release 64/2025\nRBI paper on digital payment frauds, 9 Apr 2026\nIT Rules amendment, notified 10 Feb 2026\nDeepfake-Eval-2024, arXiv 2503.02857', { on: 'words' }],
        ] },
    ],
  },
];
window.DECK.forEach(slide => { slide.seconds = SECONDS[slide.id]; });
