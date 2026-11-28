import { useRouter } from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";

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
import { canOpenDocument, documentStatusLabel } from "@/utils/document";

const warrantyCardHeight = 160;
const coverageCardHeight = 142;
const iconSize = fontSize.lg;
const iconStrokeWidth = borders.strong;

export default function GarantiaToyotaScreen() {
  const router = useRouter();
  const { garage, isLoading, error, reload } = useGarage();
  const [openError, setOpenError] = useState<string | null>(null);

  useEffect(() => {
    reload();
  }, [reload]);

  const warranty = garage?.documents.find(
    (document) => document.id === "warranty"
  );
  const order = garage?.order;
  const vehicle = garage?.vehicle;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/vehicle-management");
    }
  };

  const handleOpen = async () => {
    if (!warranty?.url) {
      return;
    }

    setOpenError(null);
    try {
      await Linking.openURL(warranty.url);
    } catch {
      setOpenError("Não foi possível abrir o documento.");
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
      <Text style={styles.headerTitle}>Garantia Toyota</Text>
    </View>
  );

  if (isLoading && !garage) {
    return (
      <Screen edges={["top", "bottom"]} header={header}>
        <Skeleton
          accessibilityLabel="Carregando garantia"
          height={warrantyCardHeight}
          borderRadius={radii.sm}
          style={styles.documentCard}
        />
        <Skeleton
          height={coverageCardHeight}
          borderRadius={radii.sm}
          style={styles.coverageCard}
        />
      </Screen>
    );
  }

  if (!warranty) {
    return (
      <Screen
        edges={["top", "bottom"]}
        header={header}
        scroll={false}
        contentStyle={styles.feedbackContainer}
      >
        <Text style={styles.feedbackTitle}>Termo de garantia indisponível</Text>
        <Text style={styles.feedbackDescription}>
          {error ??
            "Não foi possível localizar o documento de garantia deste veículo."}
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

  const canOpen = canOpenDocument(warranty);

  return (
    <Screen edges={["top", "bottom"]} header={header}>
      <ScreenSectionHeader
        title="Garantia Toyota"
        subtitle="Termo de garantia do seu veículo"
        style={styles.sectionHeader}
      />

      <Card style={styles.documentCard}>
        <Badge
          label={documentStatusLabel(warranty.status)}
          style={styles.statusBadge}
        />

        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data da compra</Text>
            <Text style={styles.infoValue}>{warranty.date}</Text>
          </View>
          {order ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Nº do pedido</Text>
                <Text style={styles.infoValue}>{order.orderId}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Concessionária</Text>
                <Text style={styles.infoValue}>{order.dealership}</Text>
              </View>
            </>
          ) : null}
          {vehicle ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Modelo</Text>
                <Text style={styles.infoValue}>{vehicle.model}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Chassi</Text>
                <Text style={styles.infoValue}>{vehicle.chassi}</Text>
              </View>
            </>
          ) : null}
        </View>

        {warranty.status === "pending" ? (
          <Text style={styles.notice}>
            O termo de garantia está em processamento. A visualização será
            liberada quando o documento estiver disponível.
          </Text>
        ) : canOpen ? (
          <>
            <Button
              variant="primary"
              layout="row"
              title="Visualizar termo"
              loading={isLoading}
              onPress={() => {
                void handleOpen();
              }}
              style={styles.actionButton}
            />
            {openError ? <Text style={styles.notice}>{openError}</Text> : null}
          </>
        ) : (
          <Text style={styles.notice}>
            A versão digital deste termo não está disponível neste ambiente.
          </Text>
        )}
      </Card>

      <ScreenSectionHeader
        title="Vigência e cobertura"
        subtitle="Detalhes da garantia do seu veículo e programa Toyota 10"
        style={styles.coverageHeader}
      />

      <Card style={styles.coverageCard}>
        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Garantia de fábrica</Text>
            <Text style={styles.infoValue}>5 anos (sem limite de km*)</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Sistema Híbrido (Bateria)</Text>
            <Text style={styles.infoValue}>8 anos ou 200.000 km</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Programa Toyota 10</Text>
            <Text style={styles.infoValue}>
              Extensão até 10 anos / 200.000 km
            </Text>
          </View>
        </View>
        <Text style={styles.notice}>
          O programa Toyota 10 estende a cobertura gratuitamente por até 10 anos
          (renovada a cada 12 meses ou 10.000 km) ao realizar todas as revisões
          programadas em concessionária autorizada Toyota.
        </Text>
      </Card>

      <ScreenSectionHeader
        title="Manual do Toyota e a Garantia"
        subtitle="Recomendações obrigatórias do Manual do Proprietário"
        style={styles.coverageHeader}
      />

      <Card style={styles.manualCard}>
        <Text style={styles.manualIntro}>
          De acordo com o Manual do Proprietário do seu{" "}
          {vehicle?.model ?? "Toyota"}, a manutenção integral da garantia
          depende do cumprimento das seguintes diretrizes técnicas:
        </Text>

        <View style={styles.manualBulletList}>
          <View style={styles.manualBulletRow}>
            <View style={styles.manualBulletDot} />
            <Text style={styles.manualBulletText}>
              Revisões periódicas a cada 10.000 km ou 12 meses (o que ocorrer
              primeiro) registradas no Plano de Manutenção da rede autorizada.
            </Text>
          </View>
          <View style={styles.manualBulletRow}>
            <View style={styles.manualBulletDot} />
            <Text style={styles.manualBulletText}>
              Uso exclusivo dos fluidos especificados no Manual do Toyota: óleo
              sintético genuíno SAE 0W-16 / 0W-20, fluido de freio DOT 3/DOT 4 e
              líquido Super Long Life Coolant.
            </Text>
          </View>
          <View style={styles.manualBulletRow}>
            <View style={styles.manualBulletDot} />
            <Text style={styles.manualBulletText}>
              Respeito ao período de amaciamento nos primeiros 1.000 km e
              instalação apenas de Acessórios Originais homologados pela Toyota.
            </Text>
          </View>
          <View style={styles.manualBulletRow}>
            <View style={styles.manualBulletDot} />
            <Text style={styles.manualBulletText}>
              Atenção imediata às luzes de advertência vermelhas e amarelas do
              painel de instrumentos descritas no Capítulo 3 do Manual.
            </Text>
          </View>
        </View>

        <View style={styles.manualActionsGroup}>
          <Button
            variant="primary"
            layout="row"
            title="Consultar Manual do Toyota"
            icon={
              <ArrowRight
                size={iconSize}
                strokeWidth={iconStrokeWidth}
                color={colors.white}
              />
            }
            onPress={() => router.push("/manual-do-veiculo")}
            style={styles.actionButton}
          />
          <Button
            variant="secondary"
            layout="row"
            title="Tirar dúvida com o Techy"
            icon={
              <ArrowRight
                size={iconSize}
                strokeWidth={iconStrokeWidth}
                color={colors.black}
              />
            }
            onPress={() => router.push("/chat")}
            style={styles.secondaryActionButton}
          />
        </View>
      </Card>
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
    minHeight: warrantyCardHeight,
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
  actionButton: {
    marginTop: spacing.md,
  },
  coverageHeader: {
    marginTop: layout.sectionGap,
  },
  coverageCard: {
    marginTop: spacing.md,
    minHeight: coverageCardHeight,
  },
  manualCard: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  manualIntro: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md + 4,
    color: colors.textPrimary,
  },
  manualBulletList: {
    marginTop: spacing.md,
    padding: spacing.sm,
    borderWidth: borders.thin,
    borderColor: colors.black,
    borderRadius: radii.sm,
    backgroundColor: colors.grayLight,
    gap: spacing.sm,
  },
  manualBulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs + 2,
  },
  manualBulletDot: {
    width: 6,
    height: 6,
    marginTop: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  manualBulletText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: fontSize.md + 3,
    color: colors.black,
  },
  manualActionsGroup: {
    marginTop: spacing.xs,
  },
  secondaryActionButton: {
    marginTop: spacing.sm,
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
