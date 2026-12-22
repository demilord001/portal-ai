"use client";

import * as React from "react";
import { Mic, MicOff } from "lucide-react";
import { cn } from "@/lib/cn";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const VOICE_LANGUAGES = [
  { code: "en-NG", label: "English" },
  { code: "yo-NG", label: "Yoruba" },
  { code: "ig-NG", label: "Igbo" },
  { code: "ha-NG", label: "Hausa" },
] as const;

export interface VoiceInputButtonProps {
  disabled?: boolean;
  onTranscript: (text: string) => void;
}

const emptySubscribe = () => () => {};

export function VoiceInputButton({
  disabled = false,
  onTranscript,
}: VoiceInputButtonProps) {
  const supported = React.useSyncExternalStore(
    emptySubscribe,
    () => getSpeechRecognitionCtor() !== null,
    () => false
  );
  const [listening, setListening] = React.useState(false);
  const [lang, setLang] = React.useState<string>("en-NG");
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);

  React.useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  if (!supported) {
    return null;
  }

  const toggleListening = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = lang;

    recognition.onresult = (event) => {
      const pieces: string[] = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res?.isFinal && res[0]?.transcript) {
          pieces.push(res[0].transcript.trim());
        }
      }
      const joined = pieces.join(" ").trim();
      if (joined) {
        onTranscript(joined);
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={toggleListening}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? "Stop voice input" : "Start voice input"}
        title={listening ? "Listening... click to stop" : "Voice input"}
        className={cn(
          "inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green disabled:opacity-40",
          listening
            ? "border-green bg-tint text-green"
            : "border-line bg-bg text-muted hover:text-ink"
        )}
      >
        {listening ? (
          <MicOff className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Mic className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>

      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        disabled={disabled || listening}
        aria-label="Voice input language"
        className="h-8 rounded-[10px] border border-line bg-bg px-1.5 text-[11px] font-medium text-muted focus:border-green focus:text-ink focus:outline-none"
      >
        {VOICE_LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
