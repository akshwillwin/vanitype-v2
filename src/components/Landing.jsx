import { ArrowRight, ArrowUpRight, AudioLines, BookOpenText, Gauge, Languages, MessagesSquare, Mic, Smartphone, Users, Volume2, WifiOff } from 'lucide-react';
import { PASSAGES } from '../data/passages.js';
import { DICT } from '../data/dictionary.js';
import { BOARD_CREDIT, BOARD_PHOTO, HERO_CREDIT, HERO_PHOTO } from '../data/images.js';
import { wordCount } from '../lib/text.js';
import { BadgeLogo, Landscape, PassCard, WaveStrip, seedOf } from './Brand.jsx';

const FEATURED = ['c2-kite', 'c5-seeds', 'c7-photo', 'c8-constitution', 'c9-cell', 'c10-light'];
const OWN = ['hi-ped', 'kn-neeru', 'ta-thenee', 'bn-nodi', 'mr-paus', 'te-adavi', 'gu-surya'];
const LANG_NAME = { hi: 'Hindi', kn: 'Kannada', ta: 'Tamil', bn: 'Bengali', mr: 'Marathi', te: 'Telugu', gu: 'Gujarati' };

function Section({ tag, children, className = '', id, tone = 'plain' }) {
  return (
    <section id={id} className={`relative mx-auto mt-24 w-full max-w-6xl px-4 sm:mt-32 sm:px-8 ${className}`}>
      <div className={`relative border border-line px-5 pb-10 pt-14 sm:px-10 sm:pb-14 ${tone === 'panel' ? 'bg-panel/70' : ''}`}>
        {tag && <span className="tag absolute -top-[17px] left-5 sm:left-10">{tag}</span>}
        {children}
      </div>
    </section>
  );
}

export default function Landing({ onStart, onDemo, onImport, onClass, lastSession }) {
  const ph = DICT.photosynthesis;
  const featured = FEATURED.map((id) => PASSAGES.find((p) => p.id === id)).filter(Boolean);
  const own = OWN.map((id) => PASSAGES.find((p) => p.id === id)).filter(Boolean);
  const passRows = [
    ['Passage', 'How plants make their food'],
    ['Class', '7 · Science'],
    ['Hints in', 'हिंदी · ಕನ್ನಡ · தமிழ் · বাংলা'],
    ['Check', 'Spoken, in your language'],
    ['Last reading', lastSession ? `${lastSession.wpm} wpm · ${lastSession.accuracy}%` : 'Not yet: be the first'],
  ];

  return (
    <div className="pb-8">
      {/* hero plate */}
      <div className="mx-auto mt-6 w-full max-w-6xl px-4 sm:mt-8 sm:px-8">
        <figure className="relative border border-bright">
          <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[2.3/1]">
            <img src={HERO_PHOTO} alt="Two boys reading their schoolbooks on a rock under a banyan tree" className="absolute inset-0 h-full w-full object-cover object-[50%_62%]" />
            <div className="absolute inset-x-0 bottom-0 h-[16%] opacity-60 mix-blend-screen" aria-hidden="true"><WaveStrip seed={21} bars={150} height={60} light /></div>
          </div>
          <figcaption className="tag absolute -bottom-[17px] left-3 right-3 justify-center text-center sm:left-8 sm:right-auto">India runs on voice — so should its classrooms</figcaption>
          <span className="absolute right-2 top-2 bg-ink/80 px-2 py-1 text-[10px] text-dim">{HERO_CREDIT}</span>
        </figure>
      </div>

      {/* headline */}
      <div className="mx-auto mt-16 grid w-full max-w-6xl gap-10 px-4 sm:mt-20 sm:px-8 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:items-center">
        <h1 className="display text-[clamp(42px,5.7vw,82px)]">Learning<br />runs on<br />voice.</h1>
        <div>
          <p className="text-[clamp(17px,1.4vw,20px)] leading-relaxed text-text">
            <b className="font-semibold text-bright">VaniType</b> <span lang="hi">(वाणी, “voice”)</span> is a voice-first reading coach for Bharat’s classrooms.
            Students read their NCERT lesson aloud; it follows every word, helps with the hard ones in Hindi, Kannada,
            Tamil or Bengali, and checks understanding by voice.
          </p>
          <div className="mt-8">
            <button onClick={() => onStart()} className="rowlink"><span className="flex items-center gap-3"><Mic size={16} />Start reading aloud</span><ArrowRight size={18} /></button>
            <button onClick={onDemo} className="rowlink -mt-px"><span className="flex items-center gap-3"><Volume2 size={16} />Hear a one-minute demo</span><ArrowRight size={18} /></button>
          </div>
          <p className="caps mt-5 text-[10px]">Voice in · mother-tongue help · any phone with Chrome · no login</p>
        </div>
      </div>

      {/* why voice */}
      <Section tag="Why voice" tone="panel">
        <div className="grid gap-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-center">
          <div>
            <p className="text-[clamp(22px,2.4vw,32px)] leading-[1.35] text-bright">
              Typing drills can’t fix a voice that freezes. Most students learn to read silently, for the exam, and
              first-generation learners often have no one at home to hear them read. VaniType listens, word by word,
              and turns every stumble into a small lesson in their own language.
            </p>
            <a href="#how" className="rowlink mt-10 max-w-sm"><span>How it listens</span><ArrowUpRight size={18} /></a>
          </div>
          <div className="relative">
            <div className="absolute -left-4 -top-6 bottom-8 right-6 hidden border border-bright md:block" aria-hidden="true" />
            <div className="relative md:ml-6 md:mt-10">
              <PassCard rows={passRows} seed={42} icon={<AudioLines size={18} className="text-bright" />} />
            </div>
          </div>
        </div>
      </Section>

      {/* the gap */}
      <section className="mx-auto mt-24 w-full max-w-6xl px-4 sm:mt-32 sm:px-8" aria-labelledby="gap">
        <div className="grid gap-8 border-y border-bright py-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-end">
          <div>
            <span className="caps">The gap</span>
            <p id="gap" className="display mt-3 text-[clamp(64px,10vw,132px)]">23.4%</p>
          </div>
          <div>
            <p className="text-[clamp(18px,1.6vw,22px)] leading-snug text-bright">of Class 3 children in rural government schools could read a Class 2 text in 2024. Reading aloud, with help at the right moment, is how that changes.</p>
            <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-4">
              {[['Survey', 'ASER 2024 (rural)'], ['Children assessed', '649,491'], ['Districts', '605']].map(([k, v]) => (
                <div key={k}><dt className="caps text-[10px]">{k}</dt><dd className="mt-1 text-[14px] font-bold uppercase tracking-[0.04em] text-bright">{v}</dd></div>
              ))}
            </dl>
            <a href="https://ruralindiaonline.org/en/library/resource/annual-status-of-education-report-rural-2024" target="_blank" rel="noreferrer" className="caps mt-4 inline-flex items-center gap-1 text-[10px] hover:text-bright">Source: ASER 2024 via PARI library <ArrowUpRight size={12} /></a>
          </div>
        </div>
      </section>

      {/* how it works */}
      <Section id="how" tag="How it listens">
        <h2 className="max-w-3xl text-[clamp(28px,3.4vw,46px)] leading-[1.1] text-bright">Four things happen while you read.</h2>
        <div className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Mic, h: 'Listen', p: 'Your voice is the input. The browser’s recogniser streams words as you read, in Indian English, Hindi, Kannada, Tamil or Bengali.', spec: ['heard', '“green plants are the only…”'] },
            { icon: AudioLines, h: 'Follow', p: 'Each word lights up as it is recognised. Accents are welcome: it checks the word, not where you are from.', spec: ['tolerates', 'v/w · th/t · split words · “2” for “two”'] },
            { icon: Languages, h: 'Help', p: 'Stumble on a hard word and a soft buzz plays. You see its syllables and its meaning in your language, and hear it once.', spec: [ph.syll, ph.m.hi.split(' — ')[0]] },
            { icon: MessagesSquare, h: 'Check', p: 'Two questions, asked aloud and answered aloud in your mother tongue. Then your speed, accuracy and a badge.', spec: ['answer', '“पत्तियों में”'] },
          ].map(({ icon: Icon, h, p, spec }) => (
            <div key={h} className="flex flex-col bg-ink p-6">
              <Icon size={22} className="text-bright" strokeWidth={1.6} />
              <h3 className="display mt-6 text-[24px]">{h}</h3>
              <p className="mt-3 flex-1 text-[15px] leading-relaxed text-text">{p}</p>
              <div className="mt-6 border-t border-line pt-3">
                <div className="caps text-[10px]">{spec[0]}</div>
                <div className="mt-1 text-[15px] font-semibold text-bright">{spec[1]}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* from the classroom */}
      <Section tag="From the classroom">
        <h2 className="max-w-3xl text-[clamp(28px,3.4vw,46px)] leading-[1.1] text-bright">The blackboard is bilingual. The help should be too.</h2>
        <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-bright pt-4 sm:grid-cols-4">
          {[['Subject', 'Reading aloud'], ['Classes', '2 to 10'], ['Languages', 'English + 4 Indian'], ['Needs', 'A phone and a voice']].map(([k, v]) => (
            <div key={k}><dt className="caps text-[10px]">{k}</dt><dd className="mt-1 text-[14px] font-bold uppercase tracking-[0.04em] text-bright">{v}</dd></div>
          ))}
        </dl>
        <figure className="relative mt-8 border border-bright">
          <div className="aspect-[16/9] overflow-hidden sm:aspect-[2.4/1]">
            <img src={BOARD_PHOTO} alt="A schoolgirl writing in Kannada on a government-school blackboard" className="h-full w-full object-cover object-[50%_35%]" />
          </div>
          <figcaption className="absolute bottom-3 right-3 bg-ink/80 px-2 py-1 text-[10px] text-dim">{BOARD_CREDIT}</figcaption>
        </figure>
        <div className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-3">
          {[
            { icon: Mic, h: 'Voice is the interface', p: 'No typing, no reading menus. Read, answer and say “skip” or “repeat” by voice.' },
            { icon: Languages, h: 'Mother tongue first', p: 'Every hint and quiz in Hindi, Kannada, Tamil or Bengali, and passages written in them.' },
            { icon: Smartphone, h: 'Built for any phone', p: 'One web page, well under 1 MB. No install, no account, progress stays on the device.' },
          ].map(({ icon: Icon, h, p }) => (
            <div key={h} className="bg-ink p-6">
              <Icon size={20} className="text-bright" strokeWidth={1.6} />
              <h3 className="mt-4 text-[17px] font-bold text-bright">{h}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-dim">{p}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* library */}
      <Section id="library" tag="The reading list" tone="panel">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-2xl text-[clamp(28px,3.4vw,46px)] leading-[1.1] text-bright">Lessons for every class, from Class 2 to Class 10.</h2>
          <p className="max-w-sm text-[14px] text-dim">Original passages written for NCERT topics. Every one has a tricky-word glossary and a spoken quiz in five languages.</p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => (
            <article key={p.id} className="flex flex-col border border-bright bg-ink">
              <div className="aspect-[16/9] overflow-hidden border-b border-bright"><Landscape seed={seedOf(p.id)} height={340} river={false} moon={false} label={`Illustration for ${p.title}`} /></div>
              <div className="flex flex-1 flex-col p-5">
                <div className="caps text-[10px]">{p.grade} — {p.subject} — {wordCount(p.text)} words</div>
                <h3 className="display mt-3 text-[clamp(20px,1.8vw,24px)] leading-[1]">{p.title}</h3>
                <p className="mt-2 flex-1 text-[14px] text-dim">NCERT topic: {p.topic}</p>
                <button onClick={() => onStart(p.id)} className="rowlink mt-5 py-3 text-[11px]"><span>Read aloud</span><ArrowRight size={16} /></button>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-12">
          <div className="caps mb-3">Read in your own language</div>
          <div className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {own.map((p) => (
              <button key={p.id} onClick={() => onStart(p.id)} className="group flex flex-col items-start bg-ink p-5 text-left transition-colors hover:bg-bright">
                <span className="caps text-[10px] group-hover:text-ink/70">{LANG_NAME[p.lang]} · {p.topic.replace('EVS · ', '')}</span>
                <span className="mt-2 text-[22px] font-bold text-bright group-hover:text-ink" lang={p.lang}>{p.title}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold uppercase tracking-[0.18em] text-dim group-hover:text-ink">Read aloud <ArrowRight size={14} /></span>
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* classroom */}
      <Section id="classroom" tag="Built for a classroom">
        <div className="grid gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-start">
          <div>
            <h2 className="max-w-xl text-[clamp(28px,3.4vw,46px)] leading-[1.1] text-bright">One phone. Fifty readers. A report the head teacher can use.</h2>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-dim">Every reading is scored the way India measures it: words correct per minute against the NIPUN Bharat goals. Students take turns on one shared phone, and the teacher gets a class report to download or send on WhatsApp.</p>
            <button onClick={onClass} className="btn btn-main mt-7"><Users size={16} />Set up my class</button>
          </div>
          <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {[
              [Gauge, 'NIPUN Bharat fluency', 'Words correct per minute, placed on the national goals: 45-60 for Class 2, 60+ for Class 3.'],
              [Users, 'Class mode', 'Student profiles on one device. Each reading goes to the right child, with trends and words to practise.'],
              [WifiOff, 'Works offline', 'Install it from the browser. The library, Demo Mode, hints and records open with no connection.'],
              [Languages, '8 languages', 'Read live in English, Hindi, Kannada, Tamil, Bengali, Marathi, Telugu and Gujarati.'],
            ].map(([Icon, h, d]) => (
              <li key={h} className="bg-ink p-5">
                <Icon size={20} className="text-ochre" />
                <h3 className="mt-3 text-[16px] font-semibold text-bright">{h}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-dim">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* NCERT */}
      <section id="ncert" className="mx-auto mt-24 w-full max-w-6xl px-4 sm:mt-32 sm:px-8">
        <div className="bg-night px-5 py-12 text-ink sm:px-12 sm:py-16">
          <span className="inline-flex border border-ink px-3.5 py-2 text-[11px] font-semibold uppercase leading-none tracking-[0.24em]">Bring your textbook</span>
          <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-end">
            <div>
              <h2 className="text-[clamp(30px,3.8vw,52px)] leading-[1.05]">Read any NCERT chapter aloud.</h2>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink/75">NCERT’s e-textbooks are free to read online. Download a chapter PDF, drop it into VaniType, and it becomes short reading sessions with hints and a spoken retell check. The text never leaves your browser.</p>
            </div>
            <div className="space-y-3">
              <button onClick={onImport} className="flex w-full items-center justify-between gap-4 border border-ink px-5 py-4 text-[12px] font-semibold uppercase tracking-[0.24em] transition-colors hover:bg-ink hover:text-night"><span className="flex items-center gap-3"><BookOpenText size={16} />Add a chapter</span><ArrowRight size={18} /></button>
              <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noreferrer" className="flex w-full items-center justify-between gap-4 border-b border-ink/40 px-1 py-3 text-[12px] font-semibold uppercase tracking-[0.24em] text-ink/80 hover:text-ink"><span>NCERT e-textbooks</span><ArrowUpRight size={16} /></a>
              <p className="text-[11px] text-ink/50">ncert.nic.in/textbook.php</p>
            </div>
          </div>
        </div>
      </section>

      {/* closing */}
      <div className="mx-auto mt-24 grid w-full max-w-6xl items-center gap-8 px-4 sm:px-8 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <BadgeLogo size={104} />
        <div>
          <p className="display text-[clamp(34px,4.6vw,60px)] leading-[1.05] [font-stretch:100%]" lang="hi">बोलो। पढ़ो। सीखो।</p>
          <p className="caps mt-2">Speak. Read. Learn.</p>
        </div>
        <button onClick={() => onStart()} className="btn btn-main"><Mic size={16} />Start reading</button>
      </div>
    </div>
  );
}
