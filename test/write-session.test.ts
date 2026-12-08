import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  emptyWriteMemory,
  finishWrite,
  rememberWrite,
  startFlight,
  writeMutationOptions,
} from "../src/lib/write-session";

describe("escritura idempotente", () => {
  it("conserva la clave en un reintento del mismo cuerpo y la rota si el cuerpo cambia", () => {
    const keys = ["uno", "dos", "tres"];
    const mint = () => {
      const next = keys.shift();
      if (!next) throw new Error("sin claves");
      return next;
    };
    const first = rememberWrite(emptyWriteMemory(), { amount: "10.00", note: undefined }, mint);
    const retry = rememberWrite(first.memory, { note: undefined, amount: "10.00" }, mint);
    assert.equal(retry.key, "uno");
    const changed = rememberWrite(retry.memory, { amount: "11.00" }, mint);
    assert.equal(changed.key, "dos");
    const afterSuccess = rememberWrite(finishWrite(), { amount: "11.00" }, mint);
    assert.equal(afterSuccess.key, "tres");
  });

  it("bloquea un segundo envío mientras el primero sigue en curso", async () => {
    let started = 0;
    const first = startFlight(null, () => {
      started += 1;
      return Promise.resolve("ok");
    });
    const second = startFlight(first.flight, () => {
      started += 1;
      return Promise.resolve("otro");
    });
    assert.equal(first.reused, false);
    assert.equal(second.reused, true);
    assert.equal(second.flight, first.flight);
    assert.equal(started, 1);
    assert.equal(await second.flight, "ok");
  });

  it("no reintenta las escrituras por su cuenta", () => {
    assert.equal(writeMutationOptions.retry, false);
    assert.equal(writeMutationOptions.networkMode, "online");
  });
});
