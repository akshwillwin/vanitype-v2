// The reading engine. Pure logic, no DOM. It lines up recognised words with
// the target passage, one by one, and decides when a student has stumbled.
//
//   interim(words, now, alts) live (not yet final) words → commits clear matches
//                  at once (an exact match even as the newest word), so
//                  highlighting keeps up word by word, and flags a wrong word
//                  the moment the student has moved past it (red, then the hint)
//   final(words, now, alts) final words → reconciles with what interim already
//                  committed, then runs full matching (stumbles, skips) on the rest
//   feed(words)    full matching on a batch of words → events
//   choose(alts)   picks the recogniser alternative that fits the passage best
//   preview(words) interim words → how far ahead to light up provisionally
//   tick(now)      stall / pause detection → event or null
//   skip()         student chose to move on from the hinted word
//   noteGap(ms)    the recogniser was deaf for ms (a session restart): the
//                  words read in that gap were never heard, so they are not
//                  the student's skip
//
// Two layers of matching:
//   grading  strong / close / lenient: is this word read right? Tricky
//            vocabulary stays strict here, so "glue" never passes for "glucose".
//   tracking track(): where is the student? A Levenshtein / Jaro-Winkler blend
//            at FUZZY_THRESHOLD (0.7) moves a pointer with a small look-ahead
//            window (skipped words) and look-behind window (re-reading), so the
//            pointer never gets stuck on one word the recogniser spelled oddly.

import { FILLERS, FUZZY_THRESHOLD, STOPWORDS, fuzzy, homophone, isLatin, numberToWords, phoneticKey, similarity, skeleton } from './text.js';

export const LOOKAHEAD = 5;  // tokens past the cursor searched for a skip
export const LOOKBEHIND = 6; // tokens behind the cursor searched for a re-read
const ALT_MARGIN = 0.5;      // a lower-ranked alternative must fit this much better
const MISREAD_CONFIDENCE = 0.6; // below this a final is too unsure to call a word misread
const GAP_MS_PER_WORD = 300; // a fast young reader: words that fit in a deaf gap
const GAP_MAX_WORDS = 8;
const GAP_END_MS = 1500;     // gap swallowed the passage's last words, then silence: done
const START_WORDS = 2;      // words at the very start that may be read before the recogniser hears
const CARD_MAX_WORDS = 16;   // words a reader may read on, unheard, while a card is open

const LEVELS = {
  lenient: { strong: 0.72, dict: 0.8, hint: 0.62, phon: 0.75 },
  standard: { strong: 0.78, dict: 0.84, hint: 0.68, phon: 0.8 },
  strict: { strong: 0.85, dict: 0.9, hint: 0.78, phon: 0.88 },
};

const SKIP_WORDS = new Set(['skip', 'next', 'pass', 'skipit', 'आगे', 'छोड़ो', 'छोड़ो', 'ಮುಂದೆ', 'அடுத்து', 'পরের']);
const REPEAT_WORDS = new Set(['repeat', 'again', 'replay', 'phirse', 'dobara', 'दोबारा', 'फिर', 'ಮತ್ತೆ', 'மீண்டும்', 'আবার']);

const len = (s) => Array.from(s).length;

export class Aligner {
  constructor(tokens, { strictness = 'standard', now = Date.now(), quietMisreads = false, steady = false, hearEnd = false } = {}) {
    this.tokens = tokens;
    this.n = tokens.length;
    this.status = new Array(this.n).fill('pending');
    this.heard = new Array(this.n).fill(null);
    this.cursor = 0;
    this.mode = 'read';
    this.hint = null;
    this.pending = null;
    this.stray = 0;
    this.lastProgress = now;
    this.started = false;
    this.th = LEVELS[strictness] || LEVELS.standard;
    // Browser speech recognition mishears 10-20% of a child's words. Unless the
    // teacher picked "strict", an ordinary word that does not match is taken as
    // misheard when the reading carries straight on (see resync); only the tricky
    // vocabulary being taught, and a real stall, open a correction.
    this.strictness = strictness;
    this.forgiving = strictness !== 'strict';
    // A recogniser too unreliable to tell a misread from a mishearing (Apple's,
    // on iPhone and iPad: "salon" for "sailors used", "pool" for "however"):
    // an ordinary word heard as another word is not marked red. Tricky words
    // still get their card, and skipped words are still marked.
    this.quietMisreads = quietMisreads && this.forgiving;
    // A demo laptop on an online recogniser that drifts (the ?fast link): an
    // ordinary word that never lines up waits for the reading to line up again
    // further on instead of opening a card. Tricky words still get their card.
    this.steady = !!steady && this.forgiving;
    // The reading ends only once the last sentence was really heard: never
    // because an unheard gap or misheard words carried the pointer to the end
    // (?fast on a demo laptop, where the quiz opening early is the worst case).
    this.hearEnd = !!hearEnd;
    this.log = [];
    this.utt = null; // token range committed from the current live utterance
    this.liveErr = null; // a wrong word seen in the live transcript, not yet confirmed
    this.gap = null; // { words, at }: words that may have been read while the recogniser was deaf
    this.carry = null; // token where the last final stopped short of words already lit (see uttStart)
    this.lastCard = null; // the word of the last card closed without being read (see rereadAt)
    this.unheard = 0; // words accepted because they fell into a deaf gap
    this.inGap = new Array(this.n).fill(false);
  }

  // ── recogniser restart gaps ────────────────────────────────────────────
  // Android Chrome ends the session after almost every phrase and is deaf
  // until the next one starts. Only the very next placement may step over
  // that many words; once the reader is placed again the allowance is gone,
  // so a real skip later in the phrase is still caught.
  // A correction card is a deaf gap too: the mic is muted while the coach
  // speaks, then listens only for the card's word, so a reader who carries on
  // is not followed (see skip and feedHint). end: may the gap finish the
  // reading if it swallowed the last words?
  // since: for a card, when it opened; the allowance then keeps growing until
  // the reader is placed, because Chrome drops the phrase it had going when
  // the mic comes back, so words read after the card closed can be lost too.
  noteGap(ms, now = Date.now(), { max = GAP_MAX_WORDS, end = true, since = 0 } = {}) {
    if (this.mode !== 'read' || this.done || !(ms > 0)) return;
    const words = Math.min(max, Math.ceil(ms / GAP_MS_PER_WORD) + 1);
    this.gap = { words, at: now, ms, end, since, max };
  }

  // a card's allowance: every word that could have been read since it opened
  growGap(now) {
    const g = this.gap;
    if (g?.since) g.words = Math.min(g.max, Math.ceil((now - g.since) / GAP_MS_PER_WORD) + 1);
  }

  // Can the pointer jump from the cursor to k because of the gap?
  gapCovers(k) { return !!this.gap && k > this.cursor && k - this.cursor <= this.gap.words; }

  // step over the unheard words up to (not including) k: read, not skipped
  stepGap(k, now) {
    while (this.cursor < k) { this.mark(this.cursor, 'correct'); this.inGap[this.cursor] = true; this.unheard++; this.advance(now); }
    this.gap = null;
  }

  // Just after a gap: does ws[i] really place the reader at the cursor? The
  // word must fit there AND the next word must follow on (the passage may
  // repeat the word just after the gap: "…a river is born. The river…").
  placedHere(ws, i) {
    const c = this.cursor;
    if (this.concatMatch(this.tokens[c], ws, i)) return true;
    if (!this.confirms(c, ws, i)) return false;
    return i + 1 >= ws.length || c + 1 >= this.n || this.track(this.tokens[c + 1], ws[i + 1]);
  }

  // how far ahead a skip may be searched for right now
  get ahead() { return this.gap ? Math.max(LOOKAHEAD, this.gap.words + 1) : LOOKAHEAD; }

  get done() { return this.cursor >= this.n; }

  // first token of the passage's last sentence
  lastSentenceStart() {
    for (let j = this.n - 1; j > 0; j--) if (/[.!?।"”]$/.test(this.tokens[j - 1].display)) return j;
    return 0;
  }

  // was any word of the last sentence really heard (not stepped over in a gap,
  // not a misheard guess)?
  endHeard() {
    for (let j = this.lastSentenceStart(); j < this.n; j++) {
      const t = this.tokens[j], w = this.heard[j];
      if (!w || this.inGap[j] || this.status[j] !== 'correct' || t.isStop) continue;
      if (this.exact(t, w) || this.heardLike(t, w)) return true;
    }
    return false;
  }

  // hearEnd: the pointer reached the end but the last sentence was never heard.
  // Put the pointer back at the start of that sentence and keep listening.
  // Returns true when it did.
  reopenEnd(now = Date.now()) {
    if (!this.hearEnd || !this.done || this.endHeard()) return false;
    const k = this.lastSentenceStart();
    for (let j = k; j < this.n; j++) { this.status[j] = 'pending'; this.heard[j] = null; this.inGap[j] = false; }
    this.cursor = k;
    this.mode = 'read';
    this.hint = null; this.pending = null; this.liveErr = null; this.gap = null; this.utt = null; this.carry = null;
    if (this.swap && this.swap.index >= k) this.swap = null;
    this.lastProgress = now;
    this.log.push({ t: now, type: 'reopened', index: k });
    return true;
  }

  // ── matching primitives ────────────────────────────────────────────────
  // Exact (or listed spelling / homophone) match on a word of 3+ letters.
  exact(tok, w) {
    if (!tok || !w || len(tok.norm) < 3) return false;
    return w === tok.norm || !!tok.alts?.includes(w) || homophone(tok.norm, w);
  }

  strong(tok, w) {
    if (!tok || !w) return false;
    const t = tok.norm;
    if (w === t || tok.alts?.includes(w) || homophone(t, w)) return true;
    if (/^\d+$/.test(t) || /^\d+$/.test(w)) return false;
    const s = similarity(t, w);
    if (!isLatin(t)) {
      if (skeleton(t) === skeleton(w)) return true;
      return s >= (len(t) <= 3 ? 0.66 : this.th.strong - 0.04);
    }
    const L = t.length;
    const pk = phoneticKey(t), pw = phoneticKey(w);
    if (L <= 3) return pk === pw && w.length <= 4;
    // same sound-skeleton AND similar length/spelling (stops "ferti" ≈ "fourth")
    if (pk === pw && Math.abs(w.length - L) <= Math.max(2, Math.round(L * 0.3)) && s >= 0.6) return true;
    const th = tok.isDict ? this.th.dict : this.th.strong;
    if (s >= Math.max(th, L <= 5 ? 0.75 : 0)) return true;
    return L >= 5 && s >= 0.6 && similarity(pk, pw) >= (tok.isDict ? this.th.phon + 0.08 : this.th.phon);
  }

  attempt(tok, w) {
    const t = tok.norm;
    if (!isLatin(t)) return similarity(t, w) >= 0.4 || (len(w) >= 2 && t.startsWith(w.slice(0, 2)));
    if (similarity(t, w) >= 0.45) return true;
    if (similarity(phoneticKey(t), phoneticKey(w)) >= 0.6) return true;
    return t.length >= 6 && w.length >= 3 && t.startsWith(w.slice(0, 3));
  }

  lenient(tok, w) {
    if (this.strong(tok, w)) return true;
    const t = tok.norm;
    if (similarity(t, w) >= this.th.hint) return true;
    if (isLatin(t) && similarity(phoneticKey(t), phoneticKey(w)) >= 0.75) return true;
    return len(w) >= Math.ceil(len(t) * 0.75) && t.startsWith(w);
  }

  // Accent tier for ordinary words: small sound shifts that recognisers turn
  // into neighbouring spellings ("cold" for "called", "plans" for "plants").
  // Tricky vocabulary words are deliberately excluded: those are being taught.
  close(tok, w) {
    if (!tok || !w || tok.isDict) return false;
    const t = tok.norm;
    if (/^\d+$/.test(t) || /^\d+$/.test(w)) return false;
    const s = similarity(t, w);
    if (!isLatin(t)) return len(t) >= 3 && (s >= 0.6 || similarity(skeleton(t), skeleton(w)) >= 0.75);
    if (t.length <= 3) return false;
    if (s >= 0.6) return true;
    return s >= 0.45 && similarity(phoneticKey(t), phoneticKey(w)) >= 0.75;
  }

  // Names (people, places) are never marked wrong for accent: any reasonable
  // attempt passes. Recognisers mangle Indian names far more than readers do.
  nameOk(tok, w) {
    if (!tok?.isName || !w) return false;
    if (this.strong(tok, w) || this.attempt(tok, w)) return true;
    const a = phoneticKey(tok.norm), b = phoneticKey(w);
    return !!a && a[0] === b[0] && Math.abs(len(w) - len(tok.norm)) <= 3;
  }

  // Can the word(s) at ws[i] be accepted for the token at the cursor?
  // Returns { words, tokens } consumed, or null.
  acceptAt(ws, i) {
    const c = this.cursor, t = this.tokens[c], w = ws[i];
    if (!t || !w) return null;
    if (this.strong(t, w)) return { words: 1, tokens: 1, heard: w };
    const extra = this.concatMatch(t, ws, i);
    if (extra) return { words: extra + 1, tokens: 1, heard: ws.slice(i, i + extra + 1).join(' ') };
    const t1 = this.tokens[c + 1];
    if (this.pairAt(c, w)) return { words: 1, tokens: 2, heard: w };
    if (t.isStop && t1 && (this.strong(t1, w) || this.pairAt(c + 1, w))) return { words: 0, tokens: 1, heard: null }; // dropped "the"/"a" ("a newshore")
    if (t.isName && (this.nameOk(t, w) || (t1 && ws[i + 1] && this.strong(t1, ws[i + 1])) || (t1 && this.strong(t1, w)))) {
      return t1 && this.strong(t1, w) ? { words: 0, tokens: 1, heard: null } : { words: 1, tokens: 1, heard: w };
    }
    if (this.close(t, w)) return { words: 1, tokens: 1, heard: w };
    return null;
  }

  // two tokens heard as one word ("newshore" for "new shore")
  pairAt(j, w) {
    const t = this.tokens[j], t1 = this.tokens[j + 1];
    if (!(t && t1 && w)) return false;
    if (this.strong({ ...t, norm: t.norm + t1.norm, isDict: t.isDict || t1.isDict }, w)) return true;
    // the first word whole, the second misheard in the run ("northport" for
    // "north pole"); never a tricky second word, nor "the"/"a" (anything fits)
    const rest = w.slice(t.norm.length);
    return this.forgiving && !t1.isDict && !t1.isStop && len(t.norm) >= 3 && w.startsWith(t.norm) && len(rest) >= 2 && this.heardLike(t1, rest);
  }

  concatMatch(tok, words, i, fn = this.strong.bind(this)) {
    // "photo synthesis" → photosynthesis (recognisers often split long words)
    const max = tok.norm.length >= 10 ? 3 : 2;
    let joined = words[i];
    for (let k = 1; k < max && i + k < words.length; k++) {
      joined += words[i + k];
      if (fn(tok, joined)) return k; // extra words consumed
    }
    return 0;
  }

  // ── tracking (where is the student?) ───────────────────────────────────
  // 1 for a graded match, the fuzzy score for a near one, 0 for none.
  // Tricky words and very short words only track on a graded match.
  trackScore(tok, w) {
    if (!tok || !w) return 0;
    if (this.strong(tok, w)) return 1;
    if (tok.isDict || len(tok.norm) < 4 || len(w) < 3) return 0;
    if (/^\d+$/.test(w)) return 0;
    const f = fuzzy(tok.norm, w);
    return f >= FUZZY_THRESHOLD ? f : 0;
  }

  track(tok, w) { return this.trackScore(tok, w) > 0; }

  // Is w a re-reading of one of the few words just before token j? Students
  // often go back a word or two; that is never an error. (PR #1)
  rereadOf(j, w) {
    for (let k = j - 1; k >= Math.max(0, j - 3); k--) if (this.strong(this.tokens[k], w)) return true;
    return false;
  }

  // Does word ws[i] firmly place the reader at token j? A stop word ("the",
  // "a") matches almost anywhere, so it needs the next word to agree as well.
  confirms(j, ws, i) {
    const t = this.tokens[j];
    if (!t || !ws[i]) return false;
    if (!t.isStop && this.concatMatch(t, ws, i)) return true; // "can not" for "cannot"
    if (!this.strong(t, ws[i])) return false;
    if (!t.isStop && len(ws[i]) >= 3) return true;
    return i + 1 < ws.length && j + 1 < this.n && this.strong(this.tokens[j + 1], ws[i + 1]);
  }

  // The word at the cursor did not match, but did the reading carry straight
  // on? Finds the smallest step where the passage picks up again: a word held
  // up by a false start ("fl… flew"), one word heard as one or as two ("the
  // matter" for "stomata"), two heard as one ("withdraps" for "which traps"),
  // or two in a row misheard. Returns { words, tokens } to step over, or null.
  resync(ws, i) {
    const c = this.cursor;
    const STEPS = [[1, 0], [2, 0], [1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [3, 3]];
    for (const [a, b] of STEPS) {
      if (i + a >= ws.length || c + b >= this.n) continue;
      if (this.confirms(c + b, ws, i + a)) return { words: a, tokens: b };
    }
    return null;
  }

  // Step over what resync found. An ordinary word that sounds like what was
  // heard is accepted as misheard; a clearly different word ("banana" for
  // "water") is a misreading, marked red and kept for the report, but without
  // a card that stops the reader. A tricky word in the way is never waved
  // through: it opens the correction. Returns its index, or -1.
  stepOver(ws, i, step, now) {
    const heard = ws.slice(i, i + step.words);
    // one word heard as two, or two as one: judge them joined up
    const joined = step.tokens > 0 && step.words !== step.tokens
      && this.heardLike({ norm: this.tokens.slice(this.cursor, this.cursor + step.tokens).map((t) => t.norm).join('') }, heard.join(''));
    for (let k = 0; k < step.tokens; k++) {
      const j = this.cursor;
      const h = heard[Math.min(k, step.words - 1)];
      const like = step.words === step.tokens ? this.heardLike(this.tokens[j], h) : heard.some((x) => this.heardLike(this.tokens[j], x));
      if (this.tokens[j].isDict && !(this.steady && (joined || like) && h)) return j;
      if (joined || like) this.mark(j, 'correct', h);
      else this.misread(j, h, now);
      this.advance(now);
    }
    return -1;
  }

  // Could the recogniser have turned this word into w? Stop words and names
  // always could; other words need w to sound something like them.
  heardLike(tok, w) {
    if (!w || tok.isStop || tok.isName) return true;
    if (this.strong(tok, w) || this.close(tok, w)) return true;
    const t = tok.norm;
    if (!isLatin(t)) return this.attempt(tok, w);
    // sound keys fold every vowel together ("banana" ≈ "human" there), so a
    // borderline sound match must also start with the same sound ("hairy" for
    // "heavy" is a mishearing; "banana" for "contain" is not)
    const pt = phoneticKey(t), pw = phoneticKey(w), ps = similarity(pt, pw);
    if (similarity(t, w) >= 0.45 || ps >= 0.7 || (ps >= 0.6 && pt[0] === pw[0])) return true;
    return t.length >= 6 && w.length >= 3 && t.startsWith(w.slice(0, 3));
  }

  // an ordinary word read as a different word: red, in the report, no card
  misread(j, heard, now) {
    // ?fast: the same clearly different word heard again for the next words
    // ("chocolates" for "hand", then for "pumps"): a reader testing the app or
    // really misreading, never the recogniser guessing. Flag it (see final).
    if (this.quietMisreads && this.steady) {
      const stem = String(heard || '').replace(/s$/, '').replace(/e$/, '');
      const t = this.tokens[j];
      const clear = stem.length >= 3 && !/\d/.test(heard) && !STOPWORDS.has(heard) && !t.isStop && !t.isDict && !t.isName && !this.heardLike(t, heard)
        && !(this.lastConfidence != null && this.lastConfidence < MISREAD_CONFIDENCE);
      this.missHist = (this.missHist || []).filter((m) => j - m.index <= 6);
      if (clear && this.missHist.some((m) => m.stem === stem && m.index < j)) this.repeatMiss = { index: j, heard };
      if (clear) this.missHist.push({ index: j, stem });
    }
    // wait for the next word to line up before calling it ("on the living room",
    // with nothing after it that fits, is the recogniser drifting)
    if (this.quietMisreads && this.steady && this.clearSwap(j, heard)) this.swap = { index: j, heard };
    if (this.quietMisreads) { this.mark(j, 'correct', heard); this.log.push({ t: now, type: 'misheard', index: j, heard }); return; }
    this.mark(j, 'skipped', heard);
    this.log.push({ t: now, type: 'unclear', index: j, heard });
  }

  // Stepping past token j without hearing it: stop words and names always pass;
  // when forgiving, so does an ordinary word we last heard a guess for (it was
  // most likely said and misheard, not skipped).
  skipQuietly(j) {
    const t = this.tokens[j];
    if (t.isStop || t.isName) return true;
    // the very first words, before anything was heard: recognisers wake late
    // (Apple's took 1.5 s), so they were most likely read, not skipped
    if (!this.started && j < START_WORDS && !t.isDict) return true;
    return this.forgiving && !t.isDict && this.pending?.index === j && this.heardLike(t, this.pending.heard);
  }

  // An ordinary word was left waiting at the end of the last batch. If the new
  // words carry on just after it, it was said: accept it and move on.
  settlePending(ws, now) {
    const p = this.pending;
    if (!p || !this.forgiving || p.index !== this.cursor || this.tokens[p.index].isDict) return false;
    for (let b = 1; b <= 3; b++) {
      for (let a = 0; a <= 1; a++) {
        if (!this.confirms(p.index + b, ws, a)) continue;
        if (this.tokens.slice(p.index + 1, p.index + b).some((t) => t.isDict)) return false;
        for (let k = 0; k < b; k++) {
          const j = this.cursor;
          if (k === 0 && !this.heardLike(this.tokens[j], p.heard)) this.misread(j, p.heard, now);
          else this.mark(j, 'correct', k === 0 ? p.heard : null);
          this.advance(now);
        }
        this.pending = null;
        return true;
      }
    }
    return false;
  }

  // Did the student skip ahead? Search a few tokens past the cursor for the
  // word just heard. A near (fuzzy) hit must be backed by the next word, and
  // one of the two must be a graded match, so a single stray word never drags
  // the pointer forward. live=true (interim) always wants that second word.
  jumpAt(ws, i, live = false) {
    const c = this.cursor, w = ws[i], next = ws[i + 1];
    const back = this.rereadOf(c, w); // "into" ≈ "and" ahead never beats a word just read
    for (let k = c + 1; k <= Math.min(this.n - 1, c + this.ahead); k++) {
      const tk = this.tokens[k], tn = this.tokens[k + 1];
      if (back && tk.norm !== w) continue;
      if (this.strong(tk, w)) {
        if (!live && len(w) >= 4) return k;
        if (!tn) { if (len(w) >= 4) return k; continue; }
        if (next && this.track(tn, next)) return k;
        // after a deaf gap one misheard word may follow ("plants go away" for
        // "plants grow away"): the word after it agreeing is enough
        if (this.gap && len(w) >= 4 && ws[i + 2] && this.tokens[k + 2] && this.strong(this.tokens[k + 2], ws[i + 2])) return k;
      } else if (tn && next && this.track(tk, w) && this.strong(tn, next)) {
        return k;
      }
    }
    return -1;
  }

  // Did the student go back to re-read? Words that line up with the last few
  // tokens are accepted without penalty. One or two words back needs a graded
  // match; further back also needs the next word to follow on.
  // Returns how many words were re-read (0 = not a re-read); words at or past
  // `limit` are only used to confirm, never consumed.
  rereadAt(ws, i, limit = ws.length) {
    const c = this.cursor, w = ws[i];
    // another try at the word of a card just closed ("this possible" for
    // "dispersal", said after tapping skip): it is not a wrong next word
    const lc = this.lastCard;
    if (lc != null && c > lc && c - lc <= 3) {
      const tok = this.tokens[lc];
      for (const n of [2, 1]) {
        if (i + n > limit) continue;
        const part = ws.slice(i, i + n);
        if (part.includes(this.heard[lc]) || this.lenient(tok, part.join('')) || this.attempt(tok, part.join(''))) return n;
      }
    }
    let from = -1;
    for (let b = c - 1; b >= Math.max(0, c - LOOKBEHIND); b--) {
      if (!this.strong(this.tokens[b], w)) continue;
      if (b >= c - 2 || (i + 1 < ws.length && this.track(this.tokens[b + 1], ws[i + 1]))) { from = b; break; }
    }
    if (from < 0) return 0;
    let j = from, k = i;
    while (k < limit && j < c && this.track(this.tokens[j], ws[k])) { k++; j++; }
    return Math.max(1, k - i);
  }

  // How well a word list lines up with the passage from where this utterance
  // began: a pointer walk with the same look-ahead window. Used to rank the
  // recogniser's alternatives: a word the grader accepts scores 1, a word the
  // pointer can only roughly follow 0.3, an unplaceable word -0.5.
  fitScore(tok, w) {
    if (!tok || !w) return 0;
    if (this.strong(tok, w) || this.close(tok, w) || this.nameOk(tok, w)) return 1;
    return this.track(tok, w) ? 0.3 : 0;
  }

  fit(rawWords) {
    const ws = rawWords.filter((w) => w && !FILLERS.has(w));
    let j = this.utt ? this.utt.start : this.cursor;
    let score = 0;
    for (let i = 0; i < ws.length && j < this.n; i++) {
      const w = ws[i], t = this.tokens[j];
      const s = this.fitScore(t, w);
      if (s) { score += s; j++; continue; }
      const extra = this.concatMatch(t, ws, i);
      if (extra) { score += 1; j++; i += extra; continue; }
      let found = -1, got = 0;
      for (let k = j + 1; k <= Math.min(this.n - 1, j + LOOKAHEAD); k++) {
        got = this.fitScore(this.tokens[k], w);
        if (got) { found = k; break; }
      }
      if (found > 0) {
        const missed = this.tokens.slice(j, found).filter((x) => !x.isStop).length;
        score += got - 0.4 * missed;
        j = found + 1;
        continue;
      }
      score -= 0.5;
    }
    return score;
  }

  // Pick the alternative (best first, as words or { words }) that fits best.
  // The recogniser's top guess stays unless another clearly lines up better.
  choose(alternatives) {
    const lists = (alternatives || []).map((a) => (Array.isArray(a) ? a : a?.words) || []).filter((l) => l.length);
    if (lists.length <= 1) return lists[0] || [];
    if (this.mode === 'hint' && this.hint) {
      const tok = this.tokens[this.hint.index];
      if (lists[0].some((w) => SKIP_WORDS.has(w) || REPEAT_WORDS.has(w))) return lists[0];
      const ok = (ws) => ws.some((w, i) => this.lenient(tok, w) || this.concatMatch(tok, ws, i, this.lenient.bind(this)));
      return lists.find(ok) || lists[0];
    }
    let best = 0, bestScore = this.fit(lists[0]);
    for (let k = 1; k < lists.length; k++) {
      const s = this.fit(lists[k]);
      if (s > bestScore + ALT_MARGIN) { best = k; bestScore = s; }
    }
    return lists[best];
  }

  // ── state changes ──────────────────────────────────────────────────────
  mark(i, st, heard = null) {
    this.status[i] = st;
    if (heard) this.heard[i] = heard;
    if (this.swap && i === this.swap.index + 1 && st === 'correct' && heard && this.heardLike(this.tokens[i], heard)) this.confirmSwap();
  }

  // the word after a clear swap lined up: the swap was a real misread
  confirmSwap() {
    const { index, heard } = this.swap;
    this.swap = null;
    if (this.status[index] !== 'correct' || this.heard[index] !== heard) return;
    this.status[index] = 'skipped';
    this.log.push({ t: this.lastHeard || Date.now(), type: 'unclear', index, heard });
  }

  advance(now) {
    this.cursor++;
    this.stray = 0;
    this.lastProgress = now;
    this.started = true;
  }

  stumble(index, reason, heard, now, events) {
    if (this.swap && index === this.swap.index + 1) this.confirmSwap(); // the reader went on to the next word
    this.utt = null;
    this.liveErr = null;
    this.mode = 'hint';
    this.pending = null;
    this.hint = { index, reason, heard: heard || null, attempts: 0, t0: now };
    if (heard) this.heard[index] = heard;
    this.log.push({ t: now, type: 'stumble', index, reason, heard });
    events.push({ type: 'stumble', index, reason, heard });
  }

  // ── main entry: committed (final) words ────────────────────────────────
  feed(rawWords, now = Date.now()) {
    const events = [];
    this.growGap(now);
    let words = rawWords.filter((w) => w && !FILLERS.has(w));
    if (!words.length) return events;
    this.lastHeard = now;

    if (this.mode === 'hint') {
      words = this.feedHint(words, now, events);
      if (!words.length || this.mode === 'hint') return events;
    }

    const cursor0 = this.cursor;
    this.settlePending(words, now);
    // resolve a mismatch that was left open at the end of the previous batch
    if (this.pending && this.pending.index === this.cursor && this.passDict(this.tokens[this.cursor], this.pending.heard)) {
      this.mark(this.cursor, 'correct', this.pending.heard); this.pending = null; this.advance(now);
    }
    if (this.pending && this.pending.index === this.cursor) {
      const c = this.cursor;
      const w0 = words[0];
      if (this.forgiving && this.tokens[c].isDict && !this.strong(this.tokens[c], w0)) {
        this.stumble(c, 'mispronounced', this.pending.heard, now, events); // tricky words are never passed over silently
        return events;
      }
      if (this.strong(this.tokens[c + 1], w0)) {
        this.mark(c, this.skipQuietly(c) ? 'correct' : 'skipped', this.pending.heard);
        this.pending = null;
        this.advance(now);
      } else if (this.strong(this.tokens[c], w0)) {
        this.pending = null; // self-corrected; normal matching below takes it
      } else {
        this.stumble(c, 'mispronounced', this.pending.heard, now, events);
        return events;
      }
    }
    this.pending = null;

    for (let i = 0; i < words.length; i++) {
      if (this.done) break;
      const c = this.cursor;
      const t = this.tokens[c];
      let w = words[i];

      // digits from the recogniser ("2") against a word in the text ("two")
      if (/^\d+$/.test(w) && !/^\d+$/.test(t.norm) && !homophone(t.norm, w)) {
        words = [...words.slice(0, i), ...numberToWords(w), ...words.slice(i + 1)];
        w = words[i];
      }

      // just after a deaf gap: a word that only fits in place without the next
      // word agreeing ("the") must not pull the reader back into the gap
      if (this.gap && !this.placedHere(words, i)) {
        const k = this.jumpAt(words, i);
        if (this.gapCovers(k)) { this.stepGap(k, now); this.mark(k, 'correct', w); this.advance(now); continue; }
      }

      if (this.strong(t, w)) { this.mark(c, 'correct', w); this.advance(now); continue; }

      const extra = this.concatMatch(t, words, i);
      if (extra) { this.mark(c, 'correct', words.slice(i, i + extra + 1).join(' ')); this.advance(now); i += extra; continue; }

      if (this.pairAt(c, w)) {
        this.mark(c, 'correct', w); this.advance(now); this.mark(c + 1, 'correct', w); this.advance(now); continue;
      }
      // "a" dropped and the next two words run together ("reach newshore")
      if (t.isStop && this.pairAt(c + 1, w)) {
        this.mark(c, 'correct'); this.advance(now);
        this.mark(c + 1, 'correct', w); this.advance(now); this.mark(c + 2, 'correct', w); this.advance(now); continue;
      }

      // jumped ahead (skipped one or more words)? move the pointer
      let jumped = this.jumpAt(words, i);
      if (this.gapCovers(jumped)) { this.stepGap(jumped, now); this.mark(jumped, 'correct', w); this.advance(now); continue; }
      if (jumped > 0 && this.forgiving && !this.exact(this.tokens[jumped], w)) {
        const step = this.resync(words, i); // misheard in place beats a fuzzy hit ahead
        if (step) {
          const tricky = this.stepOver(words, i, step, now);
          if (tricky >= 0) { this.stumble(tricky, 'mispronounced', w, now, events); return events; }
          i += step.words - 1; continue;
        }
      }
      if (jumped > 0) {
        for (let j = c; j < jumped; j++) {
          const tj = this.tokens[j];
          const quiet = this.skipQuietly(j);
          this.mark(j, quiet ? 'correct' : 'skipped');
          if (!quiet) this.log.push({ t: now, type: 'skip', index: j });
          this.advance(now);
        }
        this.mark(jumped, 'correct', w); this.advance(now);
        continue;
      }

      // went back to re-read: no penalty
      const back = this.rereadAt(words, i);
      if (back) { i += back - 1; continue; }

      if (t.isStop) {
        this.stray++;
        if (this.stray >= 2) { this.mark(c, 'correct'); this.advance(now); i--; } // recogniser dropped "the"/"a"
        continue;
      }

      // names and small accent shifts pass
      const ok = this.acceptAt(words, i);
      if (ok && ok.words > 0) { for (let k = 0; k < ok.tokens; k++) { this.mark(this.cursor, 'correct', ok.heard); this.advance(now); } i += ok.words - 1; continue; }
      if (t.isName) { this.stray++; if (this.stray >= 2) { this.mark(c, 'correct'); this.advance(now); i--; } continue; }

      if (this.forgiving) {
        const step = this.resync(words, i);
        if (step) {
          const tricky = this.stepOver(words, i, step, now);
          if (tricky >= 0) { this.stumble(tricky, 'mispronounced', w, now, events); return events; }
          i += step.words - 1; continue;
        }
        if (words.length - i <= 2) {
          // a tricky word that does not match and is not carried past: correct it now
          if (this.passDict(t, w)) { this.mark(c, 'correct', w); this.advance(now); continue; }
          if (t.isDict) { this.stumble(c, this.attempt(t, w) ? 'mispronounced' : 'struggling', w, now, events); return events; }
          // an ordinary word with too few words after it to tell: wait for the
          // next ones, or a pause (which takes it as said)
          this.pending = { index: c, heard: w, t: now };
          break;
        }
      }

      if (this.attempt(t, w)) {
        if (this.passDict(t, w)) { this.mark(c, 'correct', w); this.advance(now); continue; }
        if (this.steady && !t.isDict && i + 1 < words.length) { this.misread(c, w, now); this.advance(now); continue; }
        if (i + 1 < words.length || t.isDict) { this.stumble(c, 'mispronounced', w, now, events); return events; }
        this.pending = { index: c, heard: w, t: now }; // last word heard: wait a moment for more
        continue;
      }

      // an unrelated word, but the reading carried straight on: most likely the
      // recogniser misheard. Flag it (red underline) without stopping the reader.
      if (!t.isDict && i + 1 < words.length && this.strong(this.tokens[c + 1], words[i + 1])) {
        this.misread(c, w, now); this.advance(now); continue;
      }
      this.stray++;
      if (this.stray >= 2 && this.steady && !t.isDict) { this.pending = { index: c, heard: w, t: now }; continue; }
      if (this.stray >= 2) { this.stumble(c, 'struggling', w, now, events); return events; }
    }

    if (this.cursor !== cursor0) this.gap = null; // placed again: the allowance is used up
    if (this.done) events.push({ type: 'done' });
    return events;
  }

  // words spoken while the hint card is open; returns words left for read mode
  feedHint(words, now, events) {
    const h = this.hint;
    const tok = this.tokens[h.index];
    let failed = false;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (SKIP_WORDS.has(w)) { this.skip(now); events.push({ type: 'skipped', index: h.index, byVoice: true }); return []; }
      if (REPEAT_WORDS.has(w) && !this.lenient(tok, w)) { events.push({ type: 'replay' }); continue; }
      const extra = this.lenient(tok, w) ? 0 : this.concatMatch(tok, words, i, this.lenient.bind(this));
      if (this.lenient(tok, w) || extra) {
        this.mark(h.index, 'recovered', words.slice(i, i + extra + 1).join(' '));
        this.cursor = h.index; this.advance(now);
        this.mode = 'read'; this.hint = null;
        this.log.push({ t: now, type: 'recovered', index: tok && this.cursor - 1 });
        events.push({ type: 'recovered', index: this.cursor - 1, attempts: h.attempts });
        // The card often opens because the reader had already gone on ("…a
        // attracts objects made of"); after saying the word they carry on from
        // where they were, not from the word after it. Those words were read:
        // allow for as many as fit in the time the card was open. Never ends the
        // reading on its own, and is used up once the reader is placed.
        this.noteGap(now - h.t0, now, { max: CARD_MAX_WORDS, end: false });
        if (this.done) events.push({ type: 'done' });
        return words.slice(i + extra + 1);
      }
      // student ignored the card and kept reading, maybe well past it: the
      // words read while the mic was muted for the coach were never heard
      const to = this.readOnAt(words, i, now);
      if (to > h.index) {
        this.mark(h.index, 'skipped', h.heard);
        this.cursor = h.index; this.advance(now);
        this.mode = 'read'; this.hint = null;
        this.stepGap(to, now);
        this.log.push({ t: now, type: 'moved-on', index: h.index });
        this.lastCard = h.index;
        events.push({ type: 'moved-on', index: h.index });
        return words.slice(i);
      }
      failed = true;
      h.spoke = true;
      h.lastHeard = w;
    }
    if (failed) {
      h.attempts++;
      events.push({ type: 'retry', index: h.index, attempts: h.attempts, heard: h.lastHeard });
    }
    return [];
  }

  // Where has the reader got to, past the card's word? Two words in a row
  // must fit (only the next word, at the very end of the passage). Searched as
  // far as could be read since the card opened.
  readOnAt(ws, i, now) {
    const h = this.hint, w = ws[i];
    const reach = Math.min(CARD_MAX_WORDS, Math.ceil((now - h.t0) / GAP_MS_PER_WORD) + 1);
    for (let j = h.index + 1; j <= Math.min(this.n - 1, h.index + Math.max(1, reach)); j++) {
      if (!this.strong(this.tokens[j], w)) continue;
      const t2 = this.tokens[j + 1];
      if (!t2) return j;
      if (i + 1 < ws.length && this.strong(t2, ws[i + 1])) return j;
    }
    return -1;
  }

  skip(now = Date.now()) {
    if (this.mode !== 'hint') return;
    this.utt = null;
    const h = this.hint, i = h.index;
    this.mark(i, 'missed');
    this.log.push({ t: now, type: 'missed', index: i });
    this.cursor = i; this.advance(now);
    this.mode = 'read'; this.hint = null;
    this.lastCard = i;
    // the reader may have read on while the card was open: find them there
    this.noteGap(now - h.t0, now, { max: CARD_MAX_WORDS, end: !!h.spoke, since: h.t0 });
  }

  // Line up words with tokens [j, end) that are already committed, tolerating
  // recogniser revisions. Returns how many words and tokens were consumed.
  walk(ws, i, j, end) {
    while (i < ws.length && j < end) {
      const t = this.tokens[j];
      // words the student skipped were never said: step over them, so nothing
      // said later is lined up against them
      // the same for words said into a recogniser restart gap: no word of this
      // utterance was used for them
      if ((this.status[j] === 'skipped' || this.inGap[j]) && !this.heard[j] && !this.strong(t, ws[i])) { j++; continue; }
      // one word accepted for two tokens ("ownatural" for "own natural")
      if (j + 1 < end && this.heard[j] === ws[i] && this.heard[j + 1] === ws[i] && this.strong({ ...t, norm: t.norm + this.tokens[j + 1].norm }, ws[i])) { i++; j += 2; continue; }
      // same tolerance that accepted the word in the first place
      if (this.heard[j] === ws[i] || this.strong(t, ws[i]) || this.close(t, ws[i]) || this.nameOk(t, ws[i])) { i++; j++; continue; }
      const extra = this.concatMatch(t, ws, i);
      if (extra) { i += extra + 1; j++; continue; }
      // two words heard as one ("ownatural"), as acceptAt took them
      if (j + 1 < end && this.pairAt(j, ws[i])) { i++; j += 2; continue; }
      // the last word placed, revised into it and the next ("north" then
      // "northport" for "north pole"): the next word was said too
      if (j + 1 === end && end === this.cursor && !this.done && this.pairAt(j, ws[i])) return { i: i + 1, j: end, extend: ws[i] };
      if (this.rereadOf(j, ws[i])) { i++; continue; } // a word re-read: consumes no token
      if (t.isStop) { j++; continue; }
      if (j + 1 < end && this.strong(this.tokens[j + 1], ws[i])) { j++; continue; }
      i++; j++; // the recogniser revised a word we already accepted
    }
    return { i, j };
  }

  interim(rawWords, now = Date.now(), alternatives = null) {
    const out = { committed: 0, preview: 0, error: null, events: [] };
    if (alternatives?.length > 1) rawWords = this.choose(alternatives);
    const ws = rawWords.filter((w) => w && !FILLERS.has(w));
    // Live text gone with no final (mic muted, session dropped): that utterance
    // is over. Keeping it would line the next one up against old words. (PR #1)
    if (!ws.length) { this.utt = null; this.liveErr = null; return out; }
    if (this.mode !== 'read' || this.done) { this.liveErr = null; return out; }
    this.growGap(now);
    if (!this.utt && this.settlePending(ws, now)) out.committed++;
    if (this.done) return out;
    if (!this.utt) this.utt = { start: this.uttStart(ws), end: this.cursor };
    if (this.utt.end !== this.cursor) this.utt.end = this.cursor;
    const placed = this.walk(ws, 0, this.utt.start, this.utt.end);
    let { i } = placed;
    if (placed.extend) { this.mark(this.cursor, 'correct', placed.extend); this.advance(now); out.committed++; if (this.done) return out; }
    const stable = ws.length - 1; // the newest word may still change
    let err = null;
    while (i < stable && !this.done) {
      const c = this.cursor, w = ws[i];
      // Just after a deaf gap the reader is most likely further on: a word
      // that fits exactly a little ahead beats a lenient (name / accent)
      // match at the cursor.
      if (this.gap && !this.placedHere(ws, i)) {
        const k = this.jumpAt(ws, i, true);
        if (this.gapCovers(k)) { this.stepGap(k, now); this.mark(k, 'correct', w); this.advance(now); out.committed += k - c + 1; i++; continue; }
      }
      const ok = this.acceptAt(ws, i);
      if (ok && i + ok.words - 1 < stable) {
        for (let k = 0; k < ok.tokens; k++) { this.mark(this.cursor, 'correct', ok.heard); this.advance(now); }
        i += ok.words; out.committed += ok.tokens; continue;
      }
      // skipped one or more words and carried on? move the pointer forward.
      // A fuzzy hit ahead is weaker evidence than "misheard in place", so when
      // forgiving, that is tried first (it stops runs of false red words).
      let k = this.jumpAt(ws, i, true);
      if (this.gapCovers(k)) { const from = this.cursor; this.stepGap(k, now); this.mark(k, 'correct', w); this.advance(now); out.committed += k - from + 1; i++; continue; }
      if (k > c && this.forgiving && !this.exact(this.tokens[k], w)) {
        const step = this.resync(ws, i);
        if (step) {
          const tricky = this.stepOver(ws, i, step, now);
          if (tricky >= 0) { if (this.steady) return out; this.stumble(tricky, 'mispronounced', w, now, out.events); return out; } // ?fast: the final decides
          i += step.words; out.committed += step.tokens; continue;
        }
      }
      if (k > c) {
        for (let j = c; j < k; j++) {
          const tj = this.tokens[j];
          if (tj.isDict) { this.stumble(j, 'skipped', null, now, out.events); return out; } // tricky words are never skipped silently
          const quiet = this.skipQuietly(j);
          this.mark(j, quiet ? 'correct' : 'skipped');
          if (!quiet) this.log.push({ t: now, type: 'skip', index: j });
          this.advance(now); out.committed++;
        }
        this.mark(k, 'correct', w); this.advance(now); out.committed++; i++;
        continue;
      }
      // went back to re-read a few words: no penalty, keep the pointer
      const back = this.rereadAt(ws, i, stable);
      if (back) { i += back; continue; }
      if (this.forgiving) {
        // misheard in place and the reading carried on: no correction for an
        // ordinary word; a tricky word still gets one
        const step = this.resync(ws, i);
        if (step) {
          const tricky = this.stepOver(ws, i, step, now);
          if (tricky >= 0) { if (this.steady) return out; this.stumble(tricky, 'mispronounced', w, now, out.events); return out; } // ?fast: the final decides
          i += step.words; out.committed += step.tokens; continue;
        }
      }
      // "the", "a", "are" are never worth stopping a reader for, in any mode:
      // recognisers drop and mangle small words all the time, and a card on
      // "a" is one the reader can never pass ("a" heard as "on", again and again)
      if (this.tokens[c].isStop && ws.length - 1 - i >= 2) {
        // heard as another small word ("a" for "are") when the next word fits; else dropped
        const swapped = !this.strong(this.tokens[c + 1], w) && this.strong(this.tokens[c + 1], ws[i + 1]);
        this.mark(c, 'correct'); this.advance(now); out.committed++; if (swapped) i++; continue;
      }
      // a wrong word at the cursor, and the student has already said more
      err = { index: c, heard: w };
      break;
    }
    // Lower latency: the newest word is committed straight away when it is an
    // exact match (walk() copes if the recogniser later revises it).
    // Not just after a deaf gap: then one word cannot tell where the reader is.
    if (!err && i === stable && !this.done && !this.gap && this.exact(this.tokens[this.cursor], ws[i])) {
      this.mark(this.cursor, 'correct', ws[i]); this.advance(now); out.committed++; i++;
    }
    this.utt.end = this.cursor;
    if (out.committed) { this.pending = null; this.gap = null; }
    if (err) {
      const newer = ws.length - 1 - i;
      const same = this.liveErr && this.liveErr.index === err.index;
      const tok = this.tokens[err.index];
      // an ordinary word may well be misheard: no red, no timer; only words that
      // keep failing to line up (three more, none fitting) open a correction
      const soft = (this.forgiving && !tok.isDict) || tok.isStop || this.steady;
      this.liveErr = { ...err, soft, since: same ? this.liveErr.since : now };
      if (!(this.steady && soft) && (newer >= (soft ? 3 : 2) || (!soft && now - this.liveErr.since >= 450))) {
        this.stumble(err.index, this.attempt(tok, err.heard) ? 'mispronounced' : 'struggling', err.heard, now, out.events);
        return out;
      }
      out.error = soft ? null : err.index;
      return out;
    }
    this.liveErr = null;
    out.preview = this.preview(ws.slice(i));
    return out;
  }

  final(rawWords, now = Date.now(), alternatives = null) {
    if (alternatives?.length > 1) rawWords = this.choose(alternatives);
    const ws = rawWords.filter((w) => w && !FILLERS.has(w));
    const from = this.mode === 'read' ? Math.min(this.cursor, this.utt ? this.utt.start : this.cursor) : -1;
    this.lastConfidence = alternatives?.confidence ?? null;
    this.repeatMiss = null;
    const out = this.finalWords(ws, now);
    if (this.flagRepeat(now, out)) return out;
    if (from >= 0 && this.steady) {
      this.lastFinal = { from, confidence: alternatives?.confidence ?? null };
      this.confirmMisreads(from, this.cursor, this.lastFinal.confidence, now);
    }
    return out;
  }

  // a repeated clearly different word (see misread): red, and when it is the
  // last word placed, go back to it and open the correction card. True if a
  // card opened.
  flagRepeat(now, out) {
    const rm = this.repeatMiss;
    this.repeatMiss = null;
    if (!rm || this.mode !== 'read' || this.heard[rm.index] !== rm.heard) return false;
    this.status[rm.index] = 'skipped';
    this.log.push({ t: now, type: 'unclear', index: rm.index, heard: rm.heard });
    if (rm.index !== this.cursor - 1 || out.some((e) => e.type === 'stumble' || e.type === 'done')) return false;
    this.cursor = rm.index; this.status[rm.index] = 'pending'; this.pending = null; this.utt = null;
    this.stumble(rm.index, 'mispronounced', rm.heard, now, out);
    return true;
  }

  // ?fast: the online recogniser turns a tricky word said with an accent into a
  // near-sounding word ("freeze" for "breeze", "pikmin" for "pigment"). Take it
  // as said; only a clearly different word opens the correction.
  passDict(t, w) { return this.steady && t.isDict && !!w && this.heardLike(t, w); }

  // ?fast: one word read as a clearly different word ("yellow" for "green"),
  // right after a word heard exactly: a real misread, even with quiet misreads.
  // A sound-alike ("teeth" for "streets") is most likely the recogniser guessing.
  clearSwap(j, w) {
    const t = this.tokens[j], prev = this.tokens[j - 1], hp = this.heard[j - 1];
    if (!w || !prev || !hp || /\d/.test(w) || w.length < 3 || STOPWORDS.has(w) || t.isStop || t.isDict || t.isName) return false;
    if (this.lastConfidence != null && this.lastConfidence < MISREAD_CONFIDENCE) return false;
    return (this.exact(prev, hp) || this.strong(prev, hp)) && !this.heardLike(t, w);
  }

  // ?fast's steady mode lets an ordinary word heard as a different word pass:
  // one such word is most likely the online recogniser guessing. Two or more in
  // a row, right after a word heard exactly, in a final the recogniser was sure
  // of ("now called the gray bar" for "the Great Bath"), is a real misread: red.
  confirmMisreads(from, to, confidence, now) {
    if (confidence != null && confidence < MISREAD_CONFIDENCE) return;
    const loose = (j) => {
      const t = this.tokens[j], w = this.heard[j];
      if (this.status[j] !== 'correct' || !w || /\d/.test(w) || STOPWORDS.has(w) || t.isStop || t.isDict || t.isName) return false;
      if (this.tokens[j + 1]?.norm === w) return false; // a word dropped, the next one heard ("flows at first")
      if (this.exact(t, w) || this.strong(t, w)) return false;
      // a different ending of the same word ("farmer" for "farming") is the word
      const a = t.norm, b = w, k = Math.min(a.length, b.length);
      let p = 0; while (p < k && a[p] === b[p]) p++;
      return p < 4;
    };
    for (let j = Math.max(1, from); j < to; j++) {
      if (!loose(j) || loose(j - 1)) continue;
      const prev = this.tokens[j - 1];
      if (!this.heard[j - 1] || !(this.exact(prev, this.heard[j - 1]) || this.strong(prev, this.heard[j - 1]))) continue;
      let k = j; while (k < to && loose(k)) k++;
      // one heard word spread over two passage words ("flows" for "flew slowly") counts once
      if (new Set(this.heard.slice(j, k)).size < 2) {
        // one word on its own: red only when it sounds nothing like the word
        // ("yellow" for "green") and the next word lined up too; a sound-alike
        // ("teeth" for "streets") is most likely the recogniser guessing
        const t = this.tokens[j], w = this.heard[j];
        if (!(w.length >= 3 && !STOPWORDS.has(w) && !this.heardLike(t, w) && this.heard[j + 1])) { j = k; continue; }
      }
      for (let m = j; m < k; m++) {
        this.status[m] = 'skipped';
        this.log.push({ t: now, type: 'unclear', index: m, heard: this.heard[m] });
      }
      j = k;
    }
  }

  finalWords(ws, now) {
    let rest = ws, carry = null;
    if (this.mode === 'read') {
      const start = this.utt ? this.utt.start : this.uttStart(ws);
      const end = this.utt ? this.utt.end : this.cursor;
      if (start < end) {
        const w = this.walk(ws, 0, start, end);
        if (w.extend) { this.mark(this.cursor, 'correct', w.extend); this.advance(now); }
        rest = ws.slice(w.i);
        if (this.utt && w.i >= ws.length && w.j < end) carry = w.j;
      }
    }
    this.utt = null;
    this.carry = carry;
    this.liveErr = null;
    if (!rest.length) {
      this.lastHeard = now;
      return this.done ? [{ type: 'done' }] : [];
    }
    return this.feed(rest, now);
  }

  // Where does a new utterance begin? At the cursor, unless the last final
  // covered fewer words than the live text had already lit: desktop Chrome
  // then re-sends the rest at the start of its next result ("…our clothes" |
  // "birds eat juicy fruits and drop…"), and those words must line up with the
  // tokens they were lit on, not with the words after them.
  uttStart(ws) {
    const k = this.carry;
    this.carry = null;
    if (k == null || k >= this.cursor) return this.cursor;
    // the same first word as was heard there, a word that fits, or (it was
    // misheard) the next one fits
    return this.heard[k] === ws[0] || this.confirms(k, ws, 0) || this.confirms(k + 1, ws, 1) ? k : this.cursor;
  }

  // interim words: how many tokens past the cursor can be lit provisionally
  preview(rawWords) {
    if (this.mode !== 'read') return 0;
    const words = rawWords.filter((w) => w && !FILLERS.has(w));
    let c = this.cursor, count = 0;
    for (let i = 0; i < words.length && c < this.n; i++) {
      const t = this.tokens[c];
      if (this.strong(t, words[i])) { c++; count++; continue; }
      const extra = this.concatMatch(t, words, i);
      if (extra) { c++; count++; i += extra; continue; }
      if (t.isStop && this.strong(this.tokens[c + 1], words[i])) { c += 2; count += 2; continue; }
      if (this.pairAt(c, words[i])) { c += 2; count += 2; continue; }
      if (t.isStop && this.pairAt(c + 1, words[i])) { c += 3; count += 3; continue; }
      break;
    }
    return count;
  }

  // called on a timer: open a hint if the student paused on a wrong word or stalled
  tick(now = Date.now(), { stallMs = 6500, interimActive = false } = {}) {
    if (this.mode !== 'read' || this.done) return null;
    const events = [];
    // the deaf gap swallowed the passage's last words and then the reader
    // stopped: they were read, so the reading is done
    // (only as many words as truly fit in the measured gap, no extra slack)
    if (this.gap?.end && !this.hearEnd && !interimActive && !this.liveErr && now - this.gap.at >= GAP_END_MS && this.n - this.cursor <= Math.max(1, Math.floor(this.gap.ms / GAP_MS_PER_WORD))) {
      this.stepGap(this.n, now);
      return { type: 'done' };
    }
    if (this.liveErr && !this.liveErr.soft && now - this.liveErr.since >= 700) {
      const e = this.liveErr;
      this.stumble(e.index, this.attempt(this.tokens[e.index], e.heard) ? 'mispronounced' : 'struggling', e.heard, now, events);
      return events[0];
    }
    if (this.pending && now - this.pending.t > 1100 && !interimActive) {
      const p = this.pending;
      // an ordinary word heard as some other whole word, then a pause: most
      // likely misheard, so take it as said. Only the start of the word and
      // then silence ("fara…" for "faraway") is a child really stuck.
      const tok = this.tokens[p.index];
      const cutOff = p.heard && len(p.heard) >= 2 && len(p.heard) < len(tok.norm) * 0.75 && tok.norm.startsWith(p.heard);
      if (this.forgiving && !tok.isDict && (!cutOff || this.steady) && p.index === this.cursor) {
        this.pending = null;
        this.repeatMiss = null;
        if (this.heardLike(tok, p.heard)) this.mark(p.index, 'correct', p.heard); else this.misread(p.index, p.heard, now);
        this.advance(now);
        if (this.flagRepeat(now, events)) return events[0];
        // the last word of a final, taken as said after the pause: it may end a misread run
        if (this.steady && this.lastFinal) this.confirmMisreads(Math.max(this.lastFinal.from, p.index - 4), p.index + 1, this.lastFinal.confidence, now);
        if (this.done) return { type: 'done' };
        return null;
      }
      if (this.passDict(tok, p.heard) && p.index === this.cursor) {
        this.pending = null; this.mark(p.index, 'correct', p.heard); this.advance(now);
        return this.done ? { type: 'done' } : null;
      }
      this.stumble(p.index, 'mispronounced', p.heard, now, events);
      return events[0];
    }
    if (!stallMs || !this.started || interimActive) return null;
    const c = this.cursor;
    const prev = this.tokens[c - 1]?.display || '';
    const sentenceBreak = /[.!?।"”]$/.test(prev);
    const wait = sentenceBreak ? stallMs * 1.5 : stallMs;
    if (now - this.lastProgress < wait) return null;
    // Silent since a card, never found again, and the rest of the passage fits
    // in the time the card was open (plus the phrase Chrome dropped when the mic
    // came back): it was read while unheard. Do not march stall cards over it.
    const g = this.gap;
    if (g?.since && !this.hearEnd && this.n - c <= Math.min(g.max, Math.ceil((g.at - g.since) / GAP_MS_PER_WORD) + 1 + 4)) {
      this.stepGap(this.n, now);
      return { type: 'done' };
    }
    let idx = c;
    while (idx < this.n - 1 && this.tokens[idx].isStop) idx++; // hint the hard word, not "the"
    for (let j = c; j < idx; j++) { this.mark(j, 'correct'); this.advance(now); }
    this.stumble(idx, 'stalled', null, now, events);
    return events[0];
  }

  stats() {
    const reached = Math.min(this.cursor, this.n);
    const count = (s) => this.status.slice(0, reached).filter((x) => x === s).length;
    const correct = count('correct'), recovered = count('recovered'), skipped = count('skipped'), missed = count('missed');
    const accuracy = reached ? Math.round((correct / reached) * 100) : 0;
    return { reached, total: this.n, correct, recovered, skipped, missed, accuracy, passed: correct + recovered };
  }

  trickyWords() {
    const seen = new Map();
    this.log.forEach((e) => {
      if (e.index == null || e.index >= this.n || e.type === 'moved-on' || e.type === 'misheard') return; // the card's own entry says why; a misheard word was read
      const tok = this.tokens[e.index];
      if (!tok || (tok.isStop && e.type !== 'stumble')) return;
      const prev = seen.get(e.index) || { index: e.index, word: tok.display.replace(/[^\p{L}\p{N}'’]/gu, ''), norm: tok.norm, reasons: new Set(), heard: null };
      if (e.type !== 'recovered') prev.reasons.add(e.type === 'stumble' ? e.reason : e.type);
      if (e.heard) prev.heard = e.heard;
      seen.set(e.index, prev);
    });
    return [...seen.values()].filter((x) => x.reasons.size).map((x) => ({ ...x, reasons: [...x.reasons], outcome: this.status[x.index] }));
  }
}
