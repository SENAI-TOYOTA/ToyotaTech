import crypto from "node:crypto";
import http from "node:http";

const PORT = Number(process.env.LOCAL_API_PORT || 4000);
const HOST = process.env.LOCAL_API_HOST || "127.0.0.1";
const INGEST_KEY = (process.env.INGEST_KEY || "local-ingest-key").trim();
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const JWT_SECRET = process.env.LOCAL_JWT_SECRET || "toyotatech-local-qa-secret";

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const BASE_STEPS = [
  {
    id: "1",
    label: "Produção Iniciada",
    station: "Estação 01 · Estamparia e Solda do Chassi",
    description:
      "Chassi conformado em aço de alta resistência TNGA e validado pelos sensores laser.",
    date: "10/05/2026",
  },
  {
    id: "2",
    label: "Pintura",
    station: "Estação 02 · Banho Eletrostático e Cabine Robótica",
    description:
      "Aplicação de tratamento anticorrosivo, primer e pintura Branco Pérola com cura térmica.",
    date: "12/05/2026",
  },
  {
    id: "3",
    label: "Em Montagem",
    station: "Estação 03 · Powertrain Híbrido e Acabamento",
    description:
      "Acoplamento do conjunto 1.8 Hybrid ao chassi, chicotes elétricos, painel e bancos.",
    date: "15/05/2026",
  },
  {
    id: "4",
    label: "Inspeção de Qualidade",
    station: "Estação 04 · Inspeção Final de Qualidade e Expedição",
    description:
      "Testes dinâmicos de rodagem, calibração do Toyota Safety Sense e liberação para embarque.",
    date: "Previsão 18/05/2026",
  },
  {
    id: "5",
    label: "Em Transporte",
    station: "Estação 05 · Logística e Transporte",
    description:
      "Transporte dedicado da planta de Sorocaba (SP) até a concessionária de destino.",
    date: "Previsão 22/05/2026",
  },
  {
    id: "6",
    label: "Pronto para Retirada",
    station: "Estação 06 · Preparação Final (PDI) e Entrega",
    description:
      "Revisão de entrega na concessionária e agendamento para retirada pelo cliente.",
    date: "Previsão 26/05/2026",
  },
];

function buildTracking(stepIndex, chassi = "9BRB29BE0T0048210") {
  const clamped = Math.max(0, Math.min(stepIndex, BASE_STEPS.length - 1));
  const steps = BASE_STEPS.map((step, index) => ({
    ...step,
    status:
      index < clamped
        ? "completed"
        : index === clamped
          ? "current"
          : "pending",
  }));
  const progress = Math.round(((clamped + 0.5) / BASE_STEPS.length) * 100);
  return {
    vehicleId: "CHASSI_48210",
    vin: chassi,
    chassi,
    model: "Toyota Corolla Altis",
    version: "Hybrid Premium",
    color: "Branco Pérola",
    year: "2026",
    engine: "1.8 Hybrid Flex",
    currentStepIndex: clamped,
    stage: steps[clamped].label,
    progress: Math.min(progress, 100),
    steps,
    lastTelemetryAt: new Date().toLocaleTimeString("pt-BR"),
  };
}

function buildGarageForUser(user, stepIndex = 2) {
  const now = Math.floor(Date.now() / 1000);
  const tracking = buildTracking(stepIndex);
  return {
    userId: user.sub,
    chassi: tracking.chassi,
    order: {
      orderId: "TT-48210",
      status: tracking.stage === "Pronto para Retirada" ? "Pronto para retirada" : "Em produção",
      purchaseDate: "03/05/2026",
      dealership: "Toyota Sorocaba",
    },
    vehicle: {
      vehicleId: tracking.vehicleId,
      vin: tracking.vin,
      model: tracking.model,
      version: tracking.version,
      color: tracking.color,
      year: tracking.year,
      engine: tracking.engine,
      chassi: tracking.chassi,
    },
    financing: {
      bank: "Banco Toyota do Brasil S.A.",
      contractNumber: "FIN-8A4C92E10B",
      paidInstallments: 3,
      totalInstallments: 36,
      installmentAmount: "R$ 2.450,00",
      nextDueDate: "15/06/2026",
      boletoAvailable: true,
      status: "Ativo",
    },
    documents: [
      {
        id: "invoice",
        title: "Nota fiscal - 03/05/2026",
        date: "Emitido em 03/05/2026",
        status: "available",
      },
      {
        id: "crlv",
        title: "Documento do veículo (CRLV-e)",
        date: "Aguardando emplacamento final",
        status: "pending",
      },
      {
        id: "warranty",
        title: "Certificado de Garantia Toyota (5 anos)",
        date: "Emitido em 03/05/2026",
        status: "available",
      },
      {
        id: "manual",
        title: "Manual do Proprietário · Toyota Corolla Altis",
        date: "Edição 2026 · PDF Digital",
        status: "available",
      },
      {
        id: "maintenance-plan",
        title: "Plano de revisões programadas",
        date: "Cobertura até 50.000 km",
        status: "available",
      },
    ],
    recalls: [],
    tracking,
    purchaseId: "local-purchase-48210",
    matchSource: "local_contract_seed",
    matchConfidence: "high",
    matchAlgorithmVersion: "cpf_v2",
    createdAt: now - 3600,
    updatedAt: now,
  };
}

const usersByEmail = new Map([
  [
    "cliente@toyota.com.br",
    {
      sub: "usr_local_cliente_01",
      email: "cliente@toyota.com.br",
      password: "Toyota2026",
      name: "Cliente Toyota",
      role: "cliente",
      profile: {
        fullName: "Cliente Toyota",
        birthDate: "14/08/1992",
        cpf: "38249102840",
      },
    },
  ],
  [
    "admin@toyota.com.br",
    {
      sub: "usr_local_admin_01",
      email: "admin@toyota.com.br",
      password: "Toyota2026",
      name: "Gestor Industrial",
      role: "admin",
      profile: {
        fullName: "Gestor Industrial",
        birthDate: "10/03/1988",
        cpf: "12345678909",
      },
    },
  ],
  [
    "supervisor@toyota.com.br",
    {
      sub: "usr_local_supervisor_01",
      email: "supervisor@toyota.com.br",
      password: "Toyota2026",
      name: "Supervisor Linha Sorocaba",
      role: "supervisor",
      profile: {
        fullName: "Supervisor Linha Sorocaba",
        birthDate: "22/11/1990",
        cpf: "98765432100",
      },
    },
  ],
]);

const refreshTokens = new Map();
const trackingStepByChassi = new Map([
  ["9BRB29BE0T0048210", 2],
  ["CHASSI_48210", 2],
  ["CHASSI_00001", 1],
]);

function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}

function signJwt(payload, expiresInSeconds = 3600) {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    }),
  );
  const sig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${body}`)
    .digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (typeof parsed.exp === "number" && parsed.exp * 1000 <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Ingest-Key,X-Simulate-429",
    "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT",
    "Access-Control-Expose-Headers": "Retry-After",
    ...extraHeaders,
  };
  res.writeHead(statusCode, headers);
  res.end(statusCode === 204 ? "" : JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  const payload = verifyJwt(token);
  if (!payload || typeof payload.email !== "string") return null;
  return usersByEmail.get(payload.email.toLowerCase()) || null;
}

function sanitizeUser(user) {
  return {
    id: user.sub,
    sub: user.sub,
    email: user.email,
    name: user.name,
    role: user.role,
    isVerified: true,
    profileComplete: Boolean(
      user.profile.fullName && user.profile.birthDate && user.profile.cpf,
    ),
    profile: user.profile,
  };
}

function resolveIngestStepIndex(payload) {
  if (
    payload.fields &&
    typeof payload.fields.posicao_linha === "number"
  ) {
    return payload.fields.posicao_linha;
  }
  if (typeof payload.currentStepIndex === "number") {
    return payload.currentStepIndex;
  }
  const rawStage = String(
    payload.tags?.etapa || payload.stage || payload.status || "",
  )
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (rawStage.includes("retirada") || rawStage.includes("entrega")) return 5;
  if (rawStage.includes("concessionaria") || rawStage.includes("transporte")) return 4;
  if (rawStage.includes("qualidade") || rawStage.includes("inspecao")) return 3;
  if (rawStage.includes("montagem")) return 2;
  if (rawStage.includes("pintura")) return 1;
  return 0;
}

export function createLocalBackendServer() {
  return http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      sendJson(res, 204, {});
      return;
    }

    const parsedUrl = new URL(req.url || "/", `http://${HOST}:${PORT}`);
    const pathname = parsedUrl.pathname;
    const method = (req.method || "GET").toUpperCase();

    let body = {};
    if (method === "POST" || method === "PUT") {
      try {
        body = await readJsonBody(req);
      } catch {
        sendJson(res, 400, { message: "JSON inválido no corpo da requisição." });
        return;
      }
    }

    if (method === "GET" && pathname === "/health") {
      sendJson(res, 200, {
        status: "ok",
        service: "toyotatech-local-contract-server",
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/check-email") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email.includes("@")) {
        sendJson(res, 400, { message: "E-mail inválido." });
        return;
      }
      const exists = usersByEmail.has(email);
      sendJson(res, 200, {
        exists,
        nextRoute: exists ? "/login" : "/register",
        isFederated: false,
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/register") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const name = String(body.name || "").trim();
      const cpf = String(body.cpf || "").replace(/\D/g, "");

      if (!email.includes("@")) {
        sendJson(res, 400, { message: "E-mail inválido." });
        return;
      }
      if (!PASSWORD_PATTERN.test(password) || password.trim() !== password) {
        sendJson(res, 400, {
          message:
            "A senha deve ter ao menos 8 caracteres, letra maiúscula, minúscula, número e sem espaços nas pontas.",
        });
        return;
      }
      if (usersByEmail.has(email)) {
        sendJson(res, 409, { message: "Usuário já cadastrado." });
        return;
      }

      const sub = `usr_local_${crypto.randomBytes(4).toString("hex")}`;
      usersByEmail.set(email, {
        sub,
        email,
        password,
        name: name || email.split("@")[0],
        role: "cliente",
        profile: {
          fullName: name || email.split("@")[0],
          birthDate: "",
          cpf,
        },
      });

      sendJson(res, 200, {
        message: "Usuário cadastrado com sucesso.",
        requiresEmailVerification: false,
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const simulate429Header = Number(req.headers["x-simulate-429"] || 0);

      if (email === "ratelimit@toyota.com.br" || simulate429Header > 0) {
        const retryAfter = simulate429Header > 0 ? simulate429Header : 15;
        sendJson(
          res,
          429,
          { message: "Muitas requisições.", retryAfter },
          { "Retry-After": String(retryAfter) },
        );
        return;
      }

      const user = usersByEmail.get(email);
      if (!user || user.password !== password) {
        sendJson(res, 401, { message: "Credenciais inválidas." });
        return;
      }

      const expiresIn = 3600;
      const accessToken = signJwt(
        { sub: user.sub, email: user.email, name: user.name, role: user.role },
        expiresIn,
      );
      const idToken = signJwt(
        { sub: user.sub, email: user.email, name: user.name, role: user.role },
        expiresIn,
      );
      const refreshToken = `rt_${crypto.randomBytes(24).toString("hex")}`;
      refreshTokens.set(refreshToken, user.email);

      sendJson(res, 200, {
        accessToken,
        idToken,
        refreshToken,
        expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
        user: sanitizeUser(user),
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/refresh") {
      const token = String(body.refreshToken || "").trim();
      const email = refreshTokens.get(token);
      const user = email ? usersByEmail.get(email) : null;
      if (!user) {
        sendJson(res, 401, { message: "Sessão inválida ou expirada." });
        return;
      }
      const expiresIn = 3600;
      const accessToken = signJwt(
        { sub: user.sub, email: user.email, name: user.name, role: user.role },
        expiresIn,
      );
      const idToken = signJwt(
        { sub: user.sub, email: user.email, name: user.name, role: user.role },
        expiresIn,
      );
      sendJson(res, 200, {
        accessToken,
        idToken,
        expiresAt: Math.floor(Date.now() / 1000) + expiresIn,
      });
      return;
    }

    if (method === "POST" && pathname === "/garage/ingest") {
      const providedKey = String(req.headers["x-ingest-key"] || "").trim();
      if (!providedKey || providedKey !== INGEST_KEY) {
        sendJson(res, 401, { message: "Chave de ingestão inválida." });
        return;
      }
      const chassi = String(
        body.tags?.chassi || body.chassi || body.vehicleId || body.vin || "",
      ).trim();
      if (!chassi) {
        sendJson(res, 400, { message: "Tracking sem identificador do veículo." });
        return;
      }
      const stepIndex = resolveIngestStepIndex(body);
      trackingStepByChassi.set(chassi, stepIndex);
      trackingStepByChassi.set("9BRB29BE0T0048210", stepIndex);
      sendJson(res, 200, { tracking: buildTracking(stepIndex, chassi) });
      return;
    }

    const authUser = getAuthUser(req);
    if (!authUser) {
      sendJson(res, 401, { message: "Sessão inválida ou expirada." });
      return;
    }

    if (method === "GET" && pathname === "/me") {
      sendJson(res, 200, { user: sanitizeUser(authUser) });
      return;
    }

    if (method === "GET" && pathname === "/profile") {
      sendJson(res, 200, { profile: authUser.profile });
      return;
    }

    if (method === "PUT" && pathname === "/profile") {
      const incomingFullName =
        typeof body.fullName === "string" ? body.fullName.trim() : undefined;
      const incomingBirthDate =
        typeof body.birthDate === "string" ? body.birthDate.trim() : undefined;
      const incomingCpf =
        typeof body.cpf === "string" ? body.cpf.replace(/\D/g, "") : undefined;

      if (
        incomingCpf &&
        authUser.profile.cpf &&
        incomingCpf !== authUser.profile.cpf
      ) {
        sendJson(res, 409, {
          message: "CPF não pode ser alterado depois de vinculado ao perfil.",
        });
        return;
      }

      authUser.profile = {
        fullName: incomingFullName || authUser.profile.fullName,
        birthDate: incomingBirthDate ?? authUser.profile.birthDate,
        cpf: authUser.profile.cpf || incomingCpf || "",
      };
      if (incomingFullName) {
        authUser.name = incomingFullName;
      }

      sendJson(res, 200, { profile: authUser.profile });
      return;
    }

    if (
      (method === "GET" && pathname === "/garage/current") ||
      (method === "POST" && pathname === "/garage/resolve") ||
      (method === "POST" && pathname === "/garage/link")
    ) {
      const stepIndex = trackingStepByChassi.get("9BRB29BE0T0048210") ?? 2;
      sendJson(res, 200, { garage: buildGarageForUser(authUser, stepIndex) });
      return;
    }

    if (method === "GET" && pathname === "/garage/status") {
      const requestedChassi =
        parsedUrl.searchParams.get("chassi")?.trim() || "9BRB29BE0T0048210";
      const stepIndex =
        trackingStepByChassi.get(requestedChassi) ??
        trackingStepByChassi.get("9BRB29BE0T0048210") ??
        2;
      sendJson(res, 200, {
        tracking: buildTracking(stepIndex, requestedChassi),
      });
      return;
    }

    if (method === "POST" && pathname === "/chatbot") {
      const message = String(body.message || "").trim();
      const stepIndex = trackingStepByChassi.get("9BRB29BE0T0048210") ?? 2;
      const tracking = buildTracking(stepIndex);
      sendJson(res, 200, {
        reply: `Backend local conectado! Seu ${tracking.model} está na etapa "${tracking.stage}" (${tracking.progress}%). Recebi sua mensagem: "${message}".`,
        actions: [
          { label: "Status do veículo", href: "/cliente/acompanhamento" },
          { label: "Garagem & Manuais", href: "/cliente/garagem" },
        ],
      });
      return;
    }

    sendJson(res, 404, { message: "Rota não encontrada." });
  });
}

const isMainModule =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isMainModule) {
  const server = createLocalBackendServer();
  server.listen(PORT, HOST, () => {
    console.log(
      `[ToyotaTech Local API] Rodando em http://${HOST}:${PORT} (INGEST_KEY=${INGEST_KEY})`,
    );
    console.log(
      "Contas seeded: cliente@toyota.com.br / admin@toyota.com.br / supervisor@toyota.com.br (senha: Toyota2026)",
    );
  });
}
