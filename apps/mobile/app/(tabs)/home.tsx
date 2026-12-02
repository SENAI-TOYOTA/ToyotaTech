import { useRouter } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";

import Button from "@/components/ui/Button";
import InteractivePressable from "@/components/ui/InteractivePressable";
import Screen from "@/components/ui/Screen";
import Skeleton from "@/components/ui/Skeleton";
import VehicleImage from "@/components/ui/VehicleImage";
import { useAuth } from "@/contexts/AuthContext";
import { useGarage } from "@/hooks/useGarage";
import { useHighlights } from "@/hooks/useHighlights";
import { borders, colors, fonts, fontSize, radii, spacing } from "@/theme";
import type { HighlightItem } from "@/types/content";
import {
  highlightFallbackImage,
  highlightImages,
  highlightImageSource,
} from "@/utils/highlight";
import { canUseCorollaAltisImage, canUseHiluxSrxImage } from "@/utils/vehicle";

const mainCarImage = require("@/assets/images/corolla-main.jpg");
const hiluxCarImage = require("@/assets/images/hilux-srx.jpg");

const highlightCardSize = 180;
const novidadesPreviewCount = 3;
const guidesPreviewCount = 4;
const highlightSkeletonCount = novidadesPreviewCount;
const newsHeaderHitSlop = {
  top: spacing.sm,
  bottom: spacing.sm,
};
const highlightsRetryHitSlop = {
  top: spacing.md,
  bottom: spacing.md,
  left: spacing.md,
  right: spacing.md,
};

interface HighlightsSectionProps {
  highlights: HighlightItem[];
  isLoading: boolean;
  error: string | null;
  onReload: () => void;
  onOpen: (id: string) => void;
}

function HighlightsSection({
  highlights,
  isLoading,
  error,
  onReload,
  onOpen,
}: HighlightsSectionProps) {
  return (
    <>
      <Animated.Text
        entering={FadeInDown.delay(400).duration(600)}
        style={styles.sectionTitle}
      >
        Novidades
      </Animated.Text>
      {isLoading && !highlights.length ? (
        <Animated.ScrollView
          entering={FadeInRight.delay(500).duration(600)}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.highlightContent}
          style={styles.highlightScroll}
        >
          {Array.from({ length: highlightSkeletonCount }, (_, index) => (
            <Skeleton
              key={`highlight-skeleton-${index}`}
              height={highlightCardSize}
              width={highlightCardSize}
              borderRadius={radii.sm}
              accessibilityLabel={
                index === 0 ? "Carregando novidades" : undefined
              }
            />
          ))}
        </Animated.ScrollView>
      ) : highlights.length ? (
        <Animated.ScrollView
          entering={FadeInRight.delay(500).duration(600)}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.highlightContent}
          style={styles.highlightScroll}
        >
          {highlights.map((card) => (
            <Pressable
              key={card.id}
              testID={`highlight-card-${card.id}`}
              style={styles.highlightCard}
              onPress={() => onOpen(card.id)}
              accessibilityRole="button"
              accessibilityLabel={card.title}
            >
              <Image
                source={highlightImageSource(
                  card,
                  highlightImages,
                  highlightFallbackImage
                )}
                style={styles.highlightImage}
                resizeMode="cover"
              />
              <View style={styles.highlightLabel}>
                <Text style={styles.highlightLabelText}>{card.title}</Text>
              </View>
            </Pressable>
          ))}
        </Animated.ScrollView>
      ) : (
        <View style={styles.highlightsEmpty}>
          <Text style={styles.highlightsEmptyText}>
            {error ?? "Nenhuma novidade disponível."}
          </Text>
          {error ? (
            <InteractivePressable
              style={styles.highlightsRetry}
              hitSlop={highlightsRetryHitSlop}
              onPress={onReload}
            >
              <Text style={styles.highlightsRetryText}>Tentar novamente</Text>
            </InteractivePressable>
          ) : null}
        </View>
      )}
    </>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { garage, isLoading, error, reload } = useGarage();
  const {
    highlights,
    isLoading: isHighlightsLoading,
    error: highlightsError,
    reload: reloadHighlights,
  } = useHighlights();
  const displayName = user?.profile?.fullName || user?.name || "Usuário";
  const firstName = displayName.trim().split(/\s+/)[0] || "Usuário";
  const vehicle = garage?.vehicle;
  const vehicleLabel = vehicle?.model ?? "Sua Toyota";
  const vehicleFallbackImage = canUseCorollaAltisImage(vehicle?.model)
    ? mainCarImage
    : canUseHiluxSrxImage(vehicle?.model)
      ? hiluxCarImage
      : undefined;
  const novidades = highlights.slice(0, novidadesPreviewCount);
  const guidesPreview = highlights.slice(
    novidadesPreviewCount,
    novidadesPreviewCount + guidesPreviewCount
  );
  const openContent = (id: string) => {
    router.push({ pathname: "/content/[id]", params: { id } });
  };

  return (
    <Screen>
      <Animated.Text
        entering={FadeInDown.duration(600).springify()}
        style={styles.welcomeText}
      >
        Bem-vindo, {firstName}!
      </Animated.Text>

      <Animated.View
        entering={FadeInDown.delay(200).duration(600).springify()}
        style={styles.showcaseContainer}
      >
        {isLoading && !garage ? (
          <Skeleton
            accessibilityLabel="Carregando veículo"
            height={300}
            borderRadius={radii.sm}
          />
        ) : (
          <VehicleImage
            model={vehicle?.model}
            version={vehicle?.version}
            color={vehicle?.color}
            chassi={vehicle?.chassi}
            variant="hero"
            imageUrl={vehicle?.imageUrl}
            fallbackSource={vehicleFallbackImage}
          >
            <View style={styles.carLabel}>
              <Text style={styles.carLabelText}>{vehicleLabel}</Text>
            </View>
          </VehicleImage>
        )}
      </Animated.View>

      {error ? (
        <Animated.View
          entering={FadeInDown.delay(250).duration(600)}
          style={styles.garageErrorContainer}
        >
          <Text style={styles.garageErrorText}>{error}</Text>
          <InteractivePressable
            style={[
              styles.garageRetryButton,
              isLoading && styles.garageRetryButtonDisabled,
            ]}
            onPress={reload}
            disabled={isLoading}
          >
            <Text style={styles.garageRetryText}>
              {isLoading ? "Carregando..." : "Tentar novamente"}
            </Text>
          </InteractivePressable>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(300).duration(600).springify()}>
        <Button
          variant="primary"
          layout="row"
          title="Verificar Status"
          icon={<ArrowRight size={26} strokeWidth={2.4} color={colors.white} />}
          onPress={() => router.push("/tracking")}
          style={styles.statusButton}
        />
      </Animated.View>

      <HighlightsSection
        highlights={novidades}
        isLoading={isHighlightsLoading}
        error={highlightsError}
        onReload={reloadHighlights}
        onOpen={openContent}
      />

      <View style={styles.newsHeaderRow}>
        <Animated.Text
          entering={FadeInDown.delay(600).duration(600)}
          style={styles.sectionTitle}
        >
          Guias e Notícias
        </Animated.Text>
        <Animated.View entering={FadeInDown.delay(600).duration(600)}>
          <InteractivePressable
            style={styles.newsHeaderButton}
            hitSlop={newsHeaderHitSlop}
            onPress={() => router.push("/content")}
            accessibilityRole="button"
            accessibilityLabel="Ver todos"
          >
            <Text style={styles.newsHeaderText}>Ver todos</Text>
            <ArrowRight size={18} strokeWidth={1.6} color={colors.black} />
          </InteractivePressable>
        </Animated.View>
      </View>

      <View style={styles.newsList}>
        {guidesPreview.map((item, index) => (
          <Animated.View
            key={item.id}
            entering={FadeInDown.delay(700 + index * 100).duration(600)}
          >
            <InteractivePressable
              testID={`news-card-${item.id}`}
              style={styles.newsCard}
              onPress={() => openContent(item.id)}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              {item.categoryLabel ? (
                <Text style={styles.newsMeta}>{item.categoryLabel}</Text>
              ) : null}
              <Text style={styles.newsTitle}>{item.title}</Text>
              {item.description ? (
                <Text style={styles.newsDescription} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
            </InteractivePressable>
          </Animated.View>
        ))}
      </View>

      <Animated.View
        entering={FadeInDown.delay(1000).duration(600)}
        style={styles.footer}
      >
        <View style={styles.footerDivider} />
        <Text style={styles.footerText}>Sempre o melhor para a sua Toyota</Text>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  welcomeText: {
    marginTop: spacing.xl + spacing.sm,
    fontFamily: fonts.semiBold,
    fontSize: 28,
    color: colors.black,
  },
  showcaseContainer: {
    marginTop: spacing.sm,
    height: 300,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
  carLabel: {
    position: "absolute",
    left: 15,
    bottom: 25,
    borderWidth: borders.thin,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  carLabelText: {
    fontFamily: fonts.regular,
    fontSize: 18,
    color: colors.black,
  },
  garageErrorContainer: {
    marginTop: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    backgroundColor: colors.white,
    padding: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  garageErrorText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.black,
  },
  garageRetryButton: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderWidth: borders.thin,
    borderColor: colors.black,
    backgroundColor: colors.primary,
  },
  garageRetryButtonDisabled: {
    opacity: 0.6,
  },
  garageRetryText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.white,
  },
  statusButton: {
    width: 251,
    marginTop: spacing.lg - 5,
  },
  sectionTitle: {
    marginTop: spacing.xl + spacing.sm,
    fontFamily: fonts.semiBold,
    fontSize: 22,
    color: colors.black,
  },
  highlightScroll: {
    marginTop: spacing.sm,
  },
  highlightContent: {
    gap: spacing.md,
  },
  highlightCard: {
    width: highlightCardSize,
    aspectRatio: 1,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  highlightImage: {
    width: "100%",
    height: "100%",
  },
  highlightLabel: {
    position: "absolute",
    left: spacing.sm,
    bottom: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  highlightLabelText: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.black,
  },
  highlightsEmpty: {
    marginTop: spacing.sm,
    gap: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  highlightsEmptyText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  highlightsRetry: {
    alignSelf: "flex-start",
    borderWidth: borders.thin,
    borderColor: colors.black,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  highlightsRetryText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.sm,
    color: colors.white,
  },
  newsHeaderRow: {
    marginTop: spacing.xl + spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  newsHeaderButton: {
    height: 28,
    borderWidth: borders.thin,
    borderColor: colors.black,
    paddingHorizontal: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  newsHeaderText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.black,
  },
  newsList: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  newsCard: {
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
  },
  newsMeta: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 1,
    marginBottom: 2,
  },
  newsTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 18,
    color: colors.black,
  },
  newsDescription: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  footer: {
    marginTop: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  footerDivider: {
    width: 60,
    height: 2,
    backgroundColor: colors.black,
  },
  footerText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
