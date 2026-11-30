"use client";

import {
  Bot,
  MessageCircle,
  SendHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { cn } from "@/lib/cn";
import { MOCK_GARAGE_DATA } from "@/lib/mocks/garage";
import {
  CURRENT_MILEAGE,
  DEALERSHIPS,
  formatCurrency,
  formatNumber,
  getNextMaintenance,
  ROADSIDE_PHONE,
} from "@/lib/mocks/aftersales";
import {
  API_BASE_URL,
  HAS_CONFIGURED_API_URL,
  resolveAuthToken,
} from "@/store/api";
import { useGetVeiculoQuery } from "@/store/slices/garageSlice";
import type { VeiculoData } from "@/types/garage";

export interface ChatbotActionLink {
  label: string;
  href: string;
}

export interface ChatbotMessage {
  id: string;
  author: "user" | "bot";
  text: string;
  actions?: ChatbotActionLink[];
}

export interface ChatbotApiResponse {
  reply?: string;
  message?: string;
  answer?: string;
  actions?: ChatbotActionLink[];
}

const QUICK_SHORTCUTS = [
  "Status do veículo",
  "Garagem & Manuais",
  "Revisões & Garantia",
  "Financiamento",
  "Concessionárias",
];

const DEFAULT_ACTIONS: ChatbotActionLink[] = [
  { label: "Status do veículo", href: "/cliente/acompanhamento" },
  { label: "Garagem & Manuais", href: "/cliente/garagem" },
  { label: "Revisões & Garantia", href: "/cliente/servicos" },
  { label: "Financiamento", href: "/cliente/financiamento" },
  { label: "Concessionárias", href: "/cliente/concessionarias" },
];

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasAnyTerm(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term));
}

function hasWholeWord(text: string, words: string[]): boolean {
  const tokens = text.split(" ");
  return words.some((word) => tokens.includes(word));
}

function buildContextualBotReply(
  question: string,
  garage: VeiculoData,
  turnIndex = 0,
): { text: string; actions?: ChatbotActionLink[] } {
  const q = normalizeText(question);
  const model = garage.vehicle.model;
  const chassi = garage.vehicle.chassi;

  const isGreeting =
    hasWholeWord(q, ["oi", "ola", "opa", "hey", "hello", "salve", "eai"]) ||
    hasAnyTerm(q, ["bom dia", "boa tarde", "boa noite", "tudo bem", "como vai"]);

  if (isGreeting && q.split(" ").length <= 6) {
    return {
      text: `Olá! Tudo ótimo por aqui. Estou acompanhando o seu ${model} (${garage.order.status}). Como posso ajudar você hoje?`,
      actions: [
        { label: "Status do veículo", href: "/cliente/acompanhamento" },
        { label: "Garagem & Manuais", href: "/cliente/garagem" },
        { label: "Financiamento", href: "/cliente/financiamento" },
      ],
    };
  }

  if (
    hasWholeWord(q, ["obrigado", "obrigada", "valeu", "vlw", "tchau", "ate"]) ||
    hasAnyTerm(q, ["muito obrigado", "agradeco", "ate mais", "ate logo"])
  ) {
    return {
      text: `Por nada! Sempre que precisar de informações sobre o seu ${model}, revisões, financiamento ou entrega, é só chamar por aqui.`,
      actions: [
        { label: "Status do veículo", href: "/cliente/acompanhamento" },
        { label: "Concessionárias", href: "/cliente/concessionarias" },
      ],
    };
  }

  if (
    hasWholeWord(q, ["ok", "beleza", "blz", "perfeito", "certo", "entendi", "show", "otimo"]) &&
    q.split(" ").length <= 3
  ) {
    return {
      text: `Combinado! Se quiser consultar mais algum detalhe do seu ${model}, escolha um atalho abaixo ou digite sua dúvida.`,
      actions: DEFAULT_ACTIONS.slice(0, 3),
    };
  }

  if (
    hasAnyTerm(q, [
      "ajuda",
      "menu",
      "opcoes",
      "o que voce faz",
      "como funciona",
      "comandos",
      "suporte",
    ])
  ) {
    return {
      text: `Posso ajudar com acompanhamento da esteira do seu ${model}, documentos digitais e manuais, revisões e garantia, parcelas de financiamento, recalls e mapa de concessionárias Toyota.`,
      actions: DEFAULT_ACTIONS,
    };
  }

  const asksMaintenance = hasAnyTerm(q, [
    "agend",
    "revis",
    "oleo",
    "manutenc",
    "oficina",
    "servico",
  ]);
  const asksWarranty = hasAnyTerm(q, [
    "garantia",
    "cobertura",
    "bateria",
    "prazo",
  ]);

  if (asksMaintenance && asksWarranty) {
    const next = getNextMaintenance();
    return {
      text: `Sua próxima revisão é a ${next.title.toLowerCase()} (estimada em ${formatCurrency(next.price)}, em cerca de ${formatNumber(Math.max(next.mileage - CURRENT_MILEAGE, 0))} km). Além disso, seu ${model} conta com garantia de fábrica de 5 anos e 8 anos ou 200.000 km para o sistema híbrido.`,
      actions: [
        { label: "Plano de revisões", href: "/cliente/servicos/revisoes" },
        { label: "Detalhes da garantia", href: "/cliente/servicos/garantia" },
        { label: "Agendar serviço", href: "/cliente/servicos/agendamento" },
      ],
    };
  }

  if (hasAnyTerm(q, ["recall", "campanha", "reparo", "convocacao"])) {
    const count = garage.recalls.length;
    return {
      text:
        count > 0
          ? `Identifiquei ${count} campanha(s) de recall vinculada(s) ao chassi ${chassi} (${model}). Recomendamos agendar o atendimento gratuito em uma concessionária autorizada.`
          : `Consultei a base da Toyota para o chassi ${chassi} (${model}): não há nenhuma campanha de recall pendente. Seu veículo está 100% em dia.`,
      actions: [{ label: "Garagem & Recalls", href: "/cliente/garagem" }],
    };
  }

  if (
    hasAnyTerm(q, [
      "manual",
      "documento",
      "crlv",
      "nota",
      "garagem",
      "certificado",
      "pdf",
    ])
  ) {
    return {
      text: `Na sua garagem digital há ${garage.documents.length} documentos vinculados ao ${model}, incluindo Manual do Proprietário, Certificado de Garantia, Plano de Revisões e Nota Fiscal.`,
      actions: [{ label: "Garagem & Manuais", href: "/cliente/garagem" }],
    };
  }

  if (asksWarranty) {
    return {
      text: `Seu ${model} possui Garantia de Fábrica de 5 anos (sem limite de quilometragem para uso particular) e cobertura de 8 anos ou 200.000 km para o sistema híbrido (bateria, inversor e módulo de controle).`,
      actions: [
        { label: "Detalhes da garantia", href: "/cliente/servicos/garantia" },
        { label: "Garagem & Manuais", href: "/cliente/garagem" },
      ],
    };
  }

  if (asksMaintenance) {
    const next = getNextMaintenance();
    return {
      text: `Sua próxima revisão programada é a ${next.title.toLowerCase()}, em cerca de ${formatNumber(Math.max(next.mileage - CURRENT_MILEAGE, 0))} km ou ${next.months} meses. Preço estimado: ${formatCurrency(next.price)}. Agendando pelo portal você ganha 100 pontos.`,
      actions: [
        { label: "Agendar serviço", href: "/cliente/servicos/agendamento" },
        { label: "Plano de revisões", href: "/cliente/servicos/revisoes" },
      ],
    };
  }

  if (
    hasAnyTerm(q, [
      "concessionaria",
      "endereco",
      "mapa",
      "unidade",
      "autorizada",
      "perto",
      "rota",
      "telefone",
    ])
  ) {
    return {
      text: `Há ${DEALERSHIPS.length} concessionárias Toyota disponíveis no portal, incluindo a ${DEALERSHIPS[0].name} (${DEALERSHIPS[0].city}) e a ${DEALERSHIPS[1].name} (${DEALERSHIPS[1].city}). Você pode filtrar por cidade e abrir a rota direto no Maps.`,
      actions: [{ label: "Ver concessionárias", href: "/cliente/concessionarias" }],
    };
  }

  if (
    hasAnyTerm(q, [
      "guincho",
      "socorro",
      "pane",
      "pneu",
      "assistencia",
      "emergencia",
      "quebrou",
    ])
  ) {
    return {
      text: `A Assistência 24h Toyota funciona todos os dias, 24 horas. Ligue para ${ROADSIDE_PHONE} e informe o chassi ${chassi} para atendimento imediato.`,
      actions: [{ label: "Assistência 24h", href: "/cliente/servicos/assistencia" }],
    };
  }

  if (hasAnyTerm(q, ["ponto", "recompensa", "selo", "voucher", "desconto", "fidelidade"])) {
    return {
      text: "Você acumula pontos ao manter revisões em dia, agendar serviços pelo portal e comprar na Loja Toyota — e pode trocá-los por lavagem, alinhamento, carro reserva e descontos.",
      actions: [{ label: "Ver recompensas", href: "/cliente/recompensas" }],
    };
  }

  if (hasAnyTerm(q, ["loja", "acessorio", "comprar", "produto", "tapete", "jaqueta"])) {
    return {
      text: "Na Loja Toyota você encontra acessórios originais, kits de cuidado e a coleção Toyota Gazoo Racing com retirada na concessionária. Cada R$ 1 gasto gera 1 ponto.",
      actions: [{ label: "Abrir a loja", href: "/cliente/loja" }],
    };
  }

  if (hasAnyTerm(q, ["video", "noticia", "fabricado", "fabrica", "novidade", "youtube"])) {
    return {
      text: "Na seção Notícias e vídeos você pode assistir diretamente no portal aos vídeos oficiais sobre produção, inspeção de qualidade, sistema híbrido e revisão Toyota.",
      actions: [{ label: "Notícias e vídeos", href: "/cliente/noticias" }],
    };
  }

  if (
    hasAnyTerm(q, [
      "status",
      "onde",
      "producao",
      "esteira",
      "pedido",
      "entrega",
      "previsao",
      "montagem",
      "etapa",
      "acompanhar",
      "rastreamento",
    ])
  ) {
    const currentStep =
      garage.tracking.steps.find((s) => s.status === "current")?.label ??
      garage.order.status;
    return {
      text: `Seu ${model} (Pedido #${garage.order.orderId}) está na etapa "${currentStep}" na planta de Sorocaba. Concessionária de destino: ${garage.order.dealership}.`,
      actions: [{ label: "Status do veículo", href: "/cliente/acompanhamento" }],
    };
  }

  if (
    hasAnyTerm(q, [
      "financiamento",
      "boleto",
      "parcela",
      "vencimento",
      "pagamento",
      "quitar",
      "amortizar",
      "banco",
      "contrato",
    ])
  ) {
    const { paidInstallments, totalInstallments, installmentAmount, nextDueDate, bank } =
      garage.financing;
    const remaining = totalInstallments - paidInstallments;
    return {
      text: `Contrato ativo com o ${bank}: ${paidInstallments} de ${totalInstallments} parcelas pagas (faltam ${remaining}). Próxima parcela de ${installmentAmount} com vencimento em ${nextDueDate}.`,
      actions: [{ label: "Acessar Financiamento", href: "/cliente/financiamento" }],
    };
  }

  if (
    hasAnyTerm(q, [
      "modelo",
      "chassi",
      "vin",
      "motor",
      "cor",
      "ano",
      "versao",
      "ficha",
      "hibrido",
      "carro",
      "veiculo",
    ])
  ) {
    return {
      text: `Seu veículo cadastrado é um ${model} ${garage.vehicle.version} (${garage.vehicle.year}), cor ${garage.vehicle.color}, motorização ${garage.vehicle.engine} e chassi ${chassi}.`,
      actions: [
        { label: "Garagem & Manuais", href: "/cliente/garagem" },
        { label: "Status do veículo", href: "/cliente/acompanhamento" },
      ],
    };
  }

  if (hasAnyTerm(q, ["perfil", "cpf", "cadastro", "senha", "conta", "email", "dados"])) {
    return {
      text: "Você pode consultar e atualizar seus dados pessoais (nome completo, data de nascimento e CPF vinculado) diretamente na página de Perfil.",
      actions: [{ label: "Abrir Perfil", href: "/cliente/perfil" }],
    };
  }

  const fallbackVariants = [
    `Ainda não tenho uma resposta específica para "${question.trim()}", mas posso consultar agora os dados do seu ${model} em produção, documentos, revisões, financiamento ou concessionárias. Escolha um atalho:`,
    `Não encontrei esse assunto diretamente na sua conta do ${model}. Se preferir, toque em um dos atalhos abaixo para acessar a área correspondente:`,
    `Posso te direcionar rapidamente para o que precisa sobre o seu ${model}: acompanhamento da linha, manuais e garantia, parcelas do financiamento ou concessionárias autorizadas.`,
  ];

  return {
    text: fallbackVariants[turnIndex % fallbackVariants.length],
    actions: DEFAULT_ACTIONS,
  };
}

async function requestChatbotEndpoint(
  message: string,
  garage: VeiculoData,
  turnIndex: number,
): Promise<{ text: string; actions?: ChatbotActionLink[] }> {
  if (!HAS_CONFIGURED_API_URL) {
    return buildContextualBotReply(message, garage, turnIndex);
  }

  const token = resolveAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/chatbot`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message,
        chassi: garage.vehicle.chassi,
        model: garage.vehicle.model,
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as ChatbotApiResponse;
      const replyText = data.reply ?? data.message ?? data.answer;
      if (replyText) {
        return { text: replyText, actions: data.actions };
      }
    }
  } catch {
    // Fallback to local contextual engine
  }

  return buildContextualBotReply(message, garage, turnIndex);
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const { data: apiGarage } = useGetVeiculoQuery();
  const garage = apiGarage ?? MOCK_GARAGE_DATA;

  const dialogTitleId = useId();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messageSeqRef = useRef(1);

  const [messages, setMessages] = useState<ChatbotMessage[]>(() => [
    {
      id: "welcome",
      author: "bot",
      text: "Olá! Sou o Assistente Toyota Tech. Tire dúvidas sobre recalls, manual do veículo, cobertura de garantia ou o status da produção do seu Toyota.",
    },
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isTyping, isOpen]);

  const handleSendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isTyping) return;

    const userSeq = messageSeqRef.current;
    messageSeqRef.current += 1;

    const userMsg: ChatbotMessage = {
      id: `user-${userSeq}`,
      author: "user",
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const reply = await requestChatbotEndpoint(text, garage, userSeq);

    const botSeq = messageSeqRef.current;
    messageSeqRef.current += 1;

    setMessages((prev) => [
      ...prev,
      {
        id: `bot-${botSeq}`,
        author: "bot",
        text: reply.text,
        actions: reply.actions,
      },
    ]);
    setIsTyping(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSendMessage(input);
  };

  return (
    <div className="fixed right-5 bottom-20 z-50 wide:right-8 wide:bottom-8">
      {isOpen ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby={dialogTitleId}
          className="mb-3 flex h-[500px] max-h-[calc(100vh-140px)] w-[calc(100vw-2.5rem)] max-w-[390px] flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-raised"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-ink px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                <Bot aria-hidden size={20} strokeWidth={2} />
              </span>
              <div>
                <h2 id={dialogTitleId} className="text-base font-bold leading-5">
                  Assistente Toyota
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-white/75">
                  <span
                    aria-hidden
                    className="size-1.75 rounded-full bg-[#35C46F]"
                  />
                  <span>Online agora · Assistente Pós-venda</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Fechar assistente"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X aria-hidden size={18} strokeWidth={2} />
            </button>
          </header>

          <div
            ref={scrollContainerRef}
            className="flex flex-1 flex-col gap-3 overflow-y-auto bg-background p-4"
          >
            {messages.map((message) => {
              const isUser = message.author === "user";
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex items-end gap-2",
                    isUser ? "justify-end" : "justify-start",
                  )}
                >
                  {!isUser ? (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                      <Bot aria-hidden size={14} strokeWidth={2} />
                    </span>
                  ) : null}

                  <div className="flex max-w-[82%] flex-col gap-1.5">
                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-[15px] leading-5",
                        isUser
                          ? "rounded-br-xs bg-primary text-white"
                          : "rounded-bl-xs border border-border bg-surface text-fg",
                      )}
                    >
                      {message.text}
                    </div>

                    {message.actions?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {message.actions.map((action) => (
                          <Link
                            key={action.label}
                            href={action.href}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-primary bg-surface px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
                          >
                            <Sparkles aria-hidden size={12} />
                            <span>{action.label}</span>
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {isTyping ? (
              <div className="flex items-end gap-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                  <Bot aria-hidden size={14} strokeWidth={2} />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-xs border border-border bg-surface px-3.5 py-3">
                  <span className="size-1.5 animate-bounce rounded-full bg-fg-muted [animation-delay:-0.2s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-fg-muted [animation-delay:-0.1s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-fg-muted" />
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-border bg-surface p-3">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_SHORTCUTS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void handleSendMessage(question)}
                  className="shrink-0 cursor-pointer rounded-full border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-fg-secondary transition-colors hover:border-border-strong hover:text-fg"
                >
                  {question}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Digite sua dúvida ou escolha um atalho..."
                aria-label="Digite sua pergunta para o Assistente Toyota"
                className="min-h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-4 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-ink"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label="Enviar mensagem"
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-pressed disabled:cursor-not-allowed disabled:bg-border-strong"
              >
                <SendHorizontal aria-hidden size={18} strokeWidth={2} />
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {/* Botão Flutuante (FAB) */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="Abrir Assistente Toyota"
          className="inline-flex h-14 min-w-14 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-primary px-5 font-semibold text-white shadow-raised transition-all outline-none hover:bg-primary-pressed focus-visible:ring-3 focus-visible:ring-primary/40 active:scale-[0.98]"
        >
          {isOpen ? (
            <X aria-hidden size={22} strokeWidth={2.2} />
          ) : (
            <MessageCircle aria-hidden size={22} strokeWidth={2.2} />
          )}
          <span className="hidden text-base wide:inline">
            {isOpen ? "Fechar assistente" : "Fale com o assistente"}
          </span>
        </button>
      </div>
    </div>
  );
}

