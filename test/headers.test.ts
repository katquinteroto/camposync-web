import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FARM_HEADER, IDEMPOTENCY_HEADER, buildApiHeaders } from "../src/lib/api/headers";
import { validation } from "../src/lib/copy/validation";

describe("cabeceras del API", () => {
  it("arma Authorization, X-Farm-ID y X-Idempotency-Key", () => {
    const headers = buildApiHeaders({
      accessToken: " token ",
      farmId: " finca-1 ",
      idempotencyKey: "clave-1",
      hasBody: true,
    });
    assert.equal(headers.get("Authorization"), "Bearer token");
    assert.equal(headers.get(FARM_HEADER), "finca-1");
    assert.equal(headers.get(IDEMPOTENCY_HEADER), "clave-1");
    assert.equal(headers.get("Content-Type"), "application/json");
    assert.equal(headers.get("Accept"), "application/json");
  });

  it("omite el token y la finca vacíos y no pone cuerpo en una lectura", () => {
    const headers = buildApiHeaders({
      accessToken: "   ",
      farmId: "",
      hasBody: false,
    });
    assert.equal(headers.get("Authorization"), null);
    assert.equal(headers.get(FARM_HEADER), null);
    assert.equal(headers.get(IDEMPOTENCY_HEADER), null);
    assert.equal(headers.get("Content-Type"), null);
  });

  it("rechaza una clave de idempotencia fuera del contrato", () => {
    assert.throws(
      () =>
        buildApiHeaders({
          idempotencyKey: "clave con espacio",
          hasBody: false,
        }),
      { message: validation.idempotencyKey },
    );
  });
});
