# Plano de Ação — Avaliação de Vulnerabilidades e Pentest (ToyotaTech Mobile)

**Disciplina:** Cibersegurança
**Objeto:** aplicativo mobile ToyotaTech (`apps/mobile`) e backend serverless (`apps/server`)
**Versão:** 1.0
**Status:** aprovado para execução sem tráfego contra a AWS

---

## 1. Objetivo

Produzir os dois entregáveis exigidos pelo Projeto Integrador:

1. **Relatório de Avaliação de Vulnerabilidades** — inventário das vulnerabilidades identificadas no sistema, com categorização.
2. **Pentest** — exploração controlada de duas vulnerabilidades selecionadas do inventário, com análise de impacto e risco.

Ambos consolidados em um único documento PDF, versionado neste repositório.

### 1.1 Vínculo com os critérios de avaliação

| Critério da disciplina | Peso | Onde é atendido neste plano |
| --- | --- | --- |
| Aplicação dos testes automatizados | 20 | Fase 1 (análise estática e de configuração) |
| Execução do pentest | 30 | Fase 2 (PoCs das vulnerabilidades F1 e F2) |
| Qualidade do relatório técnico | 30 | Fase 3 (documento em 7 seções) |
| Discussão e conclusões | 15 | Fase 3, seções 5 e 6 |
| Referências e conformidade técnica | 5 | Fase 3, seção 7 e padronização ABNT |

---

## 2. Restrição crítica: ambiente AWS Academy

O ambiente opera em AWS Academy com limites severos: concorrência total das Lambdas fixada em 9/10, throttle do HTTP API em burst 10 / rate 20 e histórico de **duas suspensões de conta por excesso de requisições (#287)**.

**Decisão de escopo:** nenhuma ferramenta DAST (OWASP ZAP, Nikto, Wapiti, sqlmap, hydra, nmap) será executada contra o endpoint publicado da API nesta versão do plano.

Fundamento: um scan baseline do ZAP gera centenas de requisições em segundos, o que excede o burst de 10 do API Gateway, dispara os limites de taxa do Academy e reproduz exatamente o padrão que causou as suspensões anteriores. O custo do banimento (perda do ambiente de entrega do Projeto Integrador) é desproporcional ao ganho de evidência.

**Substituição adotada:** análise estática de código (SAST) e de infraestrutura como código (IaC), que produz o mesmo inventário de vulnerabilidades sem gerar tráfego. A execução dinâmica fica restrita a prova de conceito local, detalhada na seção 5.

---

## 3. Escopo

### 3.1 Dentro do escopo

| Ativo | Caminho |
| --- | --- |
| Aplicativo mobile (código, configuração, dependências) | `apps/mobile` |
| Infraestrutura e configuração de autenticação | `apps/server/template.yaml` |
| Camada comum de validação e sessão | `apps/server/layers/common/python/common` |
| Pipeline de integração contínua | `.github/workflows` |

### 3.2 Fora do escopo

- Teste de carga, estresse ou fuzzing contra a API publicada.
- Exploração de infraestrutura AWS (conta Academy) e de serviços gerenciados.
- Engenharia social e testes com usuários reais.
- Testes em dispositivos físicos de terceiros.

### 3.3 Superfície de ataque considerada

- **Cliente mobile:** armazenamento de tokens, fluxo OAuth 2.0 / OIDC com Cognito, deep links, tratamento de PII, logs, build web.
- **API:** autenticação por Bearer token, autorização por recurso (`/garage/link`, `/profile`, `/garage/status`), CORS, limites de taxa.
- **Identidade:** configuração do User Pool Client (escopos, callback URLs, fluxos).

---

## 4. Fases de execução

### Fase 0 — Reconhecimento e baseline

| Item | Detalhe |
| --- | --- |
| Tarefas | Mapear rotas, serviços, fluxo de sessão, configuração do Cognito e da API |
| Saída | Inventário de ativos e superfície (seções 3.1 e 3.3) |
| Tráfego externo | Nenhum |
| Status | Concluída |

### Fase 1 — Avaliação de vulnerabilidades (Etapa 1 da disciplina)

| Item | Detalhe |
| --- | --- |
| Tarefas | Revisão estática linha a linha dos serviços, contextos, telas e configuração; revisão do `template.yaml`; verificação de segredos versionados; verificação de dependências e de pipeline |
| Técnicas | Revisão manual assistida, grep direcionado, correlação com CWE e OWASP Top 10 2021 |
| Saída | 13 achados catalogados com severidade, evidência (`arquivo:linha`), impacto e recomendação |
| Tráfego externo | Nenhum |
| Status | Concluída |

### Fase 2 — Pentest das vulnerabilidades selecionadas (Etapa 2 da disciplina)

Seleção: **F1 (tokens em `localStorage` no alvo web)** e **F2 (callback OAuth em scheme custom genérico)** — as duas de maior severidade e as que permitem prova de conceito integralmente local.

| PoC | Procedimento | Tráfego externo | Status |
| --- | --- | --- | --- |
| PoC A — sequestro de callback | Registrar o scheme `mobile://` em build de desenvolvimento; iniciar o fluxo de autorização; observar o recebimento do `code`; repetir a troca do código sem o `code_verifier` para demonstrar a mitigação do PKCE | Navegação ao Hosted UI do Cognito (aguarda autorização) | Pendente |
| PoC B — exfiltração de sessão no web | Exportar o build web, autenticar em ambiente de desenvolvimento, inspecionar `localStorage["toyotatech.auth.session"]` e executar script local que serializa o conteúdo para um endpoint controlado | Requer sessão válida (aguarda autorização) | Pendente |

Enquanto a execução não for autorizada, o relatório apresenta o procedimento completo de reprodução e o resultado esperado, sem afirmar execução.

### Fase 3 — Relatório

| Item | Detalhe |
| --- | --- |
| Tarefas | Redigir as 7 seções exigidas; consolidar evidências; exportar PDF; versionar |
| Seções | 1. Introdução e Justificativa · 2. Objetivos e Escopo · 3. Metodologia · 4. Resultados · 5. Discussão · 6. Conclusão · 7. Referências |
| Ferramenta de PDF | LibreOffice headless (já instalado, sem dependência nova) |
| Saída | `docs/seguranca/Relatorio-Avaliacao-Vulnerabilidades-e-Pentest.md` e `.pdf` |
| Status | Concluída (versão 0.1, sem os PoCs executados) |

### Fase 4 — Apresentação

| Item | Detalhe |
| --- | --- |
| Tarefas | Roteiro de 10 minutos: contexto, metodologia, dois PoCs ao vivo, matriz de risco, mitigações |
| Saída | Roteiro anexado ao relatório |
| Status | Pendente |

---

## 5. Orçamento de chamadas externas

| Cenário | Requisições à AWS | Situação |
| --- | --- | --- |
| Versão atual (F0 a F3) | **0** | Autorizado e executado |
| PoCs locais (F2) | 0 contra a API; navegação ao Hosted UI apenas | Aguarda autorização |
| Prova dinâmica complementar (opcional) | **5 a 7** requisições no total: 3 `POST /auth/check-email` (enumeração de contas) e 2 `POST /garage/link` por conta de teste (verificação de IDOR) | Não autorizada |

Regra de segurança: qualquer execução dinâmica é sequencial, com intervalo mínimo de 1 segundo entre chamadas, sem paralelismo e sem repetição — sempre abaixo do burst de 10 do API Gateway.

---

## 6. Entregáveis

| Arquivo | Conteúdo |
| --- | --- |
| `docs/seguranca/Plano-de-Acao-Seguranca.md` | Este plano |
| `docs/seguranca/Relatorio-Avaliacao-Vulnerabilidades-e-Pentest.md` | Relatório completo (fonte) |
| `docs/seguranca/Relatorio-Avaliacao-Vulnerabilidades-e-Pentest.pdf` | Relatório para entrega |
| `docs/seguranca/evidencias/` | Capturas de tela, saídas de ferramenta e trechos de código citados |

Nenhum arquivo de código-fonte, configuração ou pipeline é alterado por este plano.

---

## 7. Critérios de aceite

- [ ] Inventário com no mínimo 10 achados categorizados por severidade, CWE e OWASP Top 10.
- [ ] Cada achado com evidência rastreável em `arquivo:linha`.
- [ ] Dois achados selecionados com procedimento de reprodução passo a passo.
- [ ] Relatório com as 7 seções exigidas, em PDF, no repositório.
- [x] Capa com nome completo dos integrantes, turma e semestre.
- [ ] Nenhuma requisição contra a API publicada durante a produção.
- [ ] Discussão com interpretação crítica e sugestões de mitigação priorizadas.

---

## 8. Riscos e mitigações

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Banimento da conta AWS Academy por tráfego de scan | Alta, se DAST for executado | Crítico | Escopo sem DAST; orçamento de chamadas declarado e limitado |
| PoC não executado até a apresentação | Média | Alto | Procedimento já documentado; execução depende de uma única autorização |
| Dados de PII expostos em evidências | Média | Alto | Mascarar CPF, chassi, e-mail e tokens em todas as capturas |
| Relatório avaliado como teórico | Média | Alto | Executar os dois PoCs locais antes da entrega |
| Divergência entre relatório e apresentação | Baixa | Médio | Roteiro derivado do mesmo documento |

---

## 9. Cronograma sugerido

| Etapa | Duração |
| --- | --- |
| Fases 0 e 1 | Concluídas |
| Fase 3 — redação e PDF | Concluída (v0.1) |
| Fase 2 — execução dos PoCs | 1 sessão de 2 h, após autorização |
| Revisão do relatório com resultados dos PoCs | 1 h |
| Fase 4 — ensaio da apresentação | 1 h |

---

## 10. Pendências

1. Autorizar a execução da Fase 2 para converter os PoCs de "pendente" em "executado".
2. Anexar as capturas de tela em `docs/seguranca/evidencias/`.
