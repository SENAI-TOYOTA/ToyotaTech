import assert from "node:assert/strict";

import { createLocalBackendServer } from "./mock-backend.mjs";

const useLocalServer = process.argv.includes("--local");
const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const ingestKey = process.env.INGEST_KEY?.trim() || "local-ingest-key";

async function runSuite(baseUrl) {
  const results = [];

  async function test(name, fn) {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`PASS  ${name}`);
    } catch (error) {
      results.push({ name, ok: false, error });
      console.error(`FAIL  ${name}:`, error instanceof Error ? error.message : error);
    }
  }

  let clienteToken = "";
  let clienteRefresh = "";
  let adminToken = "";

  await test("GET /health responde 200", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, "ok");
  });

  await test("OPTIONS /garage/current expõe CORS e Retry-After", async () => {
    const res = await fetch(`${baseUrl}/garage/current`, { method: "OPTIONS" });
    assert.equal(res.status, 204);
    assert.match(res.headers.get("access-control-expose-headers") || "", /Retry-After/i);
  });

  await test("POST /auth/check-email reconhece conta existente", async () => {
    const res = await fetch(`${baseUrl}/auth/check-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "cliente@toyota.com.br" }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.exists, true);
  });

  await test("POST /auth/register cria conta nova e rejeita duplicada com 409", async () => {
    const uniqueEmail = `qa.${Date.now()}@toyota.com.br`;
    const first = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: uniqueEmail,
        password: "Password123",
        name: "QA Toyota",
      }),
    });
    assert.equal(first.status, 200);

    const dup = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: uniqueEmail,
        password: "Password123",
        name: "QA Toyota",
      }),
    });
    assert.equal(dup.status, 409);
  });

  await test("POST /auth/login rejeita senha inválida com 401", async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "cliente@toyota.com.br",
        password: "WrongPassword1",
      }),
    });
    assert.equal(res.status, 401);
  });

  await test("POST /auth/login retorna 429 com Retry-After quando limitado", async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "ratelimit@toyota.com.br",
        password: "Toyota2026",
      }),
    });
    assert.equal(res.status, 429);
    assert.equal(res.headers.get("retry-after"), "15");
    const data = await res.json();
    assert.equal(data.retryAfter, 15);
  });

  await test("POST /auth/login autentica perfil cliente com JWT e refreshToken", async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "cliente@toyota.com.br",
        password: "Toyota2026",
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.accessToken);
    assert.ok(data.refreshToken);
    assert.equal(data.user.role, "cliente");
    clienteToken = data.accessToken;
    clienteRefresh = data.refreshToken;
  });

  await test("POST /auth/login autentica perfil admin com role admin", async () => {
    const res = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@toyota.com.br",
        password: "Toyota2026",
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.accessToken);
    assert.equal(data.user.role, "admin");
    adminToken = data.accessToken;
  });

  await test("GET /me bloqueia sem token (401) e valida com Bearer token (200)", async () => {
    const unauth = await fetch(`${baseUrl}/me`);
    assert.equal(unauth.status, 401);

    const auth = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${clienteToken}` },
    });
    assert.equal(auth.status, 200);
    const data = await auth.json();
    assert.equal(data.user.email, "cliente@toyota.com.br");
    assert.equal(data.user.role, "cliente");
  });

  await test("GET/PUT /profile lê, atualiza nome e protege CPF já vinculado (409)", async () => {
    const read = await fetch(`${baseUrl}/profile`, {
      headers: { Authorization: `Bearer ${clienteToken}` },
    });
    assert.equal(read.status, 200);

    const update = await fetch(`${baseUrl}/profile`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${clienteToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fullName: "Cliente Toyota QA" }),
    });
    assert.equal(update.status, 200);
    const updated = await update.json();
    assert.equal(updated.profile.fullName, "Cliente Toyota QA");

    const cpfConflict = await fetch(`${baseUrl}/profile`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${clienteToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cpf: "11122233344" }),
    });
    assert.equal(cpfConflict.status, 409);
  });

  await test("GET /garage/current retorna contrato completo da garagem", async () => {
    const res = await fetch(`${baseUrl}/garage/current`, {
      headers: { Authorization: `Bearer ${clienteToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.garage?.vehicle?.chassi);
    assert.ok(Array.isArray(data.garage?.documents));
    assert.ok(Array.isArray(data.garage?.tracking?.steps));
  });

  await test("POST /garage/ingest exige X-Ingest-Key e atualiza GET /garage/status", async () => {
    const rejected = await fetch(`${baseUrl}/garage/ingest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: { chassi: "9BRB29BE0T0048210", etapa: "Inspeção de Qualidade" } }),
    });
    assert.equal(rejected.status, 401);

    const ingested = await fetch(`${baseUrl}/garage/ingest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Ingest-Key": ingestKey,
      },
      body: JSON.stringify({
        measurement: "linha",
        tags: {
          chassi: "9BRB29BE0T0048210",
          etapa: "Teste de qualidade",
          status: "Iniciado",
        },
        fields: { posicao_linha: 3, tempo_etapa: 12, falha: 0, retrabalho: 0 },
        time: new Date().toISOString(),
      }),
    });
    assert.equal(ingested.status, 200);

    const statusRes = await fetch(
      `${baseUrl}/garage/status?chassi=9BRB29BE0T0048210`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
      },
    );
    assert.equal(statusRes.status, 200);
    const statusData = await statusRes.json();
    assert.equal(statusData.tracking.currentStepIndex, 3);
    assert.equal(statusData.tracking.stage, "Inspeção de Qualidade");
  });

  await test("POST /auth/refresh emite novo accessToken válido", async () => {
    const res = await fetch(`${baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: clienteRefresh }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.accessToken);
  });

  await test("POST /chatbot responde com contexto do veículo", async () => {
    const res = await fetch(`${baseUrl}/chatbot`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clienteToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: "Qual o status do meu Corolla?" }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.match(data.reply, /Corolla Altis/);
  });

  const failed = results.filter((r) => !r.ok);
  console.log(
    `\nResumo: ${results.length - failed.length}/${results.length} testes passaram.`,
  );
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

async function main() {
  if (useLocalServer) {
    const server = createLocalBackendServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 4000;
    try {
      await runSuite(`http://127.0.0.1:${port}`);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
    return;
  }

  const targetUrl = (configuredUrl || "http://127.0.0.1:4000").replace(/\/$/, "");
  await runSuite(targetUrl);
}

await main();
