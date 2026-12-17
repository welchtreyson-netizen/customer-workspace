import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { initialize, dispatch } from "../server/domain.js";
function start() {
  const db = new DatabaseSync(":memory:");
  initialize(db);
  return (action, data = {}) => dispatch(db, { action, ...data });
}
test("an account cannot read or order another workspace design by ID", () => {
  const call = start();
  const first = call("state").designs[0];
  const other = call("state", { owner: "Pine Studio" });
  assert.equal(other.designs.length, 2);
  assert.throws(
    () => call("approve", { id: first.id, version: 1, owner: other.owner }),
    /unavailable/,
  );
  assert.throws(
    () => call("ship", { id: other.orders[0].id, step: 0 }),
    /Refresh/,
  );
});
test("approvals stay on their version and old orders keep the original caption", () => {
  const call = start();
  const d = call("state").designs[0];
  const data = { id: d.id, version: 1, qty: 12 };
  assert.throws(() => call("order", data), /Approve/);
  call("approve", data);
  call("order", data);
  call("revise", { ...data, caption: "New proof" });
  assert.throws(() => call("order", data), /newer/);
  assert.throws(() => call("order", { ...data, version: 2 }), /Approve/);
  const s = call("state");
  assert.equal(s.orders[0].caption, d.versions[0].caption);
  assert.equal(s.designs[0].versions[0].status, "pending");
});
test("order quantity is bounded and fulfillment only moves forward", () => {
  const call = start();
  const { designs, orders } = call("state");
  for (const qty of [0, 2.3, 501])
    assert.throws(
      () => call("order", { qty, id: designs[1].id, version: 1 }),
      /whole/,
    );
  const id = orders[0].id;
  call("ship", { id, step: 0 });
  assert.throws(() => call("ship", { id, step: 0 }), /Refresh/);
  assert.equal(call("ship", { id, step: 1 }).orders[0].step, 2);
  assert.throws(() => call("ship", { id, step: 2 }), /Refresh/);
});
