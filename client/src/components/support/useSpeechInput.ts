"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Dictation and read-aloud, both entirely in the browser.
 *
 * The AIVideo assistant did these server-side: Whisper for transcription and
 * its own TTS pipeline for playback, because that product already had both
 * for making videos. Doing the same here would mean uploading a visitor's
 * voice to a server, on a site whose entire promise is that nothing is
 * uploaded. The Web Speech APIs do both locally, for free, so that is what
 * this uses.
 *
 * The cost of that choice is honest: SpeechRecognition is Chrome, Edge and
 * Safari only. Firefox has no implementation, so the microphone button is
 * hidden there rather than shown and then failing.
 */

/* The Web Speech API is not in TypeScript's DOM lib. */
interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
  length: number;
}
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface SpeechInput {
  /** False where the browser cannot dictate; hide the microphone. */
  dictationSupported: boolean;
  listening: boolean;
  /** Text recognised so far in the current session, including interim words. */
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
}

/**
 * @param onFinalText Called with each finalised phrase, so the caller can
 *                    append it to the input box as the person speaks.
 */
export function useSpeechInput(
  onFinalText: (text: string) => void,
): SpeechInput {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Held in a ref so restarting recognition does not need a new callback.
  const onFinalRef = useRef(onFinalText);
  useEffect(() => {
    onFinalRef.current = onFinalText;
  }, [onFinalText]);

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
  }, []);

  // Stop the microphone if the component goes away mid-sentence.
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Already stopped.
      }
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Already stopped.
    }
    setListening(false);
    setInterim("");
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("This browser cannot dictate. Please type your message.");
      return;
    }

    setError(null);
    setInterim("");

    let recognition: SpeechRecognitionLike;
    try {
      recognition = new Ctor();
    } catch {
      setError("The microphone could not be started.");
      return;
    }

    recognition.lang =
      typeof navigator !== "undefined" ? navigator.language || "en-US" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          const trimmed = text.trim();
          if (trimmed) onFinalRef.current(trimmed);
        } else {
          pending += text;
        }
      }
      setInterim(pending);
    };

    recognition.onerror = (event) => {
      setListening(false);
      setInterim("");
      // "no-speech" and "aborted" are normal outcomes, not failures worth
      // putting in front of someone.
      if (event.error === "no-speech" || event.error === "aborted") return;
      setError(
        event.error === "not-allowed"
          ? "Microphone access was blocked. Allow it in your browser, or type instead."
          : "Dictation stopped unexpectedly. Please type your message.",
      );
    };

    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("The microphone could not be started.");
      setListening(false);
    }
  }, []);

  return { dictationSupported: supported, listening, interim, error, start, stop };
}

/**
 * Read a reply aloud with the browser's own speech synthesis.
 *
 * Separate from dictation because support for the two is not the same:
 * speechSynthesis is available essentially everywhere, including Firefox.
 */
export function useSpeakAloud() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(
      typeof window !== "undefined" && "speechSynthesis" in window,
    );
    return () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Nothing was playing.
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Nothing was playing.
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, text: string) => {
      if (!("speechSynthesis" in window)) return;

      // Tapping the same message again stops it, which is what the icon
      // change implies.
      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 4000));
      utterance.lang = navigator.language || "en-US";
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
      setSpeakingId(id);
    },
    [speakingId, stop],
  );

  return { speakSupported: supported, speakingId, speak, stop };
}
