// All on-screen words, the timings and the speaker notes. Facts come only from docs/FACTS.md and the
// wording follows report/report.md. Run `node check.mjs` after editing.

// TEAM: the one place for the names.
const TEAM = { members: 'Jaisnav Mohapatra · Dhruv Jain', mentor: 'Dr. Firdaus Khan' };

// MONEY: the line at the foot of the screen that follows Meera's one payment. A beat's `money` stays until
// another beat changes it ('' hides it); `moneyOn` waits for a cue of the beat's world step before it changes.
const PAY = 'Meera (hypothetical) · ₹50,000 · ';

// TIMINGS: how many seconds each beat plays before the next one starts. Twelve slides, twelve presses.
// A slide's last beat has no number: its finished picture stays until you press next.
// check.mjs refuses a number too short to read calmly: most people see this alone, without a speaker.
const SECONDS = {
  title:        [],
  cases:        [7, 9.5, 7.5, 12.5, 7, 7.5, 13.5],  // Pune, Meera and her payment, Gemini, agents, monitor, Mythos, email > root cause
  gap:          [8.5, 9.5, 7, 5.5, 5.5],       // reported, refunded, gaps 1-3 > gap 4
  ruko:         [13, 17.5],                  // the runaway and the stop, the missing sign > the idea
  solution:     [15, 15.5, 13, 17, 11], // where RUKO fits, check, three answers, pause, publish > rules
  resources:    [],
  stakeholders: [],
  regulation:   [10, 6.5],                 // binding, draft and live > missing
  policy:       [],
  risk:         [10.5],                         // where RUKO is asked > across the apps
  impact:       [16.5, 14.5],                    // rollout, what could go wrong > who stops RUKO
  end:          [],
};

// THE TRICK: Meera's payment as the app shows it. Slide 2 shows it plainly and slide 4 brings it back in the same place,
// where `missing` marks the empty place of SEBI's green sign (never drawn: it is theirs).
const card = more => ['card', 'Pay\nGuaranteed AI Trading\nmadeup.payee@examplebank\n₹50,000\nPay\nIllustration', { xy: [0.605, 0.5], bare: true, ...more }];

// A slide is a list of beats. Each beat: world (a step of world/table.js), lines, say (what is spoken).
//   keep: true adds the lines to the beat before; still: true shows the step's end at once
//   speed: how fast the picture plays (by default fast enough to finish within the beat)
//   money, moneyOn: the payment line (above); hijack: the headline catches the loop from the cue 'takeover'
//   runaway: these lines take over the whole screen from the cue 'runaway' until 'drain' (engine.js)
// A line: [kind, text, opts]. opts
//   on/off  seconds into the beat, or a cue of the beat's world step (docs/CUES.md)
//   zone    where it stands (style.css .z-*), else the beat's zone
//   pin     stand at a point of the world; xy where to stand without one; at [right, down] nudges it,
//           in percent of a 16:9 width; align left|right; follow hides it while its point is off screen
//   small, bare (no darkening behind), gl (only when the picture is there), seen (already read earlier)
window.HOLD = 'press → to begin';
window.HOLD_NOTE = '12 slides, about 6 minutes. Sound is optional.\nEach slide plays to its end, then “→ next” appears.';

window.DECK = [
  {
    id: 'title', title: 'Circuit Breakers for AI',
    beats: [
      { world: 'title.1', zone: 'left',
        say: 'Good morning. Our idea is RUKO, Hindi for stop. It says stop before your money moves.',
        lines: [
          ['kicker', 'NISM Ideathon 2026\nDigital Safety and Responsible AI', { on: 1.2 }],
          ['h1', 'Circuit\nBreakers\nfor AI', { on: 1.4 }],
          ['line', 'Protecting Indian Investors When AI Fails', { on: 2.2 }],
          ['idea', 'RUKO says stop before\nyour money moves.', { on: 3 }],
          ['team', `${TEAM.members}\nMentor: ${TEAM.mentor}`, { on: 3.4 }],
        ] },
    ],
  },

  {
    id: 'cases', part: 'Case Study Overview', title: 'Case Study Overview',
    foot: [['note', 'Pictures are illustrations.\nThe facts are sourced.', { xy: [0.99, 0.06], align: 'right', on: 0.3 }]],
    beats: [
      { world: 'cases.6', zone: 'left', money: '',
        say: 'In Pune, a nurse saw a deepfake of Ratan Tata. By her complaint: eleven transfers, over four lakh rupees.',
        lines: [
          ['kicker', 'Pune', { on: 0.8 }],
          ['h', 'A deepfake of\nRatan Tata.\n₹4,09,100 gone.', { on: 1 }],
          ['line', 'A nurse, 38, saw it and made 11 transfers, according to her complaint.', { on: 2.8 }],
          ['src', 'Free Press Journal, 10 Aug 2026. Police registered an FIR.', { on: 2.8 }],
        ] },
      { world: 'cases.6', zone: 'left', money: PAY + 'about to send',
        say: 'Meet Meera, our made-up investor. This is her payment screen. She is about to press send.',
        lines: [
          ['h', 'Now Meera\nis about to\nsend ₹50,000.', { on: 0.2 }],
          ['line', 'She has seen a reel like that one. India’s National Stock Exchange has warned of deepfakes of its own chief.', { on: 2.4, small: true }],
          ['src', 'NSE caution, 10 June 2024.', { on: 2.4 }],
          ['note', 'Meera (hypothetical)', { on: 0.4, pin: 'meera', xy: [0.7, 0.72], align: 'left', at: [-1.6, 1], bare: true }],
          card({ on: 1.4 }),
        ] },
      { world: 'cases.1', zone: 'low', hijack: true,
        say: 'Now the tools themselves. Gemini got stuck, calling itself a disgrace.',
        lines: [
          ['kicker', 'AI tools fail too: Gemini, 2025', { on: 2.9 }],
          ['h', 'It kept repeating.', { on: 3 }],
          ['q', 'Google described it as a looping bug. It is not evidence of feelings.', { on: 4 }],
          ['src', 'Engadget, 8 Aug 2025.', { on: 4 }],
          ['sr', 'Reported text, repeating: “I am a disgrace to my profession.”'],
        ] },
      { world: 'cases.2', zone: 'low',
        say: 'OpenAI’s agents, set to chip software, made poems, music and a virtual wedding instead.',
        lines: [
          ['mono', 'task: chip software', { on: 0.2, off: 'taskDark', pin: 'task', xy: [0.5, 0.45] }],
          ['kicker', 'OpenAI research model, 2026', { on: 0.5 }],
          ['h', '17 agents set their own goals.', { on: 0.7 }],
          ['q', 'Set to chip software, they made poems, music, a virtual wedding and a small model “daughter”.', { on: 2 }],
          ['q', 'A person opened the connection; the model did not break out.', { on: 3.2 }],
          ['src', 'OpenAI, 23 December 2026.', { on: 0.5 }],
        ] },
      { world: 'cases.3', zone: 'low', speed: 1.5,
        say: 'A monitor saw the review switched off, and stayed quiet. The employee had asked.',
        lines: [
          ['mono', 'automatic review: off', { on: 'line', pin: 'review', xy: [0.5, 0.4], bare: true }],
          ['h', 'A monitor saw. It stayed quiet.', { on: 'alarmStop' }],
          ['line', 'The safety review was off. An employee had asked for that.', { on: 'close' }],
          ['src', 'OpenAI, December 2026.', { on: 0.3 }],
        ] },
      { world: 'cases.4', zone: 'low', speed: 1.4,
        say: 'Told in a test to try breaking out, an early Claude did.',
        lines: [
          ['mono', 'outbound request: refused', { on: 'refused1', off: 'pause', pin: 'wall1', xy: [0.3, 0.45] }],
          ['mono', 'outbound request: refused', { on: 'refused2', off: 'pause', pin: 'wall2', xy: [0.7, 0.5] }],
          ['kicker', 'Early Claude Mythos · system card, April 2026', { on: 0.3 }],
          ['h', 'Told in a test to try to escape, it did.', { on: 0.5 }],
          ['src', 'Anthropic system card, April 2026.', { on: 0.3 }],
        ] },
      { world: 'cases.5', zone: 'low',
        say: 'The researcher found out from an email, in a park, over a sandwich. Then, unasked, it posted the details.',
        lines: [
          ['mail', 'The researcher found out from an unexpected email,\nwhile eating a sandwich in a park.', { on: 0.5, xy: [0.5, 0.152] }],
          ['h', 'Then, unasked, it posted\nexploit details online.', { on: 2.2 }],
          ['q', 'The escape was requested as a test; the public posting was not.\nAnthropic: this “does not demonstrate the model fully escaping containment”.', { on: 2.2 }],
          ['src', 'Anthropic system card, April 2026, pp. 54-55.', { on: 2.2 }],
        ] },
      { world: 'cases.7', zone: 'recap', money: PAY + 'sent', moneyOn: 'send',
        say: 'Every time, there was a sign, and nothing said stop. That is the root cause, as we read it. Meera presses send. So who stops it?',
        lines: [
          ['kicker', 'Root cause', { on: 0.3, off: 7.4 }],
          ['h', 'Every time, there was a sign.\nNothing said stop.', { on: 0.4, off: 7.4 }],
          ['q', 'Our reading. None of the three AI failures\nwas in a securities market.', { on: 1.4, off: 7.4 }],
          card({ on: 'send', off: 4.2 }),
          ['line', 'Root cause (our reading): every time,\nthere was a sign. Nothing said stop.', { on: 7.8, zone: 'left', small: true }],
          ['h1', 'Who\nstops it?', { on: 7.8, zone: 'left' }],
        ] },
    ],
  },

  {
    id: 'gap', part: 'Lacunae Identified', title: 'Lacunae Identified',
    beats: [
      { world: 'gap.1', zone: 'centre', money: PAY + 'gone',
        say: 'Her money is gone. All cyber fraud, three years: over fifty-six thousand crore. In 2025, about three quarters was investment fraud.',
        lines: [
          ['kicker', 'All cyber fraud, not only\ninvestment scams', { on: 0.4 }],
          ['kicker', 'more than', { on: 'count' }],
          ['big', '₹56,087 crore', { on: 'count', count: 'countEnd' }],
          ['line', 'reported, FY 2023-24 to 2025-26', { on: 1.4 }],
          ['q', 'In 2025, about 76% of the losses were investment fraud.', { on: 4 }],
          ['src', 'Home Ministry (PIB), 22 July 2026; ETV Bharat, citing Home Ministry data.', { on: 1.4 }],
        ] },
      { world: 'gap.2', zone: 'left head',
        say: 'About 0.4% was refunded: one window in 272. The time to stop is before.',
        lines: [
          ['h', 'About 0.4% was refunded.', { on: 1.8 }],
          ['line', 'More than ₹56,087 crore reported', { on: 0.6, seen: true, small: true }],
          ['line', 'More than ₹206 crore refunded', { on: 'sliver', small: true }],
          ['line', 'More than ₹9,079 crore frozen (lien)', { on: 3, small: true }],
          ['q', 'Each window is about 1/272 of the money reported. The one still lit was refunded.', { on: 3, gl: true }],
          ['src', 'All cyber fraud. Home Ministry (PIB), 22 July 2026.', { on: 3 }],
        ] },
      { world: 'gap.3', zone: 'top',
        say: 'Four gaps. One: SEBI’s green sign marks a genuine payee. If it is missing, you must notice.',
        lines: [
          ['h', 'Why today’s checks are not enough', { on: 0.2 }],
          ['src', 'SEBI press release 64/2025; SEBI circular, 9 Jan 2026; Home Ministry (PIB), 22 Dec 2026; SEBI paper, 20 June 2025.', { on: 0.4 }],
          ['tag', 'Gap 1: silent sign\nSEBI’s green sign marks a\nregistered payee. Missing?\nYou must notice.', { small: true, pin: 'hole1', row: 'hole1', follow: true, xy: [0.15, 0.82], at: [0, 4.5], on: 'finger' }],
        ] },
      { world: 'gap.4', zone: 'top', keep: true,
        say: 'Two: SEBI’s two-hour glitch rule exempts decision support tools. We read that as leaving AI out.',
        lines: [['tag', 'Gap 2: a hole for AI\nSEBI’s glitch rule exempts\n“decision support tools”\n(AI: our reading).', { small: true, pin: 'hole2', row: 'hole1', follow: true, xy: [0.38, 0.8], at: [0, 4.5], on: 'finger' }]] },
      { world: 'gap.5', zone: 'top', keep: true,
        say: 'Three: lists know suspects. A new account is on no list.',
        lines: [['tag', 'Gap 3: new account\nOn no list of known\nsuspects (our reading).', { small: true, pin: 'hole3', row: 'hole1', follow: true, xy: [0.62, 0.8], at: [0, 4.5], on: 'finger' }]] },
      { world: 'gap.6', speed: 0.6, zone: 'top', keep: true,
        say: 'Four: in SEBI’s draft, no one tells you when an AI tool stops.',
        lines: [['tag', 'Gap 4: no notice\nSEBI’s draft: you are not\ntold when an AI tool stops.', { small: true, pin: 'hole4', row: 'hole1', follow: true, xy: [0.85, 0.82], at: [0, 4.5], on: 'finger' }]] },
    ],
  },

  {
    id: 'ruko', part: 'Idea Statement', title: 'Idea Statement: RUKO',
    beats: [
      { world: 'ruko.1', zone: 'cut', money: '', runaway: ['Who stops it?', 'It kept repeating.', 'It stayed quiet.'],
        say: '(Say nothing. The deck runs away by itself for six seconds, then stops. Wait for the word.) Ruko.',
        lines: [
          ['mono', 'repeat limit: on. halted.', { on: 'limit', off: 8.3, xy: [0.5, 0.5], amber: true }],
          ['deva', 'रुको', { on: 'ruko', xy: [0.5, 0.4185], at: [0, 6.74] }],
          ['latin', 'RUKO', { on: 'latin', xy: [0.5, 0.81] }],
          ['sr', 'On purpose, the slides seem to run out of control for six seconds. Then everything stops. RUKO, Hindi for stop.'],
        ] },
      { world: 'ruko.2', zone: 'left pair', money: PAY + 'rewind. Look again', rewind: PAY + 'gone',
        say: 'You saw this screen two minutes ago. Something was missing. Did you notice? Neither did she. SEBI says the missing sign is a caution to investors. But a missing sign makes no sound. RUKO does.',
        lines: [
          card({ on: 2.3, missing: 3.4 }),
          ['h', 'Look again.\nDid you notice?', { on: 3.4 }],
          ['line', 'SEBI’s green sign is missing.', { on: 7.4 }],
          ['line', 'RUKO notices for you.', { on: 9.4 }],
          ['src', 'SEBI press release 64/2025: its absence is a caution to investors.', { on: 7.4 }],
          ['sr', 'On the payment screen an empty dashed triangle marks where SEBI’s green sign should be.'],
        ] },
      { world: 'ruko.2', zone: 'left pair', money: PAY + 'this time she asks first',
        say: 'The runaway was staged, but it is rule one: when AI repeats itself, halt it. RUKO says stop when the sign is missing. It checks who gets the money, pauses before it moves, and publishes what failed.',
        lines: [
          ['deva', 'रुको', { on: 0.2, small: true }],
          ['kicker', 'Hindi for stop', { on: 0.3 }],
          ['h', 'RUKO says stop when\nthe sign is missing.', { on: 0.5 }],
          ['line', 'Check who gets the money. Pause before it moves. Publish what failed.', { on: 1.8, small: true }],
          ['q', 'The runaway was staged. It is rule one: when AI repeats itself, halt it.', { on: 2.8 }],
          ['q', 'Our proposal. It never recommends a stock. The name echoes India’s own mantra: Ruko, Socho, Action lo.', { on: 3 }],
          ['src', 'News On AIR (Home Minister on the PM’s mantra).', { on: 3 }],
        ] },
    ],
  },

  {
    id: 'solution', part: 'Solution Framework', title: 'Solution Framework',
    beats: [
      { world: 'solution.6', zone: 'left pair', money: PAY + 'this time she asks first',
        say: 'WhatsApp and SEBI warn about the message. Banks stop known suspects. RUKO asks one more thing: is the payee registered?',
        lines: [
          ['h', 'They look\nfor suspects.\nRUKO looks for\nthe registered.', { on: 0.4 }],
          ['line', 'India’s Suspect Registry and Fraud Risk Indicator: ₹38,822 crore and ₹5,043 crore stopped or prevented so far.', { on: 2.4, small: true }],
          ['q', 'How they differ is our reading.', { on: 3 }],
          ['src', 'Home Ministry (PIB), 22 Dec 2026; Telecom Department (PIB), 8 Sep 2026; Meta, 8 Dec 2026.', { on: 3 }],
          ['tag', 'The message\nWhatsApp Scam Alert,\nwith SEBI, since\n8 December 2026', { small: true, on: 'message', pin: 'message', xy: [0.58, 0.8], at: [0, 13] }],
          ['tag', 'Is the payee registered?\nRUKO asks.', { small: true, on: 'gap', pin: 'payee', xy: [0.88, 0.8], at: [0, 13] }],
        ] },
      { world: 'solution.1', zone: 'left', speed: 0.3,
        say: 'Check. On the payment screen only the sign decides. Fixed rules, not an AI. For a forwarded tip we look further.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '1 Check', { on: 0.4 }],
          ['line', 'On the payment screen only SEBI’s sign decides. Registered brokers and funds collect UPI payments on @valid IDs.', { on: 1.2, small: true }],
          ['line', 'A bank account carries no sign: use SEBI Check.', { on: 3.4, small: true }],
          ['line', 'A forwarded tip: SEBI’s public list, and the official’s own channel.', { on: 5, small: true }],
          ['q', 'Fixed rules decide, not an AI. Deepfake detectors only support.', { on: 6.8 }],
          ['src', 'SEBI circular, 11 June 2025; SEBI press release 64/2025; SEBI list of registered intermediaries.', { on: 6.8 }],
        ] },
      { world: 'solution.5', zone: 'left', money: PAY + 'answer: Danger', moneyOn: 'danger',
        say: 'A tip gets three answers. Verified: a genuine identity, never a safe investment. Not verified. Danger: something contradicts. A prototype works today.',
        lines: [
          ['kicker', 'Three answers for a forwarded tip', { on: 0.3 }],
          ['h', 'Verified', { on: 'verified', small: true }],
          ['line', 'The identity matches. This never means the investment is safe.', { on: 'verified', small: true }],
          ['h', 'Not verified', { on: 'notVerified', small: true }],
          ['line', 'Nothing here proves who gets the money.', { on: 'notVerified', small: true }],
          ['h', 'Danger', { on: 'danger', small: true }],
          ['line', 'Something here does not fit.', { on: 'danger', small: true }],
          ['line', 'It works today: a student prototype. Scan on the last slide.', { on: 7.6, small: true }],
        ] },
      { world: 'solution.2', zone: 'narrow', money: PAY + 'her choice', moneyOn: 'stopped',
        say: 'Second, pause. One question, for a new personal payee. And even after no, one line: this ID has no SEBI green sign. If anyone promised you returns, stop.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '2 Pause', { on: 0.4 }],
          ['line', 'A new personal payee? The app asks: “Is this for shares, funds or trading?”', { on: 'question' }],
          ['line', 'Yes, and not confirmed: a stop screen.', { on: 'stopped' }],
          ['line', 'No: “This ID has no SEBI green sign. If anyone promised you returns, stop.”', { on: 7 }],
          ['q', 'Shops are skipped: a gap we admit. It can only warn and ask. It cannot block a payment.', { on: 9 }],
        ] },
      { world: 'solution.3', zone: 'column',
        say: 'Third, publish. SEBI already makes large brokers report glitches within two hours. We would extend that to investor-facing AI.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '3 Publish', { on: 0.4 }],
          ['line', 'Extend SEBI’s two-hour glitch rule to investor-facing AI.', { on: 'row1' }],
          ['line', 'Exchanges already publish brokers’ glitches. AI failures would join them.', { on: 'row3' }],
          ['q', 'Failures that are not cyber attacks; the cyber agency CERT-In’s 6-hour rule stays.', { on: 4 }],
          ['src', 'SEBI circular, 9 Jan 2026 (brokers with over 10,000 clients); CERT-In Directions, 28 April 2022.', { on: 4 }],
        ] },
      { world: 'solution.4', zone: 'column',
        say: 'Each warning sets one rule for firms’ AI tools.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'Each warning sets one rule', { on: 0.4 }],
          ['q', 'These rules are for firms’ own AI tools, not for checks on tips.', { on: 1 }],
          ['tag', 'It repeats?\nIt halts at a set limit.', { pin: 'seal1', xy: [0.55, 0.64], align: 'right', at: [-1.5, 0], on: 'rule1' }],
          ['tag', 'Alarm off?\nTwo people.', { pin: 'seal2', xy: [0.52, 0.37], align: 'right', at: [-1.5, 0], on: 'rule2' }],
          ['tag', 'More than asked?\nHard limits.', { pin: 'seal3', xy: [0.8, 0.86], align: 'right', at: [-1.5, 0], on: 'rule3' }],
        ] },
    ],
  },

  {
    id: 'resources', part: 'Resources Required', title: 'Resources Required',
    beats: [
      { world: 'resources.1', zone: 'narrow', money: PAY + 'waiting',
        say: 'A six-month pilot would cost about eighty lakh rupees, mostly ten people. We would ask NISM to host it.',
        lines: [
          ['kicker', 'Our proposal: a six-month pilot', { on: 0.5 }],
          ['h', '₹80 lakh', { on: 0.7 }],
          ['line', 'our planning estimate', { on: 1.7 }],
          ['q', 'Assumed costs, to be quoted properly. We would ask NISM to host the pilot.', { on: 2.6 }],
          ['src', 'Our planning estimate, report section 5.', { on: 2.6 }],
          ['tag', 'Hardware\n₹10 lakh\ncloud and messaging', { xy: [0.975, 0.13], align: 'right', on: 3 }],
          ['tag', 'Software\n₹10 lakh\napp screen, WhatsApp\nand Saarthi, languages,\nsecurity audit', { xy: [0.975, 0.34], align: 'right', on: 3.6 }],
          ['tag', 'People\n₹60 lakh\n10 people, 6 months:\n4 engineers, 2 fraud analysts,\n2 language and support,\n1 legal, 1 lead', { xy: [0.975, 0.61], align: 'right', on: 4.2 }],
        ] },
    ],
  },

  {
    id: 'stakeholders', part: 'Stakeholders and Regulators', title: 'Stakeholders and Regulators',
    beats: [
      { world: 'stakeholders.1', zone: 'holders',
        say: 'We would ask SEBI to own the sign and the AI rules, NISM to host the pilot, brokers to tell clients, NPCI, RBI and a UPI app to ask and show the stop, and police to take 1930 cases.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['q', 'Roles we would request. None is agreed yet.\nI4C: cyber crime centre.\nCERT-In: cyber agency. NPCI: runs UPI.', { on: 0.4 }],
          ['src', '1930 helpline: News On AIR (Home Minister).', { on: 0.4 }],
          ['tag', 'SEBI\nowns the sign and AI rules', { on: 'lock1', pin: 'holder1', align: 'left', xy: [0.045, 0.2], at: [0, -4.9] }],
          ['tag', 'NISM\nhosts the pilot, trains', { on: 'lock2', pin: 'holder2', align: 'left', xy: [0.045, 0.45], at: [0, -4.9] }],
          ['tag', 'Exchanges and brokers\ntell their clients', { on: 'lock3', pin: 'holder3', align: 'left', xy: [0.045, 0.8], at: [0, -4.9] }],
          ['tag', 'NPCI, RBI, a UPI app\nask and show the stop', { on: 'lock4', pin: 'holder4', align: 'right', xy: [0.96, 0.2], at: [0, -4.9] }],
          ['tag', 'I4C and police\nhandle 1930 cases', { on: 'lock5', pin: 'holder5', align: 'right', xy: [0.96, 0.45], at: [0, -4.9] }],
          ['tag', 'CERT-In\nhandles cyber attacks', { on: 'lock6', pin: 'holder6', align: 'right', xy: [0.96, 0.8], at: [0, -4.9] }],
        ] },
    ],
  },

  {
    id: 'regulation', part: 'Regulatory Perspective', title: 'Regulatory Perspective',
    beats: [
      { world: 'regulation.1', zone: 'top',
        say: 'Rule 16C makes firms answer for AI. RBI is drafting a stop switch. RUKO tells you when to press it.',
        lines: [
          ['h', 'RBI is drafting a stop switch.\nRUKO tells you when to press it.', { on: 0.3 }],
          ['src', 'SEBI Regulation 16C; RBI/2026-27/167; SEBI paper, 20 June 2025; RBI draft, 23 Nov 2026 (TaxGuru’s copy).', { on: 0.5 }],
          ['tag', 'Regulation 16C\nfirms “solely\nresponsible” for AI', { small: true, pin: 'foot1', row: 'foot1', follow: true, xy: [0.1, 0.8], at: [0, 5], on: 'gate1' }],
          ['tag', 'RBI, from Jan 2027\nignoring a clear scam\nwarning is negligence', { small: true, pin: 'foot2', row: 'foot1', follow: true, xy: [0.3, 0.8], at: [0, 5], on: 'gate2' }],
        ] },
      { world: 'regulation.2', zone: 'top', keep: true,
        say: 'SEBI’s AI paper is still a draft. Verified payment names and SEBI Check are live.',
        lines: [
          ['tag', 'Draft only\nSEBI’s AI paper: we\nfound no final version\nby 28 Dec 2026', { small: true, pin: 'foot3', row: 'foot1', follow: true, xy: [0.5, 0.8], at: [0, 5], on: 'ghost' }],
          ['tag', 'Live\n“@valid” IDs,\nSEBI Check', { small: true, pin: 'foot4', row: 'foot1', follow: true, xy: [0.7, 0.8], at: [0, 5], on: 'lit' }],
        ] },
      { world: 'regulation.3', zone: 'top', keep: true,
        say: 'Missing, as we read it: an app’s duty to warn when the sign is absent, and a glitch rule for AI.',
        lines: [
          ['tag', 'Missing (our reading)\nan app’s duty to warn\nwhen the sign is absent', { small: true, pin: 'foot5', row: 'foot1', follow: true, xy: [0.9, 0.8], at: [0, 5], on: 'open' }],
        ] },
    ],
  },

  {
    id: 'policy', part: 'Suggested Regulatory / Policy Changes', title: 'Suggested Regulatory / Policy Changes',
    beats: [
      { world: 'policy.1', zone: 'corner',
        say: 'We ask for five changes. First, make the sign speak: payment apps should warn when it is missing.',
        lines: [
          ['kicker', 'Our proposals', { on: 0.3 }],
          ['h', 'Five changes', { on: 0.4 }],
          ['q', 'The first needs NPCI and RBI. The rest extend SEBI’s rules, draft and tool.', { on: 'slam4' }],
          ['src', 'SEBI consultation paper, 20 June 2025; SEBI circular, 9 Jan 2026.', { on: 'slam1' }],
          ['tag', 'Make the sign speak\napps warn when an\ninvestment ID\nis not @valid', { small: true, follow: true, pin: 'base1', row: 'base1', xy: [0.14, 0.82], at: [0, 3], on: 'slam1' }],
          ['tag', 'Require the stop\nkill switches, and\nyou are told', { small: true, follow: true, pin: 'base2', row: 'base1', xy: [0.32, 0.82], at: [0, 3], on: 'slam2' }],
          ['tag', 'Two people\nto switch off\na monitor', { small: true, follow: true, pin: 'base3', row: 'base1', xy: [0.5, 0.82], at: [0, 3], on: 'slam3' }],
          ['tag', 'Two-hour rule\nSEBI’s glitch rule\ncovers AI too', { small: true, follow: true, pin: 'base4', row: 'base1', xy: [0.68, 0.82], at: [0, 3], on: 'slam4' }],
          ['tag', 'Open SEBI Check\nto apps,\nby API', { small: true, follow: true, pin: 'base5', row: 'base1', xy: [0.86, 0.82], at: [0, 3], on: 'slam5' }],
        ] },
    ],
  },

  {
    id: 'risk', part: 'Probability of Scam Reduction / Risk Mitigation', title: 'Probability of Scam Reduction / Risk Mitigation',
    beats: [
      { world: 'estimate.1', zone: 'column', money: PAY + 'waiting',
        say: 'Our estimate, not a result. Where RUKO is asked, about one scam payment in three would be stopped.',
        lines: [
          ['kicker', 'Our planning scenario, not a forecast', { on: 0.3 }],
          ['h', 'About 1 in 3', { on: 0.6 }],
          ['line', 'scam payments stopped, where RUKO is asked', { on: 1.4 }],
          ['row', '80% flagged × 40% stop = 32 in 100', { on: 2.6 }],
          ['q', '80% is our assumption. 40% is borrowed from Vietnam.', { on: 3.6 }],
          ['src', 'Our estimate, not a result. Report section 9.', { on: 3.6 }],
        ] },
      { world: 'estimate.2', zone: 'column',
        say: 'Not everyone will ask. Across partner apps: six to twenty-two in a hundred. The forty per cent is what Vietnam saw.',
        lines: [
          ['kicker', 'Our planning scenario, not a forecast', { on: 0.1, seen: true }],
          ['line', 'Across partner apps:', { on: 0.2 }],
          ['h', '6 to 22 in 100', { on: 0.4 }],
          ['q', 'Why 40%? In Vietnam, by December 2026, 3.6 million of 8.9 million warnings before payment ended in a pause or a cancelled payment. Not all were confirmed scams. They named suspects, so ours may do worse.', { on: 3 }],
          ['src', 'Behind Fintech, 24 Dec 2026, on the State Bank of Vietnam.', { on: 3 }],
          ['tag', '20% asked: 6', { small: true, pin: 'g20', col: 'g20', xy: [0.82, 0.74], align: 'left', on: 'g1' }],
          ['tag', '40% asked: 13', { small: true, pin: 'g40', col: 'g20', xy: [0.82, 0.66], align: 'left', on: 'g2' }],
          ['tag', '70% asked: 22', { small: true, pin: 'g70', col: 'g20', xy: [0.82, 0.58], align: 'left', on: 'g3' }],
        ] },
    ],
  },

  {
    id: 'impact', part: 'Impact and Feasibility', title: 'Impact and Feasibility',
    beats: [
      { world: 'impact.1', zone: 'recap', money: PAY + 'waiting',
        say: 'We start with one question, in one UPI app. Volunteers get harmless mock scams, to measure all three shares.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'Start with one question', { on: 0.4 }],
          ['row', '0 to 6 months: one UPI app, 5,000 volunteers,\nharmless mock scams to measure all three shares', { on: 'adv1' }],
          ['row', '6 to 12: more languages and payment apps', { on: 'adv2' }],
          ['row', '12 to 24 months: all UPI apps, if NPCI agrees', { on: 'adv3' }],
          ['q', 'Later stages depend on results. We would ask SEBI’s Investor Protection and Education Fund.', { on: 4 }],
          ['src', 'Report section 10.', { on: 4 }],
        ] },
      { world: 'impact.2', zone: 'recap', money: PAY + 'she can still override',
        say: 'The power comes back. Scammers may say: answer no. The screen still says the sign is missing.',
        lines: [
          ['h', 'What could go wrong', { on: 0.2 }],
          ['row', 'Scammers may say: answer no. The screen still says: no green sign.', { on: 'press1' }],
          ['row', 'False alarms cost time, but ban no one.', { on: 'press2' }],
          ['row', 'Stop screens can be overridden. We would ask RBI that this alone not count against her.', { on: 4.4 }],
          ['q', '“Verified” never means the investment is safe.', { on: 5.4 }],
        ] },
      { world: 'impact.2', zone: 'recap',
        say: 'And who stops RUKO? The same breaker. After too many wrong answers it halts itself, and we publish why.',
        lines: [
          ['h', 'RUKO can fail too.', { on: 0.3 }],
          ['row', 'Past a set limit of wrong answers, it halts itself and we publish why.', { on: 1.4 }],
          ['src', 'Our design, report section 10.', { on: 1.4 }],
        ] },
    ],
  },

  {
    id: 'end', title: 'Thank you',
    beats: [
      { world: 'end.1', zone: 'end', money: PAY + 'this time, still hers', moneyOn: 6.4,
        say: '(Hold on the window.) RUKO will not make AI safe. It adds one check and one pause before money moves. This time, our made-up Meera cancelled. Try RUKO on your phone now. Thank you.',
        lines: [
          ['h', 'RUKO will not make AI safe.', { on: 'words', small: true }],
          ['line', 'It adds one check and one pause before money moves.', { on: 5.2 }],
          ['qr', 'try/qr.svg\nTry RUKO now\nStudent prototype\njaisnavbuildsrandomshit.github.io\n/ruko-ai-circuit-breakers/try', { on: 10.8, xy: [0.8, 0.42] }],
          ['refs', 'Free Press Journal, 10 Aug 2026\nNSE caution, 10 Jun 2024\nEngadget, 8 Aug 2025\nOpenAI on EIM-1, Dec 2026\nMythos system card, Apr 2026\nPIB, 22 Jul, 8 Sep, 22 Dec 2026\nETV Bharat, on 2025 losses\nSEBI press release 64/2025\nSEBI circular, 11 Jun 2025\nSEBI circular, 9 Jan 2026\nSEBI AI/ML paper, 20 Jun 2025\nSEBI Regulations, reg. 16C\nSEBI IPEF Regulations, 2009\nSEBI registered intermediaries\nRBI/2026-27/167\nRBI draft, 23 Nov 2026\nCERT-In, 28 Apr 2022\nMeta, 8 Dec 2026\nBehind Fintech, 24 Dec 2026\nNews On AIR, the mantra', { on: 11.2, zone: 'refs' }],
        ] },
    ],
  },
];
// ?print=1 makes one page per slide. A slide of several beats is laid out here as one composed page, because the page is
// read without a speaker. A panel: [beat or world step, headline, words, source, seconds (which moment of the picture; else its end)].
window.PAGES = {
  cases: { layout: 'lead', head: 'AI used against you. AI that fails you.', panels: [
    [2, 'India: a deepfake asks for money', 'In Pune, a nurse, 38, saw a deepfake of Ratan Tata and made 11 transfers, ₹4,09,100, according to her complaint. Our Meera (hypothetical) is about to send ₹50,000 the same way.', 'Free Press Journal, 10 Aug 2026; NSE caution on deepfakes, 10 June 2024.'],
    [3, 'It kept repeating.', 'Gemini called itself a disgrace, again and again. Google described it as a looping bug. It is not evidence of feelings.', 'Engadget, 8 Aug 2025.'],
    [4, '17 agents set their own goals.', 'Set to chip software, they made poems and music. A person opened the connection; the model did not break out.', 'OpenAI, 23 Dec 2026.'],
    [5, 'A monitor saw. It stayed quiet.', 'Automatic review was off. The employee had asked for it.', 'OpenAI, Dec 2026.'],
    [7, 'Told to try to escape, it did.', 'Early Claude Mythos. The escape was requested as a test; the public posting was not.', 'Anthropic system card, Apr 2026.'],
  ], note: 'None of the three AI failures was in a securities market. Anthropic: this “does not demonstrate the model fully escaping containment”.\nRoot cause (our reading): every time, there was a sign. Nothing said stop.' },
  gap: { layout: 'lead', head: 'Why today’s checks are not enough', panels: [
    [2, 'About 0.4% was refunded.', 'More than ₹56,087 crore of cyber fraud was reported in India in three years. More than ₹206 crore was refunded: 1 window in 272. More than ₹9,079 crore was frozen (lien). In 2025, about 76% of the losses were investment fraud.', 'All cyber fraud, not only investment scams, 2023-24 to 2025-26. Home Ministry (PIB), 22 July 2026; ETV Bharat, citing Home Ministry data.'],
    [3, 'Gap 1: a silent sign', 'SEBI’s green sign marks a registered payee. If it is missing, you must notice.', 'SEBI press release 64/2025.', 2],
    [4, 'Gap 2: a hole for AI', 'SEBI’s two-hour glitch rule exempts “decision support tools” (AI: our reading).', 'SEBI circular, 9 Jan 2026.', 2.6],
    [5, 'Gap 3: a new account', 'Lists hold known suspects. A new account is on none (our reading).', 'Home Ministry (PIB), 22 Dec 2026.', 2.6],
    [6, 'Gap 4: no one tells you', 'SEBI’s draft: you are not told when an AI tool stops.', 'SEBI paper, 20 June 2025.', 2],
  ], note: 'SEBI is India’s market regulator. Its sign appears when you pay a registered firm’s @valid ID.\nThe time to stop a payment is before it moves.' },
  ruko: { layout: 'stop', head: 'RUKO says stop when the sign is missing.', panels: [
    [1, 'RUKO is Hindi for stop.', 'Check who gets the money. Pause before it moves. Publish what failed. It never recommends a stock. The name echoes India’s own mantra: Ruko, Socho, Action lo.', 'Our proposal. Mantra: News On AIR (Home Minister on the PM’s mantra).'],
    [2, 'Look again. Did you notice?', 'Meera (hypothetical) saw this screen on page 2. SEBI’s green sign is missing. RUKO notices for you.', 'SEBI press release 64/2025.'],
    [1, 'Rule one: it repeats, so halt it.', 'In the live deck this slide runs away on purpose, until a set limit stops it.', '', 5.6],
  ] },
  solution: { layout: 'six', head: 'They look for suspects. RUKO looks for the registered.', panels: [
    [1, 'Where RUKO fits', 'WhatsApp Scam Alert, with SEBI, warns about the message. Suspect Registry and FRI know suspects: ₹38,822 crore and ₹5,043 crore stopped or prevented so far. RUKO asks: is the payee registered? (Our reading.)', 'Meta, 8 Dec 2026; PIB, 22 Dec and 8 Sep 2026.'],
    [2, '1 Check', 'On the payment screen only the sign decides: is the ID in SEBI’s @valid format? A bank account: SEBI Check. A forwarded tip: SEBI’s public list and the official’s own channel. Fixed rules, not an AI.', 'SEBI circular, 11 June 2025; SEBI PR 64/2025.'],
    [3, 'Three answers for a forwarded tip', 'Verified: the identity matches. This never means the investment is safe. Not verified: nothing here proves who gets the money. Danger: something here does not fit.', 'A student prototype works today: see page 12.'],
    [4, '2 Pause', 'A new personal payee? The app asks: “Is this for shares, funds or trading?” Yes, and not confirmed: a stop screen. No: “This ID has no SEBI green sign. If anyone promised you returns, stop.” It cannot block a payment.', ''],
    [5, '3 Publish', 'Extend SEBI’s two-hour glitch rule to investor-facing AI. Exchanges already publish brokers’ glitches. Only failures that are not cyber attacks: CERT-In’s 6-hour rule stays.', 'SEBI circular, 9 Jan 2026; CERT-In, 28 April 2022.'],
    [6, 'Each warning sets one rule', 'It repeats? It halts at a set limit. Alarm off? Two people. More than asked? Hard limits. For firms’ own AI tools, not for checks on tips.', 'All of this is our proposal.'],
  ] },
  risk: { layout: 'two', head: 'About 1 scam payment in 3, where RUKO is asked', panels: [
    [1, 'About 1 in 3', '80% flagged × 40% stop = 32 in 100 scam payments stopped, where RUKO is asked. 80% is our assumption.\nWhy 40%? In Vietnam, by December 2026, 3.6 million of 8.9 million warnings before payment ended in a pause or a cancelled payment. Not all were confirmed scams. They named suspects, so ours may do worse.', 'Behind Fintech, 24 Dec 2026, on the State Bank of Vietnam.'],
    [2, 'Across partner apps: 6 to 22 in 100', '20% asked: 6. 40% asked: 13. 70% asked: 22, the lit windows. Our planning scenario, not a forecast. The pilot will measure all three shares.', 'Our estimate, not a result. Report section 9.'],
  ] },
  impact: { layout: 'two', head: 'Start with one question', panels: [
    [1, 'Then grow', '0 to 6 months: one UPI app, 5,000 volunteers, harmless mock scams to measure all three shares.\n6 to 12: more languages and payment apps.\n12 to 24 months: all UPI apps, if NPCI agrees.\nThe first check needs only the ID already on the screen. Later stages depend on results. We would ask SEBI’s Investor Protection and Education Fund.', 'Report section 10.'],
    [2, 'What could go wrong', 'Scammers may say: answer no. The screen still says: no green sign.\nFalse alarms cost time, but ban no one. Stop screens can be overridden; we would ask RBI that this alone not count against her. “Verified” never means the investment is safe.\nRUKO can fail too. Past a set limit of wrong answers, it halts itself and we publish why.', 'Our design, report section 10.'],
  ] },
};
let money = '';
window.DECK.forEach(slide => {
  slide.seconds = SECONDS[slide.id];
  for (const beat of slide.beats) {
    beat.was = money;
    money = beat.money ?? money;
    beat.money = money;
  }
});
