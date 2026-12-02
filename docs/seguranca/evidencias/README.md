# Evidências — Avaliação de Vulnerabilidades e Pentest

Diretório destinado às provas que acompanham o relatório. O documento principal cita cada achado por `arquivo:linha`, o que dispensa captura de tela para a análise estática; os arquivos aqui armazenados cobrem a execução dos PoCs e as saídas de ferramenta.

## Convenção de nomes

`F<achado>-<tipo>-<descricao-curta>.<ext>`

Exemplos:

- `F1-poc-localstorage-token-exposto.png`
- `F1-poc-localstorage-refresh-json.txt`
- `F2-poc-app-atacante-recebe-code.png`
- `F2-poc-pkce-rejeita-troca.txt`
- `F4-poc-acesso-apos-logout.txt`

## Checklist por achado

| Achado | Evidência necessária | Situação |
| --- | --- | --- |
| F1 | Captura do `localStorage` com o objeto de sessão e trecho do JSON contendo `refreshToken` | Pendente de execução |
| F2 | Captura do aplicativo auxiliar recebendo `mobile://` e log da rejeição do PKCE | Pendente de execução |
| F4 | Requisição bem-sucedida com o refresh token após o logout | Pendente de execução |
| F3 | Print da configuração do User Pool Client e da requisição com escopo removido | Pendente de execução |
| F7 | Resposta de preflight com `Access-Control-Allow-Origin: *` | Pendente, exige ambiente controlado |
| F9 | Par `POST /garage/link` com identificador de compra de terceiro | Pendente de autorização e orçamento de 2 requisições |

## Regras de higiene das evidências

1. Mascarar CPF, chassi, e-mail, `accessToken`, `idToken` e `refreshToken` antes de anexar.
2. Não incluir identificadores da conta AWS Academy (account ID, ARN completo, chaves).
3. Preferir texto (`txt`, `json` reduzido) a imagem quando o dado for textual: imagens não são verificáveis por revisão.
4. Registrar data, hora e versão do build em cada evidência.
5. Nenhuma evidência pode ser produzida por varredura ativa contra a API publicada.
