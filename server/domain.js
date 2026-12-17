const catalog = [
  [
    "Dahlia Press",
    "Field Notes",
    "Pocket journal",
    "bloom",
    "Issue 04",
    "pending",
    1,
  ],
  [
    "Dahlia Press",
    "High Tide",
    "Art print",
    "tide",
    "Coastal series",
    "approved",
    0,
  ],
  [
    "Dahlia Press",
    "Clementine",
    "Gift enclosure",
    "fruit",
    "With thanks",
    "approved",
    0,
  ],
  [
    "Dahlia Press",
    "Night Garden",
    "Pocket journal",
    "night",
    "After hours",
    "pending",
    0,
  ],
  [
    "Dahlia Press",
    "Sun Valley",
    "Art print",
    "sun",
    "Summer edition",
    "approved",
    0,
  ],
  [
    "Dahlia Press",
    "Plum Grove",
    "Gift enclosure",
    "plum",
    "A little something",
    "approved",
    0,
  ],
  [
    "Pine Studio",
    "Solstice",
    "Art print",
    "sun",
    "First edition",
    "pending",
    0,
  ],
  [
    "Pine Studio",
    "Low Water",
    "Pocket journal",
    "tide",
    "Vol. 1",
    "approved",
    0,
  ],
];
export const accounts = ["Dahlia Press", "Pine Studio"];
const steps = ["In production", "Dispatched", "Delivered"];
function seed(db) {
  db.exec("DELETE FROM orders; DELETE FROM versions; DELETE FROM designs;");
  for (const [owner, title, product, art, caption, status, pin] of catalog) {
    const id = db
      .prepare(
        "INSERT INTO designs(owner,title,product,art,pin) VALUES (?,?,?,?,?)",
      )
      .run(owner, title, product, art, pin).lastInsertRowid;
    db.prepare(
      "INSERT INTO versions(design,number,caption,status) VALUES (?,1,?,?)",
    ).run(id, caption, status);
    if (title === "High Tide" || title === "Low Water")
      db.prepare(
        "INSERT INTO orders(design,version,qty,step) VALUES (?,1,25,0)",
      ).run(id);
  }
}
export function initialize(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS designs(id INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,title TEXT,product TEXT,art TEXT,pin INTEGER);
 CREATE TABLE IF NOT EXISTS versions(design INTEGER REFERENCES designs(id),number INTEGER,caption TEXT,status TEXT,PRIMARY KEY(design,number));
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,design INTEGER,version INTEGER,qty INTEGER,step INTEGER,FOREIGN KEY(design,version) REFERENCES versions(design,number));`);
  if (!db.prepare("SELECT 1 FROM designs").get()) seed(db);
}
function check(condition, msg) {
  if (!condition) throw new RangeError(msg);
}
export function dispatch(db, q) {
  const owner = q.owner ?? accounts[0];
  check(accounts.includes(owner), "Unknown workspace.");
  let message = "";
  if (q.action === "reset") seed(db);
  else if (q.action === "ship") {
    const order = db
      .prepare(
        "SELECT o.* FROM orders o JOIN designs d ON o.design=d.id WHERE o.id=? AND owner=?",
      )
      .get(q.id, owner);
    check(
      order && order.step === q.step && order.step < steps.length - 1,
      "Refresh the order before continuing.",
    );
    db.prepare("UPDATE orders SET step=step+1 WHERE id=?").run(order.id);
    message = steps[order.step + 1];
  } else if (q.action !== "state") {
    const design = db
      .prepare(
        "SELECT d.*,v.* FROM designs d JOIN versions v ON d.id=v.design WHERE d.id=? AND owner=? ORDER BY number DESC LIMIT 1",
      )
      .get(q.id ?? null, owner);
    check(design, "Design unavailable in this workspace.");
    check(
      design.number === q.version,
      "A newer proof exists. Reload before continuing.",
    );
    switch (q.action) {
      case "pin":
        db.prepare("UPDATE designs SET pin=1-pin WHERE id=?").run(q.id);
        break;
      case "revise": {
        const text = typeof q.caption === "string" ? q.caption.trim() : "";
        check(
          text && text.length <= 22 && /^[\p{L}\p{N} .,&!?’'-]+$/u.test(text),
          "Use 1–22 letters, numbers or simple punctuation.",
        );
        check(
          text !== design.caption,
          "Enter a different caption to create a version.",
        );
        db.prepare(
          "INSERT INTO versions(design,number,caption,status) VALUES (?,?,?,?)",
        ).run(q.id, design.number + 1, text, "pending");
        message = "New proof ready for review";
        break;
      }
      case "approve":
        check(design.status === "pending", "Already approved.");
        db.prepare(
          "UPDATE versions SET status='approved' WHERE design=? AND number=?",
        ).run(q.id, q.version);
        message = "Proof approved";
        break;
      case "order":
        check(
          design.status === "approved",
          "Approve the current proof before ordering.",
        );
        check(
          Number.isInteger(q.qty) && q.qty >= 1 && q.qty <= 500,
          "Choose 1–500 whole copies.",
        );
        db.prepare(
          "INSERT INTO orders(design,version,qty,step) VALUES (?,?,?,0)",
        ).run(q.id, q.version, q.qty);
        message = "Demo order placed";
        break;
      default:
        throw new RangeError("Unknown action.");
    }
  }
  const designs = db
    .prepare("SELECT * FROM designs WHERE owner=? ORDER BY pin DESC,id")
    .all(owner);
  for (const d of designs)
    d.versions = db
      .prepare("SELECT * FROM versions WHERE design=? ORDER BY number DESC")
      .all(d.id);
  const orders = db
    .prepare(
      "SELECT o.*,d.title,d.product,d.art,v.caption FROM orders o JOIN designs d ON o.design=d.id JOIN versions v ON v.design=o.design AND v.number=o.version WHERE d.owner=? ORDER BY o.id DESC",
    )
    .all(owner);
  return { owner, accounts, designs, orders, steps, message };
}
