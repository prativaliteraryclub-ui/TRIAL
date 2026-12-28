import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, X } from 'lucide-react';
import { OreSymbol } from './OreLogo';
import { playVoiceReadyTone } from '../../lib/startupSound';
import type { Workbook } from '../../types/sheetcraft';

interface OreVoiceModalProps {
  open: boolean;
  onClose: () => void;
  currency: string;
  onTurnComplete: (userText: string, oreText: string, workbook?: Workbook) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type VoicePhase = 'listening' | 'thinking' | 'speaking' | 'idle';

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((ev: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' Formula added to your chat. ')
    .replace(/[#*_`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compact inline voice bar rendered directly ABOVE the prompt box.
 * Never covers the screen — just a breathing ore symbol with live spoken text.
 */
export function OreVoiceModal({
  open,
  onClose,
  currency,
  onTurnComplete,
  onToast,
}: OreVoiceModalProps) {
  const [phase, setPhase] = useState<VoicePhase>('listening');
  const [liveCaption, setLiveCaption] = useState('');
  const [subText, setSubText] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const finalBufferRef = useRef('');
  const openRef = useRef(open);
  const sendRef = useRef<(text: string) => void>(() => {});
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const stopSpeaking = useCallback(() => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
  }, []);

  const handleClose = useCallback(() => {
    stopListening();
    stopSpeaking();
    abortRef.current?.abort();
    setLiveCaption('');
    setSubText('');
    setPhase('idle');
    onClose();
  }, [onClose, stopListening, stopSpeaking]);

  const speakAndResume = useCallback(
    (text: string) => {
      if (!voiceEnabled || typeof window === 'undefined' || !window.speechSynthesis) {
        if (openRef.current) {
          setPhase('idle');
          setSubText('Tap ore to speak again');
        }
        return;
      }

      stopSpeaking();
      const spoken = cleanForSpeech(text);
      if (!spoken) {
        setPhase('idle');
        return;
      }

      const utter = new SpeechSynthesisUtterance(spoken);
      utter.rate = 1.03;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const natural =
        voices.find((v) => /google|samantha|aria|jenny|natural|enhanced/i.test(v.name) && v.lang.startsWith('en')) ||
        voices.find((v) => v.lang.startsWith('en'));
      if (natural) utter.voice = natural;

      utter.onstart = () => setPhase('speaking');
      utter.onend = () => {
        if (openRef.current) {
          setSubText('');
          startRef.current();
        }
      };
      utter.onerror = () => setPhase('idle');
      window.speechSynthesis.speak(utter);
    },
    [stopSpeaking, voiceEnabled]
  );

  const sendToOre = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text) return;

      stopListening();
      stopSpeaking();
      setLiveCaption(text);
      setSubText('Creating...');
      setPhase('thinking');

      const controller = new AbortController();
      abortRef.current = controller;

      let replyText = '';
      let generatedWorkbook: Workbook | undefined;

      try {
        const res = await fetch('/api/spreadsheets/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: text,
            mode: 'build',
            currency: currency || 'USD',
          }),
        });

        if (!res.ok || !res.body) {
          let errMsg = `Could not reach ore right now (HTTP ${res.status}).`;
          try {
            const errData = (await res.json()) as { error?: string };
            if (errData.error) errMsg = errData.error;
          } catch {
            // keep fallback error
          }
          throw new Error(errMsg);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const handleLine = (rawLine: string) => {
          const trimmed = rawLine.trim();
          if (!trimmed) return;
          let event: {
            type: string;
            text?: string;
            workbook?: Workbook;
            explanation?: string;
            error?: string;
          };
          try {
            event = JSON.parse(trimmed);
          } catch {
            return;
          }
          if (event.type === 'chunk' && event.text) {
            replyText += event.text;
          } else if (event.type === 'result') {
            if (event.workbook) generatedWorkbook = event.workbook;
            if (event.explanation && !replyText) replyText = event.explanation;
          } else if (event.type === 'error' && event.error) {
            throw new Error(event.error);
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            handleLine(line);
          }
        }

        if (buffer.trim()) {
          handleLine(buffer);
        }

        if (!replyText && generatedWorkbook) {
          replyText = `Done — built ${generatedWorkbook.title}.`;
        }

        if (replyText) {
          onTurnComplete(text, replyText, generatedWorkbook);
          setSubText(
            generatedWorkbook
              ? `Created “${generatedWorkbook.title}”`
              : cleanForSpeech(replyText).slice(0, 90)
          );
          speakAndResume(
            generatedWorkbook
              ? `Done. I created ${generatedWorkbook.title}.`
              : replyText
          );
        } else {
          setPhase('idle');
          setSubText('Tap ore to try again');
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setPhase('idle');
        setSubText(err instanceof Error ? err.message : 'Something went wrong.');
      }
    },
    [currency, onTurnComplete, speakAndResume, stopListening, stopSpeaking]
  );

  useEffect(() => {
    sendRef.current = (v: string) => {
      void sendToOre(v);
    };
  }, [sendToOre]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setPhase('idle');
      setSubText('Voice input unavailable in this browser');
      onToast('info', 'Voice unavailable', 'Try Chrome or Edge for voice input.');
      return;
    }

    stopSpeaking();
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }

    finalBufferRef.current = '';
    setLiveCaption('');
    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalBufferRef.current += `${piece} `;
        } else {
          interim += piece;
        }
      }
      setLiveCaption(`${finalBufferRef.current}${interim}`.trim());
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed') {
        onToast('error', 'Microphone blocked', 'Allow mic access in your browser to talk to ore.');
        setPhase('idle');
        setSubText('Microphone access needed');
      }
    };

    rec.onend = () => {
      const captured = finalBufferRef.current.trim();
      finalBufferRef.current = '';
      if (captured) {
        sendRef.current(captured);
      } else if (openRef.current) {
        setPhase('idle');
        setSubText('Tap ore to speak');
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setPhase('listening');
      setSubText('');
    } catch {
      setPhase('idle');
    }
  }, [onToast, stopSpeaking]);

  useEffect(() => {
    startRef.current = startListening;
  }, [startListening]);

  useEffect(() => {
    if (!open) {
      stopListening();
      stopSpeaking();
      abortRef.current?.abort();
      setLiveCaption('');
      setSubText('');
      return;
    }
    playVoiceReadyTone();
    const t = window.setTimeout(() => {
      if (openRef.current) startRef.current();
    }, 80);
    return () => window.clearTimeout(t);
  }, [open, stopListening, stopSpeaking]);

  const handleSymbolTap = () => {
    if (phase === 'speaking') {
      stopSpeaking();
      startListening();
    } else if (phase === 'listening') {
      stopListening();
    } else if (phase === 'idle') {
      playVoiceReadyTone();
      startListening();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mb-3 flex flex-col items-center gap-2 select-none"
          role="status"
          aria-live="polite"
          aria-label="ore voice active"
        >
          {/* Floating ore symbol sitting right above the prompt box */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSymbolTap}
              disabled={phase === 'thinking'}
              aria-label={phase === 'listening' ? 'Stop listening' : 'Tap ore to speak'}
              className="relative w-12 h-12 rounded-full flex items-center justify-center cursor-pointer disabled:cursor-wait focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C65D38]"
            >
              <motion.span
                aria-hidden="true"
                animate={
                  phase === 'listening'
                    ? { scale: [1, 1.38, 1], opacity: [0.35, 0.72, 0.35] }
                    : phase === 'speaking'
                    ? { scale: [1, 1.48, 1.1, 1.36, 1], opacity: [0.42, 0.8, 0.38, 0.7, 0.42] }
                    : phase === 'thinking'
                    ? { scale: [0.95, 1.24, 0.95], opacity: [0.32, 0.65, 0.32] }
                    : { scale: 1, opacity: 0.2 }
                }
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(circle, rgba(242,163,107,0.9) 0%, rgba(198,93,56,0.5) 55%, transparent 78%)',
                }}
              />
              <motion.span
                animate={
                  phase === 'thinking'
                    ? { rotate: 360 }
                    : phase === 'listening'
                    ? { scale: [1, 1.07, 1] }
                    : phase === 'speaking'
                    ? { scale: [0.95, 1.1, 0.97, 1.06, 0.95] }
                    : { scale: 1 }
                }
                transition={{
                  duration: phase === 'thinking' ? 2.2 : 1.3,
                  repeat: Infinity,
                  ease: phase === 'thinking' ? 'linear' : 'easeInOut',
                }}
                className="relative z-10 w-11 h-11 rounded-full bg-white dark:bg-[#22201D] border border-[#E8E5DF] dark:border-[#3A352F] shadow-[0_8px_22px_-8px_rgba(198,93,56,0.45)] flex items-center justify-center"
              >
                <OreSymbol size={24} />
              </motion.span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) stopSpeaking();
                setVoiceEnabled((v) => !v);
              }}
              aria-label={voiceEnabled ? 'Mute voice reply' : 'Enable voice reply'}
              className="w-7 h-7 rounded-full text-[#77746F] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFECE5] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close voice mode"
              className="w-7 h-7 rounded-full text-[#77746F] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFECE5] dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[13.5px] font-medium text-[#252422] dark:text-[#F3F0EA] text-center max-w-[560px] truncate px-2">
            {liveCaption
              ? `“${liveCaption}”`
              : phase === 'listening'
              ? 'Listening...'
              : phase === 'thinking'
              ? 'Creating...'
              : phase === 'speaking'
              ? 'ore is speaking...'
              : 'Tap ore to speak'}
          </p>

          {subText && (
            <p className="text-[12px] text-[#77746F] dark:text-[#A9A096] text-center max-w-[480px] truncate px-2">
              {subText}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
