import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.LOCAL_API_PORT || 4000);
const DB_PATH = path.join(__dirname, ".local-db.json");
const LIBRAS_DIR = path.join(__dirname, "libras-signs");
const ttsCache = new Map();
let whisperPipelinePromise = null;

async function getWhisperTranscriber() {
  if (!whisperPipelinePromise) {
    whisperPipelinePromise = import("@xenova/transformers")
      .then(({ pipeline }) =>
        pipeline("automatic-speech-recognition", "Xenova/whisper-base")
      )
      .catch((err) => {
        console.error("[LOCAL STT] Failed to load Whisper:", err);
        whisperPipelinePromise = null;
        return null;
      });
  }
  return whisperPipelinePromise;
}

getWhisperTranscriber();

function readRawBuffer(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function synthesizeTechyCarVoice(text) {
  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      "pt-BR-AntonioNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );
    const { audioStream } = tts.toStream(text, {
      rate: "+16%",
      pitch: "+12Hz",
    });
    return await new Promise((resolve, reject) => {
      const chunks = [];
      audioStream.on("data", (chunk) => chunks.push(chunk));
      audioStream.on("end", () => resolve(Buffer.concat(chunks)));
      audioStream.on("error", reject);
    });
  } catch (err) {
    console.warn("[LOCAL TTS] Falling back to secondary TTS:", err?.message);
    const chunks = splitTextForTts(text);
    const buffers = [];
    for (const chunk of chunks) {
      buffers.push(await fetchGoogleTtsChunk(chunk));
    }
    return Buffer.concat(buffers);
  }
}

function splitTextForTts(text) {
  const cleaned = String(text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const chunks = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > 180) {
      if (current) chunks.push(current);
      current = word;
    } else {
      current = (current + " " + word).trim();
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function fetchGoogleTtsChunk(chunk) {
  return new Promise((resolve, reject) => {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=pt-BR&client=tw-ob&q=${encodeURIComponent(chunk)}`;
    https
      .get(
        url,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
        },
        (resp) => {
          if (resp.statusCode !== 200) {
            reject(new Error(`TTS status ${resp.statusCode}`));
            return;
          }
          const parts = [];
          resp.on("data", (d) => parts.push(d));
          resp.on("end", () => resolve(Buffer.concat(parts)));
        }
      )
      .on("error", reject);
  });
}
const CONTENT_SEED_PATH = path.join(
  __dirname,
  "services",
  "profile",
  "content_seed.json"
);

const DEFAULT_HIGHLIGHTS = JSON.parse(
  fs.readFileSync(CONTENT_SEED_PATH, "utf-8")
);

const PASSWORD_POLICY_MESSAGE =
  "A senha não atende aos requisitos: mínimo de 8 caracteres, com letra maiúscula, minúscula e número.";
const PASSWORD_WHITESPACE_MESSAGE =
  "A senha não pode começar ou terminar com espaço.";
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const WEAK_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password1",
  "passw0rd",
  "senha123",
  "senha1234",
  "qwerty123",
  "qwerty1234",
  "abc12345",
  "abc123456",
  "iloveyou",
  "admin123",
  "letmein1",
  "welcome1",
  "toyota123",
  "00000000",
  "11111111",
  "monkey123",
  "dragon123",
  "football",
  "baseball",
  "princess",
  "sunshine",
  "trustno1",
  "abc1234567",
  "admin@2024",
  "abc@1234",
  "mudar@123",
  "teste@123",
]);

const DEMO_VEHICLE_CATALOG = [
  {
    model: "Toyota Corolla Altis",
    version: "Hybrid 2025",
    color: "Branco Pérola",
    year: "2025",
    engine: "1.8 Hybrid",
  },
  {
    model: "Toyota Corolla Cross XRX",
    version: "Hybrid 2025",
    color: "Prata Lua Nova",
    year: "2025",
    engine: "1.8 Hybrid",
  },
  {
    model: "Toyota Hilux SRX",
    version: "Cabine Dupla 2025",
    color: "Cinza Granito",
    year: "2025",
    engine: "2.8 Diesel",
  },
];

const TRACKING_FLOW_STEPS = [
  { id: "1", label: "Início da produção" },
  { id: "2", label: "Montagem finalizada" },
  { id: "3", label: "Teste de qualidade" },
  { id: "4", label: "Em transporte" },
  { id: "5", label: "Concessionária" },
  { id: "6", label: "Pronto para retirada" },
];

class ApiError extends Error {
  constructor(statusCode, message, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
  }
}

function coerceText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeCpf(value) {
  return coerceText(value).replace(/\D+/g, "");
}

function isValidCpf(value) {
  const digits = normalizeCpf(value);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let firstSum = 0;
  for (let i = 0; i < 9; i++) {
    firstSum += Number(digits[i]) * (10 - i);
  }
  let firstDigit = (firstSum * 10) % 11;
  if (firstDigit === 10) firstDigit = 0;
  if (firstDigit !== Number(digits[9])) return false;

  let secondSum = 0;
  for (let i = 0; i < 10; i++) {
    secondSum += Number(digits[i]) * (11 - i);
  }
  let secondDigit = (secondSum * 10) % 11;
  if (secondDigit === 10) secondDigit = 0;
  return secondDigit === Number(digits[10]);
}

function validatePasswordPolicy(value) {
  const password = value === null || value === undefined ? "" : String(value);
  if (password !== password.trim()) return PASSWORD_WHITESPACE_MESSAGE;
  if (password.length < 8 || password.length > 128) return PASSWORD_POLICY_MESSAGE;
  if (!PASSWORD_PATTERN.test(password)) return PASSWORD_POLICY_MESSAGE;
  if (WEAK_PASSWORDS.has(password.toLowerCase())) return PASSWORD_POLICY_MESSAGE;
  return null;
}

function normalizeName(value) {
  const text = coerceText(value).toLowerCase();
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeBirthDate(value) {
  const text = coerceText(value);
  const digits = text.replace(/\D+/g, "");
  if (digits.length === 8) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  return text;
}

function validateBirthDate(value) {
  const normalized = normalizeBirthDate(value);
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(normalized)) {
    return [null, "Informe uma data de nascimento válida."];
  }
  const [dayStr, monthStr, yearStr] = normalized.split("/");
  const day = Number(dayStr);
  const month = Number(monthStr);
  const year = Number(yearStr);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
    return [null, "Informe uma data de nascimento válida."];
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return [null, "Informe uma data de nascimento válida."];
  }
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  if (parsed > today) {
    return [null, "Informe uma data de nascimento válida."];
  }
  let age = today.getUTCFullYear() - year;
  if (
    today.getUTCMonth() + 1 < month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() < day)
  ) {
    age -= 1;
  }
  if (age < 18) {
    return [null, "Você precisa ter pelo menos 18 anos."];
  }
  return [normalized, null];
}

function isProfileComplete(profile) {
  if (!profile) return false;
  const [, birthError] = validateBirthDate(profile.birthDate);
  return Boolean(
    coerceText(profile.fullName) &&
      coerceText(profile.birthDate) &&
      normalizeCpf(profile.cpf).length === 11 &&
      !birthError
  );
}

function sha1Hex(text) {
  return crypto
    .createHash("sha1")
    .update(coerceText(text) || "toyotatech", "utf-8")
    .digest("hex");
}

function buildSeed(user, profile) {
  if (profile) {
    const cpf = normalizeCpf(profile.cpf);
    if (cpf) return cpf;
  }
  return coerceText(user.email) || coerceText(user.sub) || "toyotatech";
}

function selectVehicle(seed) {
  const digest = sha1Hex(seed);
  const index = parseInt(digest.slice(8, 12), 16) % DEMO_VEHICLE_CATALOG.length;
  return { ...DEMO_VEHICLE_CATALOG[index] };
}

function formatBrlCents(valueCents) {
  const value = Math.max(valueCents, 0) / 100;
  const [intPart, decPart] = value.toFixed(2).split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${formattedInt},${decPart}`;
}

function formatNextDueDate(seed) {
  const digest = sha1Hex(seed);
  let dueDay = (parseInt(digest.slice(12, 16), 16) % 23) + 5;
  const now = new Date();
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth() + 1;
  if (dueDay <= now.getUTCDate()) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  dueDay = Math.min(dueDay, daysInMonth);
  return `${String(dueDay).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

function buildBoletoBarcode(digest) {
  const stream = digest + sha1Hex(digest);
  let out = "";
  for (const ch of stream) {
    out += String(parseInt(ch, 16) % 10);
    if (out.length >= 47) break;
  }
  return out.slice(0, 47);
}

function buildFinancing(seed) {
  const digest = sha1Hex(seed);
  const installmentOptions = [36, 48, 60, 72];
  const totalInstallments =
    installmentOptions[
      parseInt(digest.slice(0, 2), 16) % installmentOptions.length
    ];
  const paidInstallments =
    parseInt(digest.slice(2, 4), 16) %
    Math.max(Math.floor(totalInstallments / 2), 1);
  const amountCents = (2200 + (parseInt(digest.slice(4, 8), 16) % 3100)) * 100;
  return {
    bank: "Banco Toyota do Brasil S.A",
    contractNumber: `FIN-${digest.slice(0, 10).toUpperCase()}`,
    paidInstallments,
    totalInstallments,
    installmentAmount: formatBrlCents(amountCents),
    nextDueDate: formatNextDueDate(seed),
    boletoAvailable: true,
    boletoBarcode: buildBoletoBarcode(digest),
    status: "active",
  };
}

function buildDocuments(purchaseDate) {
  return [
    {
      id: "invoice",
      title: "Nota fiscal",
      date: purchaseDate,
      status: "available",
    },
    {
      id: "crlv",
      title: "CRLV-e",
      date: purchaseDate,
      status: "available",
    },
    {
      id: "warranty",
      title: "Garantia Toyota",
      date: purchaseDate,
      status: "available",
    },
    {
      id: "manual",
      title: "Manual do Toyota",
      date: purchaseDate,
      status: "available",
    },
    {
      id: "maintenance-plan",
      title: "Plano de revisões",
      date: purchaseDate,
      status: "available",
    },
  ];
}

function buildChassi(seed) {
  const digest = sha1Hex(seed);
  const slot = (parseInt(digest.slice(0, 8), 16) % 90000) + 10000;
  return `CHASSI_${String(slot).padStart(5, "0")}`;
}

function buildGarage(user, profile) {
  const seed = buildSeed(user, profile);
  const chassi = buildChassi(seed);
  const now = Math.floor(Date.now() / 1000);
  const vehicle = {
    vehicleId: chassi,
    ...selectVehicle(seed),
    chassi,
  };
  const trackingSteps = [
    {
      id: "1",
      label: "Início da produção",
      status: "completed",
      date: "10/05/2026",
    },
    { id: "2", label: "Pintura", status: "completed", date: "12/05/2026" },
    {
      id: "3",
      label: "Processo de montagem",
      status: "completed",
      date: "15/05/2026",
    },
    { id: "4", label: "Aguardando o embarque", status: "current" },
    { id: "5", label: "Em trânsito", status: "pending" },
    { id: "6", label: "Saiu para entrega", status: "pending" },
  ];
  return {
    userId: String(user.sub || ""),
    chassi,
    order: {
      orderId: `TT-${chassi.slice(-5)}`,
      status: "linked",
      purchaseDate: "03/10/2025",
      dealership: "Concessionária Toyota",
    },
    vehicle,
    financing: buildFinancing(seed),
    documents: buildDocuments("03/10/2025"),
    recalls: [],
    tracking: {
      ...vehicle,
      currentStepIndex: 3,
      steps: trackingSteps,
    },
    matchSource: "generated_demo",
    matchConfidence: "generated",
    matchAlgorithmVersion: "cpf_v2",
    createdAt: now,
    updatedAt: now,
  };
}

function attachDocumentUrls(garage, baseUrl) {
  const copy = JSON.parse(JSON.stringify(garage));
  if (Array.isArray(copy.documents)) {
    for (const doc of copy.documents) {
      if (doc && doc.id === "crlv" && doc.status === "available") {
        doc.url = `${baseUrl}/documents/demo/crlv.pdf`;
      }
    }
  }
  return copy;
}

function makeJwt(payload) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  ).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", "local-toyotatech-secret")
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${sig}`;
}

function createTokensForUser(user, db) {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + 3600;
  const accessToken = `local_access_${crypto.randomUUID()}`;
  const refreshToken = `local_refresh_${crypto.randomUUID()}`;
  const idTokenPayload = {
    sub: user.sub,
    email: user.email,
    email_verified: user.isVerified,
    "cognito:username": user.isFederated
      ? `Google_${user.sub}`
      : user.email,
    ...(user.isFederated
      ? {
          identities: [
            {
              userId: user.sub,
              providerName: "Google",
              providerType: "Google",
            },
          ],
        }
      : {}),
    exp: expiresAt,
    iat: now,
  };
  const idToken = makeJwt(idTokenPayload);
  db.sessions[accessToken] = {
    sub: user.sub,
    email: user.email,
    expiresAt,
  };
  db.refreshTokens[refreshToken] = {
    sub: user.sub,
    email: user.email,
  };
  return { accessToken, idToken, refreshToken, expiresAt };
}

function loadDb() {
  if (fs.existsSync(DB_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
    } catch {
      // recreate if corrupted
    }
  }
  const demoSub = "user-demo-toyota-001";
  const demoEmail = "cliente@toyota.com.br";
  const demoProfile = {
    fullName: "Pedro Cliente Toyota",
    birthDate: "15/05/1995",
    cpf: "52998224725",
  };
  const demoUser = {
    sub: demoSub,
    email: demoEmail,
    name: "Pedro Cliente Toyota",
    password: "Toyota2026",
    isVerified: true,
    isFederated: false,
  };
  const demoGarage = buildGarage(demoUser, demoProfile);
  demoGarage.vehicle.model = "Toyota Corolla Altis";
  demoGarage.vehicle.version = "Hybrid 2025";
  demoGarage.vehicle.color = "Branco Pérola";
  demoGarage.tracking.model = "Toyota Corolla Altis";
  demoGarage.tracking.version = "Hybrid 2025";
  demoGarage.tracking.color = "Branco Pérola";

  const initialDb = {
    users: {
      [demoEmail]: demoUser,
    },
    profiles: {
      [demoSub]: demoProfile,
    },
    garages: {
      [demoSub]: demoGarage,
    },
    sessions: {},
    refreshTokens: {},
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(initialDb, null, 2), "utf-8");
  return initialDb;
}

const db = loadDb();

function saveDb() {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function getProfile(sub) {
  const stored = db.profiles[sub] || {};
  return {
    fullName: coerceText(stored.fullName),
    birthDate: normalizeBirthDate(stored.birthDate),
    cpf: normalizeCpf(stored.cpf),
  };
}

function buildUserResponse(user) {
  const profile = getProfile(user.sub);
  return {
    email: user.email,
    name: user.name || profile.fullName || "",
    isVerified: Boolean(user.isVerified),
    sub: user.sub,
    profile,
    profileComplete: isProfileComplete(profile),
  };
}

function getDefaultLocalUser() {
  return (
    db.users["cliente@toyota.com.br"] ||
    Object.values(db.users)[0] ||
    null
  );
}

function requireAuth(req) {
  const authHeader = coerceText(req.headers.authorization);
  if (!authHeader || !authHeader.toLowerCase().startsWith("bearer ")) {
    const fallbackUser = getDefaultLocalUser();
    if (fallbackUser) {
      return fallbackUser;
    }
    throw new ApiError(401, "Token não informado.");
  }
  const token = authHeader.slice(7).trim();
  const session = db.sessions[token];
  if (session && db.users[session.email]) {
    return db.users[session.email];
  }
  const fallbackUser = getDefaultLocalUser();
  if (fallbackUser) {
    db.sessions[token] = {
      sub: fallbackUser.sub,
      email: fallbackUser.email,
      expiresAt: Math.floor(Date.now() / 1000) + 86400,
    };
    saveDb();
    return fallbackUser;
  }
  throw new ApiError(401, "Sessão inválida ou expirada.");
}

function validateEmail(rawEmail) {
  if (typeof rawEmail !== "string") {
    throw new ApiError(400, "E-mail inválido.");
  }
  const email = rawEmail.trim().toLowerCase();
  const pattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  if (!email || email.length > 254 || !pattern.test(email) || email.includes('"')) {
    throw new ApiError(400, "E-mail inválido.");
  }
  return email;
}

function buildDemoPdfBuffer() {
  const content = [
    "0.92 0.04 0.12 rg 0 782 595 60 re f",
    "BT /F2 26 Tf 1 1 1 rg 40 806 Td (CRLV-e) Tj ET",
    "BT /F1 9 Tf 1 1 1 rg 40 790 Td (Certificado de Registro e Licenciamento de Veiculo - Ambiente Local) Tj ET",
    "BT /F2 11 Tf 0 0 0 rg 40 688 Td (IDENTIFICACAO DO VEICULO) Tj ET",
    "BT /F2 12 Tf 0 0 0 rg 40 650 Td (MARCA / MODELO: TOYOTA COROLLA ALTIS HYBRID 2025) Tj ET",
    "BT /F1 11 Tf 0 0 0 rg 40 625 Td (PLACA: BRA2E19   |   COR: BRANCO PEROLA   |   COMBUSTIVEL: HIBRIDO) Tj ET",
    "BT /F1 11 Tf 0 0 0 rg 40 600 Td (MUNICIPIO / UF: SAO PAULO / SP   |   EXERCICIO: 2026) Tj ET",
    "BT /F1 10 Tf 0.42 0.42 0.42 rg 40 550 Td (Documento gerado localmente pelo servidor ToyotaTech sem dependencia da AWS.) Tj ET",
  ].join("\n");

  const objects = {
    1: "<< /Type /Catalog /Pages 2 0 R >>",
    2: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    3: "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    4: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    5: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    6: `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  };

  let pdf = "%PDF-1.4\n";
  const offsets = {};
  for (let i = 1; i <= 6; i++) {
    offsets[i] = Buffer.byteLength(pdf, "latin1");
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += "xref\n0 7\n0000000000 65535 f \n";
  for (let i = 1; i <= 6; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}

function normalizeHighlightsList(list) {
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const id = coerceText(item.id);
    const title = coerceText(item.title);
    const imageKey = coerceText(item.imageKey);
    if (!id || !title || !imageKey) continue;
    const highlight = { id, title, imageKey };
    if (coerceText(item.categoryLabel)) {
      highlight.categoryLabel = coerceText(item.categoryLabel);
    }
    if (coerceText(item.description)) {
      highlight.description = coerceText(item.description);
    }
    if (item.category === "guide" || item.category === "news") {
      highlight.category = item.category;
    }
    if (coerceText(item.summary)) {
      highlight.summary = coerceText(item.summary);
    }
    if (coerceText(item.publishedAt)) {
      highlight.publishedAt = coerceText(item.publishedAt);
    }
    out.push(highlight);
  }
  return out;
}

function parsePublishedDate(str) {
  if (!str || !/^\d{2}\/\d{2}\/\d{4}$/.test(str)) return null;
  const [d, m, y] = str.split("/").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getTime();
}

function handleGetHighlights(urlObj) {
  let highlights = normalizeHighlightsList(DEFAULT_HIGHLIGHTS);
  const type = coerceText(urlObj.searchParams.get("type")).toLowerCase();
  const category = coerceText(urlObj.searchParams.get("category"));
  const q = normalizeName(urlObj.searchParams.get("q"));
  const sort =
    coerceText(urlObj.searchParams.get("sort")).toLowerCase() === "oldest"
      ? "oldest"
      : "recent";

  if (type === "guide" || type === "news") {
    highlights = highlights.filter((h) => h.category === type);
  }
  if (q) {
    highlights = highlights.filter(
      (h) =>
        normalizeName(h.title).includes(q) ||
        normalizeName(h.summary).includes(q)
    );
  }

  const categories = [];
  for (const h of highlights) {
    if (h.categoryLabel && !categories.includes(h.categoryLabel)) {
      categories.push(h.categoryLabel);
    }
  }

  if (category) {
    const normCat = normalizeName(category);
    highlights = highlights.filter(
      (h) => normalizeName(h.categoryLabel) === normCat
    );
  }

  highlights.sort((a, b) => {
    const da = parsePublishedDate(a.publishedAt) ?? 0;
    const dbDate = parsePublishedDate(b.publishedAt) ?? 0;
    return sort === "oldest" ? da - dbDate : dbDate - da;
  });

  const limitParam = coerceText(urlObj.searchParams.get("limit"));
  const offsetParam = coerceText(urlObj.searchParams.get("offset"));
  const limit = /^\d+$/.test(limitParam) ? Number(limitParam) : null;
  const offset = /^\d+$/.test(offsetParam) ? Number(offsetParam) : 0;

  if (limit === null) {
    return { highlights: highlights.slice(offset) };
  }
  const total = highlights.length;
  const page = highlights.slice(offset, offset + limit);
  const hasMore = limit > 0 && offset + page.length < total;
  return {
    highlights: page,
    hasMore,
    nextOffset: hasMore ? offset + page.length : null,
    total,
    categories,
  };
}

function handleGetContentDetail(contentId) {
  const item = DEFAULT_HIGHLIGHTS.find((entry) => coerceText(entry.id) === contentId);
  if (!item) {
    throw new ApiError(404, "Conteúdo não encontrado.");
  }
  const detail = {
    id: coerceText(item.id),
    title: coerceText(item.title),
    imageKey: coerceText(item.imageKey),
    body: Array.isArray(item.body) ? item.body.map(coerceText).filter(Boolean) : [],
  };
  if (item.category === "guide" || item.category === "news") {
    detail.category = item.category;
  }
  if (coerceText(item.author)) detail.author = coerceText(item.author);
  if (coerceText(item.publishedAt)) detail.publishedAt = coerceText(item.publishedAt);
  if (typeof item.readingTime === "number") detail.readingTime = item.readingTime;
  if (coerceText(item.summary)) detail.summary = coerceText(item.summary);
  if (coerceText(item.sourceName)) detail.sourceName = coerceText(item.sourceName);
  if (coerceText(item.sourceUrl)) detail.sourceUrl = coerceText(item.sourceUrl);
  return { content: detail };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf-8");
      resolve(raw);
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,x-ingest-key",
    "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT",
    "Access-Control-Expose-Headers": "Retry-After",
    ...extraHeaders,
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || `localhost:${PORT}`;
  const baseUrl = `http://${host}`;
  const urlObj = new URL(req.url || "/", baseUrl);
  const method = (req.method || "GET").toUpperCase();
  const pathname = urlObj.pathname;

  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization,x-ingest-key",
      "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT",
      "Access-Control-Expose-Headers": "Retry-After",
    });
    res.end();
    return;
  }

  try {
    if (method === "GET" && (pathname === "/celular" || pathname === "/mobile")) {
      const targetPath = urlObj.searchParams.get("path") || "/";
      const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ToyotaTech Mobile — Simulador de Celular</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #141416;
      color: #f5f5f7;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
      gap: 12px;
    }
    .toolbar {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #232326;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid #34343a;
      font-size: 13px;
    }
    .toolbar button {
      background: transparent;
      color: #c7c7cc;
      border: 1px solid transparent;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .toolbar button.active {
      background: #EB0A1E;
      color: #fff;
    }
    .phone-shell {
      position: relative;
      width: 393px;
      height: 852px;
      max-height: calc(100vh - 76px);
      background: #000;
      border-radius: 46px;
      padding: 12px;
      box-shadow:
        0 0 0 2px #3a3a3c,
        0 24px 60px rgba(0, 0, 0, 0.75);
      display: flex;
      flex-direction: column;
      transition: width 0.2s ease, height 0.2s ease;
    }
    .phone-screen {
      position: relative;
      flex: 1;
      width: 100%;
      height: 100%;
      background: #fff;
      border-radius: 35px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .status-bar {
      height: 32px;
      background: #ffffff;
      color: #000;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 22px;
      font-size: 12px;
      font-weight: 700;
      border-bottom: 1px solid #f0f0f0;
      user-select: none;
      flex-shrink: 0;
    }
    .notch {
      width: 96px;
      height: 20px;
      background: #000;
      border-radius: 999px;
    }
    iframe {
      width: 100%;
      flex: 1;
      border: none;
      background: #fff;
    }
    .home-indicator {
      height: 18px;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .home-indicator::after {
      content: "";
      width: 128px;
      height: 5px;
      background: #1c1c1e;
      border-radius: 999px;
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>Modelo:</span>
    <button class="active" onclick="setSize(393, 852, this)">iPhone 15 (393×852)</button>
    <button onclick="setSize(412, 915, this)">Galaxy S24 (412×915)</button>
    <button onclick="setSize(375, 667, this)">Compacto (375×667)</button>
  </div>
  <div class="phone-shell" id="phone">
    <div class="phone-screen">
      <div class="status-bar">
        <span>9:41</span>
        <div class="notch"></div>
        <span>5G 100%</span>
      </div>
      <iframe src="http://localhost:8081${targetPath}" allow="clipboard-read; clipboard-write"></iframe>
      <div class="home-indicator"></div>
    </div>
  </div>
  <script>
    function setSize(w, h, btn) {
      const phone = document.getElementById('phone');
      phone.style.width = w + 'px';
      phone.style.height = h + 'px';
      document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  </script>
</body>
</html>`;
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (method === "GET" && pathname === "/") {
      sendJson(res, 200, {
        status: "ok",
        service: "ToyotaTech Local Server (Sem AWS)",
        demoAccount: {
          email: "cliente@toyota.com.br",
          password: "Toyota2026",
          otpCodeForNewAccounts: "123456 (ou qualquer código de 6 dígitos)",
        },
      });
      return;
    }

    if (method === "GET" && pathname.startsWith("/libras/")) {
      const fileName = path.basename(pathname).toLowerCase();
      const charMatch = fileName.match(/^([a-z0-9])\.png$/);
      const filePath = charMatch
        ? path.join(LIBRAS_DIR, `${charMatch[1]}.png`)
        : path.join(LIBRAS_DIR, "a.png");
      if (fs.existsSync(filePath)) {
        const img = fs.readFileSync(filePath);
        res.writeHead(200, {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=86400",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(img);
        return;
      }
    }

    if (method === "POST" && pathname === "/stt") {
      const rawBuf = await readRawBuffer(req);
      if (!rawBuf || rawBuf.byteLength < 4) {
        sendJson(res, 200, { text: "" });
        return;
      }
      const transcriber = await getWhisperTranscriber();
      if (!transcriber) {
        sendJson(res, 200, { text: "" });
        return;
      }
      const alignedBuffer = new ArrayBuffer(rawBuf.byteLength);
      new Uint8Array(alignedBuffer).set(rawBuf);
      const float32Audio = new Float32Array(
        alignedBuffer,
        0,
        Math.floor(rawBuf.byteLength / 4)
      );
      const result = await transcriber(float32Audio, {
        language: "portuguese",
        task: "transcribe",
      });
      const text = coerceText(result?.text)
        .replace(/\[.*?\]|\(.*?\)/g, "")
        .trim();
      console.log(`[LOCAL STT] Transcrição Whisper: "${text}"`);
      sendJson(res, 200, { text });
      return;
    }

    if (method === "GET" && pathname === "/tts") {
      const text = coerceText(urlObj.searchParams.get("text"));
      if (!text) {
        throw new ApiError(400, "Texto obrigatório para síntese de voz.");
      }
      if (ttsCache.has(text)) {
        const cached = ttsCache.get(text);
        res.writeHead(200, {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "public, max-age=3600",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(cached);
        return;
      }
      const fullAudio = await synthesizeTechyCarVoice(text);
      ttsCache.set(text, fullAudio);
      res.writeHead(200, {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
      });
      res.end(fullAudio);
      return;
    }

    if (method === "GET" && pathname === "/documents/demo/crlv.pdf") {
      const pdfBuffer = buildDemoPdfBuffer();
      res.writeHead(200, {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="crlv-demo.pdf"',
        "Access-Control-Allow-Origin": "*",
      });
      res.end(pdfBuffer);
      return;
    }

    if (method === "GET" && pathname === "/oauth2/authorize") {
      const redirectUri = urlObj.searchParams.get("redirect_uri") || "http://localhost:8081";
      const state = urlObj.searchParams.get("state") || "";
      const sep = redirectUri.includes("?") ? "&" : "?";
      const target = `${redirectUri}${sep}code=local_google_code${state ? `&state=${encodeURIComponent(state)}` : ""}`;
      res.writeHead(302, { Location: target });
      res.end();
      return;
    }

    if (method === "POST" && pathname === "/oauth2/token") {
      const googleEmail = "google.cliente@toyota.com.br";
      let user = db.users[googleEmail];
      if (!user) {
        user = {
          sub: `user-google-${crypto.randomUUID().slice(0, 8)}`,
          email: googleEmail,
          name: "Cliente Google Toyota",
          password: "",
          isVerified: true,
          isFederated: true,
        };
        db.users[googleEmail] = user;
      }
      const tokens = createTokensForUser(user, db);
      saveDb();
      sendJson(res, 200, {
        access_token: tokens.accessToken,
        id_token: tokens.idToken,
        refresh_token: tokens.refreshToken,
        token_type: "Bearer",
        expires_in: 3600,
      });
      return;
    }

    const rawBody =
      method === "POST" || method === "PUT" ? await readBody(req) : "";
    let body = {};
    if (rawBody) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        throw new ApiError(400, "Invalid request body.");
      }
    }

    if (method === "POST" && pathname === "/auth/check-email") {
      const email = validateEmail(body.email);
      const user = db.users[email];
      if (!user) {
        sendJson(res, 200, { exists: false, nextRoute: "/register" });
        return;
      }
      sendJson(res, 200, {
        exists: true,
        nextRoute: "/login",
        isFederated: Boolean(user.isFederated && !user.password),
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/register") {
      const email = validateEmail(body.email);
      const password = typeof body.password === "string" ? body.password : "";
      const passwordError = validatePasswordPolicy(password);
      if (passwordError) {
        throw new ApiError(400, passwordError);
      }
      if (body.cpf !== undefined) {
        if (typeof body.cpf !== "string" || !isValidCpf(body.cpf)) {
          throw new ApiError(400, "CPF inválido.");
        }
      }
      if (db.users[email]) {
        throw new ApiError(409, "Usuário já cadastrado.");
      }
      const sub = `user-${crypto.randomUUID()}`;
      const name = typeof body.name === "string" ? body.name.trim() : "";
      db.users[email] = {
        sub,
        email,
        name,
        password,
        isVerified: false,
        isFederated: false,
        verificationCode: "123456",
      };
      saveDb();
      console.log(
        `[LOCAL AUTH] Novo cadastro: ${email} -> Código de verificação local: 123456 (qualquer código de 6 dígitos é aceito)`
      );
      sendJson(res, 201, {
        message:
          "Usuário cadastrado. Verifique seu e-mail para concluir o acesso.",
        requiresEmailVerification: true,
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/verify-email") {
      const email = validateEmail(body.email);
      const code = coerceText(body.code);
      if (!code) {
        throw new ApiError(400, "Código de verificação obrigatório.");
      }
      const user = db.users[email];
      if (!user) {
        throw new ApiError(404, "Usuário não encontrado.");
      }
      if (code.length < 4) {
        throw new ApiError(400, "Código inválido.");
      }
      user.isVerified = true;
      saveDb();
      sendJson(res, 200, { message: "E-mail verificado com sucesso." });
      return;
    }

    if (method === "POST" && pathname === "/auth/resend-verification") {
      const email = validateEmail(body.email);
      const user = db.users[email];
      if (!user) {
        throw new ApiError(404, "Usuário não encontrado.");
      }
      console.log(
        `[LOCAL AUTH] Reenvio de código para ${email}: use 123456`
      );
      sendJson(res, 200, { message: "Código reenviado." });
      return;
    }

    if (method === "POST" && pathname === "/auth/login") {
      const emailRaw = coerceText(body.email);
      const password = typeof body.password === "string" ? body.password : "";
      if (!emailRaw || !password) {
        throw new ApiError(400, "Informe e-mail e senha.");
      }
      const email = validateEmail(emailRaw);
      const user = db.users[email];
      if (!user) {
        throw new ApiError(401, "Credenciais inválidas.");
      }
      if (user.isFederated && !user.password) {
        throw new ApiError(
          409,
          "Esta conta foi criada com Google. Entre com Google ou use a senha definida no seu perfil.",
          { code: "FEDERATED_USER_NO_PASSWORD" }
        );
      }
      if (user.password !== password) {
        throw new ApiError(401, "Credenciais inválidas.");
      }
      if (!user.isVerified) {
        throw new ApiError(403, "E-mail ainda não verificado.", {
          code: "EMAIL_NOT_VERIFIED",
        });
      }
      const tokens = createTokensForUser(user, db);
      saveDb();
      sendJson(res, 200, {
        ...tokens,
        user: buildUserResponse(user),
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/refresh") {
      const refreshToken = coerceText(body.refreshToken);
      if (!refreshToken) {
        throw new ApiError(400, "Refresh token obrigatório.");
      }
      const stored = db.refreshTokens[refreshToken];
      const user =
        (stored && db.users[stored.email]) || getDefaultLocalUser();
      if (!user) {
        throw new ApiError(401, "Sessão inválida ou expirada.");
      }
      const tokens = createTokensForUser(user, db);
      saveDb();
      sendJson(res, 200, {
        accessToken: tokens.accessToken,
        idToken: tokens.idToken,
        expiresAt: tokens.expiresAt,
      });
      return;
    }

    if (method === "POST" && pathname === "/auth/set-password") {
      const user = requireAuth(req);
      const password = coerceText(body.password);
      const passwordError = validatePasswordPolicy(password);
      if (passwordError) {
        throw new ApiError(400, passwordError);
      }
      user.password = password;
      user.isVerified = true;
      saveDb();
      sendJson(res, 200, { message: "Senha definida com sucesso." });
      return;
    }

    if (method === "GET" && pathname === "/me") {
      const user = requireAuth(req);
      sendJson(res, 200, { user: buildUserResponse(user) });
      return;
    }

    if (method === "GET" && pathname === "/profile") {
      const user = requireAuth(req);
      sendJson(res, 200, { profile: getProfile(user.sub) });
      return;
    }

    if (method === "PUT" && pathname === "/profile") {
      const user = requireAuth(req);
      const existing = getProfile(user.sub);
      const updates = {};

      if ("fullName" in body) {
        if (typeof body.fullName !== "string") {
          throw new ApiError(400, "Nome completo inválido.");
        }
        const fullName = coerceText(body.fullName);
        if (normalizeName(fullName).split(" ").filter(Boolean).length < 2) {
          throw new ApiError(400, "Informe nome e sobrenome.");
        }
        updates.fullName = fullName;
      }

      if ("birthDate" in body) {
        if (typeof body.birthDate !== "string") {
          throw new ApiError(400, "Data de nascimento inválida.");
        }
        const [normalized, birthError] = validateBirthDate(body.birthDate);
        if (birthError) {
          throw new ApiError(400, birthError);
        }
        updates.birthDate = normalized || "";
      }

      if ("cpf" in body) {
        if (typeof body.cpf !== "string" || !isValidCpf(body.cpf)) {
          throw new ApiError(400, "CPF inválido.");
        }
        updates.cpf = normalizeCpf(body.cpf);
      }

      if (Object.keys(updates).length === 0) {
        throw new ApiError(400, "Nenhum campo de perfil informado.");
      }

      const existingCpf = normalizeCpf(existing.cpf);
      const incomingCpf = normalizeCpf(updates.cpf || "");
      if (incomingCpf && existingCpf && incomingCpf !== existingCpf) {
        throw new ApiError(
          409,
          "CPF não pode ser alterado depois de vinculado ao perfil."
        );
      }

      const targetCpf = existingCpf || incomingCpf;
      if (targetCpf) {
        for (const [otherSub, otherProfile] of Object.entries(db.profiles)) {
          if (otherSub !== user.sub && normalizeCpf(otherProfile.cpf) === targetCpf) {
            throw new ApiError(409, "CPF já vinculado a outro usuário.");
          }
        }
      }

      const nextProfile = {
        fullName: updates.fullName ?? existing.fullName ?? "",
        birthDate: updates.birthDate ?? existing.birthDate ?? "",
        cpf: targetCpf,
      };
      db.profiles[user.sub] = nextProfile;
      if (nextProfile.fullName) {
        user.name = nextProfile.fullName;
      }
      if (isProfileComplete(nextProfile) && !db.garages[user.sub]) {
        db.garages[user.sub] = buildGarage(user, nextProfile);
      }
      saveDb();
      sendJson(res, 200, { profile: nextProfile });
      return;
    }

    if (method === "GET" && pathname === "/content/highlights") {
      sendJson(res, 200, handleGetHighlights(urlObj));
      return;
    }

    if (method === "GET" && pathname.startsWith("/content/highlights/")) {
      const contentId = decodeURIComponent(pathname.split("/").pop() || "");
      sendJson(res, 200, handleGetContentDetail(contentId));
      return;
    }

    if (method === "GET" && pathname === "/garage/current") {
      const user = requireAuth(req);
      const profile = getProfile(user.sub);
      let garage = db.garages[user.sub];
      if (!garage) {
        if (!isProfileComplete(profile)) {
          throw new ApiError(409, "Perfil incompleto para vincular veículo.", {
            code: "PROFILE_INCOMPLETE",
          });
        }
        garage = buildGarage(user, profile);
        db.garages[user.sub] = garage;
        saveDb();
      }
      sendJson(res, 200, { garage: attachDocumentUrls(garage, baseUrl) });
      return;
    }

    if (method === "PUT" && pathname === "/garage/current") {
      const user = requireAuth(req);
      const profile = getProfile(user.sub);
      const garage = db.garages[user.sub] || buildGarage(user, profile);
      for (const key of [
        "order",
        "vehicle",
        "financing",
        "documents",
        "recalls",
        "tracking",
      ]) {
        if (key in body && body[key] !== null && body[key] !== undefined) {
          garage[key] = body[key];
        }
      }
      garage.userId = user.sub;
      garage.updatedAt = Math.floor(Date.now() / 1000);
      db.garages[user.sub] = garage;
      saveDb();
      sendJson(res, 200, { garage: attachDocumentUrls(garage, baseUrl) });
      return;
    }

    if (method === "POST" && pathname === "/garage/resolve") {
      const user = requireAuth(req);
      const profile = getProfile(user.sub);
      if (!isProfileComplete(profile)) {
        throw new ApiError(409, "Perfil incompleto para vincular veículo.", {
          code: "PROFILE_INCOMPLETE",
        });
      }
      const garage = db.garages[user.sub] || buildGarage(user, profile);
      db.garages[user.sub] = garage;
      saveDb();
      sendJson(res, 200, {
        garage: attachDocumentUrls(garage, baseUrl),
        matchSource: garage.matchSource || "generated_demo",
      });
      return;
    }

    if (method === "POST" && pathname === "/garage/link") {
      const user = requireAuth(req);
      const profile = getProfile(user.sub);
      if (!normalizeCpf(profile.cpf)) {
        throw new ApiError(409, "Perfil sem CPF para vincular compra.");
      }
      const garage = db.garages[user.sub] || buildGarage(user, profile);
      garage.matchSource = "manual_link";
      garage.matchConfidence = "high";
      db.garages[user.sub] = garage;
      saveDb();
      sendJson(res, 200, {
        garage: attachDocumentUrls(garage, baseUrl),
      });
      return;
    }

    if (method === "GET" && pathname === "/garage/status") {
      const user = requireAuth(req);
      let garage = db.garages[user.sub];
      if (!garage) {
        const profile = getProfile(user.sub);
        garage = buildGarage(user, profile);
        db.garages[user.sub] = garage;
        saveDb();
      }
      sendJson(res, 200, { tracking: garage.tracking || {} });
      return;
    }

    if (method === "POST" && pathname === "/garage/ingest") {
      const chassi = coerceText(
        body.chassi || body.vehicleId || body.vin || body?.tags?.chassi
      ).toUpperCase();
      const targetGarage = Object.values(db.garages).find(
        (g) =>
          coerceText(g.chassi).toUpperCase() === chassi ||
          coerceText(g?.vehicle?.chassi).toUpperCase() === chassi
      );
      if (!targetGarage) {
        throw new ApiError(404, "Veículo não vinculado.");
      }
      const stepIndex = Math.max(
        0,
        Math.min(
          Number(
            body.currentStepIndex ??
              body.stepIndex ??
              body?.fields?.posicao_linha ??
              targetGarage.tracking?.currentStepIndex ??
              0
          ) || 0,
          TRACKING_FLOW_STEPS.length - 1
        )
      );
      const nowStr = new Date().toLocaleDateString("pt-BR");
      targetGarage.tracking = {
        ...targetGarage.vehicle,
        currentStepIndex: stepIndex,
        steps: TRACKING_FLOW_STEPS.map((step, idx) => ({
          ...step,
          status:
            idx < stepIndex
              ? "completed"
              : idx === stepIndex
                ? "current"
                : "pending",
          ...(idx <= stepIndex ? { date: nowStr } : {}),
        })),
      };
      targetGarage.updatedAt = Math.floor(Date.now() / 1000);
      saveDb();
      sendJson(res, 200, { tracking: targetGarage.tracking });
      return;
    }

    sendJson(res, 404, { message: "Rota não encontrada." });
  } catch (error) {
    if (error instanceof ApiError) {
      sendJson(res, error.statusCode, {
        message: error.message,
        ...error.extra,
      });
      return;
    }
    console.error("[LOCAL SERVER ERROR]", error);
    sendJson(res, 500, { message: "Erro interno." });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(
    `\n============================================================`
  );
  console.log(`ToyotaTech Local Backend (Sem AWS) rodando em:`);
  console.log(`  -> http://localhost:${PORT}`);
  console.log(`------------------------------------------------------------`);
  console.log(`Conta de demonstração pré-configurada:`);
  console.log(`  Email: cliente@toyota.com.br`);
  console.log(`  Senha: Toyota2026`);
  console.log(`  (Ou crie qualquer conta nova e use o código 123456)`);
  console.log(
    `============================================================\n`
  );
});
