import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fieldLabel, validation } from "../src/lib/copy/validation";
import { centsOf, formatCents, requireScaled, splitEqualCents } from "../src/lib/money";

describe("dinero en centavos", () => {
  it("parte 10.00 entre 3 sin perder ni inventar un centavo", () => {
    const total = centsOf(requireScaled("10.00", 2, fieldLabel.amount, false));
    const shares = splitEqualCents(total, 3);
    assert.deepEqual(shares, [BigInt(334), BigInt(333), BigInt(333)]);
    assert.equal(
      shares.reduce((sum, share) => sum + share, BigInt(0)),
      total,
    );
    assert.equal(shares.map((share) => formatCents(share)).join(", "), "3.34, 3.33, 3.33");
  });

  it("entrega el sobrante a las primeras partes", () => {
    assert.deepEqual(splitEqualCents(BigInt(1), 3), [BigInt(1), BigInt(0), BigInt(0)]);
    assert.deepEqual(splitEqualCents(BigInt(200), 2), [BigInt(100), BigInt(100)]);
  });

  it("rechaza escala de más, cero cuando no se permite y un reparto vacío", () => {
    assert.equal(requireScaled("10.5", 2, fieldLabel.amount, false), "10.50");
    assert.equal(requireScaled("0", 2, fieldLabel.openingBalance, true), "0.00");
    assert.throws(() => requireScaled("10.001", 2, fieldLabel.amount, false), {
      message: validation.scale(fieldLabel.amount),
    });
    assert.throws(() => requireScaled("0.00", 2, fieldLabel.amount, false), {
      message: validation.positive(fieldLabel.amount),
    });
    assert.throws(() => requireScaled("no", 2, fieldLabel.amount, false), {
      message: validation.number(fieldLabel.amount),
    });
    assert.throws(() => splitEqualCents(BigInt(100), 0), { message: validation.splitNeedsTarget });
  });
});
