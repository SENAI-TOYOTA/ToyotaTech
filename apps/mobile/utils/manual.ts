export type ManualTabId =
  | "painel"
  | "pneus"
  | "oleo"
  | "emergencias"
  | "tracao"
  | "seguranca"
  | "especificacoes";

export type AlertSeverity = "info" | "warning" | "danger";

export interface ManualItem {
  title: string;
  description: string;
  badge?: string;
  severity?: AlertSeverity;
  steps?: string[];
}

export interface ManualSection {
  id: string;
  title: string;
  subtitle?: string;
  items: ManualItem[];
}

export interface ManualTab {
  id: ManualTabId;
  order: number;
  tag: string;
  title: string;
  subtitle: string;
  sections: ManualSection[];
}

export const HILUX_MANUAL_VEHICLE_LABEL =
  "Toyota Hilux SRX 2025 (2.8 Turbo Diesel)";

export const MANUAL_TABS: ManualTab[] = [
  {
    id: "painel",
    order: 1,
    tag: "1. Luzes do Painel",
    title: "Luzes do Painel (Alertas)",
    subtitle: "Guia rápido de cores e principais luzes de advertência",
    sections: [
      {
        id: "guia-cores",
        title: "Guia rápido de cores",
        items: [
          {
            title: "Verde / Azul",
            badge: "Informativo",
            severity: "info",
            description:
              "Informativo (sistema em funcionamento normal, como farol alto ou seta).",
          },
          {
            title: "Amarelo / Âmbar",
            badge: "Atenção",
            severity: "warning",
            description:
              "Atenção (indica necessidade de verificação ou manutenção em breve; dirija com cautela).",
          },
          {
            title: "Vermelho",
            badge: "Perigo",
            severity: "danger",
            description:
              "Perigo (pare o veículo em local seguro assim que possível e desligue o motor se necessário).",
          },
        ],
      },
      {
        id: "principais-alertas",
        title: "Principais alertas",
        items: [
          {
            title: "Pressão do Óleo",
            badge: "Vermelha",
            severity: "danger",
            description:
              "Baixa pressão de lubrificação. Pare imediatamente e desligue o motor para evitar danos graves.",
          },
          {
            title: "Temperatura do Motor",
            badge: "Vermelha",
            severity: "danger",
            description:
              "Superaquecimento. Pare o veículo, mantenha o capô fechado até esfriar e verifique o nível do líquido de arrefecimento.",
          },
          {
            title: "Bateria / Sistema de Carga",
            badge: "Vermelha",
            severity: "danger",
            description:
              "Falha no alternador ou bateria. Desligue itens elétricos não essenciais (ar-condicionado, som) e procure assistência.",
          },
          {
            title: "Freio / Fluido de Freio",
            badge: "Vermelha",
            severity: "danger",
            description:
              "Freio de estacionamento acionado ou nível baixo do fluido de freio. Se permanecer acesa com o freio solto, pare com segurança.",
          },
          {
            title: "Airbag / SRS",
            badge: "Vermelha",
            severity: "danger",
            description:
              "Falha no sistema de airbags ou pré-tensionadores dos cintos. Procure uma concessionária.",
          },
          {
            title: "Injeção / Motor",
            badge: "Amarela",
            severity: "warning",
            description:
              "Falha no gerenciamento eletrônico do motor. É possível rodar com cuidado até uma oficina, evitando altas rotações.",
          },
          {
            title: "Filtro DPF",
            badge: "Amarela",
            severity: "warning",
            description:
              "Filtro de partículas diesel acumulando fuligem. Mantenha condução contínua em estrada/velocidade constante para concluir a regeneração.",
          },
          {
            title: "Arla 32 / AdBlue",
            badge: "Amarela",
            severity: "warning",
            description:
              "Nível baixo do reagente. Abasteça o quanto antes — se o reservatório zerar, o sistema bloqueará novas partidas do motor.",
          },
          {
            title: "ABS / Controle de Estabilidade",
            badge: "Amarela",
            severity: "warning",
            description:
              "Falha nos assistentes eletrônicos de frenagem ou tração. Os freios convencionais continuam funcionando, mas sem assistência eletrônica.",
          },
          {
            title: "Pressão dos Pneus - TPMS",
            badge: "Amarela",
            severity: "warning",
            description:
              "Um ou mais pneus estão com pressão abaixo do recomendado. Calibre os pneus frios e verifique possíveis furos.",
          },
        ],
      },
    ],
  },
  {
    id: "pneus",
    order: 2,
    tag: "2. Pneus e Estepe",
    title: "Pneus, Calibragem e Estepe",
    subtitle: "Medida original, pressão recomendada, estepe e reset do TPMS",
    sections: [
      {
        id: "calibragem-medida",
        title: "Especificações e Calibragem",
        items: [
          {
            title: "Medida original",
            badge: "265/60 R18",
            description: "265/60 R18 (incluindo o pneu estepe).",
          },
          {
            title: "Calibragem recomendada",
            badge: "29 PSI (frios)",
            description:
              "Sempre calibre com os pneus frios. A referência padrão para uso normal é de 29 PSI. Para rodar com a caçamba carregada ou reboque, consulte a tabela de pressão na etiqueta da coluna da porta do motorista.",
          },
        ],
      },
      {
        id: "estepe-tpms",
        title: "Procedimentos",
        items: [
          {
            title: "Troca do estepe",
            description:
              "Siga a ordem abaixo para remover o estepe e elevar o veículo com segurança:",
            steps: [
              "O estepe fica fixado sob a parte traseira da caçamba.",
              "Utilize a haste e a chave do kit de ferramentas (localizado atrás/abaixo do banco traseiro) no orifício acima do para-choque traseiro para girar e baixar o pneu até o chão.",
              "Apoie o macaco exclusivamente nos pontos reforçados do chassi indicados sob as longarinas (nunca na carroceria ou lataria).",
            ],
          },
          {
            title: "Reset do alerta de pressão (TPMS)",
            description:
              "Após calibrar todos os pneus corretamente, acesse as configurações no computador de bordo (painel de instrumentos) ou pressione o botão de reset do TPMS até a luz piscar e apagar.",
          },
        ],
      },
    ],
  },
  {
    id: "oleo",
    order: 3,
    tag: "3. Óleo e Fluidos",
    title: "Óleo, Fluidos e Combustível",
    subtitle: "Lubrificante 5W-30 ACEA C2, Diesel S10, Arla 32 e filtro DPF",
    sections: [
      {
        id: "oleo-combustivel",
        title: "Óleo do Motor e Combustível",
        items: [
          {
            title: "Óleo do motor",
            badge: "5W-30 ACEA C2 • 7,9 L",
            description:
              "Especificação: 100% Sintético 5W-30, norma mínima ACEA C2 (baixo teor de cinzas — obrigatório para preservar o filtro DPF). Capacidade: Aproximadamente 7,9 litros (considerando a troca do filtro de óleo).",
          },
          {
            title: "Combustível",
            badge: "Diesel S10 • 80 L",
            description:
              "Tipo: Exclusivamente Diesel S10. Capacidade do tanque: 80 litros.",
          },
        ],
      },
      {
        id: "arla-dpf-fluidos",
        title: "Emissões e Outros Fluidos",
        items: [
          {
            title: "Arla 32 (AdBlue)",
            badge: "ISO 22241",
            severity: "warning",
            description:
              "Utilizar sempre Arla 32 certificado (norma ISO 22241). Nunca misturar Arla 32 no tanque de diesel. Atenção: Ignorar os avisos de nível baixo até zerar o reservatório impede o carro de dar partida novamente até que o fluido seja reposto.",
          },
          {
            title: "Regeneração do Filtro DPF",
            badge: "Acima de 60 km/h",
            description:
              "Processo automático que queima a fuligem acumulada no escapamento. Caso o aviso acenda, evite desligar o motor durante o ciclo e, se possível, rode em velocidade constante (acima de 60 km/h) por cerca de 15 a 20 minutos até o alerta apagar.",
          },
          {
            title: "Outros fluidos",
            description:
              "Verificar periodicamente o nível do líquido de arrefecimento (sempre com o motor frio), fluido de freio, fluido da direção hidráulica e água do lavador do para-brisa.",
          },
        ],
      },
    ],
  },
  {
    id: "emergencias",
    order: 4,
    tag: "4. Emergências",
    title: "Emergências do Dia a Dia",
    subtitle: "Smart Key sem bateria, partida auxiliar, fusíveis e guincho",
    sections: [
      {
        id: "partida-emergencia",
        title: "Chave e Bateria",
        items: [
          {
            title: "Chave presencial (Smart Key) sem bateria",
            description:
              "Procedimento para abrir e ligar a Hilux quando a pilha da chave descarregar:",
            steps: [
              "Abrir a porta: Pressione a trava lateral da chave e puxe a lâmina metálica embutida para destrancar manualmente a porta do motorista.",
              "Dar partida: Pise no pedal de freio e encoste a parte traseira da chave (lado do emblema Toyota) diretamente no botão Start/Stop até ouvir o bipe e acender o painel; em seguida, aperte o botão para ligar o motor.",
            ],
          },
          {
            title: 'Bateria arriada (Partida auxiliar / "Chupeta")',
            description:
              "Ordem segura de conexão dos cabos de partida auxiliar:",
            steps: [
              "Desligue faróis, ar-condicionado e som de ambos os veículos.",
              "Conecte o cabo vermelho (+) no polo positivo da bateria descarregada e depois no positivo da bateria auxiliar.",
              "Conecte o cabo preto (-) no polo negativo da bateria auxiliar e a outra ponta em uma parte metálica sem pintura do chassi/motor da Hilux (longe da bateria).",
              "Dê partida no carro auxiliar, aguarde alguns minutos e ligue a Hilux. Remova os cabos na ordem inversa.",
            ],
          },
        ],
      },
      {
        id: "fusiveis-guincho",
        title: "Fusíveis e Reboque",
        items: [
          {
            title: "Caixa de fusíveis",
            description:
              "O veículo possui duas caixas principais — uma no cofre do motor e outra no interior do veículo (abaixo do painel, lado do motorista). O mapa com a função de cada fusível (tomada 12V, multimídia, faróis, limpadores) fica impresso na parte interna das tampas.",
          },
          {
            title: "Reboque / Guincho",
            badge: "Guincho Plataforma",
            severity: "danger",
            description:
              "Por ser um veículo 4x4 automático, o transporte deve ser feito preferencialmente em guincho plataforma (com as quatro rodas fora do chão) para evitar danos graves à transmissão e ao sistema de tração.",
          },
        ],
      },
    ],
  },
  {
    id: "tracao",
    order: 5,
    tag: "5. Tração 4x4",
    title: "Tração 4x4 e Off-Road",
    subtitle: "Modos H2, H4 e L4, bloqueio de diferencial e assistentes",
    sections: [
      {
        id: "seletor-tracao",
        title: "Seletor de tração",
        items: [
          {
            title: "H2 (4x2 Traseira)",
            badge: "Asfalto / Cidade",
            description:
              "Uso normal em asfalto seco, estradas pavimentadas e cidade. Garante menor consumo e evita desgaste dos componentes.",
          },
          {
            title: "H4 (4x4 Alta)",
            badge: "Até 100 km/h",
            description:
              "Uso em estradas de terra, lama leve, areia ou piso muito escorregadio. Pode ser engatada com o carro em movimento (em linha reta e abaixo de 100 km/h). Nunca use em asfalto seco.",
          },
          {
            title: "L4 (4x4 Reduzida)",
            badge: "Parado em N",
            severity: "warning",
            description:
              "Uso severo em subidas/descidas íngremes, atoleiros ou reboque pesado fora de estrada. Regra obrigatória: Pare totalmente o veículo, coloque o câmbio automático em N (Neutro) e só então gire o seletor para L4.",
          },
        ],
      },
      {
        id: "assistentes-offroad",
        title: "Assistentes e modos de condução",
        items: [
          {
            title: "DAC (Assistente de Descida)",
            description:
              "Mantém velocidade baixa e controlada automaticamente em descidas íngremes sem precisar pisar no freio (funciona com a tração em L4).",
          },
          {
            title: "Bloqueio do Diferencial Traseiro",
            description:
              "Usar apenas em situações extremas de atolamento (com o veículo parado ou em baixíssima velocidade) e desativar logo após sair do obstáculo.",
          },
          {
            title: "Modos Eco / Power",
            description:
              "Eco suaviza a resposta do acelerador e do ar-condicionado para economizar combustível; Power deixa as respostas de acelerador e trocas de marcha mais rápidas para ultrapassagens e subidas.",
          },
        ],
      },
    ],
  },
  {
    id: "seguranca",
    order: 6,
    tag: "6. Segurança e Multimídia",
    title: "Segurança (Toyota Safety Sense) e Multimídia",
    subtitle: "Assistentes ativos de condução e conectividade",
    sections: [
      {
        id: "tss",
        title: "Toyota Safety Sense (Assistentes de Condução)",
        items: [
          {
            title: "ACC (Piloto Automático Adaptativo)",
            description:
              "Mantém a velocidade programada e ajusta automaticamente a distância para o veículo da frente. A distância pode ser regulada pelo botão no volante.",
          },
          {
            title: "LDA (Alerta de Mudança de Faixa)",
            description:
              "Emite alerta sonoro/visual ao sair da faixa sem dar seta. A sensibilidade ou ativação pode ser ajustada pelo computador de bordo.",
          },
          {
            title: "PCS (Sistema de Pré-Colisão)",
            description:
              "Alerta o motorista e pode acionar frenagem automática de emergência em risco de colisão frontal.",
          },
        ],
      },
      {
        id: "multimidia",
        title: "Central Multimídia",
        items: [
          {
            title: "Android Auto e Apple CarPlay",
            description:
              "Conecte via cabo USB na porta dedicada do console ou via conexão sem fio (pareando pelo menu de Bluetooth/Dispositivos).",
          },
          {
            title: "Comandos no volante",
            description:
              "Controle de volume, troca de faixas, atendimento de chamadas e acionamento do assistente de voz do celular.",
          },
        ],
      },
    ],
  },
  {
    id: "especificacoes",
    order: 7,
    tag: "7. Revisões e Capacidades",
    title: "Revisões, Capacidades e Especificações Rápidas",
    subtitle: "Intervalos de manutenção, garantia Toyota 10, carga e reboque",
    sections: [
      {
        id: "revisoes-garantia",
        title: "Manutenção e Garantia",
        items: [
          {
            title: "Plano de revisões",
            badge: "10.000 km ou 12 meses",
            description:
              "A cada 10.000 km ou 12 meses (o que ocorrer primeiro). Inclui troca de óleo, filtros (óleo, ar do motor, combustível e cabine) e inspeção de freios, suspensão e fluidos conforme a quilometragem.",
          },
          {
            title: "Garantia",
            badge: "Até 10 anos (Toyota 10)",
            description:
              "5 anos de garantia de fábrica (sem limite de quilometragem para uso particular), com possibilidade de extensão para até 10 anos ou 200.000 km pelo programa Toyota 10, mantendo as revisões periódicas na rede autorizada.",
          },
          {
            title: "Reset do aviso de manutenção",
            description:
              "Realizado pelo menu de configurações do painel de instrumentos (computador de bordo) após a conclusão da revisão.",
          },
        ],
      },
      {
        id: "capacidades-reposicao",
        title: "Capacidade de Carga, Reboque e Reposição",
        items: [
          {
            title: "Capacidade de carga e reboque",
            badge: "Até 3.500 kg",
            description:
              "Carga útil (caçamba + ocupantes): Aproximadamente 1.000 kg. Reboque sem freio: Até 750 kg. Reboque com freio: Até 3.500 kg.",
          },
          {
            title: "Itens de reposição rápida",
            description:
              "Palhetas do limpador de para-brisa: verificar desgaste a cada 6 a 12 meses (substituir se deixarem riscos ou trepidarem). Faróis e lanternas em LED (versão SRX): em caso de falha nos conjuntos de LED selados, a substituição deve ser verificada em oficina especializada/concessionária.",
          },
        ],
      },
    ],
  },
];

export function resolveManualTabId(raw?: string | string[]): ManualTabId {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const found = MANUAL_TABS.find((tab) => tab.id === value);
  return found ? found.id : "painel";
}
