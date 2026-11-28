import * as ExpoRouter from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import InteractivePressable from "@/components/ui/InteractivePressable";
import Screen from "@/components/ui/Screen";
import ScreenSectionHeader from "@/components/ui/ScreenSectionHeader";
import Skeleton from "@/components/ui/Skeleton";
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
import { documentStatusLabel } from "@/utils/document";
import {
  AlertSeverity,
  HILUX_MANUAL_VEHICLE_LABEL,
  MANUAL_TABS,
  ManualTabId,
  resolveManualTabId,
} from "@/utils/manual";

const manualCardHeight = 160;
const chaptersCardHeight = 142;
const iconSize = fontSize.lg;
const iconStrokeWidth = borders.strong;
const tabChipHitSlop = {
  top: 6,
  bottom: 6,
  left: 4,
  right: 4,
};

const severityDotColor: Record<AlertSeverity, string> = {
  danger: colors.primary,
  warning: "#D97706",
  info: "#0284C7",
};

const useEmptyParams = (): { tab?: string | string[] } => ({});
const useSafeSearchParams: () => { tab?: string | string[] } =
  typeof ExpoRouter.useLocalSearchParams === "function"
    ? ExpoRouter.useLocalSearchParams
    : useEmptyParams;

export default function ManualDoVeiculoScreen() {
  const router = ExpoRouter.useRouter();
  const params = useSafeSearchParams();
  const { garage, isLoading, error, reload } = useGarage();
  const [selectedTabId, setSelectedTabId] = useState<ManualTabId>(() =>
    resolveManualTabId(params.tab)
  );

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (params.tab) {
      setSelectedTabId(resolveManualTabId(params.tab));
    }
  }, [params.tab]);

  const manual = garage?.documents.find((document) => document.id === "manual");
  const vehicle = garage?.vehicle;
  const activeTab =
    MANUAL_TABS.find((tab) => tab.id === selectedTabId) ?? MANUAL_TABS[0];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/vehicle-management");
    }
  };

  const header = (
    <View style={styles.header}>
      <InteractivePressable
        onPress={handleBack}
        style={styles.backButton}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <ArrowLeft
          size={iconSize}
          strokeWidth={iconStrokeWidth}
          color={colors.black}
        />
      </InteractivePressable>
      <Text style={styles.headerTitle}>{manual ? manual.title : "Manual"}</Text>
    </View>
  );

  if (isLoading && !garage) {
    return (
      <Screen edges={["top", "bottom"]} header={header}>
        <Skeleton
          accessibilityLabel="Carregando manual"
          height={manualCardHeight}
          borderRadius={radii.sm}
          style={styles.documentCard}
        />
        <Skeleton
          height={chaptersCardHeight}
          borderRadius={radii.sm}
          style={styles.chaptersCard}
        />
      </Screen>
    );
  }

  if (!manual) {
    return (
      <Screen
        edges={["top", "bottom"]}
        header={header}
        scroll={false}
        contentStyle={styles.feedbackContainer}
      >
        <Text style={styles.feedbackTitle}>Manual indisponível</Text>
        <Text style={styles.feedbackDescription}>
          {error ?? "Não foi possível localizar o manual deste veículo."}
        </Text>
        <Button
          variant="secondary"
          title="Voltar"
          onPress={handleBack}
          style={styles.feedbackButton}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={["top", "bottom"]} header={header}>
      <ScreenSectionHeader
        title={manual.title}
        subtitle={`Guia rápido de consulta • ${HILUX_MANUAL_VEHICLE_LABEL}`}
        style={styles.sectionHeader}
      />

      <Card style={styles.documentCard}>
        <Badge
          label={documentStatusLabel(manual.status)}
          style={styles.statusBadge}
        />

        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data do documento</Text>
            <Text style={styles.infoValue}>{manual.date}</Text>
          </View>
          {vehicle ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Modelo</Text>
                <Text style={styles.infoValue}>{vehicle.model}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Versão</Text>
                <Text style={styles.infoValue}>{vehicle.version}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Ano</Text>
                <Text style={styles.infoValue}>{vehicle.year}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Motor</Text>
                <Text style={styles.infoValue}>{vehicle.engine}</Text>
              </View>
            </>
          ) : null}
        </View>

        {manual.status === "pending" ? (
          <Text style={styles.notice}>
            O manual está em processamento. A visualização completa será
            liberada quando o documento estiver disponível.
          </Text>
        ) : (
          <>
            <Text style={styles.notice}>
              Consulte abaixo as 7 abas prioritárias de dúvidas frequentes da
              Toyota Hilux SRX 2025 (2.8 Turbo Diesel) ou pergunte ao Techy.
            </Text>
            <Button
              variant="primary"
              layout="row"
              title="Tirar dúvida do manual com o Techy"
              icon={
                <ArrowRight
                  size={iconSize}
                  strokeWidth={iconStrokeWidth}
                  color={colors.white}
                />
              }
              onPress={() => router.push("/chat")}
              style={styles.chatShortcutButton}
            />
          </>
        )}
      </Card>

      <ScreenSectionHeader
        title="Dúvidas frequentes por assunto"
        subtitle="Selecione uma sub-aba em ordem de prioridade"
        style={styles.chaptersHeader}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
        style={styles.tabsScroll}
      >
        {MANUAL_TABS.map((tab) => {
          const isSelected = tab.id === activeTab.id;
          return (
            <InteractivePressable
              key={tab.id}
              onPress={() => setSelectedTabId(tab.id)}
              hitSlop={tabChipHitSlop}
              style={[styles.tabChip, isSelected && styles.tabChipSelected]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={tab.title}
            >
              <Text
                style={[
                  styles.tabChipText,
                  isSelected && styles.tabChipTextSelected,
                ]}
              >
                {tab.tag}
              </Text>
            </InteractivePressable>
          );
        })}
      </ScrollView>

      <Card style={styles.activeTabHeaderCard}>
        <View style={styles.activeTabHeaderTop}>
          <Badge label={`Aba ${activeTab.order} de ${MANUAL_TABS.length}`} />
        </View>
        <Text style={styles.activeTabTitle}>{activeTab.title}</Text>
        <Text style={styles.activeTabSubtitle}>{activeTab.subtitle}</Text>
      </Card>

      <View style={styles.sectionsContainer}>
        {activeTab.sections.map((section) => (
          <View key={section.id} style={styles.sectionBlock}>
            <Text style={styles.sectionBlockTitle}>{section.title}</Text>
            <View style={styles.itemsList}>
              {section.items.map((item) => (
                <Card key={item.title} style={styles.itemCard}>
                  <View style={styles.itemHeaderRow}>
                    <View style={styles.itemTitleRow}>
                      {item.severity ? (
                        <View
                          style={[
                            styles.severityDot,
                            {
                              backgroundColor: severityDotColor[item.severity],
                            },
                          ]}
                        />
                      ) : null}
                      <Text style={styles.itemTitle}>{item.title}</Text>
                    </View>
                    {item.badge ? (
                      <View
                        style={[
                          styles.itemBadge,
                          item.severity === "danger" && styles.itemBadgeDanger,
                        ]}
                      >
                        <Text
                          style={[
                            styles.itemBadgeText,
                            item.severity === "danger" &&
                              styles.itemBadgeTextDanger,
                          ]}
                        >
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.itemDescription}>{item.description}</Text>

                  {item.steps && item.steps.length > 0 ? (
                    <View style={styles.stepsList}>
                      {item.steps.map((stepText, stepIndex) => (
                        <View
                          key={`${item.title}-step-${stepIndex + 1}`}
                          style={styles.stepRow}
                        >
                          <View style={styles.stepNumberBox}>
                            <Text style={styles.stepNumberText}>
                              {stepIndex + 1}
                            </Text>
                          </View>
                          <Text style={styles.stepText}>{stepText}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </Card>
              ))}
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
  },
  backButton: {
    minWidth: touch.minTarget,
    minHeight: touch.minTarget,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.xs,
    borderRadius: radii.sm,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.black,
  },
  sectionHeader: {
    marginTop: spacing.lg,
  },
  documentCard: {
    marginTop: layout.sectionGap,
    minHeight: manualCardHeight,
  },
  statusBadge: {
    marginBottom: spacing.md,
  },
  infoList: {
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  infoLabel: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  infoValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: fonts.semiBold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  notice: {
    marginTop: spacing.md,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md,
    color: colors.textSecondary,
  },
  chatShortcutButton: {
    marginTop: spacing.md,
  },
  chaptersHeader: {
    marginTop: layout.sectionGap,
  },
  chaptersCard: {
    marginTop: spacing.md,
    minHeight: chaptersCardHeight,
  },
  tabsScroll: {
    marginTop: spacing.md,
  },
  tabsRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  tabChip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  tabChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabChipText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.sm,
    color: colors.black,
  },
  tabChipTextSelected: {
    color: colors.white,
  },
  activeTabHeaderCard: {
    marginTop: spacing.md,
  },
  activeTabHeaderTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  activeTabTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.black,
  },
  activeTabSubtitle: {
    marginTop: spacing.xs,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  sectionsContainer: {
    marginTop: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  sectionBlockTitle: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.lg,
    color: colors.black,
  },
  itemsList: {
    gap: spacing.sm,
  },
  itemCard: {
    gap: spacing.xs,
  },
  itemHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  itemTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexShrink: 1,
  },
  severityDot: {
    width: 10,
    height: 10,
    borderRadius: radii.lg,
  },
  itemTitle: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.md,
    color: colors.black,
    flexShrink: 1,
  },
  itemBadge: {
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  itemBadgeDanger: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  itemBadgeText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  itemBadgeTextDanger: {
    color: colors.white,
  },
  itemDescription: {
    marginTop: spacing.xs,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md + 2,
    color: colors.textSecondary,
  },
  stepsList: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  stepNumberBox: {
    width: 22,
    height: 22,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.grayLight,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.black,
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md + 2,
    color: colors.textPrimary,
  },
  feedbackContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  feedbackTitle: {
    fontFamily: fonts.semiBold,
    fontSize: fontSize.lg,
    color: colors.black,
    textAlign: "center",
  },
  feedbackDescription: {
    fontFamily: fonts.regular,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: "center",
  },
  feedbackButton: {
    marginTop: spacing.sm,
  },
});
