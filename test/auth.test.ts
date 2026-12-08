import assert from "node:assert/strict";
import { mock, describe, it, before, beforeEach, afterEach } from "node:test";
import { login, registerUser, storeLogin } from "../src/lib/api/auth";
import { describeApiError, isApiError } from "../src/lib/api/errors";
import { clearSession, readSession, updateSession } from "../src/lib/api/session";
import { nextFarmChoice, readLogin, readRegister } from "../src/lib/auth-form";
import { apiCopy } from "../src/lib/copy/api";
import { authCopy } from "../src/lib/copy/auth";
import { fieldLabel, validation } from "../src/lib/copy/validation";
import { requirePassword } from "../src/lib/fields";
import { readReturn, rememberReturn, safeReturnPath } from "../src/lib/return-path";

const FARM_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const FARM_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const LOGIN_URL = "http://127.0.0.1:9/api/v1/auth/login";
const REGISTER_URL = "http://127.0.0.1:9/api/v1/governance/users";

type Call = { url: string; method: string; headers: Headers; body: unknown };

const calls: Call[] = [];
let reply: { status: number; body: unknown } = { status: 200, body: {} };

describe("login y registro", () => {
  before(() => {
    const local = new Map<string, string>();
    const sessionStore = new Map<string, string>();
    const storage = (map: Map<string, string>) => ({
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => {
        map.set(key, value);
      },
      removeItem: (key: string) => {
        map.delete(key);
      },
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: storage(local),
        sessionStorage: storage(sessionStore),
        addEventListener() {},
        removeEventListener() {},
      },
    });
  });

  beforeEach(() => {
    calls.length = 0;
    clearSession();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        headers,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return new Response(JSON.stringify(reply.body), {
        status: reply.status,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
  });

  afterEach(() => {
    mock.timers.reset();
  });

  it("recorta el usuario, deja la contraseña intacta y exige un UUID de finca solo si se indica", () => {
    assert.equal(
      readLogin({ username: "  encargado  ", password: "  clave  ", farmId: "  " }).username,
      "encargado",
    );
    assert.equal(readLogin({ username: "encargado", password: "  clave  ", farmId: "" }).password, "  clave  ");
    assert.deepEqual(readLogin({ username: "encargado", password: "clave", farmId: "" }), {
      username: "encargado",
      password: "clave",
    });
    assert.equal(
      readLogin({ username: "encargado", password: "clave", farmId: `  ${FARM_A.toUpperCase()}  ` }).farm_id,
      FARM_A,
    );
    assert.throws(() => readLogin({ username: " ", password: "clave", farmId: "" }), {
      message: validation.username,
    });
    assert.throws(() => readLogin({ username: "a".repeat(65), password: "clave", farmId: "" }), {
      message: validation.username,
    });
    assert.throws(() => readLogin({ username: "encargado", password: "clave", farmId: "finca" }), {
      message: validation.uuid(fieldLabel.loginFarm),
    });
  });

  it("rechaza contraseñas fuera de 4–72 caracteres o de más de 72 bytes", () => {
    assert.equal(requirePassword("a".repeat(4)), "a".repeat(4));
    assert.equal(requirePassword("a".repeat(72)), "a".repeat(72));
    assert.equal(requirePassword("é".repeat(36)), "é".repeat(36));
    assert.throws(() => requirePassword("abc"), { message: validation.passwordLength });
    assert.throws(() => requirePassword("a".repeat(73)), { message: validation.passwordLength });
    assert.equal(requirePassword(`${"a".repeat(70)}é`), `${"a".repeat(70)}é`);
    assert.throws(() => requirePassword(`${"a".repeat(71)}é`), { message: validation.passwordBytes });
  });

  it("normaliza el correo a minúsculas y omite el teléfono vacío", () => {
    const body = readRegister({
      username: "  Nuevo  ",
      password: "clave",
      fullName: "  Ana Pérez  ",
      email: "  Ana@Campo.TEST  ",
      phone: "   ",
    });
    assert.deepEqual(body, {
      username: "Nuevo",
      password: "clave",
      full_name: "Ana Pérez",
      email: "ana@campo.test",
    });
    assert.equal(
      readRegister({
        username: "Nuevo",
        password: "clave",
        fullName: "Ana Pérez",
        email: "ana@campo.test",
        phone: " 300123 ",
      }).phone,
      "300123",
    );
    assert.throws(
      () =>
        readRegister({
          username: "Nuevo",
          password: "clave",
          fullName: "   ",
          email: "ana@campo.test",
          phone: "",
        }),
      { message: validation.fullNameRequired },
    );
    assert.throws(
      () =>
        readRegister({
          username: "Nuevo",
          password: "clave",
          fullName: "Ana Pérez",
          email: "correo-invalido",
          phone: "",
        }),
      { message: validation.email },
    );
  });

  it("guarda token y finca tras 200 sin pedir Authorization ni X-Farm-ID", async () => {
    reply = {
      status: 200,
      body: {
        access_token: "token-de-sesion",
        token_type: "bearer",
        expires_in: 3600,
        user_id: "encargado",
        profile_id: FARM_A,
        farm_id: FARM_B,
        role: "ADMIN",
        permissions: ["governance.users.read"],
      },
    };
    const result = await login({ username: "encargado", password: "clave" });
    storeLogin(result);
    const call = calls[0];
    assert.equal(call?.url, LOGIN_URL);
    assert.equal(call?.method, "POST");
    assert.equal(call?.headers.has("Authorization"), false);
    assert.equal(call?.headers.has("X-Farm-ID"), false);
    assert.equal(call?.headers.has("X-Idempotency-Key"), false);
    assert.deepEqual(call?.body, { username: "encargado", password: "clave" });
    assert.deepEqual(readSession(), { accessToken: "token-de-sesion", farmId: FARM_B });
    const status = authCopy.signedIn(result.user_id, result.role);
    assert.equal(status.includes("token-de-sesion"), false);
    assert.match(status, /encargado/);
    assert.match(status, /ADMIN/);
  });

  it("conserva la sesión ante 401 de login y muestra el detalle en español", async () => {
    updateSession({ accessToken: "token-previo", farmId: FARM_A });
    reply = { status: 401, body: { detail: "Credenciales inválidas" } };
    await assert.rejects(() => login({ username: "encargado", password: "clave" }), (error: unknown) => {
      assert.equal(isApiError(error) && error.status, 401);
      assert.equal(describeApiError(error), "401. Credenciales inválidas");
      return true;
    });
    assert.equal(calls[0]?.headers.has("Authorization"), false);
    assert.deepEqual(readSession(), { accessToken: "token-previo", farmId: FARM_A });
  });

  it("muestra 403 de finca, acceso, contrato y rol sin borrar el token", async () => {
    const details = [
      "El usuario no tiene una finca asignada",
      "El usuario no tiene acceso a esa finca",
      "El usuario no tiene un contrato vigente en la finca",
      "El contrato está bloqueado",
      "El usuario no tiene un rol en la finca",
    ];
    for (const detail of details) {
      updateSession({ accessToken: "token-previo", farmId: FARM_A });
      reply = { status: 403, body: { detail } };
      await assert.rejects(() => login({ username: "encargado", password: "clave", farm_id: FARM_A }), (error: unknown) => {
        assert.equal(describeApiError(error), `403. ${detail}`);
        return true;
      });
      assert.equal(readSession()?.accessToken, "token-previo");
    }
  });

  it("ante 409 deja elegir una finca y reenvía usuario y contraseña", async () => {
    const detail = `Indica farm_id. El usuario pertenece a varias fincas: ${FARM_B}, ${FARM_A}`;
    reply = { status: 409, body: { detail } };
    await assert.rejects(() => login({ username: "encargado", password: "clave" }), (error: unknown) => {
      assert.equal(isApiError(error) && error.detail, detail);
      assert.equal(describeApiError(error), `409. ${detail}`);
      return true;
    });
    const first = nextFarmChoice(detail, "");
    assert.deepEqual(first.farms, [FARM_B, FARM_A]);
    assert.equal(first.choice, FARM_B);
    assert.deepEqual(nextFarmChoice(detail, FARM_A), { farms: [FARM_B, FARM_A], choice: FARM_A });
    calls.length = 0;
    reply = {
      status: 200,
      body: {
        access_token: "token-de-sesion",
        token_type: "bearer",
        expires_in: 3600,
        user_id: "encargado",
        profile_id: FARM_A,
        farm_id: FARM_B,
        role: "ADMIN",
        permissions: [],
      },
    };
    const body = readLogin({ username: "  encargado  ", password: "clave", farmId: first.choice });
    const result = await login(body);
    storeLogin(result);
    assert.deepEqual(calls[0]?.body, { username: "encargado", password: "clave", farm_id: FARM_B });
    assert.equal(readSession()?.farmId, FARM_B);
  });

  it("traduce un 422 de validación", async () => {
    reply = {
      status: 422,
      body: {
        detail: [
          {
            loc: ["body", "email"],
            msg: "Value error, El correo no es válido",
            type: "value_error",
          },
        ],
      },
    };
    await assert.rejects(() => login({ username: "encargado", password: "clave" }), (error: unknown) => {
      assert.equal(isApiError(error) && error.status, 422);
      assert.match(describeApiError(error), /El correo no es válido/);
      return true;
    });
  });

  it("informa corte de red y timeout", async () => {
    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    await assert.rejects(() => login({ username: "encargado", password: "clave" }), (error: unknown) => {
      assert.equal(describeApiError(error), apiCopy.offline);
      return true;
    });

    mock.timers.enable({ apis: ["setTimeout"] });
    globalThis.fetch = ((_: RequestInfo | URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted", "AbortError"));
        });
      })) as typeof fetch;
    const pending = login({ username: "encargado", password: "clave" });
    mock.timers.tick(20_000);
    await assert.rejects(pending, (error: unknown) => {
      assert.equal(describeApiError(error), apiCopy.timedOut);
      return true;
    });
  });

  it("crea el perfil con Bearer y X-Farm-ID, sin X-Idempotency-Key, y no reemplaza la sesión", async () => {
    updateSession({ accessToken: "token-admin", farmId: FARM_A });
    reply = {
      status: 201,
      body: {
        id: FARM_B,
        auth_user_id: "nuevo",
        full_name: "Ana Pérez",
        email: "ana@campo.test",
        phone: null,
        is_active: true,
      },
    };
    const profile = await registerUser({
      username: "nuevo",
      password: "clave",
      full_name: "Ana Pérez",
      email: "ana@campo.test",
    });
    const call = calls[0];
    assert.equal(call?.url, REGISTER_URL);
    assert.equal(call?.headers.get("Authorization"), "Bearer token-admin");
    assert.equal(call?.headers.get("X-Farm-ID"), FARM_A);
    assert.equal(call?.headers.has("X-Idempotency-Key"), false);
    assert.equal(profile.auth_user_id, "nuevo");
    assert.equal(profile.email, "ana@campo.test");
    const status = `${authCopy.profileCreated(profile.auth_user_id, profile.email)} ${authCopy.needsGovernance}`;
    assert.match(status, /nuevo/);
    assert.match(status, /ana@campo.test/);
    assert.match(status, /rol y un contrato vigentes/);
    assert.equal(status.includes("clave"), false);
    assert.deepEqual(readSession(), { accessToken: "token-admin", farmId: FARM_A });
  });

  it("en el registro un 401 limpia solo el token y un 409 muestra el detalle", async () => {
    updateSession({ accessToken: "token-admin", farmId: FARM_A });
    reply = { status: 401, body: { detail: "La sesión no es válida" } };
    await assert.rejects(
      () =>
        registerUser({
          username: "nuevo",
          password: "clave",
          full_name: "Ana Pérez",
          email: "ana@campo.test",
        }),
      (error: unknown) => {
        assert.equal(describeApiError(error), "401. La sesión no es válida");
        return true;
      },
    );
    assert.deepEqual(readSession(), { accessToken: null, farmId: FARM_A });

    updateSession({ accessToken: "token-admin", farmId: FARM_A });
    reply = { status: 409, body: { detail: "El correo ya existe" } };
    await assert.rejects(
      () =>
        registerUser({
          username: "nuevo",
          password: "clave",
          full_name: "Ana Pérez",
          email: "ana@campo.test",
        }),
      (error: unknown) => {
        assert.equal(describeApiError(error), "409. El correo ya existe");
        return true;
      },
    );
    assert.equal(readSession()?.accessToken, "token-admin");
  });

  it("recuerda solo rutas internas y vuelve al inicio o a la última sección", () => {
    const memory = {
      value: null as string | null,
      getItem() {
        return this.value;
      },
      setItem(_key: string, value: string) {
        this.value = value;
      },
    };
    assert.equal(safeReturnPath("/login"), null);
    assert.equal(safeReturnPath("/register", "?token=secreto"), null);
    assert.equal(safeReturnPath("/inventory", "?seccion=existencias&token=secreto"), "/inventory");
    assert.equal(safeReturnPath("/inventory", "?seccion=existencias"), "/inventory?seccion=existencias");
    assert.equal(safeReturnPath("https://evil.example"), null);
    rememberReturn("/login", "", memory);
    assert.equal(memory.value, null);
    rememberReturn("/inventory", "?seccion=existencias", memory);
    assert.equal(readReturn(memory.value), "/inventory?seccion=existencias");
    assert.equal(readReturn("/"), "/");
    assert.equal(readReturn("//evil.example"), null);
    assert.equal(readReturn("https://evil.example/inventory"), null);
    const back = readReturn(memory.value);
    const destination = !back || back === "/" ? "/" : back;
    assert.equal(destination, "/inventory?seccion=existencias");
    memory.value = "/";
    const home = readReturn(memory.value);
    assert.equal(!home || home === "/" ? "/" : home, "/");
  });
});
