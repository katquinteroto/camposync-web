import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { useWrite } from "../src/components/use-write";

type Attempt = {
  body: { amount: string };
  key: string;
};

after(() => {
  onlineManager.setOnline(true);
});

describe("useWrite", () => {
  it("guarda la clave en pausa, reintenta el mismo cuerpo y rota al confirmar o cambiar el payload", async () => {
    onlineManager.setOnline(false);
    const pending = deferred<string>();
    const calls: Attempt[] = [];
    const paused = mount((body, key) => {
      calls.push({ body, key });
      return pending.promise;
    });
    const first = paused.mutateAsync({ amount: "10.00" });
    const duringPause = paused.mutateAsync({ amount: "11.00" });
    await wait(20);
    assert.equal(calls.length, 0);
    assert.equal(duringPause, first);

    onlineManager.setOnline(true);
    await wait(20);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0]?.body, { amount: "10.00" });
    const pausedKey = calls[0]?.key;
    pending.resolve("ok");
    assert.equal(await first, "ok");

    let fail = true;
    const retried: Attempt[] = [];
    const write = mount((body, key) => {
      retried.push({ body, key });
      if (fail) return Promise.reject(new Error("red"));
      return Promise.resolve("ok");
    });
    await assert.rejects(write.mutateAsync({ amount: "10.00" }), /red/);
    await wait(20);
    assert.equal(retried.length, 1);
    fail = false;
    await write.mutateAsync({ amount: "10.00" });
    assert.equal(retried[1]?.key, retried[0]?.key);
    await write.mutateAsync({ amount: "10.00" });
    assert.notEqual(retried[2]?.key, retried[1]?.key);
    await write.mutateAsync({ amount: "12.00" });
    assert.notEqual(retried[3]?.key, retried[2]?.key);
    assert.deepEqual(retried[3]?.body, { amount: "12.00" });
    assert.ok(pausedKey);
  });

  it("no dispara un segundo envío mientras el primero sigue en curso", async () => {
    onlineManager.setOnline(true);
    const pending = deferred<string>();
    const calls: Attempt[] = [];
    const write = mount((body, key) => {
      calls.push({ body, key });
      return pending.promise;
    });
    const first = write.mutateAsync({ amount: "10.00" });
    const second = write.mutateAsync({ amount: "11.00" });
    await wait(20);
    assert.equal(second, first);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0]?.body, { amount: "10.00" });
    pending.resolve("ok");
    assert.equal(await first, "ok");
  });
});

function mount(run: (body: { amount: string }, idempotencyKey: string) => Promise<string>) {
  let api: ReturnType<typeof useWrite<{ amount: string }, string>> | undefined;
  function Probe() {
    api = useWrite(run);
    return null;
  }
  const client = new QueryClient();
  client.mount();
  renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(Probe)));
  if (!api) throw new Error("useWrite no se montó");
  return api;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
