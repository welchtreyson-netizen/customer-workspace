import {
  api,
  bind,
  modal,
  close,
  el,
  icon as I,
  esc as E,
  notify,
} from "./ui.js";
let state,
  tab = "Design library",
  filter = "All",
  selected,
  version,
  query = "";
const palettes = {
  bloom: ["#efe8d8", "#ffdfae", "#154e40", "#ec5634", "#f9ae41"],
  tide: ["#d8e3ea", "#f9f0d5", "#173960", "#376fb1", "#fa7047"],
  fruit: ["#f5ded1", "#f9ecd6", "#315335", "#fa6d29", "#ffb44e"],
  night: ["#d9d4e5", "#27294f", "#fbe7af", "#c9a8ed", "#ff6c4e"],
  sun: ["#f0dfbf", "#fcdf99", "#5f3427", "#c94327", "#f4773c"],
  plum: ["#e6d4df", "#f4e1e8", "#4f3059", "#77375e", "#bc5387"],
};
function artwork(d, caption) {
  const [, paper, ink, main, accent] = palettes[d.art];
  const flower = (x, y, r, n, color) =>
    `<g transform="translate(${x} ${y}) scale(${r})">${Array.from({ length: n }, (_, i) => `<ellipse cy="-35" rx="16" ry="35" transform="rotate(${(i * 360) / n})" fill="${color}"/>`).join("")}<circle r="17" fill="${ink}"/></g>`;
  let drawing = "";
  if (["bloom", "night"].includes(d.art)) {
    drawing = `<path d="M144 230Q164 175 143 127M146 193Q210 191 225 136M145 218Q99 189 77 150" stroke="${ink}" fill="none" stroke-width="4"/>
 <path fill="${ink}" d="M149 219Q156 166 98 158Q102 206 149 219M151 223Q166 195 213 199Q196 224 151 223M153 171Q195 171 194 132Q163 143 153 171"/>
 ${flower(138, 109, 0.87, 12, main)}${flower(224, 132, 0.49, 10, accent)}${flower(69, 150, 0.39, 9, accent)}`;
  } else if (["fruit", "plum"].includes(d.art)) {
    drawing = `<path fill="${ink}" d="M130 110Q151 13 230 69Q216 117 130 110M131 126Q80 101 61 54Q127 45 131 126"/>
 <circle cx="121" cy="153" r="64" fill="${main}"/><circle cx="193" cy="168" r="52" fill="${accent}"/><circle cx="193" cy="168" r="43" fill="${paper}"/>
 ${Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40} 193 168)" d="M193 163L181 132Q193 125 205 132Z" fill="${main}"/>`).join("")}`;
  } else {
    drawing =
      `<circle cx="150" cy="124" r="78" fill="${accent}"/>` +
      Array.from(
        { length: 7 },
        (_, i) =>
          `<path d="M20 ${133 + 14 * i}q43 -32 89 0t90 0t81 0v31H20Z" fill="${i % 2 ? ink : main}"/>`,
      ).join("");
  }
  return `<svg viewBox="0 0 300 340" role="img" aria-label="${E(d.title)} proof"><rect width="300" height="340" fill="${paper}"/>${drawing}<rect x="0" y="230" width="300" height="110" fill="${paper}"/><rect x="10" y="10" width="280" height="320" fill="none" stroke="${ink}" opacity=".55"/>
 <text x="150" y="34" text-anchor="middle" font-size="9" letter-spacing="2.3" fill="${ink}">S T U D I O   /   0 6</text>
 <text x="150" y="272" text-anchor="middle" font-family="Display,Georgia" font-size="36" letter-spacing="-1.5" fill="${ink}">${E(d.title)}</text>
 <text x="150" y="301" text-anchor="middle" font-size="${caption.length > 16 ? 10 : 12}" font-weight="650" letter-spacing="1" fill="${ink}">${E(caption)}</text></svg>`;
}
function preview(d, caption, extra = "") {
  return `<div class="art ${extra}" style="background-color:${palettes[d.art][0]}">${artwork(d, caption)}</div>`;
}
const badge = (v) =>
  `<span class="status ${v.status}">${I(v.status === "approved" ? "check-circle-fill" : "clock-fill")}${v.status === "approved" ? "Approved" : "Needs review"}</span>`;
function card(d) {
  const v = d.versions[0];
  return `<article><div class="cover"><button data-act="open" data-id="${d.id}" aria-label="Open ${d.title}">${preview(d, v.caption)}</button>
 <button data-act="pin" data-id="${d.id}" class="pin" aria-label="Pin ${d.title}" aria-pressed="${!!d.pin}">${I(d.pin ? "push-pin-fill" : "push-pin")}</button></div>
 <div class="row info"><h3>${d.title}</h3>${badge(v)}</div><p>${d.product} · Version ${v.number}</p>
 <button data-act="open" class="link" data-id="${d.id}">${v.status === "approved" ? "View & reorder" : "Review proof"} ${I("arrow-up-right")}</button></article>`;
}
function order(o) {
  return `<article class="order">${preview(o, o.caption)}<div class="meta"><small>ORDER #${5000 + o.id}</small><h3>${o.title}</h3><p>${o.qty} × ${o.product} · Version ${o.version} · ${E(o.caption)}</p>
 <div class="steps">${state.steps.map((s, i) => `<span class="${i <= o.step ? "reached" : ""}">${I(i <= o.step ? "check-circle-fill" : "circle")}${s}</span>`).join("")}</div></div>
 ${o.step < 2 ? `<button class="outline" data-act="ship" data-id="${o.id}">${o.step ? "Simulate delivery" : "Simulate dispatch"}</button>` : `<button class="outline" data-act="open" data-id="${o.design}">View latest proof</button>`}</article>`;
}
function list() {
  const matches = state.designs.filter(
    (d) =>
      (tab !== "Proofs" || d.versions[0].status === "pending") &&
      (filter === "All" ||
        (filter === "Pinned" ? d.pin : d.product === filter)) &&
      (d.title + " " + d.product).toLowerCase().includes(query.toLowerCase()),
  );
  el("cards").innerHTML =
    matches.map(card).join("") || '<p class="empty">No matching designs.</p>';
}
function render() {
  const pending = state.designs.filter(
    (d) => d.versions[0].status === "pending",
  ).length;
  el("app").innerHTML =
    `<div class="bar"><header class="wrap"><div class="brand">${I("book-open-text-fill")}Papertrail</div><nav>${["Design library", "Proofs", "Orders"].map((t) => `<button data-act="tab" data-id="${t}" aria-pressed="${tab === t}">${t}${t === "Proofs" ? "<span>" + pending + "</span>" : ""}</button>`).join("")}</nav>
 <button class="account" data-act="account"><b>${state.owner
   .split(" ")
   .map((w) => w[0])
   .join("")}</b>${state.owner}${I("caret-down")}</button></header></div>
 <main class="wrap"><div class="row title"><div><div class="eyebrow">${state.owner} / Workspace</div><h1>${tab}</h1></div>
 ${tab === "Design library" && pending ? `<button class="primary" data-act="tab" data-id="Proofs">Review ${pending} proof${pending === 1 ? "" : "s"}${I("arrow-right")}</button>` : ""}</div>
 ${
   tab === "Orders"
     ? `<div class="orders">${state.orders.map(order).join("") || "<p>No orders yet.</p>"}</div>`
     : `<div class="row tools"><div class="filters">${["All", "Pinned", ...new Set(state.designs.map((d) => d.product))].map((f) => `<button data-act="filter" data-id="${f}" aria-pressed="${f === filter}">${f === "Pinned" ? I("push-pin") : ""}${f}</button>`).join("")}</div><label>${I("magnifying-glass")}<input type="search" id="search" placeholder="Find a design" aria-label="Find a design" value="${E(query)}"></label></div><section id="cards"></section>`
 }
 <footer>Local demo · No payments or shipments<button data-act="reset">Reset demo</button></footer></main>`;
  if (tab !== "Orders") {
    list();
    el("search").oninput = (e) => {
      query = e.target.value;
      list();
    };
  }
}
function detail(id, number) {
  selected = state.designs.find((d) => d.id === id);
  version =
    selected.versions.find((v) => v.number === number) || selected.versions[0];
  const latest = version === selected.versions[0];
  modal(`<h2>${selected.title}</h2><div class="row">${badge(version)}<select aria-label="Proof version" id="version">${selected.versions.map((v) => `<option value="${v.number}" ${v === version ? "selected" : ""}>Version ${v.number}${v === selected.versions[0] ? " · Current" : ""}</option>`).join("")}</select></div>
 <div id="preview">${preview(selected, version.caption, "large")}</div>
 ${
   latest
     ? `<label>Proof caption<input id="caption" maxlength="22" value="${E(version.caption)}"></label>
 <p role="alert"></p><div class="row"><button disabled class="outline" data-act="revise" id="revise">Create revision</button>
 <button class="primary" id="continue" data-act="${version.status === "approved" ? "quantity" : "approve"}">${version.status === "approved" ? "Reorder" : "Approve proof"}${I("arrow-right")}</button></div>`
     : "<p>Archived proof. Select the current version to place an order.</p>"
 }`);
  el("version").onchange = (e) => detail(id, +e.target.value);
  if (latest)
    el("caption").oninput = (e) => {
      const text = e.target.value.trim();
      el("preview").innerHTML = preview(selected, text, "large");
      el("revise").disabled = !text || text === version.caption;
      el("continue").disabled = text !== version.caption;
    };
}
function changeTab(t) {
  tab = t;
  filter = "All";
  query = "";
  render();
}
bind(async (act, id) => {
  if (act === "tab") return changeTab(id);
  if (act === "filter") {
    filter = id;
    render();
    return;
  }
  if (act === "open") return detail(+id);
  if (act === "account")
    return modal(
      `<h2>Switch demo workspace</h2><p>Explore two synthetic accounts. Each has separate proofs and orders.</p>${state.accounts.map((a) => `<button class="outline" data-act="switch" data-id="${a}">${a}</button>`).join("")}`,
    );
  if (act === "quantity")
    return modal(
      `<h2>Reorder ${selected.title}</h2><p>Version ${version.number} · ${E(version.caption)}. This creates a local order with no payment or shipment.</p><label>Copies<input id="qty" type="number" min="1" max="500" value="25"></label><p role="alert"></p><button class="primary" data-act="order">Place demo order</button>`,
    );
  if (
    act === "reset" &&
    !confirm("Replace both workspaces and all orders with the original demo?")
  )
    return;
  let data = { owner: state.owner };
  if (act === "switch") {
    state = await api("state", { owner: id });
    close();
    return changeTab("Design library");
  }
  if (act === "ship")
    Object.assign(data, {
      id: +id,
      step: state.orders.find((o) => o.id === +id).step,
    });
  if (act === "pin")
    Object.assign(data, {
      id: +id,
      version: state.designs.find((d) => d.id === +id).versions[0].number,
    });
  if (["revise", "approve", "order"].includes(act))
    Object.assign(data, {
      id: selected.id,
      version: version.number,
      caption: el("caption")?.value,
      qty: Number(el("qty")?.value),
    });
  state = await api(act, data);
  close();
  if (act === "order") changeTab("Orders");
  else if (act === "reset") changeTab("Design library");
  else render();
  if (act === "approve" || act === "revise") detail(selected.id);
  else if (state.message) notify(state.message);
});
state = await api("state");
render();
