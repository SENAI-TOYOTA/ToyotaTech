import { useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Hand,
  Volume2,
  VolumeX,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  FlatList,
  Image,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ChatBubble, { ChatTypingBubble } from "@/components/ChatBubble";
import ChatComposer from "@/components/ChatComposer";
import ChatMascot from "@/components/ChatMascot";
import InteractivePressable from "@/components/ui/InteractivePressable";
import Screen from "@/components/ui/Screen";
import { useAuth } from "@/contexts/AuthContext";
import { useGarage } from "@/hooks/useGarage";
import {
  borders,
  colors,
  fontSize,
  fonts,
  layout,
  radii,
  spacing,
  touch,
} from "@/theme";
import type { ChatAction, ChatMessage, ChatSuggestion } from "@/utils/chat";
import {
  buildChatContext,
  buildChatWelcome,
  chatReplyDelay,
  formatChatTime,
  librasCharUrl,
  resolveChatReply,
  sttEndpointUrl,
  toLibrasGloss,
  ttsAudioUrl,
} from "@/utils/chat";

const headerMascotSize = spacing.xxl + spacing.md;
const welcomeMascotSize = spacing.xxl + spacing.xl;
const statusDotSize = spacing.xs + 2;
const suggestionIconSize = fontSize.md;
const suggestionStagger = 70;
const librasLetterIntervalMs = 520;
const librasHeroImageSize = spacing.xxl;
const librasMiniImageSize = spacing.lg + spacing.xs;

interface WebSpeechRecognitionInstance {
  lang: string;
  continuous?: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((event: {
        results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
      }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type WebSpeechRecognitionConstructor = new () => WebSpeechRecognitionInstance;

interface ChatSuggestionButtonProps {
  suggestion: ChatSuggestion;
  index: number;
  largeText: boolean;
  onPick: (prompt: string) => void;
}

function ChatSuggestionButton({
  suggestion,
  index,
  largeText,
  onPick,
}: ChatSuggestionButtonProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Animated.View
      entering={FadeInDown.delay(index * suggestionStagger).duration(320)}
    >
      <InteractivePressable
        onPress={() => onPick(suggestion.prompt)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        accessibilityRole="button"
        accessibilityLabel={suggestion.label}
        style={[styles.suggestion, hovered && styles.suggestionHover]}
      >
        <Text
          style={[
            styles.suggestionText,
            largeText && styles.suggestionTextLarge,
          ]}
        >
          {suggestion.label}
        </Text>
        <ArrowUpRight
          size={suggestionIconSize}
          strokeWidth={borders.strong}
          color={colors.primary}
        />
      </InteractivePressable>
    </Animated.View>
  );
}

interface ChatWelcomeProps {
  title: string;
  subtitle: string;
  suggestions: ChatSuggestion[];
  largeText: boolean;
  onPick: (prompt: string) => void;
}

function ChatWelcome({
  title,
  subtitle,
  suggestions,
  largeText,
  onPick,
}: ChatWelcomeProps) {
  return (
    <View style={styles.welcome}>
      <Animated.View entering={FadeInDown.duration(320)}>
        <ChatMascot size={welcomeMascotSize} mood="happy" />
      </Animated.View>
      <Animated.Text
        entering={FadeInDown.delay(60).duration(320)}
        style={[styles.welcomeTitle, largeText && styles.welcomeTitleLarge]}
      >
        {title}
      </Animated.Text>
      <Animated.Text
        entering={FadeInDown.delay(100).duration(320)}
        style={[
          styles.welcomeSubtitle,
          largeText && styles.welcomeSubtitleLarge,
        ]}
      >
        {subtitle}
      </Animated.Text>
      <View style={styles.suggestions}>
        {suggestions.map((suggestion, index) => (
          <ChatSuggestionButton
            key={suggestion.id}
            suggestion={suggestion}
            index={index}
            largeText={largeText}
            onPick={onPick}
          />
        ))}
      </View>
    </View>
  );
}

interface ChatHeaderProps {
  isTyping: boolean;
  autoSpeak: boolean;
  largeText: boolean;
  librasEnabled: boolean;
  onBack: () => void;
  onToggleAutoSpeak: () => void;
  onToggleLargeText: () => void;
  onToggleLibras: () => void;
}

function ChatHeader({
  isTyping,
  autoSpeak,
  largeText,
  librasEnabled,
  onBack,
  onToggleAutoSpeak,
  onToggleLargeText,
  onToggleLibras,
}: ChatHeaderProps) {
  const AutoSpeakIcon = autoSpeak ? Volume2 : VolumeX;

  return (
    <Animated.View entering={FadeIn.duration(240)} style={styles.header}>
      <InteractivePressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        style={styles.backButton}
      >
        <ArrowLeft
          size={fontSize.lg}
          strokeWidth={borders.strong}
          color={colors.black}
        />
      </InteractivePressable>
      <ChatMascot size={headerMascotSize} mood={isTyping ? "typing" : "idle"} />
      <View style={styles.headerIdentity}>
        <Text style={styles.headerTitle}>Techy</Text>
        <View style={styles.headerStatus}>
          <View style={styles.statusDot} />
          <Text style={styles.headerSubtitle}>
            {isTyping ? "Digitando..." : "Assistente Toyota"}
          </Text>
        </View>
      </View>
      <View style={styles.headerActions}>
        <InteractivePressable
          onPress={onToggleAutoSpeak}
          accessibilityRole="button"
          accessibilityLabel={
            autoSpeak
              ? "Desativar leitura automática em voz"
              : "Ativar leitura automática em voz"
          }
          style={[
            styles.a11yHeaderButton,
            autoSpeak && styles.a11yHeaderButtonActive,
          ]}
        >
          <AutoSpeakIcon
            size={fontSize.md}
            strokeWidth={borders.strong}
            color={autoSpeak ? colors.white : colors.black}
          />
        </InteractivePressable>
        <InteractivePressable
          onPress={onToggleLargeText}
          accessibilityRole="button"
          accessibilityLabel={
            largeText ? "Restaurar tamanho da fonte" : "Ampliar fonte do chat"
          }
          style={[
            styles.a11yHeaderButton,
            largeText && styles.a11yHeaderButtonActive,
          ]}
        >
          <Text
            style={[
              styles.a11yHeaderLabel,
              largeText && styles.a11yHeaderLabelActive,
            ]}
          >
            A+
          </Text>
        </InteractivePressable>
        <InteractivePressable
          onPress={onToggleLibras}
          accessibilityRole="button"
          accessibilityLabel={
            librasEnabled
              ? "Fechar intérprete de Libras"
              : "Abrir intérprete de Libras"
          }
          style={[
            styles.a11yHeaderButton,
            librasEnabled && styles.a11yHeaderButtonActive,
          ]}
        >
          <Hand
            size={fontSize.md}
            strokeWidth={borders.strong}
            color={librasEnabled ? colors.white : colors.black}
          />
        </InteractivePressable>
      </View>
    </Animated.View>
  );
}

interface ChatLibrasBannerProps {
  tokens: string[];
  stepIndex: number;
  charIndex: number;
  onSelectStep: (index: number) => void;
  onSelectChar: (index: number) => void;
}

function ChatLibrasBanner({
  tokens,
  stepIndex,
  charIndex,
  onSelectStep,
  onSelectChar,
}: ChatLibrasBannerProps) {
  const currentLibrasToken = tokens[stepIndex] ?? "LIBRAS";
  const letters = currentLibrasToken.split("");
  const safeCharIndex = Math.min(charIndex, Math.max(letters.length - 1, 0));
  const currentChar = letters[safeCharIndex] ?? "A";

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      style={styles.librasPanel}
      accessible
      accessibilityLabel={`Tradução em Libras ativa: palavra ${currentLibrasToken}, letra ${currentChar}`}
    >
      <View style={styles.librasTopRow}>
        <View style={styles.librasAvatarBox}>
          <Image
            source={{ uri: librasCharUrl(currentChar) }}
            style={styles.librasHeroImage}
            resizeMode="contain"
          />
          <View style={styles.librasHeroBadge}>
            <Text style={styles.librasHeroBadgeText}>{currentChar}</Text>
          </View>
        </View>
        <View style={styles.librasStatusInfo}>
          <Text style={styles.librasTitle}>
            INTÉRPRETE LIBRAS • DATILOLOGIA E GLOSA
          </Text>
          <Text style={styles.librasCurrentSign}>
            Palavra: {currentLibrasToken} ({stepIndex + 1}/{tokens.length})
          </Text>
          <Text style={styles.librasSubSign}>
            Sinal da letra: {currentChar} ({safeCharIndex + 1}/{letters.length})
          </Text>
        </View>
        <InteractivePressable
          onPress={() => {
            onSelectStep(0);
            onSelectChar(0);
          }}
          accessibilityRole="button"
          accessibilityLabel="Reiniciar sinais em Libras"
          style={styles.librasReplayButton}
        >
          <Text style={styles.librasReplayText}>Repetir</Text>
        </InteractivePressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.librasLettersRow}
      >
        {letters.map((letter, idx) => {
          const isCurrentLetter = idx === safeCharIndex;
          return (
            <InteractivePressable
              key={`${currentLibrasToken}-letter-${idx}`}
              onPress={() => onSelectChar(idx)}
              accessibilityRole="button"
              accessibilityLabel={`Letra ${letter} em Libras`}
              style={[
                styles.librasLetterCard,
                isCurrentLetter && styles.librasLetterCardActive,
              ]}
            >
              <Image
                source={{ uri: librasCharUrl(letter) }}
                style={styles.librasMiniImage}
                resizeMode="contain"
              />
              <Text
                style={[
                  styles.librasLetterLabel,
                  isCurrentLetter && styles.librasLetterLabelActive,
                ]}
              >
                {letter}
              </Text>
            </InteractivePressable>
          );
        })}
      </ScrollView>

      <View style={styles.librasTokensRow}>
        {tokens.map((token, idx) => {
          const isCurrent = idx === stepIndex;
          return (
            <InteractivePressable
              key={`${token}-${idx}`}
              onPress={() => {
                onSelectStep(idx);
                onSelectChar(0);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Sinal ${token}`}
              style={[
                styles.librasTokenChip,
                isCurrent && styles.librasTokenChipActive,
              ]}
            >
              <Text
                style={[
                  styles.librasTokenText,
                  isCurrent && styles.librasTokenTextActive,
                ]}
              >
                {token}
              </Text>
            </InteractivePressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

function startWebSpeechDictation(
  onTranscript: (text: string) => void,
  onEnd: () => void
): WebSpeechRecognitionInstance | null {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return null;
  }
  const speechWindow = window as unknown as {
    SpeechRecognition?: WebSpeechRecognitionConstructor;
    webkitSpeechRecognition?: WebSpeechRecognitionConstructor;
  };
  const Recognition =
    speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
  if (!Recognition) {
    return null;
  }
  try {
    const recognition = new Recognition();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const results = event.results;
      if (!results) {
        return;
      }
      const parts: string[] = [];
      for (let i = 0; i < results.length; i += 1) {
        const piece = results[i]?.[0]?.transcript?.trim();
        if (piece) {
          parts.push(piece);
        }
      }
      const joined = parts.join(" ").trim();
      if (joined) {
        onTranscript(joined);
      }
    };
    recognition.onerror = onEnd;
    recognition.onend = onEnd;
    recognition.start();
    return recognition;
  } catch {
    return null;
  }
}

function useKeyboardPadding(bottomInset: number) {
  const keyboardInset = useSharedValue(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const show = Keyboard.addListener(showEvent, (event) => {
      const inset =
        Math.max(event.endCoordinates.height - bottomInset, 0) + spacing.xs;

      setIsKeyboardOpen(true);
      keyboardInset.value =
        Platform.OS === "ios"
          ? withTiming(inset, { duration: event.duration || 250 })
          : inset;
    });

    const hide = Keyboard.addListener(hideEvent, (event) => {
      setIsKeyboardOpen(false);
      keyboardInset.value =
        Platform.OS === "ios"
          ? withTiming(0, { duration: event.duration || 200 })
          : 0;
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, [bottomInset, keyboardInset]);

  const keyboardStyle = useAnimatedStyle(() => ({
    paddingBottom: keyboardInset.value,
  }));

  return { isKeyboardOpen, keyboardStyle };
}

interface HtmlAudioInstance {
  playbackRate: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play: () => Promise<void>;
  pause: () => void;
}

type HtmlAudioConstructor = new (src: string) => HtmlAudioInstance;

function pickBestPtBrVoice(): SpeechSynthesisVoice | null {
  if (
    Platform.OS !== "web" ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window)
  ) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  const ptVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("pt"));
  return (
    ptVoices.find((v) =>
      /natural|online|francisca|antonio|google/i.test(v.name)
    ) ??
    ptVoices[0] ??
    null
  );
}

function useChatSpeech() {
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null
  );
  const audioRef = useRef<HtmlAudioInstance | null>(null);

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text: string, messageId: string) => {
      if (
        Platform.OS === "web" &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof SpeechSynthesisUtterance !== "undefined"
      ) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "pt-BR";
        utterance.rate = 1.05;
        const bestVoice = pickBestPtBrVoice();
        if (bestVoice) {
          utterance.voice = bestVoice;
        }
        utterance.onend = () => {
          setSpeakingMessageId((current) =>
            current === messageId ? null : current
          );
        };
        utterance.onerror = () => {
          setSpeakingMessageId((current) =>
            current === messageId ? null : current
          );
        };
        setSpeakingMessageId(messageId);
        window.speechSynthesis.speak(utterance);
        return;
      }
      setSpeakingMessageId(messageId);
      setTimeout(() => {
        setSpeakingMessageId((current) =>
          current === messageId ? null : current
        );
      }, 2000);
    },
    []
  );

  interface WebSynthAudioContext {
    currentTime: number;
    destination: unknown;
    createOscillator: () => {
      type: string;
      frequency: {
        setValueAtTime: (value: number, time: number) => void;
        exponentialRampToValueAtTime: (value: number, time: number) => void;
      };
      connect: (node: unknown) => void;
      start: (when?: number) => void;
      stop: (when?: number) => void;
    };
    createGain: () => {
      gain: {
        setValueAtTime: (value: number, time: number) => void;
        exponentialRampToValueAtTime: (value: number, time: number) => void;
      };
      connect: (node: unknown) => void;
    };
    close?: () => Promise<void>;
  }

  function playTechyCarChime() {
    if (Platform.OS !== "web" || typeof window === "undefined") {
      return;
    }
    try {
      const win = window as unknown as {
        AudioContext?: new () => WebSynthAudioContext;
        webkitAudioContext?: new () => WebSynthAudioContext;
      };
      const AudioCtx = win.AudioContext || win.webkitAudioContext;
      if (!AudioCtx) {
        return;
      }
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const revOsc = ctx.createOscillator();
      const revGain = ctx.createGain();
      revOsc.type = "sawtooth";
      revOsc.frequency.setValueAtTime(95, now);
      revOsc.frequency.exponentialRampToValueAtTime(185, now + 0.14);
      revGain.gain.setValueAtTime(0.04, now);
      revGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      revOsc.connect(revGain);
      revGain.connect(ctx.destination);
      revOsc.start(now);
      revOsc.stop(now + 0.16);

      const chimeOsc = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chimeOsc.type = "sine";
      chimeOsc.frequency.setValueAtTime(520, now + 0.04);
      chimeOsc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      chimeGain.gain.setValueAtTime(0.06, now + 0.04);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      chimeOsc.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chimeOsc.start(now + 0.04);
      chimeOsc.stop(now + 0.18);

      setTimeout(() => {
        void ctx.close?.();
      }, 300);
    } catch {
      return;
    }
  }

  const speakText = useCallback(
    (text: string, messageId: string, customAudioUrl?: string) => {
      AccessibilityInfo.announceForAccessibility(text);
      stopSpeech();

      const isUserBlob =
        Boolean(customAudioUrl) && Boolean(customAudioUrl?.startsWith("blob:"));
      if (!isUserBlob) {
        playTechyCarChime();
      }

      if (Platform.OS === "web" && typeof window !== "undefined") {
        const AudioCtor = (
          window as unknown as { Audio?: HtmlAudioConstructor }
        ).Audio;
        if (AudioCtor) {
          try {
            const src = customAudioUrl || ttsAudioUrl(text);
            const audio = new AudioCtor(src);
            audio.playbackRate = 1.0;
            audio.onended = () => {
              setSpeakingMessageId((current) =>
                current === messageId ? null : current
              );
            };
            audio.onerror = () => {
              speakWithBrowserFallback(text, messageId);
            };
            audioRef.current = audio;
            setSpeakingMessageId(messageId);
            audio.play().catch(() => {
              speakWithBrowserFallback(text, messageId);
            });
            return;
          } catch {
            speakWithBrowserFallback(text, messageId);
            return;
          }
        }
      }

      speakWithBrowserFallback(text, messageId);
    },
    [speakWithBrowserFallback, stopSpeech]
  );

  return { speakingMessageId, speakText, stopSpeech };
}

interface WebMediaRecorder {
  state: string;
  ondataavailable: ((event: { data?: Blob }) => void) | null;
  onstop: (() => void) | null;
  start: () => void;
  stop: () => void;
  stream?: { getTracks: () => { stop: () => void }[] };
}

type WebMediaRecorderConstructor = new (stream: unknown) => WebMediaRecorder;

interface WebAudioBuffer {
  duration: number;
  sampleRate: number;
  getChannelData: (channel: number) => Float32Array;
}

interface WebAudioContext {
  decodeAudioData: (buffer: ArrayBuffer) => Promise<WebAudioBuffer>;
  close?: () => Promise<void>;
}

interface WebOfflineAudioContext {
  destination: unknown;
  createBufferSource: () => {
    buffer: WebAudioBuffer | null;
    connect: (dest: unknown) => void;
    start: (when?: number) => void;
  };
  startRendering: () => Promise<WebAudioBuffer>;
}

async function transcribeBlobViaLocalWhisper(blob: Blob): Promise<string> {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return "";
  }
  try {
    const win = window as unknown as {
      AudioContext?: new () => WebAudioContext;
      webkitAudioContext?: new () => WebAudioContext;
      OfflineAudioContext?: new (
        channels: number,
        length: number,
        sampleRate: number
      ) => WebOfflineAudioContext;
    };
    const AudioCtx = win.AudioContext || win.webkitAudioContext;
    const OfflineCtx = win.OfflineAudioContext;
    if (!AudioCtx || !OfflineCtx) {
      return "";
    }
    const arrayBuf = await blob.arrayBuffer();
    const audioCtx = new AudioCtx();
    const decoded = await audioCtx.decodeAudioData(arrayBuf);
    await audioCtx.close?.();

    const targetRate = 16000;
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineCtx(1, targetLength, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    const pcmData = rendered.getChannelData(0);

    const response = await fetch(sttEndpointUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: pcmData.buffer as BodyInit,
    });
    if (!response.ok) {
      return "";
    }
    const json = (await response.json()) as { text?: string };
    return (json.text || "").trim();
  } catch {
    return "";
  }
}

const voicePromptFallbacks = [
  "Me fala sobre o manual do meu carro",
  "Como está a montagem do meu carro?",
  "Quando vence a próxima parcela?",
];

function useVoiceRecorder(
  draft: string,
  setDraft: (value: string) => void,
  onSendAudio: (text: string, audioUrl: string, durationSec: number) => void
) {
  const [isListening, setIsListening] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recognitionRef = useRef<WebSpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<WebMediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef("");
  const promptCycleRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopTracks = useCallback((recorder: WebMediaRecorder | null) => {
    recorder?.stream?.getTracks?.().forEach((track) => track.stop());
  }, []);

  const cancelListening = useCallback(() => {
    clearTimer();
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.onstop = null;
      if (mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      stopTracks(mediaRecorderRef.current);
      mediaRecorderRef.current = null;
    }
    chunksRef.current = [];
    transcriptRef.current = "";
    setIsListening(false);
    setRecordingSeconds(0);
    setDraft("");
  }, [clearTimer, setDraft, stopTracks]);

  useEffect(() => {
    return () => {
      clearTimer();
      recognitionRef.current?.stop();
      stopTracks(mediaRecorderRef.current);
    };
  }, [clearTimer, stopTracks]);

  const startListening = useCallback(() => {
    transcriptRef.current = draft.trim();
    chunksRef.current = [];
    setRecordingSeconds(1);
    setIsListening(true);

    clearTimer();
    timerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);

    const recognition = startWebSpeechDictation(
      (transcript) => {
        transcriptRef.current = transcript;
        setDraft(transcript);
      },
      () => undefined
    );
    recognitionRef.current = recognition;

    if (
      Platform.OS === "web" &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      const MediaRecorderCtor = (
        window as unknown as { MediaRecorder?: WebMediaRecorderConstructor }
      ).MediaRecorder;
      if (MediaRecorderCtor) {
        navigator.mediaDevices
          .getUserMedia({ audio: true })
          .then((stream) => {
            const recorder = new MediaRecorderCtor(stream);
            recorder.ondataavailable = (event) => {
              if (event.data && event.data.size > 0) {
                chunksRef.current.push(event.data);
              }
            };
            mediaRecorderRef.current = recorder;
            recorder.start();
          })
          .catch(() => undefined);
      }
    }
  }, [clearTimer, draft, setDraft]);

  const finishAndSendAudio = useCallback(() => {
    clearTimer();
    recognitionRef.current?.stop();
    recognitionRef.current = null;

    const duration = Math.max(1, recordingSeconds);
    const fallbackPrompt =
      voicePromptFallbacks[
        promptCycleRef.current % voicePromptFallbacks.length
      ];
    promptCycleRef.current += 1;
    const spokenText =
      transcriptRef.current.trim() || draft.trim() || fallbackPrompt;

    const finalizeWithBlob = (blobUrl: string | null, resolvedText: string) => {
      const finalUrl = blobUrl || ttsAudioUrl(resolvedText);
      setIsListening(false);
      setRecordingSeconds(0);
      transcriptRef.current = "";
      setDraft("");
      onSendAudio(resolvedText, finalUrl, duration);
    };

    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recorder && recorder.state === "recording") {
      recorder.onstop = () => {
        stopTracks(recorder);
        if (
          chunksRef.current.length > 0 &&
          typeof Blob !== "undefined" &&
          typeof URL !== "undefined" &&
          typeof URL.createObjectURL === "function"
        ) {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          chunksRef.current = [];
          const blobUrl = URL.createObjectURL(blob);
          const existingText = transcriptRef.current.trim() || draft.trim();
          if (existingText) {
            finalizeWithBlob(blobUrl, existingText);
            return;
          }
          setDraft("Transcrevendo áudio...");
          transcribeBlobViaLocalWhisper(blob)
            .then((whisperText) => {
              finalizeWithBlob(blobUrl, whisperText || fallbackPrompt);
            })
            .catch(() => {
              finalizeWithBlob(blobUrl, fallbackPrompt);
            });
          return;
        }
        finalizeWithBlob(null, spokenText);
      };
      recorder.stop();
      return;
    }

    stopTracks(recorder);
    finalizeWithBlob(null, spokenText);
  }, [clearTimer, draft, onSendAudio, recordingSeconds, setDraft, stopTracks]);

  const toggleListen = useCallback(() => {
    if (isListening) {
      finishAndSendAudio();
      return;
    }
    startListening();
  }, [finishAndSendAudio, isListening, startListening]);

  return {
    isListening,
    recordingSeconds,
    toggleListen,
    cancelListening,
  };
}

export default function ChatScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { garage, isLoading, error } = useGarage();
  const context = buildChatContext({ user, garage, isLoading, error });
  const welcome = buildChatWelcome(context);
  const insets = useSafeAreaInsets();
  const { isKeyboardOpen, keyboardStyle } = useKeyboardPadding(insets.bottom);
  const { speakingMessageId, speakText, stopSpeech } = useChatSpeech();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const librasTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageCount = useRef(0);
  const contextRef = useRef(context);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [composerHeight, setComposerHeight] = useState(0);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [librasEnabled, setLibrasEnabled] = useState(false);
  const [librasMessage, setLibrasMessage] = useState<ChatMessage | null>(null);
  const [librasStepIndex, setLibrasStepIndex] = useState(0);
  const [librasCharIndex, setLibrasCharIndex] = useState(0);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  useEffect(() => {
    return () => {
      if (replyTimer.current) {
        clearTimeout(replyTimer.current);
      }
      if (librasTimer.current) {
        clearInterval(librasTimer.current);
      }
      stopSpeech();
    };
  }, [stopSpeech]);

  const activeLibrasText = useMemo(() => {
    if (librasMessage) {
      return librasMessage.text;
    }
    const lastBot = [...messages]
      .reverse()
      .find((item) => item.author === "bot");
    if (lastBot) {
      return lastBot.text;
    }
    return `${welcome.title} ${welcome.subtitle}`;
  }, [librasMessage, messages, welcome.subtitle, welcome.title]);

  const librasTokens = useMemo(
    () => toLibrasGloss(activeLibrasText),
    [activeLibrasText]
  );

  useEffect(() => {
    setLibrasStepIndex(0);
    setLibrasCharIndex(0);
  }, [librasTokens]);

  useEffect(() => {
    if (librasTimer.current) {
      clearInterval(librasTimer.current);
      librasTimer.current = null;
    }
    if (!librasEnabled || librasTokens.length === 0) {
      return;
    }
    librasTimer.current = setInterval(() => {
      setLibrasCharIndex((prevChar) => {
        const currentWord = librasTokens[librasStepIndex] ?? "A";
        if (prevChar + 1 < currentWord.length) {
          return prevChar + 1;
        }
        setLibrasStepIndex((prevStep) => (prevStep + 1) % librasTokens.length);
        return 0;
      });
    }, librasLetterIntervalMs);

    return () => {
      if (librasTimer.current) {
        clearInterval(librasTimer.current);
        librasTimer.current = null;
      }
    };
  }, [librasEnabled, librasStepIndex, librasTokens]);

  const scrollToEnd = () => {
    listRef.current?.scrollToEnd({ animated: true });
  };

  const appendMessage = (
    author: ChatMessage["author"],
    text: string,
    action?: ChatAction,
    audioMeta?: { audioUrl: string; audioDurationSec: number }
  ) => {
    messageCount.current += 1;
    const message: ChatMessage = {
      id: `chat-${messageCount.current}`,
      author,
      text,
      time: formatChatTime(new Date()),
      action,
      ...audioMeta,
    };

    setMessages((current) => [...current, message]);
    return message;
  };

  const sendMessage = (
    value: string,
    audioMeta?: { audioUrl: string; audioDurationSec: number }
  ) => {
    const text = value.trim();

    if (!text) {
      return;
    }

    appendMessage("user", text, undefined, audioMeta);
    setIsTyping(true);

    if (replyTimer.current) {
      clearTimeout(replyTimer.current);
    }

    replyTimer.current = setTimeout(() => {
      const reply = resolveChatReply(
        text,
        contextRef.current,
        messageCount.current
      );
      const botMsg = appendMessage("bot", reply.text, reply.action);
      if (autoSpeak) {
        speakText(botMsg.text, botMsg.id);
      }
      if (librasEnabled) {
        setLibrasMessage(botMsg);
      }
      setIsTyping(false);
      replyTimer.current = null;
    }, chatReplyDelay);
  };

  const { isListening, recordingSeconds, toggleListen, cancelListening } =
    useVoiceRecorder(
      draft,
      setDraft,
      (spokenText, audioUrl, audioDurationSec) => {
        sendMessage(spokenText, { audioUrl, audioDurationSec });
      }
    );

  const handleSend = () => {
    sendMessage(draft);
    setDraft("");
  };

  const handleBack = () => {
    stopSpeech();
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/home");
  };

  const handleToggleAutoSpeak = () => {
    if (autoSpeak) {
      setAutoSpeak(false);
      stopSpeech();
      return;
    }
    setAutoSpeak(true);
    const lastBot = [...messages]
      .reverse()
      .find((item) => item.author === "bot");
    if (lastBot) {
      speakText(lastBot.text, lastBot.id);
    } else {
      speakText(`${welcome.title} ${welcome.subtitle}`, "welcome");
    }
  };

  const handleBubbleSpeak = (message: ChatMessage) => {
    if (speakingMessageId === message.id) {
      stopSpeech();
      return;
    }
    speakText(message.text, message.id, message.audioUrl);
  };

  const handleBubbleLibras = (message: ChatMessage) => {
    if (librasEnabled && librasMessage?.id === message.id) {
      setLibrasEnabled(false);
      setLibrasMessage(null);
      return;
    }
    setLibrasMessage(message);
    setLibrasEnabled(true);
  };

  const handleToggleLibrasHeader = () => {
    setLibrasEnabled((current) => {
      const next = !current;
      if (!next) {
        setLibrasMessage(null);
      }
      return next;
    });
  };

  return (
    <Screen
      scroll={false}
      edges={["top", "bottom"]}
      contentStyle={styles.screenContent}
    >
      <Animated.View style={[styles.keyboardArea, keyboardStyle]}>
        <ChatHeader
          isTyping={isTyping}
          autoSpeak={autoSpeak}
          largeText={largeText}
          librasEnabled={librasEnabled}
          onBack={handleBack}
          onToggleAutoSpeak={handleToggleAutoSpeak}
          onToggleLargeText={() => setLargeText((current) => !current)}
          onToggleLibras={handleToggleLibrasHeader}
        />
        {librasEnabled ? (
          <ChatLibrasBanner
            tokens={librasTokens}
            stepIndex={librasStepIndex}
            charIndex={librasCharIndex}
            onSelectStep={setLibrasStepIndex}
            onSelectChar={setLibrasCharIndex}
          />
        ) : null}
        <View style={styles.body}>
          <FlatList
            ref={listRef}
            data={messages}
            style={styles.list}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <ChatBubble
                message={item}
                showAvatar={
                  item.author === "bot" && messages[index - 1]?.author !== "bot"
                }
                largeText={largeText}
                isSpeaking={speakingMessageId === item.id}
                isLibrasActive={librasEnabled && librasMessage?.id === item.id}
                onAction={(action) => router.push(action.href)}
                onSpeak={handleBubbleSpeak}
                onLibras={handleBubbleLibras}
              />
            )}
            ListHeaderComponent={
              messages.length === 0 ? (
                <ChatWelcome
                  title={welcome.title}
                  subtitle={welcome.subtitle}
                  suggestions={welcome.suggestions}
                  largeText={largeText}
                  onPick={sendMessage}
                />
              ) : undefined
            }
            ListFooterComponent={isTyping ? <ChatTypingBubble /> : undefined}
            contentContainerStyle={[
              styles.messages,
              messages.length === 0 && styles.messagesEmpty,
              { paddingBottom: composerHeight + spacing.md },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={scrollToEnd}
            onLayout={scrollToEnd}
          />
          <View
            style={styles.composerOverlay}
            onLayout={(event) =>
              setComposerHeight(event.nativeEvent.layout.height)
            }
          >
            <ChatComposer
              value={draft}
              canSend={draft.trim().length > 0}
              keyboardOpen={isKeyboardOpen}
              isListening={isListening}
              recordingSeconds={recordingSeconds}
              onChangeText={setDraft}
              onSend={handleSend}
              onToggleListen={toggleListen}
              onCancelListen={cancelListening}
            />
          </View>
        </View>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    paddingTop: 0,
    paddingHorizontal: 0,
    paddingBottom: 0,
  },
  keyboardArea: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.sm,
    borderBottomWidth: borders.thin,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  backButton: {
    minWidth: touch.minTarget,
    minHeight: touch.minTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  headerIdentity: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.lg,
    color: colors.black,
  },
  headerStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  statusDot: {
    width: statusDotSize,
    height: statusDotSize,
    borderRadius: statusDotSize / 2,
    backgroundColor: colors.primary,
  },
  headerSubtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  a11yHeaderButton: {
    width: spacing.xl + spacing.xs,
    height: spacing.xl + spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  a11yHeaderButtonActive: {
    backgroundColor: colors.primary,
  },
  a11yHeaderLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.black,
  },
  a11yHeaderLabelActive: {
    color: colors.white,
  },
  librasPanel: {
    marginHorizontal: layout.screenPadding,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    gap: spacing.sm,
  },
  librasTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  librasAvatarBox: {
    width: spacing.xxl + spacing.md,
    height: spacing.xxl + spacing.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.strong,
    borderColor: colors.primary,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  librasHeroImage: {
    width: librasHeroImageSize,
    height: librasHeroImageSize,
  },
  librasHeroBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.primary,
  },
  librasHeroBadgeText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.white,
  },
  librasStatusInfo: {
    flex: 1,
  },
  librasTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  librasCurrentSign: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.md,
    color: colors.black,
  },
  librasSubSign: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  librasLettersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  librasLetterCard: {
    width: touch.minTarget,
    paddingVertical: spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    gap: 2,
  },
  librasLetterCardActive: {
    borderWidth: borders.strong,
    borderColor: colors.primary,
    backgroundColor: colors.grayLight,
  },
  librasMiniImage: {
    width: librasMiniImageSize,
    height: librasMiniImageSize,
  },
  librasLetterLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  librasLetterLabelActive: {
    color: colors.primary,
  },
  librasReplayButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  librasReplayText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  librasTokensRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  librasTokenChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  librasTokenChipActive: {
    backgroundColor: colors.primary,
  },
  librasTokenText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  librasTokenTextActive: {
    color: colors.white,
  },
  messages: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  list: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  composerOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  messagesEmpty: {
    flexGrow: 1,
  },
  welcome: {
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  welcomeTitle: {
    marginTop: spacing.sm,
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xl,
    color: colors.black,
  },
  welcomeTitleLarge: {
    fontSize: fontSize.xxl,
  },
  welcomeSubtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.lg,
    color: colors.textSecondary,
  },
  welcomeSubtitleLarge: {
    fontSize: fontSize.md,
    lineHeight: fontSize.xl,
  },
  suggestions: {
    width: "100%",
    marginTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  suggestion: {
    minHeight: touch.minTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  suggestionHover: {
    backgroundColor: colors.grayLight,
  },
  suggestionText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.md,
    color: colors.black,
  },
  suggestionTextLarge: {
    fontSize: fontSize.lg,
  },
});
