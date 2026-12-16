'use client';

import { useCallback, useEffect, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { useMainChamp } from '@/components/providers/MainChampProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChampionPicker } from '@/components/ui/ChampionPicker';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Pill, type Tone } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import Link from 'next/link';
import { useLocalState } from '@/lib/hooks/useLocalState';
import { PREDICTIONS, type Prediction, type PredictionKind } from '@/lib/oracle/predictions';
import { cx, pick } from '@/lib/utils';

const KIND: Record<PredictionKind, { label: string; tone: Tone; icon: IconName }> = {
  win: { label: 'WIN', tone: 'good', icon: 'trophy' },
  lose: { label: 'LOSS', tone: 'bad', icon: 'skull' },
  int: { label: 'INT', tone: 'amber', icon: 'clown' },
  feed: { label: 'FEED', tone: 'wine', icon: 'drumstick' },
  troll: { label: '???', tone: 'violet', icon: 'catSmirk' },
};

interface Shown extends Prediction {
  text: string;
  who: string;
  champ: string;
  at: number;
}

/** Magic 8-Ball: a joke "prediction" for your next game. */
export function Oracle() {
  const { champions, byId } = useGameData();
  const { main, setMain } = useMainChamp();
  const [champId, setChampId] = useState(() => main ?? pick(champions).id);
  const [phase, setPhase] = useState<'idle' | 'shaking' | 'shown'>('idle');
  const [pred, setPred] = useState<Shown | null>(null);
  const [name, setName] = useLocalState('oracleName', '');
  const [history, setHistory] = useLocalState<Shown[]>('oracleHistory', []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const c = byId[champId] ?? champions[0];

  const ask = useCallback(() => {
    if (phase === 'shaking') return;
    setPhase('shaking');
    setTimeout(() => {
      let p: Prediction;
      do p = pick(PREDICTIONS);
      while (pred && p.t === pred.t);
      const text = p.t.replace(/\{c\}/g, c.name).replace(/\{m\}/g, pick(champions).name);
      const full: Shown = { ...p, text, who: name.trim(), champ: c.id, at: Date.now() };
      setPred(full);
      setPhase('shown');
      setHistory((h) => [full, ...h].slice(0, 8));
    }, 1000);
  }, [phase, pred, c, champions, name, setHistory]);

  // Space bar shakes the ball (only when nothing else has focus)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        ask();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ask]);

  const K = pred && KIND[pred.k];

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Card className="anim-rise relative overflow-hidden">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-wine-400/20 blur-3xl" />
        <div className="relative flex flex-col items-center text-center">
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Pill>
              <Icon name="orb" className="h-3.5 w-3.5" />
              Your oracle: <b>{c.name}</b> cat
            </Pill>
            <div className="flex gap-1.5">
              <Button
                variant="ghost"
                className="!px-2.5 !py-1.5 text-xs"
                onClick={() => {
                  setChampId(pick(champions).id);
                  setPhase('idle');
                }}
              >
                <Icon name="dice" className="h-3.5 w-3.5" />
                Random cat
              </Button>
              <Button variant="ghost" className="!px-2.5 !py-1.5 text-xs" onClick={() => setPickerOpen(true)}>
                <Icon name="paw" className="h-3.5 w-3.5" />
                Choose
              </Button>
            </div>
          </div>
          <div className="my-2">
            <CatAvatar
              key={c.id}
              champ={c}
              size={150}
              animated
              mood={phase === 'shown' && pred && pred.k !== 'win' ? 'sad' : 'happy'}
              className="anim-pop"
            />
          </div>
          <button
            onClick={ask}
            aria-label="Shake the magic 8-ball"
            className={cx(
              'eightball relative -mt-6 grid h-56 w-56 place-items-center rounded-full sm:h-64 sm:w-64',
              phase === 'shaking' && 'anim-shake',
            )}
          >
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,#5b3a6e_0%,#24112e_45%,#0d0612_100%)] shadow-[0_25px_60px_-15px_rgba(91,26,58,.7),inset_-10px_-20px_40px_rgba(0,0,0,.6)]" />
            <span className="absolute left-[22%] top-[14%] h-10 w-16 -rotate-[25deg] rounded-full bg-white/15 blur-[2px]" />
            <span className="relative grid h-[62%] w-[62%] place-items-center rounded-full bg-[radial-gradient(circle,#2c1a63_0%,#120a2c_75%)] p-4 shadow-[inset_0_0_20px_rgba(139,92,246,.6)]">
              {phase === 'idle' && <span className="font-display text-7xl font-bold text-white">8</span>}
              {phase === 'shaking' && (
                <span className="animate-pulse font-display text-sm font-bold uppercase tracking-widest text-violet-200">
                  The cat is thinking…
                </span>
              )}
              {phase === 'shown' && pred && K && (
                <span key={pred.at} className="anim-reveal flex flex-col items-center">
                  <span className="text-violet-200">
                    <Icon name={K.icon} className="h-9 w-9" />
                  </span>
                  <span className="font-display text-2xl font-bold tracking-wider text-violet-100">{K.label}</span>
                </span>
              )}
            </span>
          </button>
          <div className="mt-5 w-full max-w-md">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Summoner name (optional, for extra shame)"
              aria-label="Summoner name"
              className="w-full rounded-2xl border border-violet-200 bg-white px-4 py-2.5 text-center text-sm outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"
            />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button variant="primary" className="!px-6 !py-3 !text-base" onClick={ask} disabled={phase === 'shaking'}>
              <Icon name="orb" className="h-5 w-5" />
              Ask the kitty
            </Button>
            <Button onClick={() => setMain(main === c.id ? null : c.id)}>
              <Icon name={main === c.id ? 'brokenHeart' : 'heart'} className="h-4 w-4" />
              {main === c.id ? 'Unset main' : 'Set as my main'}
            </Button>
          </div>
          <div className="mt-4 min-h-[5.5rem] w-full max-w-xl" aria-live="polite">
            {phase === 'shown' && pred && (
              <div
                key={pred.at}
                className="anim-rise relative rounded-3xl bg-gradient-to-br from-violet-600 to-wine-600 p-4 text-left text-white shadow-lg"
              >
                <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-violet-600" />
                <div className="mb-1 text-xs font-bold uppercase tracking-widest text-white/70">
                  {c.name} cat says{pred.who ? ' to ' + pred.who : ''}:
                </div>
                <p className="font-semibold leading-snug">{pred.text}</p>
              </div>
            )}
          </div>
          <p className="text-xs opacity-50">
            Tip: press Space to shake. For entertainment only. The cat is never responsible for your LP.
          </p>
        </div>
      </Card>
      <div className="space-y-4">
        <Card className="anim-rise">
          <SectionTitle icon="scroll">Prophecy log</SectionTitle>
          {history.length ? (
            <>
              <ul className="space-y-2">
                {history.map((h) => (
                  <li key={h.at} className="flex items-start gap-2 text-sm">
                    <Pill tone={KIND[h.k].tone} className="mt-0.5 shrink-0">
                      <Icon name={KIND[h.k].icon} className="h-3.5 w-3.5" />
                      {KIND[h.k].label}
                    </Pill>
                    <span className="opacity-80">{h.text}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="opacity-60">
                  Kitty win rate: {Math.round((history.filter((h) => h.k === 'win').length / history.length) * 100)}%
                  (sounds about right)
                </span>
                <button
                  className="font-bold text-wine-600 hover:underline dark:text-wine-300"
                  onClick={() => setHistory([])}
                >
                  clear
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm opacity-60">No prophecies yet. Be brave.</p>
          )}
        </Card>
        <Card className="anim-rise">
          <SectionTitle icon="search">Want real stats?</SectionTitle>
          <p className="text-sm leading-relaxed opacity-80">
            The cat guesses. For real match history with scores, lead timelines and rank comparison, open the{' '}
            <Link href="/players" className="font-bold underline">
              Players
            </Link>{' '}
            tab. Your most played champion becomes the site mascot.
          </p>
        </Card>
      </div>
      <ChampionPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Choose your oracle cat"
        onPick={(id) => {
          setChampId(id);
          setPhase('idle');
        }}
      />
    </div>
  );
}
