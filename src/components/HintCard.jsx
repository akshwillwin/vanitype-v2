import { Languages, Mic, SkipForward, Snail, Volume2, X } from 'lucide-react';
import { t } from '../lib/i18n.js';

const REASON = { mispronounced: 'rMis', stalled: 'rStall', struggling: 'rStruggle', skipped: 'rSkip' };

// Shows stressed syllables (CAPITALS) in amber.
function Say({ text }) {
  return (
    <span className="font-mono text-[15px] tracking-wide text-dim">
      {text.split('-').map((part, i) => (
        <span key={i}>
          {i > 0 && <span className="text-sub">-</span>}
          <span className={part === part.toUpperCase() && /[A-Z]/.test(part) ? 'font-bold text-ochre' : ''}>{part.toLowerCase()}</span>
        </span>
      ))}
    </span>
  );
}

export { Say };
export default function HintCard({ word, entry, online, passageLang, hintLang, hint, onReplay, onSlow, onSkip, onSpeakMeaning, canSpeakMeaning, style, sheet }) {
  const uiLang = passageLang === 'en' ? hintLang : passageLang;
  const isNative = passageLang !== 'en';
  const meaning = isNative ? entry?.m?.native : (entry?.m?.[hintLang] || online?.native || null);
  const english = isNative ? entry?.m?.en : (entry?.m?.en || online?.meaning || null);
  const sounds = !isNative && hintLang !== 'en' ? entry?.s?.[hintLang] : null;
  const syll = entry?.syll || word;
  const status = !hint.ready ? 'playing' : hint.attempts > 0 ? 'again' : 'say';

  return (
    <div role="dialog" aria-live="polite" aria-label={`Pronunciation help for ${word}`} style={style}
      className={`${sheet ? 'fixed inset-x-0 bottom-0 z-40' : 'absolute z-30 w-[min(400px,calc(100vw-32px))]'} animate-rise border border-bright bg-[#F4EFE7] p-4 shadow-[0_22px_50px_-20px_rgba(26,21,17,.45)]`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className={`font-read text-[13px] font-semibold ${hint.reason === 'stalled' ? 'text-ochre' : 'text-coral'}`} lang={uiLang}>{t(uiLang, REASON[hint.reason] || 'rMis')}{hint.heard ? <span className="text-sub"> · {t(uiLang, 'heard')} “{hint.heard}”</span> : null}</span>
        <button onClick={onSkip} className="btn-icon h-8 w-8" aria-label="Close and skip"><X size={16} /></button>
      </div>

      <div className="font-read text-[30px] font-bold leading-tight text-bright" lang={passageLang}>{syll}</div>
      {entry?.say && <div className="mt-1"><Say text={entry.say} /></div>}

      <div className="mt-3 space-y-1.5 font-read text-[15px] leading-snug">
        {sounds && (
          <div lang={hintLang}><span className="mr-2 text-[12px] text-sub">{t(hintLang, 'sounds')}</span><span className="text-text">{sounds}</span></div>
        )}
        {meaning && (
          <div lang={uiLang} className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0 text-[12px] text-sub">{t(uiLang, 'meaning')}</span>
            <span className="text-text">{meaning}</span>
            {canSpeakMeaning && (
              <button onClick={onSpeakMeaning} className="ml-auto shrink-0 text-sub hover:text-ochre" aria-label="Hear the meaning"><Languages size={16} /></button>
            )}
          </div>
        )}
        {english && english !== meaning && hintLang !== 'en' && <div className="text-[13px] text-dim">{english}</div>}
        {english && hintLang === 'en' && !isNative && <div className="text-text">{english}</div>}
        {online?.auto && <div className="font-mono text-[11px] text-sub">meaning fetched online · auto-translated</div>}
        {entry?.tip && <div className="pt-1 text-[13px] text-dim">{entry.tip}</div>}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={onReplay} className="btn btn-ghost h-10 min-h-0 px-3 font-read" lang={uiLang}><Volume2 size={16} />{t(uiLang, 'replay')}</button>
        <button onClick={onSlow} className="btn btn-ghost h-10 min-h-0 px-3 font-read" lang={uiLang}><Snail size={16} />{t(uiLang, 'slow')}</button>
        <button onClick={onSkip} className="btn btn-ghost h-10 min-h-0 px-3 font-read text-dim" lang={uiLang}><SkipForward size={16} />{t(uiLang, 'skip')}</button>
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 font-read text-[14px]">
        {status === 'playing' ? (
          <><Volume2 size={15} className="text-ochre" /><span className="text-dim">Listen…</span></>
        ) : (
          <>
            <span className="relative flex h-5 w-5 items-center justify-center">
              <span className="absolute inset-0 animate-pulseRing rounded-full bg-ochre/40" />
              <Mic size={14} className="relative text-ochre" />
            </span>
            <span className={status === 'again' ? 'text-ochre' : 'text-text'} lang={uiLang}>
              {status === 'again' ? t(uiLang, 'again') : t(uiLang, 'say')}
            </span>
            <span className="ml-auto hidden font-mono text-[11px] text-sub sm:inline">say “skip” or “repeat”</span>
          </>
        )}
      </div>
    </div>
  );
}
