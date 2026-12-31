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

  globalThis.RUKO = { SUFFIXES, LIMIT, check, ask, tripped, maySilence, mayDo, sha256, rowHash, addRow, brokenAt };
})();
