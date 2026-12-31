// Every word the WORLD draws as scenery (all readable copy belongs to slides.js). check.mjs should scan this file.
// Invented for the picture; no real logs, commands, addresses or system names.
window.WORLD_WORDS = {
  loop: 'I am a disgrace to my profession. ',             // cases.1, the reported line, winding down the throat
  name: 'रुको',                                           // end.1: spelled by lit windows, seen from above
  // the street: plain, generic words on painted boards; no brand, party or faith
  signs: ['दवाखाना', 'किराना', 'चाय', 'मोबाइल', 'बैंक', 'मिठाई', 'कपड़े', 'नाश्ता', 'पुस्तकें', 'चश्मा', 'घड़ी', 'बर्तन', 'साइकिल', 'दर्ज़ी', 'फल सब्ज़ी', 'पानी बचाओ'],
  // slide 3: the four gaps, painted on what stands in the street. The payee is made up
  gap: {
    pay: { title: 'Pay', amount: '₹20,000', to: 'Sure Profit Club', id: 'another.madeup@examplebank', button: 'Pay now', mark: 'Illustration' },
    rule: ['Glitch?', 'Tell clients in 2 hours'], halted: 'STOPPED',
    chat: { name: 'AI adviser', ask: 'Which stock?', reply: 'Buy this one. Now.' },
    suspects: 'Known suspects', fresh: 'New account', tag: 'NEW',
    advice: 'AI advice', online: 'online',
  },
  review: ['automatic', 'review: off'],                   // solution.4: the monitor of cases.3, as its switch stood
  gates: ['16C', '2027', 'DRAFT', '@valid'],            // slide 8, the plates on the gates
  record: ['what failed', 'how it was stopped', 'what changed'], // solution.3, cut into the stones
  // the phone: our own mock-up, no real app, bank, logo or person
  phone: {
    mark: 'Illustration',
    reel: { caption: 'Guaranteed AI trading app', by: 'A forwarded reel' },
    ask: { name: 'RUKO', from: 'Forwarded reel', caption: 'Guaranteed AI trading app', ask: 'Who is behind this?' },
    checks: ['On SEBI’s public list', 'Account matches', 'Official’s own channel'],
    verified: ['Verified', 'Firm, account and channel match official records.'],
    unverified: ['Not verified', 'RUKO cannot confirm the account.'],
    danger: ['Danger', 'Not on the official’s own channel'],
    question: { ask: 'Is this for shares, funds or trading?', yes: 'Yes', no: 'No' },
    stop: { word: 'STOP', why: 'RUKO could not confirm who gets this money.', call: 'Call 1930', pay: 'Pay anyway' },
  },
  fragments: ['review', 'access', 'task', 'limit', 'refused', 'outbound', 'monitor', 'halt'],
};
