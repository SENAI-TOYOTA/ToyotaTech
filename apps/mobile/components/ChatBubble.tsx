import ChatMascot from "@/components/ChatMascot";
import InteractivePressable from "@/components/ui/InteractivePressable";
import {
  borders,
  colors,
  fonts,
  fontSize,
  radii,
  spacing,
  touch,
} from "@/theme";
import type { ChatAction, ChatMessage } from "@/utils/chat";
import { formatAudioDuration } from "@/utils/chat";
import { ArrowUpRight, Hand, Volume2, VolumeX } from "lucide-react-native";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

interface ChatBubbleProps {
  message: ChatMessage;
  showAvatar?: boolean;
  largeText?: boolean;
  isSpeaking?: boolean;
  isLibrasActive?: boolean;
  onAction?: (action: ChatAction) => void;
  onSpeak?: (message: ChatMessage) => void;
  onLibras?: (message: ChatMessage) => void;
}

const avatarSize = spacing.lg;
const typingDotSize = spacing.sm - 2;
const typingDotDelay = 150;
const typingDotDuration = 480;
const actionIconSize = fontSize.sm;
const mediaIconSize = fontSize.xs + 2;
const mediaButtonHitSlop = {
  top: spacing.xs,
  bottom: spacing.xs,
  left: spacing.xs,
  right: spacing.xs,
};

function ChatTypingDot({ index }: { index: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * typingDotDelay,
      withRepeat(withTiming(1, { duration: typingDotDuration }), -1, true)
    );

    return () => cancelAnimation(progress);
  }, [index, progress]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + progress.value * 0.75,
  }));

  return <Animated.View style={[styles.typingDot, dotStyle]} />;
}

export function ChatTypingBubble() {
  return (
    <Animated.View entering={FadeInDown.duration(200)} style={styles.row}>
      <View style={styles.avatarSlot}>
        <ChatMascot size={avatarSize} mood="typing" />
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Techy está digitando"
        accessibilityLiveRegion="polite"
        style={[styles.bubble, styles.botBubble, styles.typingBubble]}
      >
        <ChatTypingDot index={0} />
        <ChatTypingDot index={1} />
        <ChatTypingDot index={2} />
      </View>
    </Animated.View>
  );
}

const waveformHeights = [8, 14, 10, 18, 12, 16, 9, 15, 11, 17, 10, 13];

interface ChatAudioAttachmentProps {
  message: ChatMessage;
  isUser: boolean;
  isSpeaking: boolean;
  onSpeak?: (message: ChatMessage) => void;
}

function ChatAudioAttachment({
  message,
  isUser,
  isSpeaking,
  onSpeak,
}: ChatAudioAttachmentProps) {
  const SpeakIcon = isSpeaking ? VolumeX : Volume2;
  const durationLabel = formatAudioDuration(message.audioDurationSec ?? 3);

  return (
    <View
      style={[
        styles.audioPlayerBox,
        isUser ? styles.audioPlayerBoxUser : styles.audioPlayerBoxBot,
      ]}
    >
      <InteractivePressable
        onPress={() => onSpeak?.(message)}
        accessibilityRole="button"
        accessibilityLabel={
          isSpeaking ? "Parar áudio enviado" : "Reproduzir áudio enviado"
        }
        style={[
          styles.audioPlayButton,
          isSpeaking && styles.audioPlayButtonActive,
        ]}
      >
        <SpeakIcon
          size={fontSize.md}
          strokeWidth={borders.strong}
          color={isSpeaking ? colors.white : colors.black}
        />
      </InteractivePressable>
      <View style={styles.audioWaveColumn}>
        <View style={styles.waveformRow}>
          {waveformHeights.map((barHeight, idx) => (
            <View
              key={`wave-${message.id}-${idx}`}
              style={[
                styles.waveformBar,
                { height: barHeight },
                isUser && styles.waveformBarUser,
                isSpeaking && idx % 2 === 0 && styles.waveformBarActive,
              ]}
            />
          ))}
        </View>
        <Text
          style={[styles.audioMetaText, isUser && styles.audioMetaTextUser]}
        >
          {isSpeaking
            ? `Reproduzindo áudio • ${durationLabel}`
            : `Mensagem de voz • ${durationLabel}`}
        </Text>
      </View>
    </View>
  );
}

interface ChatBubbleMediaActionsProps {
  message: ChatMessage;
  isSpeaking: boolean;
  isLibrasActive: boolean;
  onSpeak?: (message: ChatMessage) => void;
  onLibras?: (message: ChatMessage) => void;
}

function ChatBubbleMediaActions({
  message,
  isSpeaking,
  isLibrasActive,
  onSpeak,
  onLibras,
}: ChatBubbleMediaActionsProps) {
  const SpeakIcon = isSpeaking ? VolumeX : Volume2;

  return (
    <View style={styles.mediaActions}>
      {onSpeak ? (
        <InteractivePressable
          onPress={() => onSpeak(message)}
          hitSlop={mediaButtonHitSlop}
          accessibilityRole="button"
          accessibilityLabel={
            isSpeaking ? "Parar leitura em voz" : "Ouvir mensagem"
          }
          style={[styles.mediaChip, isSpeaking && styles.mediaChipActive]}
        >
          <SpeakIcon
            size={mediaIconSize}
            strokeWidth={borders.strong}
            color={isSpeaking ? colors.white : colors.black}
          />
          <Text
            style={[
              styles.mediaChipText,
              isSpeaking && styles.mediaChipTextActive,
            ]}
          >
            {isSpeaking ? "Parar" : "Ouvir"}
          </Text>
        </InteractivePressable>
      ) : null}
      {onLibras ? (
        <InteractivePressable
          onPress={() => onLibras(message)}
          hitSlop={mediaButtonHitSlop}
          accessibilityRole="button"
          accessibilityLabel="Traduzir mensagem em Libras"
          style={[styles.mediaChip, isLibrasActive && styles.mediaChipActive]}
        >
          <Hand
            size={mediaIconSize}
            strokeWidth={borders.strong}
            color={isLibrasActive ? colors.white : colors.black}
          />
          <Text
            style={[
              styles.mediaChipText,
              isLibrasActive && styles.mediaChipTextActive,
            ]}
          >
            Libras
          </Text>
        </InteractivePressable>
      ) : null}
    </View>
  );
}

export default function ChatBubble({
  message,
  showAvatar = false,
  largeText = false,
  isSpeaking = false,
  isLibrasActive = false,
  onAction,
  onSpeak,
  onLibras,
}: ChatBubbleProps) {
  const isUser = message.author === "user";
  const action = message.action;
  const hasAccessibilityTools = !isUser && Boolean(onSpeak || onLibras);

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      style={[styles.row, isUser && styles.userRow]}
    >
      {isUser ? null : (
        <View style={styles.avatarSlot}>
          {showAvatar ? <ChatMascot size={avatarSize} mood="idle" /> : null}
        </View>
      )}
      <View
        style={[styles.bubble, isUser ? styles.userBubble : styles.botBubble]}
      >
        {message.audioUrl ? (
          <ChatAudioAttachment
            message={message}
            isUser={isUser}
            isSpeaking={isSpeaking}
            onSpeak={onSpeak}
          />
        ) : null}
        <Text
          style={[
            styles.text,
            largeText && styles.textLarge,
            isUser && styles.userText,
            Boolean(message.audioUrl) && styles.transcriptText,
          ]}
        >
          {message.audioUrl ? `Transcrição: "${message.text}"` : message.text}
        </Text>
        {action ? (
          <InteractivePressable
            onPress={() => onAction?.(action)}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={styles.actionButton}
          >
            <Text style={styles.actionText}>{action.label}</Text>
            <ArrowUpRight
              size={actionIconSize}
              strokeWidth={borders.strong}
              color={colors.primary}
            />
          </InteractivePressable>
        ) : null}
        <View
          style={[
            styles.footerRow,
            !hasAccessibilityTools && styles.footerRowEnd,
          ]}
        >
          {hasAccessibilityTools ? (
            <ChatBubbleMediaActions
              message={message}
              isSpeaking={isSpeaking}
              isLibrasActive={isLibrasActive}
              onSpeak={onSpeak}
              onLibras={onLibras}
            />
          ) : null}
          <Text style={[styles.time, isUser && styles.userTime]}>
            {message.time}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  userRow: {
    flexDirection: "row-reverse",
  },
  avatarSlot: {
    width: avatarSize,
    height: avatarSize,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "80%",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  botBubble: {
    backgroundColor: colors.white,
  },
  userBubble: {
    backgroundColor: colors.primary,
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    lineHeight: fontSize.lg + 2,
    color: colors.textPrimary,
  },
  textLarge: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.xl + 2,
  },
  userText: {
    color: colors.white,
  },
  transcriptText: {
    marginTop: spacing.xs,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md + 2,
  },
  audioPlayerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
  },
  audioPlayerBoxUser: {
    backgroundColor: colors.white,
  },
  audioPlayerBoxBot: {
    backgroundColor: colors.grayLight,
  },
  audioPlayButton: {
    width: spacing.xl + spacing.xs,
    height: spacing.xl + spacing.xs,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  audioPlayButtonActive: {
    backgroundColor: colors.primary,
  },
  audioWaveColumn: {
    flex: 1,
    gap: 2,
  },
  waveformRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    height: spacing.md + 4,
  },
  waveformBar: {
    width: 3,
    borderRadius: radii.sm,
    backgroundColor: colors.black,
  },
  waveformBarUser: {
    backgroundColor: colors.primary,
  },
  waveformBarActive: {
    backgroundColor: colors.black,
  },
  audioMetaText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  audioMetaTextUser: {
    color: colors.black,
  },
  footerRow: {
    marginTop: spacing.xs + 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  footerRowEnd: {
    justifyContent: "flex-end",
  },
  mediaActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  mediaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  mediaChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.black,
  },
  mediaChipText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  mediaChipTextActive: {
    color: colors.white,
  },
  time: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  userTime: {
    color: colors.white,
    opacity: 0.8,
  },
  actionButton: {
    minHeight: touch.minTarget,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: borders.thin,
    borderTopColor: colors.black,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  actionText: {
    flexShrink: 1,
    fontFamily: fonts.semiBold,
    fontSize: fontSize.sm,
    color: colors.black,
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    minHeight: fontSize.lg + spacing.md,
  },
  typingDot: {
    width: typingDotSize,
    height: typingDotSize,
    borderRadius: typingDotSize / 2,
    backgroundColor: colors.textSecondary,
  },
});
