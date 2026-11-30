import type { Href } from "expo-router";
import type { ImageSourcePropType } from "react-native";

import type { AuthUser } from "@/types/auth";
import type { GarageData, GarageDocument, GarageVehicle } from "@/types/garage";
import type { TrackingInfo } from "@/types/tracking";

export type ChatAuthor = "user" | "bot";

export interface ChatAction {
  label: string;
  href: Href;
}

export interface ChatMessage {
  id: string;
  author: ChatAuthor;
  text: string;
  time: string;
  action?: ChatAction;
  audioUrl?: string;
  audioDurationSec?: number;
}

export function formatAudioDuration(seconds: number): string {
  const safeSeconds = Math.max(1, Math.round(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export interface ChatSuggestion {
  id: string;
  label: string;
  prompt: string;
}

export interface ChatContext {
  firstName: string;
  garage: GarageData | null;
  isLoading: boolean;
  error: string | null;
}

export interface ChatReply {
  text: string;
  action?: ChatAction;
}

export interface ChatWelcome {
  title: string;
  subtitle: string;
  suggestions: ChatSuggestion[];
}

interface BuildChatContextInput {
  user: AuthUser | null;
  garage: GarageData | null;
  isLoading: boolean;
  error: string | null;
}

type ChatIntentId =
  | "status"
  | "financing"
  | "tires"
  | "engineOil"
  | "emergencies"
  | "traction4x4"
  | "manualSpecs"
  | "hybrid"
  | "safety"
  | "firstKm"
  | "dashboardMultimedia"
  | "travel"
  | "toyota10"
  | "modelsNews"
  | "profileAccount"
  | "documents"
  | "recall"
  | "revision"
  | "order"
  | "vehicle"
  | "accessibility"
  | "help"
  | "thanks"
  | "goodbye"
  | "howAreYou"
  | "greeting";

interface ChatIntent {
  id: ChatIntentId;
  keywords: string[];
}

interface DocumentRoute {
  id: string;
  keywords: string[];
  href: Href;
  label: string;
}

const chatIntents: ChatIntent[] = [
  {
    id: "status",
    keywords: ["status", "montagem", "fabrica", "produc", "entreg"],
  },
  {
    id: "financing",
    keywords: [
      "financ",
      "boleto",
      "parcela",
      "pagamento",
      "contrato",
      "vencimento",
    ],
  },
  {
    id: "tires",
    keywords: [
      "pneu",
      "calibr",
      "pressao",
      "psi",
      "tpms",
      "estepe",
      "macaco",
      "roda",
      "furo",
      "265/60",
    ],
  },
  {
    id: "engineOil",
    keywords: [
      "oleo",
      "5w-30",
      "5w30",
      "acea",
      "fluido",
      "lubrific",
      "arrefecimento",
      "combustivel",
      "diesel",
      "s10",
      "arla",
      "adblue",
      "dpf",
      "regeneracao",
      "fuligem",
      "gasolina",
      "etanol",
      "tanque",
      "pastilha",
    ],
  },
  {
    id: "emergencies",
    keywords: [
      "emergenc",
      "smart key",
      "chave sem bateria",
      "chave presencial",
      "start/stop",
      "bateria arriada",
      "chupeta",
      "partida auxiliar",
      "fusivel",
      "fusiveis",
      "guincho",
    ],
  },
  {
    id: "traction4x4",
    keywords: [
      "4x4",
      "4x2",
      "tracao",
      "reduzida",
      "off-road",
      "offroad",
      "atoleiro",
      "diferencial",
      "dac",
      "assistente de descida",
      "modo eco",
      "modo power",
      "h2",
      "h4",
      "l4",
    ],
  },
  {
    id: "manualSpecs",
    keywords: [
      "carga util",
      "capacidade de carga",
      "3500 kg",
      "3.500 kg",
      "750 kg",
      "1000 kg",
      "1.000 kg",
      "palheta",
      "limpador",
      "reset de manutencao",
    ],
  },
  {
    id: "hybrid",
    keywords: [
      "hibrid",
      "eletric",
      "consumo",
      "econom",
      "autonomia",
      "regenerativ",
      "modo ev",
    ],
  },
  {
    id: "safety",
    keywords: [
      "seguranc",
      "safety",
      "sense",
      "tss",
      "colisao",
      "pcs",
      "lda",
      "radar",
      "acc",
      "piloto",
      "faixa",
      "multimidia",
      "carplay",
      "android auto",
      "bluetooth",
      "volante",
    ],
  },
  {
    id: "firstKm",
    keywords: [
      "1000",
      "mil km",
      "amaciar",
      "amaciamento",
      "cuidados iniciais",
      "carro novo",
    ],
  },
  {
    id: "dashboardMultimedia",
    keywords: [
      "painel",
      "luz",
      "alerta",
      "superaquecimento",
      "temperatura do motor",
      "pressao do oleo",
      "injecao",
      "airbag",
      "srs",
      "abs",
      "alarme",
      "ar condicionado",
      "porta malas",
      "porta-malas",
    ],
  },
  {
    id: "travel",
    keywords: ["viagem", "viajar", "estrada", "bagagem", "checklist"],
  },
  {
    id: "toyota10",
    keywords: ["toyota 10", "10 anos", "200 mil", "extensao de garantia"],
  },
  {
    id: "modelsNews",
    keywords: [
      "yaris",
      "rav4",
      "hilux",
      "sw4",
      "bz4x",
      "gr corolla",
      "corolla cross",
      "60 anos",
      "blindagem",
      "novidade",
      "noticia",
      "lancamento",
      "artigo",
    ],
  },
  {
    id: "profileAccount",
    keywords: [
      "perfil",
      "cpf",
      "meus dados",
      "minha conta",
      "data de nascimento",
    ],
  },
  {
    id: "documents",
    keywords: [
      "document",
      "nota",
      "fiscal",
      "crlv",
      "manual",
      "proprietario",
      "capitulo",
      "ficha tecnica",
      "especificac",
      "garantia",
    ],
  },
  { id: "recall", keywords: ["recall", "campanha"] },
  {
    id: "revision",
    keywords: ["revisao", "revisoes", "manutenc", "servico", "plano"],
  },
  { id: "order", keywords: ["pedido", "compra", "concessionaria"] },
  { id: "vehicle", keywords: ["chassi", "garagem", "veicul", "carro"] },
  {
    id: "accessibility",
    keywords: [
      "acessibil",
      "libras",
      "surd",
      "auditiv",
      "visual",
      "voz",
      "audio",
    ],
  },
  {
    id: "help",
    keywords: ["ajuda", "ajudar", "comando", "o que voce faz", "o que sabe"],
  },
  {
    id: "thanks",
    keywords: ["obrigad", "valeu", "vlw", "brigad", "agradec"],
  },
  {
    id: "goodbye",
    keywords: ["tchau", "ate mais", "ate logo", "falou", "adeus"],
  },
  {
    id: "howAreYou",
    keywords: [
      "tudo bem",
      "tudo bom",
      "td bem",
      "como vai",
      "beleza",
      "suave",
      "tranquilo",
    ],
  },
  {
    id: "greeting",
    keywords: [
      "oi",
      "ola",
      "opa",
      "eae",
      "e ai",
      "fala",
      "salve",
      "bom dia",
      "boa tarde",
      "boa noite",
      "hey",
      "hello",
      "techy",
    ],
  },
];

const documentRoutes: DocumentRoute[] = [
  {
    id: "invoice",
    keywords: ["nota", "fiscal"],
    href: "/nota-fiscal",
    label: "Ver nota fiscal",
  },
  { id: "crlv", keywords: ["crlv"], href: "/crlv", label: "Ver CRLV-e" },
  {
    id: "manual",
    keywords: [
      "manual",
      "proprietario",
      "capitulo",
      "ficha tecnica",
      "especificac",
    ],
    href: "/manual-do-veiculo",
    label: "Ver manual",
  },
  {
    id: "warranty",
    keywords: ["garantia"],
    href: "/garantia-toyota",
    label: "Ver garantia",
  },
  {
    id: "maintenance-plan",
    keywords: ["revis", "manutenc"],
    href: "/plano-de-revisoes",
    label: "Ver plano de revisões",
  },
];

const baseSuggestions: ChatSuggestion[] = [
  {
    id: "status",
    label: "Status da montagem",
    prompt: "Como está a montagem do meu carro?",
  },
  {
    id: "documents",
    label: "Nota fiscal e CRLV",
    prompt: "Quais documentos eu tenho?",
  },
  {
    id: "financing",
    label: "Financiamento",
    prompt: "Quando vence a próxima parcela?",
  },
];

const fallbackReply =
  "Ainda não tenho esse dado no app. Posso ajudar com status da montagem, financiamento, documentos, revisões e recall.";

const greetingTemplates = [
  "Oi{name}! Tudo bem? Como posso ajudar?",
  "E aí{name}! Tudo certo? Posso ajudar com status, financiamento, documentos, revisões ou recall.",
  "Olá{name}! Em que posso ajudar hoje?",
  "Fala{name}! Como posso ajudar com o seu Toyota?",
  "Opa{name}! Tudo em ordem por aqui. O que você quer saber?",
];

const howAreYouTemplates = [
  "Tudo ótimo por aqui{name}! E com você? Como posso ajudar?",
  "Tudo em ordem{name}. E do seu lado?",
  "Por aqui está tudo bem{name}! Como posso ajudar?",
];

const thanksTemplates = [
  "De nada{name}! Qualquer coisa, é só chamar.",
  "Por nada{name}! Estou por aqui.",
  "Valeu{name}! Precisa de mais alguma coisa?",
];

const goodbyeTemplates = [
  "Até mais{name}! Conte com o Techy.",
  "Tchau{name}! Quando precisar, estou aqui.",
  "Falou{name}! Bom passeio com o seu Toyota.",
];

const helpReply =
  "Posso ajudar com status da montagem, financiamento e boleto, documentos, plano de revisões, recall, pedido e dados do veículo. Por onde começamos?";

const accessibilityReply: ChatReply = {
  text: "Este chat conta com leitura em voz alta (botão Ouvir), ditado por voz no microfone, ampliação de texto (A+) e tradução em Libras.",
  action: { label: "Ver acessibilidade", href: "/accessibility" },
};

const librasStopwords = new Set([
  "o",
  "a",
  "os",
  "as",
  "um",
  "uma",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "por",
  "para",
  "com",
  "que",
  "e",
  "ou",
  "se",
  "ao",
  "aos",
]);

export function toLibrasGloss(text: string): string[] {
  const cleaned = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .toLowerCase();
  const tokens = cleaned
    .split(/\s+/)
    .filter((word) => word.length > 0 && !librasStopwords.has(word))
    .map((word) => word.toUpperCase());

  return tokens.length > 0 ? tokens : ["OLA", "TOYOTA", "TECHY"];
}

const librasSignSources: Record<string, ImageSourcePropType> = {
  a: require("@/assets/libras/a.png"),
  b: require("@/assets/libras/b.png"),
  c: require("@/assets/libras/c.png"),
  d: require("@/assets/libras/d.png"),
  e: require("@/assets/libras/e.png"),
  f: require("@/assets/libras/f.png"),
  g: require("@/assets/libras/g.png"),
  h: require("@/assets/libras/h.png"),
  i: require("@/assets/libras/i.png"),
  j: require("@/assets/libras/j.png"),
  k: require("@/assets/libras/k.png"),
  l: require("@/assets/libras/l.png"),
  m: require("@/assets/libras/m.png"),
  n: require("@/assets/libras/n.png"),
  o: require("@/assets/libras/o.png"),
  p: require("@/assets/libras/p.png"),
  q: require("@/assets/libras/q.png"),
  r: require("@/assets/libras/r.png"),
  s: require("@/assets/libras/s.png"),
  t: require("@/assets/libras/t.png"),
  u: require("@/assets/libras/u.png"),
  v: require("@/assets/libras/v.png"),
  w: require("@/assets/libras/w.png"),
  x: require("@/assets/libras/x.png"),
  y: require("@/assets/libras/y.png"),
  z: require("@/assets/libras/z.png"),
  "0": require("@/assets/libras/0.png"),
  "1": require("@/assets/libras/1.png"),
  "2": require("@/assets/libras/2.png"),
  "3": require("@/assets/libras/3.png"),
  "4": require("@/assets/libras/4.png"),
  "5": require("@/assets/libras/5.png"),
  "6": require("@/assets/libras/6.png"),
  "7": require("@/assets/libras/7.png"),
  "8": require("@/assets/libras/8.png"),
  "9": require("@/assets/libras/9.png"),
};

export function librasCharSource(char: string): ImageSourcePropType {
  const normalized = char
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return librasSignSources[normalized.slice(0, 1)] ?? librasSignSources.a;
}

function fillTemplate(template: string, context: ChatContext) {
  const name = context.firstName ? `, ${context.firstName}` : "";

  return template.replace("{name}", name);
}

function pickTemplate(templates: string[], variation: number) {
  return templates[Math.abs(variation) % templates.length];
}

export const chatReplyDelay = 900;

function normalizeChatText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function matchesKeywords(
  normalized: string,
  words: string[],
  keywords: string[]
) {
  return keywords.some((keyword) => {
    if (keyword.includes(" ")) {
      return normalized.includes(keyword);
    }

    if (keyword.length <= 3) {
      return words.includes(keyword);
    }

    return words.some((word) => word.startsWith(keyword));
  });
}

function vehicleLabel(vehicle: GarageVehicle) {
  return `${vehicle.model} ${vehicle.version}`;
}

function currentTrackingStep(tracking: TrackingInfo | undefined) {
  if (!tracking || tracking.steps.length === 0) {
    return null;
  }

  const index = Math.min(
    Math.max(tracking.currentStepIndex, 0),
    tracking.steps.length - 1
  );

  return {
    step: tracking.steps[index],
    index,
    total: tracking.steps.length,
  };
}

function previousCompletedStep(tracking: TrackingInfo, currentIndex: number) {
  return (
    tracking.steps
      .slice(0, currentIndex)
      .reverse()
      .find((step) => step.status === "completed" && step.date) ?? null
  );
}

export function buildChatContext({
  user,
  garage,
  isLoading,
  error,
}: BuildChatContextInput): ChatContext {
  const fullName = user?.profile?.fullName || user?.name || "";
  const firstName = fullName.trim().split(/\s+/)[0] ?? "";

  return { firstName, garage, isLoading, error };
}

function buildSuggestions(garage: GarageData): ChatSuggestion[] {
  const suggestions: ChatSuggestion[] = [];

  if (currentTrackingStep(garage.tracking)) {
    suggestions.push({
      id: "status",
      label: "Meu status",
      prompt: "Como está a montagem do meu carro?",
    });
  }

  if (garage.financing) {
    suggestions.push({
      id: "financing",
      label: garage.financing.boletoAvailable
        ? "Meu boleto"
        : "Meu financiamento",
      prompt: "Quando vence a próxima parcela?",
    });
  }

  if (garage.documents.length > 0) {
    suggestions.push({
      id: "documents",
      label: "Meus documentos",
      prompt: "Quais documentos eu tenho?",
    });
  }

  if (garage.recalls.length > 0) {
    suggestions.push({
      id: "recall",
      label: "Recall",
      prompt: "Tenho algum recall?",
    });
  }

  baseSuggestions.forEach((suggestion) => {
    if (!suggestions.some((item) => item.id === suggestion.id)) {
      suggestions.push(suggestion);
    }
  });

  return suggestions.slice(0, 3);
}

export function buildChatWelcome(context: ChatContext): ChatWelcome {
  const name = context.firstName ? `, ${context.firstName}` : "";
  const title = `Oi${name}! Tudo bem?`;
  const garage = context.garage;
  const subtitle = context.isLoading
    ? "Sou o Techy, seu assistente Toyota. Estou carregando os dados do seu veículo."
    : context.error
      ? "Sou o Techy, seu assistente Toyota. Não consegui carregar os dados do veículo agora."
      : garage
        ? "Sou o Techy, seu assistente Toyota. Como posso ajudar?"
        : "Sou o Techy, seu assistente Toyota. Ainda não encontrei um veículo vinculado à sua conta.";

  return {
    title,
    subtitle,
    suggestions: garage ? buildSuggestions(garage) : baseSuggestions,
  };
}

function missingGarageReply(context: ChatContext): ChatReply {
  if (context.isLoading) {
    return {
      text: "Ainda estou carregando os dados do seu veículo. Tenta de novo em instantes.",
    };
  }

  if (context.error) {
    return {
      text: "Não consegui carregar os dados do seu veículo agora. Tenta recarregar a Home em instantes.",
    };
  }

  return {
    text: "Ainda não encontrei um veículo vinculado à sua conta. A vinculação usa o CPF do perfil, então vale conferir se ele está completo.",
  };
}

function statusReply(garage: GarageData): ChatReply {
  const current = currentTrackingStep(garage.tracking);

  if (!current) {
    return {
      text: "Ainda não tenho o status da montagem do seu Toyota no app.",
      action: { label: "Ver status", href: "/tracking" },
    };
  }

  const previous = previousCompletedStep(garage.tracking, current.index);
  const previousText = previous?.date
    ? ` A etapa ${previous.label} foi concluída em ${previous.date}.`
    : "";

  return {
    text: `Seu ${vehicleLabel(garage.vehicle)} está em ${current.step.label} (etapa ${current.index + 1} de ${current.total}).${previousText}`,
    action: { label: "Ver status", href: "/tracking" },
  };
}

function financingReply(garage: GarageData): ChatReply {
  const financing = garage.financing;

  if (!financing) {
    return {
      text: "Não encontrei informações de financiamento para o seu Toyota no app.",
      action: { label: "Ver financiamento", href: "/financing" },
    };
  }

  const availability = financing.boletoAvailable
    ? ""
    : " A segunda via ainda não está disponível.";
  const action: ChatAction = financing.boletoAvailable
    ? { label: "Abrir boleto", href: "/boleto" }
    : { label: "Ver financiamento", href: "/financing" };

  return {
    text: `Sua próxima parcela é de ${financing.installmentAmount}, com vencimento em ${financing.nextDueDate} pelo ${financing.bank}. Você já pagou ${financing.paidInstallments} de ${financing.totalInstallments}.${availability}`,
    action,
  };
}

function documentReply(
  document: GarageDocument,
  route: DocumentRoute,
  garage: GarageData
) {
  const baseText =
    document.status === "available"
      ? `${document.title} está disponível desde ${document.date}.`
      : `${document.title} está em processamento desde ${document.date}. O app avisa quando for liberado.`;

  if (document.id === "manual") {
    const vehicle = garage.vehicle;
    return {
      text: `${baseText} O Manual do Proprietário (${vehicle.model}) está organizado em 7 abas: 1. Luzes do Painel, 2. Pneus e Estepe (265/60 R18 • 29 PSI), 3. Óleo e Fluidos (5W-30 ACEA C2 • 7,9 L e Diesel S10 • 80 L), 4. Emergências, 5. Tração 4x4 (H2, H4, L4), 6. Segurança (TSS) e Multimídia e 7. Revisões e Capacidades.`,
      action: { label: route.label, href: route.href },
    };
  }

  if (document.id === "warranty") {
    return {
      text: `${baseText} Seu Toyota conta com 5 anos de garantia de fábrica (8 anos para o sistema híbrido) e pode chegar a até 10 anos ou 200.000 km pelo programa Toyota 10 mantendo as revisões na rede autorizada.`,
      action: { label: route.label, href: route.href },
    };
  }

  return { text: baseText, action: { label: route.label, href: route.href } };
}

function tiresReply(garage: GarageData | null): ChatReply {
  const model = garage?.vehicle.model ?? "Toyota Hilux SRX 2025";
  return {
    text: `No manual da ${model}: a medida original é 265/60 R18 (incluindo o estepe) e a calibragem padrão com os pneus frios é de 29 PSI. O estepe fica sob a caçamba (baixado pela haste acima do para-choque traseiro) e o macaco deve ser apoiado apenas nos pontos reforçados do chassi. Após calibrar, faça o reset do TPMS no computador de bordo.`,
    action: {
      label: "Ver Pneus e Estepe no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "pneus" } },
    },
  };
}

function engineOilReply(garage: GarageData | null): ChatReply {
  const model = garage?.vehicle.model ?? "Toyota Hilux SRX 2025";
  return {
    text: `No manual da ${model} (2.8 Turbo Diesel): utilize óleo 100% Sintético 5W-30 norma mínima ACEA C2 (baixo teor de cinzas para preservar o filtro DPF), com capacidade de aproximadamente 7,9 litros (com filtro). O combustível é exclusivamente Diesel S10 (tanque de 80 L), com uso de Arla 32 certificado (ISO 22241).`,
    action: {
      label: "Ver Óleo e Fluidos no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "oleo" } },
    },
  };
}

function emergenciesReply(): ChatReply {
  return {
    text: "Em Emergências do Dia a Dia no manual da Hilux SRX: se a Smart Key ficar sem bateria, destranque a porta com a lâmina metálica e encoste o emblema da chave no botão Start/Stop pisando no freio. Para chupeta, conecte positivo (+) com positivo e o negativo (-) no chassi metálico sem pintura. Para reboque 4x4 automático, utilize sempre guincho plataforma (4 rodas fora do chão).",
    action: {
      label: "Ver Emergências no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "emergencias" } },
    },
  };
}

function traction4x4Reply(): ChatReply {
  return {
    text: "No manual de Tração 4x4 da Hilux SRX: use H2 (4x2) no asfalto seco; H4 (4x4 Alta, até 100 km/h) em terra, areia ou piso escorregadio; e L4 (4x4 Reduzida) em atoleiros ou rampas severas — parando totalmente o veículo com o câmbio em N (Neutro) antes de engatar L4. Conta ainda com assistente de descida (DAC), bloqueio do diferencial traseiro e modos Eco/Power.",
    action: {
      label: "Ver Tração 4x4 no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "tracao" } },
    },
  };
}

function manualSpecsReply(): ChatReply {
  return {
    text: "Especificações rápidas da Hilux SRX 2025 no manual: revisões a cada 10.000 km ou 12 meses, garantia de 5 anos (extensível até 10 anos / 200.000 km pelo Toyota 10), carga útil de ~1.000 kg e capacidade de reboque de até 750 kg (sem freio) ou 3.500 kg (com freio).",
    action: {
      label: "Ver Revisões e Capacidades no Manual",
      href: {
        pathname: "/manual-do-veiculo",
        params: { tab: "especificacoes" },
      },
    },
  };
}

function hybridReply(garage: GarageData | null): ChatReply {
  const model = garage?.vehicle.model ?? "Toyota híbrido";
  return {
    text: `O sistema Hybrid Synergy Drive do ${model} combina o motor a combustão e o elétrico (122 cv combinados) alternando sozinho entre eles. Para economizar mais: mantenha aceleração progressiva na cidade para rodar mais tempo no modo elétrico (EV) e antecipe frenagens suaves para recarregar a bateria com a frenagem regenerativa.`,
    action: {
      label: "Ver guia de Economia Híbrida",
      href: { pathname: "/content/[id]", params: { id: "economia-hibrida" } },
    },
  };
}

function safetyReply(): ChatReply {
  return {
    text: "Na aba Segurança e Multimídia do manual da Hilux SRX: o pacote Toyota Safety Sense inclui ACC (Piloto Automático Adaptativo), LDA (Alerta de Mudança de Faixa) e PCS (Sistema de Pré-Colisão com frenagem de emergência). A central multimídia oferece Android Auto e Apple CarPlay (via USB ou sem fio) e comandos no volante.",
    action: {
      label: "Ver Segurança e Multimídia no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "seguranca" } },
    },
  };
}

function firstKmReply(): ChatReply {
  return {
    text: "De acordo com o manual do proprietário, nos primeiros 1.000 km (período de amaciamento): evite arrancadas com acelerador a fundo, evite frenagens bruscas nos primeiros 300 km e procure variar a velocidade em rodovias para o assentamento ideal do motor, freios e transmissão.",
    action: {
      label: "Ver guia dos 1.000 km",
      href: {
        pathname: "/content/[id]",
        params: { id: "guia-primeiros-1000-km" },
      },
    },
  };
}

function dashboardMultimediaReply(garage: GarageData | null): ChatReply {
  const model = garage?.vehicle.model ?? "Toyota Hilux SRX 2025";
  return {
    text: `No guia de Luzes do Painel da ${model}: luzes vermelhas indicam perigo imediato (Pressão do Óleo, Temperatura do Motor, Bateria, Freio e Airbag/SRS); luzes amarelas indicam atenção (Injeção, Filtro DPF, Arla 32/AdBlue, ABS e pressão dos pneus TPMS); e luzes verdes/azuis são informativas.`,
    action: {
      label: "Ver Luzes do Painel no Manual",
      href: { pathname: "/manual-do-veiculo", params: { tab: "painel" } },
    },
  };
}

function travelReply(): ChatReply {
  return {
    text: "Antes de pegar a estrada com seu Toyota, o manual e nosso guia recomendam: calibrar os 4 pneus e o estepe a frio, conferir nível do líquido de arrefecimento, fluido de freio e limpador de para-brisa, checar palhetas e faróis, distribuir a bagagem sem obstruir a visão e manter o CRLV-e no app.",
    action: {
      label: "Ver checklist de viagem",
      href: { pathname: "/content/[id]", params: { id: "guia-viagem-longa" } },
    },
  };
}

function toyota10Reply(): ChatReply {
  return {
    text: "O programa Toyota 10 estende a garantia do veículo por até 10 anos ou 200.000 km (para uso particular) sem custo adicional de ativação. Após os 5 anos da garantia de fábrica, basta realizar as revisões programadas na rede autorizada Toyota a cada 12 meses ou 10.000 km para renovar a cobertura.",
    action: {
      label: "Ver guia Toyota 10",
      href: { pathname: "/content/[id]", params: { id: "guia-toyota-10" } },
    },
  };
}

function modelsNewsReply(normalized: string): ChatReply {
  if (normalized.includes("yaris")) {
    return {
      text: "O Yaris Cross é o novo SUV compacto híbrido flex produzido em Sorocaba (motor 1.5 flex + elétrico), com posição de dirigir elevada, ótimo consumo urbano e cobertura Toyota 10.",
      action: {
        label: "Ver Yaris Cross",
        href: { pathname: "/content/[id]", params: { id: "yaris" } },
      },
    };
  }
  if (normalized.includes("rav4") || normalized.includes("blindagem")) {
    return {
      text: "O RAV4 conta com a versão Plug-in Hybrid XSE de 329 cv (até 61 km no modo 100% elétrico e tração AWD), novas versões híbridas full S e SX e opção de Blindagem Certificada Nível III-A com garantia Toyota 10.",
      action: {
        label: "Ver RAV4 Plug-in",
        href: {
          pathname: "/content/[id]",
          params: { id: "rav4-plug-in-hybrid" },
        },
      },
    };
  }
  if (normalized.includes("gr ") || normalized.includes("esportiv")) {
    return {
      text: "A linha GAZOO Racing no Brasil destaca o novo GR Corolla (motor 1.6 turbo de 304 cv, 40,8 kgfm e câmbio manual de 6 marchas) e o GR Yaris com tração integral GR-FOUR.",
      action: {
        label: "Ver GR Corolla",
        href: {
          pathname: "/content/[id]",
          params: { id: "gr-corolla-interlagos" },
        },
      },
    };
  }
  if (normalized.includes("bz4x")) {
    return {
      text: "O bZ4X é o primeiro SUV 100% elétrico da Toyota no Brasil, com amplo espaço interno e cobertura de até 10 anos para o sistema elétrico pelo programa Toyota 10.",
      action: {
        label: "Ver Toyota bZ4X",
        href: { pathname: "/content/[id]", params: { id: "bz4x-estreia" } },
      },
    };
  }
  if (normalized.includes("sw4") || normalized.includes("hilux")) {
    return {
      text: "A linha Hilux e SW4 equipa motor 2.8 turbodiesel de 204 cv, tração 4x4, pacote Toyota Safety Sense e lidera o segmento de picapes e SUVs grandes em valor de revenda.",
      action: {
        label: "Ver notícia do SW4",
        href: { pathname: "/content/[id]", params: { id: "sw4-lideranca" } },
      },
    };
  }
  return {
    text: "No catálogo de Guias e Notícias do app você encontra tudo sobre os 60 anos do Corolla, Corolla Cross 2027, Yaris Cross híbrido, RAV4 Plug-in Hybrid, GR Corolla de 304 cv, bZ4X elétrico e dicas de manutenção.",
    action: { label: "Ver Guias e Notícias", href: "/content" },
  };
}

function profileAccountReply(context: ChatContext): ChatReply {
  const name = context.firstName || "cliente";
  return {
    text: `Olá, ${name}! Na aba Perfil você consulta e atualiza seu nome completo, data de nascimento, CPF (usado para vincular automaticamente o seu Toyota na garagem) e as configurações de acessibilidade.`,
    action: { label: "Abrir meu perfil", href: "/profile" },
  };
}

function documentsReply(
  garage: GarageData,
  normalized: string,
  words: string[]
): ChatReply {
  const route = documentRoutes.find((item) =>
    matchesKeywords(normalized, words, item.keywords)
  );

  if (route) {
    const document = garage.documents.find((item) => item.id === route.id);

    if (document) {
      return documentReply(document, route, garage);
    }
  }

  const available = garage.documents.filter(
    (document) => document.status === "available"
  );
  const pending = garage.documents.filter(
    (document) => document.status === "pending"
  );
  const parts: string[] = [];

  if (available.length > 0) {
    parts.push(
      `Disponíveis: ${available.map((document) => document.title).join(", ")}.`
    );
  }

  if (pending.length > 0) {
    parts.push(
      `Em processamento: ${pending.map((document) => document.title).join(", ")}.`
    );
  }

  return {
    text:
      parts.length > 0 ? parts.join(" ") : "Não encontrei documentos no app.",
    action: { label: "Ver documentos", href: "/vehicle-management" },
  };
}

function recallReply(garage: GarageData): ChatReply {
  if (garage.recalls.length === 0) {
    return {
      text: `Não há campanhas de recall ativas para o seu ${garage.vehicle.model}.`,
    };
  }

  const [first] = garage.recalls;
  const plural = garage.recalls.length > 1;

  return {
    text: `Há ${garage.recalls.length} campanha${plural ? "s" : ""} de recall ativa${plural ? "s" : ""} para o seu ${garage.vehicle.model}. A principal é ${first.title}.`,
    action: {
      label: "Ver recall",
      href: { pathname: "/recall/[id]", params: { id: first.id } },
    },
  };
}

function revisionReply(garage: GarageData): ChatReply {
  const plan = garage.documents.find(
    (document) => document.id === "maintenance-plan"
  );
  const text =
    plan?.status === "available"
      ? "O plano de revisões já está disponível como documento, mas ainda não tenho a quilometragem da próxima revisão no app."
      : "O plano de revisões ainda não está disponível no app.";

  return {
    text,
    action: { label: "Ver plano de revisões", href: "/plano-de-revisoes" },
  };
}

function orderReply(garage: GarageData): ChatReply {
  const order = garage.order;

  if (!order) {
    return {
      text: "Não encontrei um pedido vinculado à sua conta.",
      action: { label: "Ver veículo", href: "/vehicle-management" },
    };
  }

  return {
    text: `Seu pedido ${order.orderId} foi registrado em ${order.purchaseDate} na ${order.dealership}.`,
    action: { label: "Ver veículo", href: "/vehicle-management" },
  };
}

function vehicleReply(garage: GarageData): ChatReply {
  const vehicle = garage.vehicle;
  const chassi = vehicle.chassi ? `, chassi ${vehicle.chassi}` : "";
  const order = garage.order
    ? ` Pedido ${garage.order.orderId}, de ${garage.order.purchaseDate}, na ${garage.order.dealership}.`
    : "";

  return {
    text: `Seu ${vehicle.model} ${vehicle.version}, ${vehicle.color}, ano ${vehicle.year}${chassi}, está vinculado à sua conta.${order}`,
    action: { label: "Ver veículo", href: "/vehicle-management" },
  };
}

function greetingReply(context: ChatContext, variation: number): ChatReply {
  return {
    text: fillTemplate(pickTemplate(greetingTemplates, variation), context),
  };
}

function howAreYouReply(context: ChatContext, variation: number): ChatReply {
  return {
    text: fillTemplate(pickTemplate(howAreYouTemplates, variation), context),
  };
}

function thanksReply(context: ChatContext, variation: number): ChatReply {
  return {
    text: fillTemplate(pickTemplate(thanksTemplates, variation), context),
  };
}

function goodbyeReply(context: ChatContext, variation: number): ChatReply {
  return {
    text: fillTemplate(pickTemplate(goodbyeTemplates, variation), context),
  };
}

type ChatIntentHandler = (params: {
  context: ChatContext;
  garage: GarageData | null;
  normalized: string;
  words: string[];
  variation: number;
}) => ChatReply;

const garageOnlyIntents = new Set<ChatIntentId>([
  "status",
  "financing",
  "documents",
  "recall",
  "revision",
  "order",
  "vehicle",
]);

const intentHandlers: Record<ChatIntentId, ChatIntentHandler> = {
  status: ({ garage }) => statusReply(garage!),
  financing: ({ garage }) => financingReply(garage!),
  tires: ({ garage }) => tiresReply(garage),
  engineOil: ({ garage }) => engineOilReply(garage),
  emergencies: () => emergenciesReply(),
  traction4x4: () => traction4x4Reply(),
  manualSpecs: () => manualSpecsReply(),
  hybrid: ({ garage }) => hybridReply(garage),
  safety: () => safetyReply(),
  firstKm: () => firstKmReply(),
  dashboardMultimedia: ({ garage }) => dashboardMultimediaReply(garage),
  travel: () => travelReply(),
  toyota10: () => toyota10Reply(),
  modelsNews: ({ normalized }) => modelsNewsReply(normalized),
  profileAccount: ({ context }) => profileAccountReply(context),
  documents: ({ garage, normalized, words }) =>
    documentsReply(garage!, normalized, words),
  recall: ({ garage }) => recallReply(garage!),
  revision: ({ garage }) => revisionReply(garage!),
  order: ({ garage }) => orderReply(garage!),
  vehicle: ({ garage }) => vehicleReply(garage!),
  accessibility: () => accessibilityReply,
  help: () => ({ text: helpReply }),
  thanks: ({ context, variation }) => thanksReply(context, variation),
  goodbye: ({ context, variation }) => goodbyeReply(context, variation),
  howAreYou: ({ context, variation }) => howAreYouReply(context, variation),
  greeting: ({ context, variation }) => greetingReply(context, variation),
};

export function resolveChatReply(
  prompt: string,
  context: ChatContext,
  variation = 0
): ChatReply {
  const normalized = normalizeChatText(prompt);
  const words = normalized.split(/[^a-z0-9]+/);
  const intent = chatIntents.find((item) =>
    matchesKeywords(normalized, words, item.keywords)
  );

  if (!intent) {
    return { text: fallbackReply };
  }

  const garage = context.garage;

  if (!garage && garageOnlyIntents.has(intent.id)) {
    return missingGarageReply(context);
  }

  return intentHandlers[intent.id]({
    context,
    garage,
    normalized,
    words,
    variation,
  });
}

export function formatChatTime(date: Date) {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");

  return `${hours}:${minutes}`;
}
