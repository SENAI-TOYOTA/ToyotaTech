import {
  Activity,
  ArrowRight,
  CarFront,
  Check,
  CheckCircle2,
  Cpu,
  Factory,
  Layers,
  Radio,
  RefreshCw,
  Route,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { Badge, buttonStyles, Card } from "@/components/ui";
import {
  MOCK_GARAGE_DATA,
  MOCK_TRACKING_INFO,
  MOCK_TRACKING_STEPS,
} from "@/lib/mocks/garage";
import { PRODUCTION_POLLING_INTERVAL_MS } from "@/store/slices/productionTrackingSlice";

const FACTORY_STATIONS_COUNT = 4;
const PLANT_OEE_PERCENT = "94,8%";
const TELEMETRY_POLLING_SECONDS = Math.round(
  PRODUCTION_POLLING_INTERVAL_MS / 1000,
);

const FACTORY_STAGE_SHORT_LABELS: Record<string, string> = {
  "1": "Chassi",
  "2": "Pintura",
  "3": "Montagem",
  "4": "Inspeção",
};

const demoStages = MOCK_TRACKING_INFO.steps
  .slice(0, FACTORY_STATIONS_COUNT)
  .map((step) => ({
    id: step.id,
    name: FACTORY_STAGE_SHORT_LABELS[step.id] ?? step.label,
    status: step.status,
  }));

const completedOrCurrentCount = demoStages.filter(
  (stage) => stage.status === "completed" || stage.status === "current",
).length;

const stageTrackWidthClass =
  completedOrCurrentCount >= 4
    ? "w-[88%]"
    : completedOrCurrentCount === 3
      ? "w-[62%]"
      : completedOrCurrentCount === 2
        ? "w-[36%]"
        : "w-[14%]";

const heroVehicleTitle = `Seu ${MOCK_GARAGE_DATA.vehicle.model.replace(/^Toyota\s+/i, "")}`;
const heroOrderStatus = MOCK_GARAGE_DATA.order.status;
const heroDealership = MOCK_GARAGE_DATA.order.dealership;

const kpis: { icon: LucideIcon; value: string; label: string }[] = [
  {
    icon: Route,
    value: `${MOCK_TRACKING_STEPS.length}`,
    label: "Etapas do chassi à retirada",
  },
  {
    icon: Activity,
    value: PLANT_OEE_PERCENT,
    label: "Eficiência global da planta (OEE)",
  },
  {
    icon: RefreshCw,
    value: `${TELEMETRY_POLLING_SECONDS}s`,
    label: "Atualização da telemetria IIoT",
  },
  {
    icon: Factory,
    value: `${FACTORY_STATIONS_COUNT}`,
    label: "Estações fabris monitoradas",
  },
];

const pillars: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Route,
    title: "Rastreamento ponta-a-ponta",
    description:
      "Acompanhe cada etapa do veículo na linha de montagem, do chassi inicial à inspeção final de entrega.",
  },
  {
    icon: Radio,
    title: "Transparência IIoT",
    description:
      "Telemetria industrial publicada via MQTT diretamente das estações da fábrica, sem atualizações manuais.",
  },
  {
    icon: Layers,
    title: "Portal unificado",
    description:
      "A mesma fonte de dados abastece a experiência do cliente e o centro de controle operacional da planta.",
  },
];

const clientHighlights = [
  "Rastreamento da esteira de produção",
  "Contratos e simulações de financiamento",
  "Itens opcionais e status de entrega",
];

const managementHighlights = [
  "Monitoramento das estações em tempo real",
  "Gestão de veículos e consultas operacionais",
  "Controle de acessos por perfil da fábrica",
];

function SectionTag({
  label,
  icon: Icon,
}: {
  label: string;
  icon?: LucideIcon;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#EB0A1E]/15 bg-[#FDECEC] px-3.5 py-1 text-xs font-semibold text-[#EB0A1E]">
      {Icon ? <Icon aria-hidden size={14} strokeWidth={2.2} /> : null}
      <span>{label}</span>
    </span>
  );
}

function ProductionDemoCard() {
  return (
    <div className="relative mx-auto w-full max-w-md px-3 pt-5 pb-4 sm:px-4 sm:py-6">
      <div
        aria-hidden
        className="pointer-events-none absolute top-9 right-1 bottom-1 left-7 hidden rotate-2 rounded-2xl border border-border bg-surface-muted/95 shadow-card sm:block"
      >
        <div className="flex h-full flex-col justify-end p-5">
          <div className="flex items-center justify-between text-[11px] font-medium text-fg-muted">
            <span>MQTT · {heroDealership}</span>
            <span>Ciclo {TELEMETRY_POLLING_SECONDS}s</span>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        className="absolute top-1 left-1 z-20 flex size-11 -rotate-3 items-center justify-center rounded-full border-4 border-surface bg-[#EB0A1E] text-white shadow-raised sm:top-2 sm:left-0 sm:size-12"
      >
        <CarFront size={20} strokeWidth={2.1} />
      </div>

      <Card
        as="div"
        padded={false}
        className="relative z-10 w-full rounded-2xl border border-border bg-surface p-6 shadow-raised transition-transform duration-200 sm:-rotate-1 sm:hover:rotate-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pl-4 sm:pl-2">
          <div className="min-w-0">
            <p className="text-xl font-bold tracking-[-0.2px] text-fg">
              {heroVehicleTitle}
            </p>
            <p className="mt-0.5 text-sm text-fg-secondary">
              Acompanhamento da linha de montagem
            </p>
          </div>
          <Badge label={heroOrderStatus} tone="primary" />
        </div>

        <div className="mt-6">
          <div className="relative">
            <div
              aria-hidden
              className="absolute top-3 right-6 left-6 h-1 rounded-full bg-gray-light"
            />
            <div
              aria-hidden
              className={`absolute top-3 left-6 h-1 rounded-full bg-[#EB0A1E] ${stageTrackWidthClass}`}
            />

            <ol className="relative grid grid-cols-4 gap-1">
              {demoStages.map((stage) => {
                const isDone = stage.status === "completed";
                const isCurrent = stage.status === "current";

                return (
                  <li
                    key={stage.id}
                    className="flex flex-col items-center text-center"
                  >
                    <span
                      className={
                        isDone
                          ? "flex size-6 items-center justify-center rounded-full bg-[#EB0A1E] text-white ring-4 ring-surface"
                          : isCurrent
                            ? "flex size-6 items-center justify-center rounded-full border-2 border-[#EB0A1E] bg-[#FDECEC] ring-4 ring-surface"
                            : "flex size-6 items-center justify-center rounded-full border-2 border-border-strong bg-surface ring-4 ring-surface"
                      }
                    >
                      {isDone ? (
                        <CheckCircle2
                          aria-hidden
                          className="size-3.5"
                          strokeWidth={2.5}
                        />
                      ) : isCurrent ? (
                        <span className="size-2 rounded-full bg-[#EB0A1E]" />
                      ) : (
                        <span className="size-1.5 rounded-full bg-border-strong" />
                      )}
                    </span>
                    <span
                      className={
                        isCurrent
                          ? "mt-2 text-[11px] font-semibold text-[#EB0A1E] sm:text-xs"
                          : isDone
                            ? "mt-2 text-[11px] font-semibold text-fg sm:text-xs"
                            : "mt-2 text-[11px] font-medium text-fg-muted sm:text-xs"
                      }
                    >
                      {stage.name}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="mt-6">
          <Link
            href="/login?redirect=/cliente/acompanhamento"
            className={buttonStyles({
              variant: "primary",
              size: "md",
              fullWidth: true,
            })}
          >
            Verificar status
            <ArrowRight aria-hidden size={18} strokeWidth={2.2} />
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <section className="relative overflow-hidden border-b border-border bg-linear-to-b from-surface via-surface to-surface-muted/60">
        <div className="mx-auto grid w-full max-w-content grid-cols-1 items-center gap-10 px-gutter py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:py-20">
          <div className="min-w-0">
            <SectionTag label="Indústria 4.0 · IIoT" icon={Cpu} />

            <h1 className="mt-5 text-3xl leading-[1.08] font-bold tracking-[-0.6px] text-fg sm:text-5xl lg:text-[3.25rem]">
              Da fábrica até a sua garagem{" "}
              <span className="text-[#EB0A1E]">— em tempo real.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-fg-secondary sm:text-lg">
              Sensores instalados na linha de montagem publicam dados em tempo
              real via MQTT, abastecendo tanto o painel do cliente quanto o
              centro de controle da fábrica.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/login"
                className={buttonStyles({
                  variant: "primary",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                Área do Cliente
                <ArrowRight aria-hidden size={19} strokeWidth={2.2} />
              </Link>

              <Link
                href="/login?redirect=/admin"
                className={buttonStyles({
                  variant: "secondary",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                Portal de Gestão
                <ArrowRight aria-hidden size={19} strokeWidth={2.2} />
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <ProductionDemoCard />
          </div>
        </div>
      </section>

      <section
        aria-label="Indicadores da planta em tempo real"
        className="border-b border-border bg-surface"
      >
        <div className="mx-auto w-full max-w-content px-gutter">
          <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-border">
            {kpis.map(({ icon: Icon, value, label }, index) => (
              <div
                key={label}
                className={`flex flex-col items-start px-2 py-6 sm:px-5 lg:py-8 ${
                  index % 2 === 1 ? "sm:border-l sm:border-border lg:border-l-0" : ""
                } ${index >= 2 ? "sm:border-t sm:border-border lg:border-t-0" : ""}`}
              >
                <span className="mb-3 flex size-9 items-center justify-center rounded-lg bg-[#FDECEC] text-[#EB0A1E]">
                  <Icon aria-hidden size={18} strokeWidth={2} />
                </span>
                <dt className="text-3xl font-bold tracking-[-0.5px] text-fg sm:text-4xl">
                  {value}
                </dt>
                <dd className="mt-1 text-sm font-medium text-fg-secondary">
                  {label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-background py-16 sm:py-20">
        <div className="mx-auto w-full max-w-content px-gutter">
          <div className="max-w-2xl">
            <SectionTag label="Pilares do Sistema" />
            <h2 className="mt-4 text-2xl font-bold tracking-[-0.4px] text-fg sm:text-4xl">
              Três camadas, um único fluxo de dados
            </h2>
            <p className="mt-3 text-base leading-6 text-fg-secondary sm:text-[17px]">
              Da coleta nos sensores industriais à visualização no portal, cada
              evento circula em sincronia entre a fábrica, a gestão e o cliente.
            </p>
          </div>

          <ul className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {pillars.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <Card
                  as="article"
                  padded={false}
                  className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-7"
                >
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[#EB0A1E] text-white shadow-xs">
                    <Icon aria-hidden size={22} strokeWidth={2} />
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-fg">{title}</h3>
                  <p className="mt-2.5 text-[15px] leading-6 text-fg-secondary">
                    {description}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-16 sm:py-20">
        <div className="mx-auto w-full max-w-content px-gutter">
          <div className="max-w-2xl">
            <SectionTag label="Pilares do Sistema" />
            <h2 className="mt-4 text-2xl font-bold tracking-[-0.4px] text-fg sm:text-4xl">
              Dois caminhos, um login.
            </h2>
            <p className="mt-3 text-base leading-6 text-fg-secondary sm:text-[17px]">
              Acesse com sua conta ToyotaTech e entre diretamente no painel
              correspondente ao seu perfil.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card
              as="article"
              padded={false}
              className="flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#EB0A1E]/15 bg-[#FDECEC] px-3 py-1 text-xs font-semibold text-[#EB0A1E]">
                  <UserRound aria-hidden size={14} strokeWidth={2.2} />
                  <span>Perfil: Cliente</span>
                </div>

                <h3 className="mt-4 text-2xl font-bold text-fg">
                  Área do Cliente
                </h3>
                <p className="mt-2 text-[15px] leading-6 text-fg-secondary">
                  Acompanhe a fabricação do seu veículo, organize seu
                  financiamento e consulte documentos e serviços de pós-venda.
                </p>

                <ul className="mt-6 divide-y divide-border border-y border-border">
                  {clientHighlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 py-3 text-[15px] text-fg"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] text-[#EB0A1E]">
                        <Check aria-hidden size={13} strokeWidth={2.6} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7">
                <Link
                  href="/login"
                  className={buttonStyles({
                    variant: "primary",
                    size: "md",
                    className: "w-fit px-5",
                  })}
                >
                  Entrar como cliente
                  <ArrowRight aria-hidden size={18} strokeWidth={2.2} />
                </Link>
              </div>
            </Card>

            <Card
              as="article"
              padded={false}
              className="flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-semibold text-fg-secondary">
                  <ShieldCheck aria-hidden size={14} strokeWidth={2.2} />
                  <span>Perfil: admin · supervisor · operador</span>
                </div>

                <h3 className="mt-4 text-2xl font-bold text-fg">
                  Portal de Gestão
                </h3>
                <p className="mt-2 text-[15px] leading-6 text-fg-secondary">
                  Supervisione a operação industrial, consulte veículos na
                  esteira e acompanhe alertas e indicadores em tempo real.
                </p>

                <ul className="mt-6 divide-y divide-border border-y border-border">
                  {managementHighlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 py-3 text-[15px] text-fg"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ink/10 text-ink">
                        <Check aria-hidden size={13} strokeWidth={2.6} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7">
                <Link
                  href="/login?redirect=/admin"
                  className={buttonStyles({
                    variant: "secondary",
                    size: "md",
                    className: "w-fit px-5",
                  })}
                >
                  Acessar painel de gestão
                  <ArrowRight aria-hidden size={18} strokeWidth={2.2} />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

