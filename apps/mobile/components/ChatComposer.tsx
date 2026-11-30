import InteractivePressable from "@/components/ui/InteractivePressable";
import TextInput from "@/components/ui/TextInput";
import {
  borders,
  colors,
  fontSize,
  fonts,
  radii,
  sizes,
  spacing,
  touch,
} from "@/theme";
import { formatAudioDuration } from "@/utils/chat";
import { Mic, Send } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

interface ChatComposerProps {
  value: string;
  canSend: boolean;
  keyboardOpen?: boolean;
  isListening?: boolean;
  recordingSeconds?: number;
  onChangeText: (value: string) => void;
  onSend: () => void;
  onToggleListen?: () => void;
  onCancelListen?: () => void;
}

const sendIconSize = fontSize.lg;
const composerInputMaxHeight = spacing.xxl + spacing.xxl - spacing.md;
const recordDotSize = spacing.sm + 2;

export default function ChatComposer({
  value,
  canSend,
  keyboardOpen = false,
  isListening = false,
  recordingSeconds = 0,
  onChangeText,
  onSend,
  onToggleListen,
  onCancelListen,
}: ChatComposerProps) {
  if (isListening) {
    return (
      <View style={[styles.container, keyboardOpen && styles.containerOpen]}>
        <View style={styles.recordingBanner}>
          <View style={styles.recordingStatusRow}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingTimerText}>
              Gravando áudio • {formatAudioDuration(recordingSeconds)}
            </Text>
          </View>
          {value.trim() ? (
            <Text style={styles.recordingTranscriptPreview} numberOfLines={1}>
              &quot;{value.trim()}&quot;
            </Text>
          ) : (
            <Text style={styles.recordingHintText}>
              Fale sua mensagem e toque em Enviar
            </Text>
          )}
        </View>
        {onCancelListen ? (
          <InteractivePressable
            onPress={onCancelListen}
            accessibilityRole="button"
            accessibilityLabel="Cancelar gravação de áudio"
            style={styles.cancelRecordButton}
          >
            <Text style={styles.cancelRecordText}>Cancelar</Text>
          </InteractivePressable>
        ) : null}
        <InteractivePressable
          onPress={onToggleListen}
          accessibilityRole="button"
          accessibilityLabel="Enviar áudio gravado"
          style={styles.sendButton}
        >
          <Send
            size={sendIconSize}
            strokeWidth={borders.strong}
            color={colors.white}
          />
        </InteractivePressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, keyboardOpen && styles.containerOpen]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={
          onToggleListen
            ? "Escreva ou envie um áudio para o Techy"
            : "Escreva para o Techy"
        }
        placeholderTextColor={colors.gray}
        multiline
        maxLength={280}
        keyboardAppearance="light"
        accessibilityLabel="Mensagem para o Techy"
        containerStyle={styles.inputContainer}
        style={styles.input}
      />
      {onToggleListen ? (
        <InteractivePressable
          onPress={onToggleListen}
          accessibilityRole="button"
          accessibilityLabel="Gravar mensagem de áudio"
          style={styles.micButton}
        >
          <Mic
            size={sendIconSize}
            strokeWidth={borders.strong}
            color={colors.black}
          />
        </InteractivePressable>
      ) : null}
      <InteractivePressable
        onPress={onSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Enviar mensagem"
        accessibilityState={{ disabled: !canSend }}
        style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
      >
        <Send
          size={sendIconSize}
          strokeWidth={borders.strong}
          color={canSend ? colors.white : colors.gray}
        />
      </InteractivePressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    backgroundColor: "transparent",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  containerOpen: {
    paddingBottom: spacing.lg,
  },
  inputContainer: {
    flex: 1,
    minHeight: sizes.inputField,
    justifyContent: "center",
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  input: {
    minHeight: touch.minTarget,
    maxHeight: composerInputMaxHeight,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    textAlignVertical: "center",
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
  },
  recordingBanner: {
    flex: 1,
    minHeight: sizes.inputField,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: borders.strong,
    borderColor: colors.primary,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    gap: 2,
  },
  recordingStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  recordingDot: {
    width: recordDotSize,
    height: recordDotSize,
    borderRadius: recordDotSize / 2,
    backgroundColor: colors.primary,
  },
  recordingTimerText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primary,
  },
  recordingTranscriptPreview: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  recordingHintText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  cancelRecordButton: {
    height: sizes.inputField,
    paddingHorizontal: spacing.sm + 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  cancelRecordText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  micButton: {
    width: sizes.inputField,
    height: sizes.inputField,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
  },
  sendButton: {
    width: sizes.inputField,
    height: sizes.inputField,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
  },
  sendButtonDisabled: {
    borderColor: colors.gray,
    backgroundColor: colors.grayLight,
  },
});
