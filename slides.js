// All on-screen words, the timings and the speaker notes. Facts come only from docs/FACTS.md and the
// wording follows report/report.md. Run `node check.mjs` after editing.

// TEAM: the one place for the names.
const TEAM = { team: '[Team name]', members: '[Member names]', mentor: '[Mentor name]', college: '[College name]' };

// MONEY: the line at the foot of the screen that follows Meera's one payment. A beat's `money` stays until
// another beat changes it ('' hides it); `moneyOn` waits for a cue of the beat's world step before it changes.
const PAY = 'Meera (hypothetical) · ₹50,000 · ';

// TIMINGS: how many seconds each beat plays before the next one starts. Twelve slides, twelve presses.
// A slide's last beat has no number: its finished picture stays until you press next.
// check.mjs refuses a number too short to read the words aloud slowly.
const SECONDS = {
  title:        [],
  cases:        [9, 10.5, 11, 7, 6.5, 10], // Meera, Gemini, agents, monitor, Mythos, email > recap
  gap:          [8, 7.5, 7.5, 6.5, 9, 5.2],     // reported, refunded, above ₹10,000, gaps 1-3 > gap 4
  ruko:         [9],                          // the stop > the idea
  solution:     [11, 11, 9.5, 8.5],         // check, three answers, pause, publish > rules
  resources:    [],
  stakeholders: [],
  regulation:   [10.5, 7.5],                   // binding, draft and live > missing
  policy:       [],
  risk:         [],
  impact:       [9, 10],                      // rollout, the range > as more people check
  end:          [],
};

// A slide is a list of beats. Each beat: world (a step of world/table.js), lines, say (what is spoken).
//   keep: true adds the lines to the beat before; still: true shows the step's end at once
//   speed: how fast the picture plays (by default fast enough to finish within the beat)
//   money, moneyOn: the payment line (above); hijack: the headline catches the loop from the cue 'takeover'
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
        say: 'Good morning. Our idea is RUKO, Hindi for stop: check who is behind a tip, pause before paying, and publish what failed, before money moves.',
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
      { world: 'cases.6', zone: 'left', money: PAY + 'about to send',
        say: 'Meet Meera, our made-up investor. A deepfake talks to her. She is about to press send.',
        lines: [
          ['h', 'A deepfake.\nMeera is about\nto send ₹50,000.', { on: 2 }],
          ['line', 'India’s National Stock Exchange has warned of deepfakes of its own chief.', { on: 3.6 }],
          ['src', 'NSE caution, 10 June 2024.', { on: 3.6 }],
          ['note', 'Meera (hypothetical)', { on: 2.4, pin: 'meera', xy: [0.41, 0.9], align: 'right', at: [-1.8, -2], bare: true }],
        ] },
      { world: 'cases.1', zone: 'low', hijack: true,
        say: 'Now the tools themselves. Gemini got stuck calling itself a disgrace, again and again.',
        lines: [
          ['kicker', 'Gemini, 2025', { on: 2.9 }],
          ['h', 'It kept repeating.', { on: 3 }],
          ['q', 'Google described it as a looping bug. It is not evidence of feelings.', { on: 4 }],
          ['src', 'Engadget, 8 Aug 2025.', { on: 4 }],
          ['sr', 'Reported text, repeating: “I am a disgrace to my profession.”'],
        ] },
      { world: 'cases.2', zone: 'low',
        say: 'OpenAI’s agents were set to chip software. They made poems, music, a virtual wedding, and small models they called a daughter.',
        lines: [
          ['mono', 'task: chip software', { on: 0.2, off: 'taskDark', pin: 'task', xy: [0.5, 0.45] }],
          ['kicker', 'OpenAI research model, 2026', { on: 0.5 }],
          ['h', '17 agents set their own goals.', { on: 0.7 }],
          ['q', 'Set to chip software, they made poems, music, a virtual wedding and small models they called a “daughter”.', { on: 2 }],
          ['q', 'A person opened the connection; the model did not break out.', { on: 3.2 }],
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
          ['h', 'Told in a test to try to escape, it did.', { on: 0.5 }],
          ['src', 'Anthropic system card, April 2026.', { on: 0.3 }],
        ] },
      { world: 'cases.5', zone: 'low',
        say: 'The researcher found out from an email, in a park, over a sandwich. Then, unasked, it posted the details.',
        lines: [
          ['mail', 'The researcher found out from an unexpected email,\nwhile eating a sandwich in a park.', { on: 0.5, xy: [0.5, 0.152] }],
          ['h', 'Then, unasked, it posted\nexploit details online.', { on: 2.2 }],
          ['q', 'The escape was requested as a test; the public posting was not.', { on: 2.2 }],
          ['src', 'Anthropic system card, April 2026, pp. 54-55.', { on: 2.2 }],
        ] },
      { world: 'cases.7', zone: 'recap', money: PAY + 'sent', moneyOn: 'send',
        say: 'Meera presses send. AI used against you, and AI that fails you. None of the three cases was in a securities market. So who stops it?',
        lines: [
          ['kicker', 'AI used against you', { on: 0.3 }],
          ['q', 'Deepfakes of NSE’s chief.', { on: 0.4 }],
          ['kicker', 'AI that fails you', { on: 0.8 }],
          ['q', 'Gemini: Google described it as a looping bug.\nIt is not evidence of feelings.', { on: 0.9 }],
          ['q', 'OpenAI’s agents: a person opened the connection;\nthe model did not break out.', { on: 1.1 }],
          ['q', 'Early Mythos: told in a test to try to escape.\nNobody asked it to post how.', { on: 1.3 }],
          ['q', 'None of the three was in a securities market. Anthropic says this\n“does not demonstrate the model fully escaping containment”.', { on: 1.6 }],
          ['src', 'NSE, 10 Jun 2024; Engadget, 8 Aug 2025; OpenAI, 23 Dec 2026; Anthropic system card, Apr 2026.', { on: 1.6 }],
          ['h', 'Who stops it?', { on: 'arrive' }],
        ] },
    ],
  },

  {
    id: 'gap', part: 'Lacunae Identified', title: 'Lacunae Identified',
    beats: [
      { world: 'gap.1', zone: 'centre', money: PAY + 'gone',
        say: 'Her money is gone. All cyber fraud, in three years: over fifty-six thousand crore rupees.',
        lines: [
          ['kicker', 'All cyber fraud, not only\ninvestment scams', { on: 0.4 }],
          ['kicker', 'more than', { on: 'count' }],
          ['big', '₹56,087 crore', { on: 'count', count: 'countEnd' }],
          ['line', 'reported, FY 2023-24 to 2025-26', { on: 1.4 }],
          ['src', 'MHA, Rajya Sabha Q.403, 22 July 2026.', { on: 1.4 }],
        ] },
      { world: 'gap.2', zone: 'left head',
        say: 'About 0.4% was refunded. More than 9,079 crore was frozen. Stop it first.',
        lines: [
          ['h', 'About 0.4% was refunded.', { on: 1.8 }],
          ['line', 'More than ₹56,087 crore reported', { on: 0.6, seen: true, small: true }],
          ['line', 'More than ₹206 crore refunded', { on: 'sliver', small: true }],
          ['line', 'More than ₹9,079 crore frozen (lien)', { on: 3, small: true }],
          ['q', 'Each window is about 1/272 of the money reported. The one still lit was refunded.', { on: 3, gl: true }],
          ['src', 'All cyber fraud. MHA, Rajya Sabha Q.403, 22 July 2026.', { on: 3 }],
        ] },
      { world: 'gap.2', zone: 'left head', keep: true,
        say: 'Nearly all the value is in payments above ten thousand rupees, where a pause helps.',
        lines: [
          ['line', 'Payments above ₹10,000 are about\n98.5% of reported fraud value.', { on: 0.3, small: true }],
          ['src', 'RBI (India’s central bank) discussion paper, 9 April 2026.', { on: 0.3 }],
        ] },
      { world: 'gap.3', zone: 'top',
        say: 'Four gaps. One: in SEBI’s draft, you are not told when AI stops.',
        lines: [
          ['q', 'More than ₹56,087 crore reported.\nMore than ₹9,079 crore frozen, more than ₹206 crore refunded.\nAbove ₹10,000: about 98.5% of fraud value.', { on: 0.2, seen: true }],
          ['src', 'All cyber fraud. MHA Q.403; RBI paper, 9 April 2026.', { on: 0.2, seen: true }],
          ['tag', 'Gap 1\nYou are not told when\nAI stops (draft of SEBI,\nthe market regulator)', { pin: 'hole1', row: 'hole1', follow: true, xy: [0.15, 0.82], at: [0, 1.6], on: 'finger' }],
        ] },
      { world: 'gap.4', zone: 'top', keep: true,
        say: 'Two: the draft asks for glitch and data breach reports; we found no fixed deadline or public register.',
        lines: [['tag', 'Gap 2\nWe found no fixed\nreporting deadline or\npublic register', { pin: 'hole2', row: 'hole1', follow: true, xy: [0.38, 0.8], at: [0, 1.6], on: 'finger' }]] },
      { world: 'gap.5', zone: 'top', keep: true,
        say: 'Three: we read chatbots and deepfakes as outside the rule.',
        lines: [['tag', 'Gap 3\nChatbots and fakes sit\noutside SEBI’s AI rule\n(our reading)', { pin: 'hole3', row: 'hole1', follow: true, xy: [0.62, 0.8], at: [0, 1.6], on: 'finger' }]] },
      { world: 'gap.6', zone: 'top', keep: true,
        say: 'Fourth: SEBI Check exists, but only helps if you know to use it. So who stops it?',
        lines: [['tag', 'Gap 4\nSEBI Check helps\nonly if you know\nto ask it', { pin: 'hole4', row: 'hole1', follow: true, xy: [0.85, 0.82], at: [0, 1.6], on: 'finger' }],
          ['line', 'Who stops it?', { on: 2.5 }]] },
    ],
  },

  {
    id: 'ruko', part: 'Idea Statement', title: 'Idea Statement: RUKO',
    beats: [
      { world: 'ruko.1', zone: 'cut', money: '', say: '(Silence. Wait for it.) Ruko.',
        lines: [
          ['deva', 'रुको', { on: 'ruko', xy: [0.5, 0.4185], at: [0, 6.74] }],
          ['latin', 'RUKO', { on: 'latin', xy: [0.5, 0.81] }],
          ['sr', 'RUKO, Hindi for stop.'],
        ] },
      { world: 'ruko.2', zone: 'left', money: PAY + 'rewind. This time she asks first', rewind: PAY + 'gone',
        say: 'Rewind. Same payment. This time, she asks first. RUKO checks who is behind an AI-made tip. If it cannot confirm them, it warns you and asks you to pause. AI failures are published. It never recommends a stock.',
        lines: [
          ['deva', 'रुको', { on: 0.2, small: true }],
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'RUKO checks who is really behind an AI-made tip.', { on: 1.2, small: true }],
          ['q', 'If it cannot confirm them, it warns you and asks you to pause. It never recommends a stock.', { on: 2.8 }],
        ] },
    ],
  },

  {
    id: 'solution', part: 'Solution Framework', title: 'Solution Framework',
    beats: [
      { world: 'solution.1', zone: 'left', speed: 0.3, money: PAY + 'she asks first',
        say: 'We follow the line back, to a door with no name on it. Check who: listed firm, own account, own channel.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '1 Check who,\nnot just pixels', { on: 0.4 }],
          ['line', 'Is the firm on SEBI’s public list?', { on: 1.5, small: true }],
          ['line', 'Is the money going to its own account? SEBI Check tells.', { on: 3.8, small: true }],
          ['line', 'Is the video on the official’s own channel, with its AI label?', { on: 6, small: true }],
          ['q', 'A detector only supports: on real 2024 deepfakes, open-source detectors’ accuracy score (AUC) fell about half.', { on: 8 }],
          ['src', 'SEBI list of registered intermediaries; SEBI press release 64/2025; IT Rules amendment, notified 10 Feb 2026; arXiv 2503.02857.', { on: 8 }],
        ] },
      { world: 'solution.5', zone: 'left', money: PAY + 'answer: Danger', moneyOn: 'danger',
        say: 'Three answers. Verified means a genuine identity, never a safe investment. Not verified: it cannot confirm. Danger: something contradicts. Hers says Danger.',
        lines: [
          ['kicker', 'Three answers', { on: 0.3 }],
          ['h', 'Verified', { on: 'verified', small: true }],
          ['line', 'Firm, account and channel match official records.', { on: 'verified', small: true }],
          ['h', 'Not verified', { on: 'notVerified', small: true }],
          ['line', 'RUKO cannot confirm one of them.', { on: 'notVerified', small: true }],
          ['h', 'Danger', { on: 'danger', small: true }],
          ['line', 'Something contradicts them.', { on: 'danger', small: true }],
          ['q', '“Verified” means the identity is genuine,\nnever that the investment is safe.', { on: 'hold' }],
        ] },
      { world: 'solution.2', zone: 'narrow', money: PAY + 'her choice', moneyOn: 'stopped',
        say: 'Second, pause. A stop screen in partner apps, a proposed one-hour bank delay, and she decides.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '2 Pause', { on: 0.4 }],
          ['line', 'RBI has proposed a one-hour bank delay above ₹10,000.', { on: 1 }],
          ['line', 'Partner apps would show a stop screen, at any amount.', { on: 3.2 }],
          ['line', 'A firm’s own AI tool halts at a set limit.', { on: 5.4 }],
          ['q', 'RUKO can only warn and ask. It cannot block a payment.', { on: 6.4 }],
          ['src', 'RBI paper, 9 April 2026.', { on: 1 }],
        ] },
      { world: 'solution.3', zone: 'column',
        say: 'Third, publish. Firms report serious failures within a day, and SEBI would run a public register.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', '3 Publish', { on: 0.4 }],
          ['line', 'Firms report serious AI failures to SEBI within 24 hours.', { on: 'row1' }],
          ['line', 'SEBI would run a public, anonymised register.', { on: 'row3' }],
          ['q', 'Failures that are not cyber attacks; the cyber agency CERT-In’s 6-hour rule stays.', { on: 'row3' }],
          ['src', 'CERT-In Directions, 28 April 2022.', { on: 'row3' }],
        ] },
      { world: 'solution.4', zone: 'column',
        say: 'Each warning sets one rule for firms’ AI tools.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'Each warning sets one rule', { on: 0.4 }],
          ['q', 'These rules are for firms’ AI tools, not for checks on tips.', { on: 1 }],
          ['tag', 'It repeats?\nHalt it.', { pin: 'seal1', xy: [0.55, 0.64], align: 'right', at: [-1.5, 0], on: 'rule1' }],
          ['tag', 'Alarm off?\nTwo people.', { pin: 'seal2', xy: [0.52, 0.37], align: 'right', at: [-1.5, 0], on: 'rule2' }],
          ['tag', 'More than asked?\nHard limits.', { pin: 'seal3', xy: [0.8, 0.86], align: 'right', at: [-1.5, 0], on: 'rule3' }],
        ] },
    ],
  },

  {
    id: 'resources', part: 'Resources Required', title: 'Resources Required',
    beats: [
      { world: 'resources.1', zone: 'narrow', money: PAY + 'waiting',
        say: 'A six-month pilot would cost about eighty lakh rupees, mostly ten people. We would ask NISM to train the volunteers.',
        lines: [
          ['kicker', 'Our proposal: a six-month pilot', { on: 0.5 }],
          ['h', '₹80 lakh', { on: 0.7 }],
          ['line', 'our planning estimate', { on: 1.7 }],
          ['q', 'Assumed costs, to be quoted properly. We would ask NISM to train the volunteers.', { on: 2.6 }],
          ['src', 'Our planning estimate, report section 5.', { on: 2.6 }],
          ['tag', 'Hardware\n₹10 lakh\ncloud and messaging', { xy: [0.975, 0.13], align: 'right', on: 3 }],
          ['tag', 'Software\n₹10 lakh\nWhatsApp and Saarthi,\nincident register, detector', { xy: [0.975, 0.34], align: 'right', on: 3.6 }],
          ['tag', 'People\n₹60 lakh\n10 people, 6 months:\n4 engineers, 2 fraud analysts,\n2 language and support,\n1 legal, 1 lead', { xy: [0.975, 0.61], align: 'right', on: 4.2 }],
        ] },
    ],
  },

  {
    id: 'stakeholders', part: 'Stakeholders and Regulators', title: 'Stakeholders and Regulators',
    beats: [
      { world: 'stakeholders.1', zone: 'holders',
        say: 'We would ask SEBI to own the rules, NISM to train, exchanges and brokers to show the stop, RBI, NPCI and banks to help apps act on warnings, and police to take 1930 cases.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['q', 'Roles we would request. None is agreed yet.\nI4C: cyber crime centre.\nCERT-In: cyber agency. NPCI: runs UPI.', { on: 0.4 }],
          ['src', '1930 helpline: MHA, Rajya Sabha Q.403.', { on: 0.4 }],
          ['tag', 'SEBI\nowns rules and register', { on: 'lock1', pin: 'holder1', align: 'left', xy: [0.045, 0.2], at: [0, -4.9] }],
          ['tag', 'NISM\ntrains volunteers', { on: 'lock2', pin: 'holder2', align: 'left', xy: [0.045, 0.45], at: [0, -4.9] }],
          ['tag', 'Exchanges and brokers\nshow the stop screen', { on: 'lock3', pin: 'holder3', align: 'left', xy: [0.045, 0.8], at: [0, -4.9] }],
          ['tag', 'RBI, NPCI and banks\nhelp apps act on warnings', { on: 'lock4', pin: 'holder4', align: 'right', xy: [0.96, 0.2], at: [0, -4.9] }],
          ['tag', 'I4C and police\nhandle 1930 cases', { on: 'lock5', pin: 'holder5', align: 'right', xy: [0.96, 0.45], at: [0, -4.9] }],
          ['tag', 'CERT-In\nhandles cyber attacks', { on: 'lock6', pin: 'holder6', align: 'right', xy: [0.96, 0.8], at: [0, -4.9] }],
        ] },
    ],
  },

  {
    id: 'regulation', part: 'Regulatory Perspective', title: 'Regulatory Perspective',
    beats: [
      { world: 'regulation.1', zone: 'top',
        say: 'Rule 16C makes firms answer for AI, not tell investors, as we read it. CERT-In wants cyber reports in six hours.',
        lines: [
          ['h', 'What exists, what is missing', { on: 0.3 }],
          ['q', 'Our reading: AI that simply fails is not clearly covered;\n16C sets no duty to tell investors.', { on: 1.4 }],
          ['src', 'SEBI Regulation 16C, from 10 Feb 2025; CERT-In, 28 April 2022; SEBI paper, 20 June 2025; SEBI press release 64/2025.', { on: 0.5 }],
          ['tag', 'Regulation 16C\nfirms “solely\nresponsible” for AI', { small: true, pin: 'foot1', row: 'foot1', follow: true, xy: [0.1, 0.8], at: [0, 5], on: 'gate1' }],
          ['tag', 'CERT-In\ncyber incidents:\nreport in 6 hours', { small: true, pin: 'foot2', row: 'foot1', follow: true, xy: [0.3, 0.8], at: [0, 5], on: 'gate2' }],
        ] },
      { world: 'regulation.2', zone: 'top', keep: true,
        say: 'SEBI’s AI paper is still a draft. Verified payment names and SEBI Check are live.',
        lines: [
          ['tag', 'Draft only\nkill switches optional.\nNo final guidelines found\nas of 28 Dec 2026', { small: true, pin: 'foot3', row: 'foot1', follow: true, xy: [0.5, 0.8], at: [0, 5], on: 'ghost' }],
          ['tag', 'Live\n“@valid” handles\nand SEBI Check', { small: true, pin: 'foot4', row: 'foot1', follow: true, xy: [0.7, 0.8], at: [0, 5], on: 'lit' }],
        ] },
      { world: 'regulation.3', zone: 'top', keep: true,
        say: 'Missing, as we read it: notice to you, a public register, a check that comes to you.',
        lines: [
          ['tag', 'Missing (our reading)\nnotice to you, a public\nregister, a check\nthat comes to you', { small: true, pin: 'foot5', row: 'foot1', follow: true, xy: [0.9, 0.8], at: [0, 5], on: 'open' }],
        ] },
    ],
  },

  {
    id: 'policy', part: 'Suggested Policy Changes', title: 'Suggested Policy Changes',
    beats: [
      { world: 'policy.1', zone: 'corner',
        say: 'We ask for five changes. We propose the first four for SEBI’s final AI guidelines.',
        lines: [
          ['kicker', 'Our proposals', { on: 0.3 }],
          ['h', 'Five changes', { on: 0.4 }],
          ['q', 'We propose the first four for SEBI’s final AI guidelines. CERT-In’s 6-hour rule stays.', { on: 'slam4' }],
          ['src', 'SEBI consultation paper, 20 June 2025.', { on: 'slam1' }],
          ['tag', 'Require the stop\ninvestor AI needs\na kill switch', { small: true, follow: true, pin: 'base1', row: 'base1', xy: [0.14, 0.82], at: [0, 3], on: 'slam1' }],
          ['tag', 'Tell the investor\nsay when an AI\ntool is paused', { small: true, follow: true, pin: 'base2', row: 'base1', xy: [0.32, 0.82], at: [0, 3], on: 'slam2' }],
          ['tag', 'Two people\nto switch off a\nsafety monitor', { small: true, follow: true, pin: 'base3', row: 'base1', xy: [0.5, 0.82], at: [0, 3], on: 'slam3' }],
          ['tag', '24-hour report\nand a register,\nfor failures that are\nnot cyber attacks', { small: true, follow: true, pin: 'base4', row: 'base1', xy: [0.68, 0.82], at: [0, 3], on: 'slam4' }],
          ['tag', 'Open SEBI Check\nby API, so apps\ncan ask it', { small: true, follow: true, pin: 'base5', row: 'base1', xy: [0.86, 0.82], at: [0, 3], on: 'slam5' }],
        ] },
    ],
  },

  {
    id: 'risk', part: 'Risk Mitigation', title: 'Risk Mitigation',
    beats: [
      { world: 'impact.2', zone: 'recap', money: PAY + 'she can still override',
        say: 'Now the power comes back. What could go wrong: false alarms, missed fakes, a whitelisting trick and ignored warnings. Verified never means the investment is safe.',
        lines: [
          ['h', 'What could go wrong', { on: 0.2 }],
          ['row', 'False alarms cost time, but ban no one.', { on: 'hold' }],
          ['row', 'Detectors miss, so no verdict rests on them alone.', { on: 'press1' }],
          ['row', 'Scammers may ask to be whitelisted; our warning names that trick.', { on: 'press2' }],
          ['row', 'Stop screens can be overridden.', { on: 4.2 }],
          ['q', '“Verified” means the identity is genuine, never that the investment is safe.', { on: 4.8 }],
          ['src', 'Our design, report section 9.', { on: 4.8 }],
        ] },
    ],
  },

  {
    id: 'impact', part: 'Impact and Feasibility', title: 'Impact and Feasibility',
    beats: [
      { world: 'impact.1', zone: 'recap', money: PAY + 'waiting',
        say: 'We start small: a ten-person team and partner brokers first. Later stages depend on the pilot.',
        lines: [
          ['kicker', 'Our proposal', { on: 0.3 }],
          ['h', 'Pilot first, then grow', { on: 0.4 }],
          ['row', '0 to 6 months: a 10-person team, partner brokers, 5,000 volunteers', { on: 'adv1' }],
          ['row', '6 to 12 months: more languages and payment apps', { on: 'adv2' }],
          ['row', '12 to 24 months: a national register', { on: 'adv3' }],
          ['q', 'Later stages depend on pilot results. We would ask NISM to train the volunteers.', { on: 4 }],
          ['src', 'Our rollout plan, report section 10.', { on: 4 }],
        ] },
      { world: 'estimate.1', zone: 'column',
        say: 'Our estimate, not a result: eleven to thirty-nine fewer successful scams in a hundred, partner apps only.',
        lines: [
          ['kicker', 'Our planning scenario, not a forecast', { on: 0.4 }],
          ['h', '11 to 39 in 100', { on: 0.8 }],
          ['line', 'fewer successful scams, for partner-app payments only', { on: 1.4 }],
          ['line', '40% checked × 80% flagged × 70% stop = about 22 in 100', { on: 2.4 }],
          ['q', 'All three are assumptions: a starting guess we vary from 20% to 70%, our target, and a guess. The pilot will measure each.', { on: 3.4 }],
          ['src', 'Our estimate, not a result. Report section 10.', { on: 3.4 }],
          ['tag', '20% checked: 11', { small: true, pin: 'g20', col: 'g20', xy: [0.82, 0.74], align: 'left', on: 'g1' }],
          ['tag', '40% checked: 22', { small: true, pin: 'g40', col: 'g20', xy: [0.82, 0.66], align: 'left', on: 'g2' }],
          ['tag', '70% checked: 39', { small: true, pin: 'g70', col: 'g20', xy: [0.82, 0.58], align: 'left', on: 'g3' }],
        ] },
      { world: 'estimate.2', zone: 'column', keep: true,
        say: 'The more people check, the fewer scams succeed. It counts scams, not rupees.',
        lines: [['q', 'Out of 100 scams that would have succeeded. It counts scams, not rupees.', { on: 0.4 }]] },
    ],
  },

  {
    id: 'end', title: 'Thank you',
    beats: [
      { world: 'end.1', zone: 'end', money: PAY + 'this time, still hers', moneyOn: 6.4,
        say: '(Hold on the window.) RUKO will not make AI safe. It adds one check and one pause before money moves. This time, our made-up Meera cancelled. Thank you.',
        lines: [
          ['h', 'RUKO will not make AI safe.', { on: 'words' }],
          ['line', 'It adds one check and one pause before money moves.', { on: 5.2 }],
          ['refs', 'Engadget, 8 Aug 2025 (Gemini bug)\nOpenAI, EIM-1 reports, Dec 2026\nAnthropic, Mythos system card, Apr 2026\nNSE caution on deepfakes, 10 Jun 2024\nMHA, Rajya Sabha Q.403, 22 Jul 2026\nSEBI list of registered intermediaries\nSEBI Regulations, reg. 16C\nCERT-In Directions, 28 Apr 2022\nSEBI AI/ML consultation, 20 Jun 2025\nSEBI press release 64/2025\nRBI paper on payment frauds, 9 Apr 2026\nIT Rules amendment, 10 Feb 2026\nDeepfake-Eval-2024, arXiv 2503.02857', { on: 7.6 }],
        ] },
    ],
  },
];
let money = '';
window.DECK.forEach(slide => {
  slide.seconds = SECONDS[slide.id];
  for (const beat of slide.beats) {
    beat.was = money;
    money = beat.money ?? money;
    beat.money = money;
  }
});
