import {
  buildProducaoStatusAtStep,
  MOCK_GARAGE_DATA,
  MOCK_TRACKING_STEPS,
} from "@/lib/mocks/garage";
import { normalizeUserRole } from "@/lib/auth/session";
import type {
  AuthResponse,
  AuthUser,
  UserProfile,
} from "@/types/auth";
import type {
  GarageDocument,
  GarageRecall,
  VeiculoData,
} from "@/types/garage";
import type {
  ProducaoStatus,
  TrackingStep,
  TrackingStepStatus,
} from "@/types/tracking";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return fallback;
}

function asNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

export function normalizeProfile(raw: unknown): UserProfile {
  const data = asRecord(raw);
  const nested = "profile" in data ? asRecord(data.profile) : data;
  return {
    fullName: asString(nested.fullName ?? nested.name),
    birthDate: asString(nested.birthDate),
    cpf: asString(nested.cpf),
  };
}

export function normalizeAuthUser(raw: unknown): AuthUser {
  const data = asRecord(raw);
  const nested = "user" in data ? asRecord(data.user) : data;
  const email = asString(nested.email ?? nested.unique_name, "cliente@toyota.com.br").toLowerCase();
  const profileRaw = nested.profile ? normalizeProfile(nested.profile) : undefined;
  const fallbackName = email.includes("@") ? email.split("@")[0] : "Cliente Toyota";
  const name =
    asString(nested.name) ||
    profileRaw?.fullName ||
    fallbackName;

  const role =
    normalizeUserRole(
      nested.role ??
        nested.profileRole ??
        nested["custom:role"] ??
        nested["cognito:groups"] ??
        nested.groups,
    ) ?? undefined;

  return {
    id: asString(nested.id ?? nested.sub) || undefined,
    sub: asString(nested.sub ?? nested.id) || undefined,
    email,
    name,
    role,
    isVerified:
      typeof nested.isVerified === "boolean"
        ? nested.isVerified
        : typeof nested.email_verified === "boolean"
          ? nested.email_verified
          : true,
    profileComplete:
      typeof nested.profileComplete === "boolean"
        ? nested.profileComplete
        : undefined,
    profile: profileRaw,
  };
}

export function normalizeAuthResponse(raw: unknown): AuthResponse {
  const data = asRecord(raw);
  const accessToken = asString(
    data.accessToken ?? data.token ?? data.AccessToken,
  );
  const idToken = asString(data.idToken ?? data.IdToken) || undefined;
  const refreshToken =
    asString(data.refreshToken ?? data.RefreshToken) || undefined;
  const expiresAt =
    data.expiresAt !== undefined
      ? asNumber(data.expiresAt, Math.floor(Date.now() / 1000) + 3600)
      : undefined;

  return {
    token: accessToken,
    accessToken,
    idToken,
    refreshToken,
    expiresAt,
    user: normalizeAuthUser(data.user ?? data),
  };
}

function normalizeStepStatus(value: unknown): TrackingStepStatus {
  const raw = asString(value).toLowerCase();
  if (raw === "completed" || raw === "done" || raw === "concluido") {
    return "completed";
  }
  if (
    raw === "current" ||
    raw === "in_progress" ||
    raw === "active" ||
    raw === "em_andamento"
  ) {
    return "current";
  }
  return "pending";
}

function normalizeSteps(rawSteps: unknown): TrackingStep[] {
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return MOCK_TRACKING_STEPS;
  }

  return rawSteps.map((item, index) => {
    const step = asRecord(item);
    return {
      id: asString(step.id, String(index + 1)),
      label: asString(step.label ?? step.name ?? step.title, `Etapa ${index + 1}`),
      status: normalizeStepStatus(step.status),
      date: asString(step.date ?? step.timestamp) || undefined,
      station: asString(step.station) || undefined,
      description: asString(step.description) || undefined,
    };
  });
}

export function normalizeProducaoStatus(
  raw: unknown,
  fallbackVin?: string,
): ProducaoStatus {
  const outer = asRecord(raw);
  const source =
    "tracking" in outer && outer.tracking
      ? asRecord(outer.tracking)
      : "producao" in outer && outer.producao
        ? asRecord(outer.producao)
        : outer;

  if (Object.keys(source).length === 0) {
    return buildProducaoStatusAtStep(2, fallbackVin);
  }

  const steps = normalizeSteps(source.steps);
  const inferredIndex = steps.findIndex((step) => step.status === "current");
  const completedCount = steps.filter(
    (step) => step.status === "completed",
  ).length;

  const currentStepIndex = Math.max(
    0,
    Math.min(
      asNumber(
        source.currentStepIndex,
        inferredIndex >= 0 ? inferredIndex : completedCount,
      ),
      steps.length - 1,
    ),
  );

  const stage =
    asString(source.stage) ||
    steps[currentStepIndex]?.label ||
    "Em produção";

  const computedProgress = Math.round(
    ((completedCount + (inferredIndex >= 0 ? 0.5 : 0)) / steps.length) * 100,
  );
  const progress = Math.max(
    0,
    Math.min(100, asNumber(source.progress, computedProgress)),
  );

  const vin =
    asString(source.vin ?? source.chassi ?? source.vehicleId) ||
    fallbackVin ||
    MOCK_GARAGE_DATA.vehicle.chassi;

  return {
    vehicleId: asString(source.vehicleId, vin),
    vin,
    chassi: asString(source.chassi, vin),
    model: asString(source.model, MOCK_GARAGE_DATA.vehicle.model),
    version: asString(source.version, MOCK_GARAGE_DATA.vehicle.version),
    color: asString(source.color, MOCK_GARAGE_DATA.vehicle.color),
    year: asString(source.year, MOCK_GARAGE_DATA.vehicle.year),
    engine: asString(source.engine, MOCK_GARAGE_DATA.vehicle.engine),
    currentStepIndex,
    stage,
    progress,
    steps,
    updatedAt:
      typeof source.updatedAt === "string" ||
      typeof source.updatedAt === "number"
        ? source.updatedAt
        : undefined,
    lastTelemetryAt:
      asString(source.lastTelemetryAt) ||
      (typeof source.updatedAt === "string" ? source.updatedAt : undefined),
  };
}

function normalizeDocuments(raw: unknown): GarageDocument[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((item, index) => {
    const doc = asRecord(item);
    const status =
      asString(doc.status).toLowerCase() === "pending"
        ? "pending"
        : "available";
    return {
      id: asString(doc.id, `doc-${index + 1}`),
      title: asString(doc.title, "Documento"),
      date: asString(doc.date),
      status,
      url: asString(doc.url) || undefined,
    };
  });
}

function normalizeRecalls(raw: unknown): GarageRecall[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((item, index) => {
    const recall = asRecord(item);
    return {
      id: asString(recall.id, `recall-${index + 1}`),
      title: asString(recall.title, "Campanha de recall"),
      description: asString(recall.description) || undefined,
      status: asString(recall.status) || undefined,
    };
  });
}

export function normalizeGarageData(raw: unknown): VeiculoData {
  const outer = asRecord(raw);
  const source =
    "garage" in outer && outer.garage ? asRecord(outer.garage) : outer;

  if (Object.keys(source).length === 0) {
    return MOCK_GARAGE_DATA;
  }

  const orderRaw = asRecord(source.order);
  const vehicleRaw = asRecord(source.vehicle);
  const financingRaw = asRecord(source.financing);

  const chassi = asString(
    vehicleRaw.chassi ?? vehicleRaw.vin ?? source.chassi ?? vehicleRaw.vehicleId,
    MOCK_GARAGE_DATA.vehicle.chassi,
  );

  const vehicle = {
    vehicleId: asString(vehicleRaw.vehicleId, chassi),
    vin: asString(vehicleRaw.vin, chassi),
    model: asString(vehicleRaw.model, MOCK_GARAGE_DATA.vehicle.model),
    version: asString(vehicleRaw.version, MOCK_GARAGE_DATA.vehicle.version),
    color: asString(vehicleRaw.color, MOCK_GARAGE_DATA.vehicle.color),
    year: asString(vehicleRaw.year, MOCK_GARAGE_DATA.vehicle.year),
    engine: asString(vehicleRaw.engine, MOCK_GARAGE_DATA.vehicle.engine),
    chassi,
  };

  const order = {
    orderId: asString(orderRaw.orderId, MOCK_GARAGE_DATA.order.orderId),
    status: asString(orderRaw.status, MOCK_GARAGE_DATA.order.status),
    purchaseDate: asString(
      orderRaw.purchaseDate,
      MOCK_GARAGE_DATA.order.purchaseDate,
    ),
    dealership: asString(
      orderRaw.dealership,
      MOCK_GARAGE_DATA.order.dealership,
    ),
  };

  const financing = {
    bank: asString(financingRaw.bank, MOCK_GARAGE_DATA.financing.bank),
    contractNumber: asString(financingRaw.contractNumber) || undefined,
    paidInstallments: asNumber(financingRaw.paidInstallments, 0),
    totalInstallments: asNumber(financingRaw.totalInstallments, 0),
    installmentAmount: asString(financingRaw.installmentAmount, "R$ 0,00"),
    nextDueDate: asString(financingRaw.nextDueDate),
    boletoAvailable: Boolean(financingRaw.boletoAvailable),
    status: asString(financingRaw.status) || undefined,
  };

  const tracking = normalizeProducaoStatus(source.tracking, chassi);

  return {
    userId: asString(source.userId, MOCK_GARAGE_DATA.userId),
    order,
    vehicle,
    financing,
    documents: normalizeDocuments(source.documents),
    recalls: normalizeRecalls(source.recalls),
    tracking,
    purchaseId: asString(source.purchaseId) || undefined,
    matchSource: asString(source.matchSource) || undefined,
    matchConfidence: asString(source.matchConfidence) || undefined,
    matchAlgorithmVersion: asString(source.matchAlgorithmVersion) || undefined,
    createdAt: asNumber(source.createdAt, Math.floor(Date.now() / 1000)),
    updatedAt: asNumber(source.updatedAt, Math.floor(Date.now() / 1000)),
  };
}
