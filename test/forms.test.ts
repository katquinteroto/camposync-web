import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TASK_STATUSES } from "../src/lib/api/intelligence";
import { isUuid } from "../src/lib/api/inventory";
import { requireChoice, requireDate, requireUuid } from "../src/lib/fields";
import { readAccountCreate, readTransferCreate } from "../src/lib/finance-form";
import { readRuleUpsert, readTaskCreate } from "../src/lib/intelligence-form";
import { previewAllocation, readCatalogCreate } from "../src/lib/operations-form";
import { readPullCursor, readSyncPush, readUploadUrl } from "../src/lib/sync-form";

const ANIMAL = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const THIRD = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

describe("validaciones de formulario", () => {
  it("normaliza un UUID y rechaza uno inválido o una fecha imposible", () => {
    assert.equal(isUuid(`  ${ANIMAL.toUpperCase()}  `), true);
    assert.equal(isUuid("no-es-uuid"), false);
    assert.equal(requireUuid(ANIMAL.toUpperCase(), "El animal"), ANIMAL);
    assert.throws(() => requireUuid("123", "El animal"), /UUID/);
    assert.equal(requireDate("2024-02-29", "La fecha"), "2024-02-29");
    assert.throws(() => requireDate("2026-02-29", "La fecha"), /no es una fecha válida/);
    assert.throws(() => requireDate("2026-13-01", "La fecha"), /no es una fecha válida/);
    assert.throws(() => requireDate("ayer", "La fecha"), /debe ser una fecha/);
  });

  it("acepta el filtro de estado de tarea y un código de catálogo libre", () => {
    assert.equal(requireChoice("PENDIENTE", TASK_STATUSES, "El estado no es válido"), "PENDIENTE");
    assert.throws(() => requireChoice("ABIERTA", TASK_STATUSES, "El estado no es válido"), /estado/);
    const catalog = readCatalogCreate({
      catalogCode: "ESPECIE",
      code: "Lote 1",
      name: "Holstein",
      milkingDestinations: "leche, carne",
      saleDestinations: "",
    });
    assert.equal(catalog.code, "Lote 1");
    assert.deepEqual(catalog.attributes.withdrawal_rules?.ORDENO, ["LECHE", "CARNE"]);
  });

  it("arma los parámetros de cada regla y omite los que no corresponden", () => {
    const drop = readRuleUpsert({
      ruleCode: "CAIDA_PRODUCCION",
      enabled: true,
      dropRatio: "0.15",
      minSamples: "3",
      recentDays: "",
      baselineDays: "30",
      lookaheadDays: "9",
    });
    assert.deepEqual(drop.parameters, {
      drop_ratio: "0.15",
      min_samples: 3,
      baseline_days: 30,
    });
    const withdrawal = readRuleUpsert({
      ruleCode: "RETIRO_SANITARIO",
      enabled: false,
      dropRatio: "0.15",
      minSamples: "3",
      recentDays: "2",
      baselineDays: "10",
      lookaheadDays: "4",
    });
    assert.deepEqual(withdrawal.parameters, {});
    const upcoming = readRuleUpsert({
      ruleCode: "TAREA_PROXIMA",
      enabled: true,
      dropRatio: "",
      minSamples: "",
      recentDays: "",
      baselineDays: "",
      lookaheadDays: "0",
    });
    assert.deepEqual(upcoming.parameters, { lookahead_days: 0 });
    assert.throws(
      () =>
        readRuleUpsert({
          ruleCode: "CAIDA_PRODUCCION",
          enabled: true,
          dropRatio: "1",
          minSamples: "",
          recentDays: "",
          baselineDays: "",
          lookaheadDays: "",
        }),
      /menor que 1/,
    );
    assert.throws(
      () =>
        readRuleUpsert({
          ruleCode: "TAREA_PROXIMA",
          enabled: true,
          dropRatio: "",
          minSamples: "",
          recentDays: "",
          baselineDays: "",
          lookaheadDays: "31",
        }),
      /fuera de rango/,
    );
  });

  it("valida tareas, cuentas, transferencias, cursor y subida", () => {
    const task = readTaskCreate({
      location: "Potrero",
      taskType: "Revisión",
      notes: "   ",
      dueOn: "2026-03-01",
    });
    assert.equal(task.notes, undefined);
    assert.equal(task.due_on, "2026-03-01");
    const account = readAccountCreate({
      code: "caja",
      name: "Caja",
      kind: "CAJA",
      currency: "cop",
      openingBalance: "",
      active: true,
    });
    assert.equal(account.currency, "COP");
    assert.equal(account.opening_balance, "0.00");
    assert.throws(
      () =>
        readTransferCreate({
          sourceId: ANIMAL,
          destinationId: ANIMAL,
          amount: "1.00",
          occurredOn: "2026-03-01",
          reference: "",
          note: "",
        }),
      /misma cuenta/,
    );
    assert.throws(() => readPullCursor("ayer"), /no es válida/);
    const push = readSyncPush({
      deviceId: "tablet-1",
      cursor: "2026-01-01T00:00:00Z",
      entityName: "",
      action: "",
      clientId: "",
      payload: "",
      clientTimestamp: "",
    });
    assert.deepEqual(push.changes, []);
    assert.throws(
      () =>
        readSyncPush({
          deviceId: "tablet-1",
          cursor: "2026-01-01T00:00:00Z",
          entityName: "animal",
          action: "",
          clientId: "",
          payload: "",
          clientTimestamp: "",
        }),
      /acción/,
    );
    assert.throws(
      () =>
        readUploadUrl({
          fileName: "../foto.jpg",
          mimeType: "image/jpeg",
          entityType: "animal",
          entityId: "1",
        }),
      /no es válido/,
    );
  });

  it("muestra el reparto igual de 10.00 entre 3 animales", () => {
    assert.equal(
      previewAllocation("10.00", [ANIMAL, OTHER, THIRD]),
      "Reparto igual: 3.34, 3.33, 3.33.",
    );
    assert.equal(previewAllocation("10.00", ["", "no"]), null);
  });
});
