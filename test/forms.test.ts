import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TASK_STATUSES } from "../src/lib/api/intelligence";
import { fieldLabel, validation } from "../src/lib/copy/validation";
import { isUuid, requireChoice, requireDate, requireUuid } from "../src/lib/fields";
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
    assert.equal(requireUuid(ANIMAL.toUpperCase(), fieldLabel.animal), ANIMAL);
    assert.throws(() => requireUuid("123", fieldLabel.animal), {
      message: validation.uuid(fieldLabel.animal),
    });
    assert.equal(requireDate("2024-02-29", fieldLabel.date), "2024-02-29");
    assert.throws(() => requireDate("2026-02-29", fieldLabel.date), {
      message: validation.dateInvalid(fieldLabel.date),
    });
    assert.throws(() => requireDate("2026-13-01", fieldLabel.date), {
      message: validation.dateInvalid(fieldLabel.date),
    });
    assert.throws(() => requireDate("ayer", fieldLabel.date), {
      message: validation.dateShape(fieldLabel.date),
    });
  });

  it("acepta el filtro de estado de tarea y un código de catálogo libre", () => {
    assert.equal(requireChoice("PENDIENTE", TASK_STATUSES, fieldLabel.taskStatus), "PENDIENTE");
    assert.throws(() => requireChoice("ABIERTA", TASK_STATUSES, fieldLabel.taskStatus), {
      message: fieldLabel.taskStatus,
    });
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
      { message: validation.dropRatio },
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
      { message: validation.outOfRange(fieldLabel.lookahead) },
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
      { message: validation.sameAccount },
    );
    assert.throws(() => readPullCursor("ayer"), { message: validation.instantInvalid });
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
      { message: validation.syncAction },
    );
    assert.throws(
      () =>
        readUploadUrl({
          fileName: "../foto.jpg",
          mimeType: "image/jpeg",
          entityType: "animal",
          entityId: "1",
        }),
      { message: validation.notValid(fieldLabel.fileName) },
    );
  });

  it("muestra el reparto igual de 10.00 entre 3 animales", () => {
    assert.equal(
      previewAllocation("10.00", [ANIMAL, OTHER, THIRD]),
      validation.equalSplit("3.34, 3.33, 3.33"),
    );
    assert.equal(previewAllocation("10.00", ["", "no"]), null);
  });
});
