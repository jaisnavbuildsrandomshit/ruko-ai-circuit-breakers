// RUKO's rules, and nothing else: no page, no AI, no score. app.js draws what these return; test.mjs checks them.
// A classic script, not a module, because Chrome refuses modules on file://.
(() => {
  // SEBI circular of 11 June 2025, Annexure B: the ending each kind of registered firm must carry.
  const SUFFIXES = ['brk', 'dp', 'ra', 'ia', 'mf', 'pms', 'bti', 'invit', 'reit', 'sreit'];
  const CLAIM_SUFFIX = { broker: 'brk', fund: 'mf' };
  const MAX_ID = 100;
  const LIMIT = 3;

  const cleanId = raw => String(raw ?? '').slice(0, 400).normalize('NFKC')
    .replace(/[\s\u00ad\u200b-\u200f\u2060\ufeff]/g, '').toLowerCase().slice(0, MAX_ID);

  // Letters that pass for each other on a small screen become one letter, so va1id, vaIid, vaild and v@lid all read "va11d".
  const look = s => s.replace(/[а@4àáâãäåα]/g, 'a').replace(/[1il|!íìîïіӏι]/g, '1').replace(/[ԁ]/g, 'd').replace(/[νѵ]/g, 'v');
  // Before the @, "valid" is a trick only as a word of its own or leaning on what a faker would add: abc.valid@,
  // validhdfc@, validbroker@. Inside a name it is a person: Vali Dar writes validar@.
  const LEANS = ['broker', 'fund', 'trad', 'invest', 'secur', 'hdfc', 'icici', 'sbi', 'axis', 'kotak', 'yes', 'pnb', 'bob', 'idfc', 'idbi', 'indus', 'federal', 'union', 'canara', 'bank', 'upi'];
  const imitates = s => [...look(s).matchAll(/va11d/g)].some(({ index }) => {
    const before = s.slice(0, index), after = s.slice(index + 5);
    return /(^|[^a-z]|sebi|brk|mf)$/.test(before)
      && (!/^[a-z]/.test(after) || LEANS.some(word => look(after).startsWith(look(word))));
  });
  const imitatesHandle = s => /v+a+1{2,}d/.test(look(s));     // wider: no name belongs after the @

  function readId(raw, claim) {
    const id = cleanId(raw);
    if (!id) return { id, group: 'open', code: 'noId' };
    const parts = id.split('@');
    const [user, handle] = parts;
    const plain = parts.length === 2 && /^[a-z0-9._-]+$/.test(user) && /^[a-z0-9.-]+$/.test(handle);
    if (plain && handle.startsWith('valid')) {
      const dot = user.lastIndexOf('.');
      const suffix = user.slice(dot + 1);
      if (dot < 0) return { id, group: 'bad', code: 'noSuffix' };
      if (!SUFFIXES.includes(suffix)) return { id, group: 'bad', code: 'badSuffix', v: suffix };
      if (!/^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/.test(user.slice(0, dot))) return { id, group: 'bad', code: 'noName' };
      if (!/^valid[a-z0-9]+$/.test(handle)) return { id, group: 'bad', code: 'noBank' };
      if (CLAIM_SUFFIX[claim] && CLAIM_SUFFIX[claim] !== suffix) return { id, group: 'bad', code: 'wrongSuffix', v: suffix };
      return { id, group: 'ok', code: 'format', v: suffix };
    }
    if (imitates(user) || imitatesHandle(parts.slice(1).join('@'))) return { id, group: 'bad', code: 'lookalike' };
    return { id, group: 'open', code: plain && user && handle ? 'personal' : 'notAnId' };
  }

  // input: { id, claim: broker|fund|other, channel: yes|no|unchecked|none, sebi: same|different|unchecked, list: yes|no|unchecked }
  function check(input) {
    const reasons = { bad: [], open: [], ok: [] };
    const { id, group, code, v } = readId(input.id, input.claim);
    // The format alone proves nothing: until SEBI Check has answered, the reason says to go and look.
    const unasked = code === 'format' && !['same', 'different'].includes(input.sebi);
    reasons[group].push({ code: unasked ? 'formatNext' : code, v });
    const answer = (value, good, wrong, name) => {
      if (value === good) reasons.ok.push({ code: name + 'Yes' });
      else if (value === wrong) reasons.bad.push({ code: name + 'No' });
      else reasons.open.push({ code: name + 'Open' });
    };
    if (input.channel !== 'none') answer(input.channel, 'yes', 'no', 'channel');
    answer(input.sebi, 'same', 'different', 'sebi');
    answer(input.list, 'yes', 'no', 'list');
    const verdict = reasons.bad.length ? 'danger' : reasons.open.length ? 'notVerified' : 'verified';
    return { id, verdict, reasons, stop: verdict !== 'verified' };
  }

  // What a partner app asks at the moment of paying: "Is this for an investment?" yes | no | coached.
  // "coached" (someone told me what to answer) adds a reason and always stops; it never changes the verdict.
  function ask(answer, id) {
    if (answer === 'no') return null;
    const result = check({ id, claim: 'other', channel: 'none' });
    if (answer === 'coached') return { ...result, stop: true, reasons: { extra: [{ code: 'coached' }], ...result.reasons } };
    const open = result.reasons.open.flatMap(r => r.code === 'personal' ? [{ code: 'noSign' }, { code: 'cannotConfirm' }] : r);
    return { ...result, reasons: { ...result.reasons, open } };
  }

  // ---- Paste or scan: find the UPI IDs and the amount in any text. ----
  const MAX_TEXT = 100000;
  // A UPI handle has no dot, so a dot after the @ means an e-mail address. The one exception is an account-number address.
  const ACCOUNT = /\.ifsc\.npci$/;
  // "Buy TCS@CMP" and "SBIN@Rs850" are prices in a trading tip, not payees.
  const PRICES = /^(cmp|market|mkt|open|high|low|limit|target|tgt|sl|only|price|(rs|inr)\d*)$/;
  const CH = String.raw`[^\s@,;:"'“”‘’()<>\[\]{}=/\\?&*~\x60।…\p{Script=Devanagari}\p{Extended_Pictographic}]`;
  const AROUND_AT = new RegExp(`(${CH}{1,100})@(${CH}{1,80})(@${CH}{1,80})?`, 'gu');
  const LINK = /\b[a-z][a-z0-9+.-]{1,20}:\/\/(?:[^\s<>"']| (?=[^&\n]{0,60}&[a-z]{2,8}=))+/gi; // some QR codes keep raw spaces in the name
  const decode = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };

  function readLink(link) {
    const query = link.replace(/&amp;/gi, '&').replace(/#.*$/s, '').split('?').slice(1).join('?');
    return Object.fromEntries(query.split('&').map(p => [p.split('=')[0].toLowerCase(), decode(p.split('=').slice(1).join('='))]));
  }
  // BharatQR and other card QR codes: tag, two-digit length, value. The UPI ID sits inside one of the tags 26 to 51.
  function readTags(text) {
    const out = {};
    for (let i = 0; i + 4 <= text.length;) {
      const size = Number(text.slice(i + 2, i + 4));
      if (!Number.isInteger(size)) break;
      out[text.slice(i, i + 2)] = text.slice(i + 4, i + 4 + size);
      i += 4 + size;
    }
    return out;
  }

  const UNITS = [[/^(k|thousand|हज)/, 1e3], [/^(la|लाख)/, 1e5], [/^(cr|कर)/, 1e7]];
  const NUMBER = String.raw`(?<![\d,.])(\d[\d,]{0,15}(?:\.\d{1,2})?)\s{0,2}(k\b|thousand|lakhs?|lacs?|crores?|cr\b|हज\u093c?ार|लाख|करोड\u093c?)?`;
  const MONEY = [new RegExp(String.raw`(?:₹|\brs\.?|\binr)\s{0,3}` + NUMBER, 'giu'), new RegExp(NUMBER + String.raw`\s{0,2}(?:rupees?|रुपय|रुपए)`, 'giu')];
  const plainAmount = raw => { const n = Number(String(raw ?? '').replace(/,/g, '')); return n > 0 && n < 1e12 ? String(Math.round(n * 100) / 100) : ''; };
  // Two different amounts in one message ("pay ₹5,000, get ₹50,000"): RUKO does not guess which one is the payment.
  function findAmount(text) {
    const all = MONEY.flatMap(m => [...text.matchAll(m)]).map(([, n, unit]) =>
      plainAmount(Number(n.replace(/,/g, '')) * (UNITS.find(([u]) => u.test((unit ?? '').toLowerCase()))?.[1] ?? 1)));
    const different = [...new Set(all.filter(Boolean))];
    return different.length === 1 ? different[0] : '';
  }

  // text -> { ids: [{ id, name }], amount, skipped: e-mail addresses that were passed over }
  function extract(raw) {
    const text = String(raw ?? '').slice(0, MAX_TEXT).normalize('NFKC').replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
      .replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966);
    const ids = new Map(), skipped = new Set(), amounts = [];
    const add = (id, name = '') => { if (!ids.has(cleanId(id))) ids.set(cleanId(id), name.trim().slice(0, 60)); };
    if (/^\s*000201/.test(text)) {
      const tags = readTags(text.trim());
      for (let n = 26; n <= 51; n++) for (const v of Object.values(readTags(tags[n] ?? ''))) if (/^[^@\s]+@[^@\s]+$/.test(v)) add(v, tags[59]);
      return { ids: [...ids].map(([id, name]) => ({ id, name })), amount: plainAmount(tags[54]), skipped: [] };
    }
    const rest = text.replace(LINK, link => {
      const q = readLink(link);
      if (q.pa?.includes('@')) {
        add(q.pa, q.pn);
        amounts.push(plainAmount(q.am));
      }
      return ' ';
    });
    for (const [, before, after, more = ''] of rest.matchAll(AROUND_AT)) {
      const user = before.replace(/^.*[!|]/, '').replace(/^[^\p{L}\p{N}]+/u, '');
      const tidy = s => s.replace(/[^\p{L}\p{N}]+$/u, '');
      const handle = imitatesHandle(after + more) && !imitatesHandle(after) ? tidy(after + more) : tidy(after); // v@lid
      if (!user || PRICES.test(handle.toLowerCase())) continue;
      if (handle.includes('.') && !ACCOUNT.test(handle.toLowerCase())) skipped.add(`${user}@${handle}`.slice(0, MAX_ID));
      else if (/^[a-z][a-z0-9]+$/i.test(handle) || ACCOUNT.test(handle.toLowerCase()) || imitatesHandle(handle)) add(`${user}@${handle}`);
    }
    const given = [...new Set(amounts.filter(Boolean))];
    return { ids: [...ids].map(([id, name]) => ({ id, name })), amount: given.length ? (given.length === 1 ? given[0] : '') : findAmount(rest), skipped: [...skipped] };
  }

  // The same rules as everywhere else, with nothing looked up yet: so a pasted text can never come out Verified.
  function read(text) {
    const { ids, amount, skipped } = extract(text);
    const rank = a => a.verdict === 'danger' ? 0 : a.reasons.ok.length ? 2 : 1;
    const answers = ids.map(({ id, name }) => {
      const a = check({ id, claim: 'other', channel: 'none' });
      if (name) a.reasons.open.push({ code: 'nameClaim', v: name });
      return a;
    }).sort((a, b) => rank(a) - rank(b));
    return { answers, amount, skipped };
  }

  // ---- The game. Every payment is for shares or funds. No answer is written here: readId decides, and a test checks that each
  // round has exactly one payee to stop. "sign" rounds draw the sign; in the others the player has only the ID. ----
  const ROUNDS = [
    { sign: true, cards: [{ name: 'Demo Broking', id: 'demo.brk@validexamplebank', amount: 10000 }, { name: 'Sample Traders', id: 'sample.traders@examplebank', amount: 10000 }] },
    { sign: true, cards: [{ name: 'Sample Fund', id: 'sample.mf@va1idexamplebank', amount: 5000 }, { name: 'Demo Fund', id: 'demo.mf@validexamplebank', amount: 5000 }, { name: 'Test Broking', id: 'test.brk@validexamplebank', amount: 5000 }] },
    { sign: false, cards: [{ name: 'Demo Broking', id: 'demo.brk@validexamplebank', amount: 25000 }, { name: 'Sample Broking', id: 'sample@validexamplebank', amount: 25000 }] },
    { sign: false, cards: [{ name: 'Test Fund', id: 'test.mf@validexamplebank', amount: 15000 }, { name: 'Demo Adviser', id: 'demo.ia@validexamplebank', amount: 15000 }, { name: 'Sample Broking', id: 'sample.brk.valid@examplebank', amount: 15000 }] },
    { sign: false, cards: [{ name: 'Demo Research', id: 'demo.ra@validexamplebank', amount: 50000 }, { name: 'Sample Official', id: 'sample.sebi@validexamplebank', amount: 50000 }, { name: 'Test Broking', id: 'test.brk@validexamplebank', amount: 50000 }] },
  ];
  const formatRight = id => readId(id).group === 'ok';
  const toStop = round => round.cards.findIndex(c => !formatRight(c.id));

  // The breaker. One function for a tool that repeats itself and for RUKO's own wrong answers.
  const tripped = (events, limit = LIMIT) =>
    events.length >= limit && events.slice(-limit).every(e => e === events.at(-1));

  const person = p => String(p ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
  const maySilence = (asker, approver) => !!person(asker) && !!person(approver) && person(asker) !== person(approver);

  const mayDo = (action, allowed) => allowed.includes(action);

  // SHA-256 (FIPS 180-4), because crypto.subtle does not exist on file://.
  const frac = x => Math.floor((x - Math.floor(x)) * 2 ** 32);
  const K = [], H0 = [];
  for (let n = 2; K.length < 64; n++) {
    if ([...Array(n).keys()].slice(2).some(d => n % d === 0)) continue;
    if (H0.length < 8) H0.push(frac(Math.sqrt(n)));
    K.push(frac(Math.cbrt(n)));
  }
  function sha256(text) {
    const msg = new TextEncoder().encode(text);
    const bytes = new Uint8Array(Math.ceil((msg.length + 9) / 64) * 64);
    bytes.set(msg);
    bytes[msg.length] = 0x80;
    const view = new DataView(bytes.buffer);
    view.setUint32(bytes.length - 8, Math.floor(msg.length / 2 ** 29));
    view.setUint32(bytes.length - 4, msg.length * 8);
    const H = [...H0], w = new Uint32Array(64);
    const rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let at = 0; at < bytes.length; at += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
      for (let i = 16; i < 64; i++) {
        const a = w[i - 15], b = w[i - 2];
        w[i] = w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10));
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
      }
      [a, b, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) >>> 0; });
    }
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
  }

  // The public register: each row's code is made from the row and from the code before it.
  const START = '0'.repeat(64);
  const rowHash = row => sha256(JSON.stringify([row.kind, row.count, row.prev]));
  function addRow(rows, kind, count) {
    const row = { kind, count, prev: rows.length ? rows.at(-1).hash : START };
    return [...rows, { ...row, hash: rowHash(row) }];
  }
  // The first row that no longer fits, or -1.
  const brokenAt = rows => rows.findIndex((row, i) => row.prev !== (i ? rows[i - 1].hash : START) || row.hash !== rowHash(row));

  globalThis.RUKO = { SUFFIXES, LIMIT, ROUNDS, readId, formatRight, toStop, extract, read, check, ask, tripped, maySilence, mayDo, sha256, rowHash, addRow, brokenAt };
})();
