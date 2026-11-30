const PRODUCTS = [
  { id: 1, name: "Espresso", cat: "Coffee", price: 80 },
  { id: 2, name: "Americano", cat: "Coffee", price: 95 },
  { id: 3, name: "Cafe Latte", cat: "Coffee", price: 130 },
  { id: 4, name: "Cappuccino", cat: "Coffee", price: 130 },
  { id: 5, name: "Spanish Latte", cat: "Coffee", price: 150 },
  { id: 6, name: "Iced Mocha", cat: "Coffee", price: 155 },
  { id: 7, name: "Matcha Latte", cat: "Non-coffee", price: 145 },
  { id: 8, name: "Hot Chocolate", cat: "Non-coffee", price: 120 },
  { id: 9, name: "Calamansi Soda", cat: "Non-coffee", price: 90 },
  { id: 10, name: "Butter Croissant", cat: "Pastry", price: 85 },
  { id: 11, name: "Ensaymada", cat: "Pastry", price: 70 },
  { id: 12, name: "Banana Bread", cat: "Pastry", price: 95 },
  { id: 13, name: "Ham & Cheese Panini", cat: "Food", price: 165 },
  { id: 14, name: "Tuna Melt", cat: "Food", price: 160 },
];
const $ = (s) => document.querySelector(s);
const peso = (n) =>
  "₱" +
  n.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

let cart = {},
  cat = "All",
  history = load("kt_history", []),
  notes = load("kt_notes", [
    {
      t: "Welcome! Post shift reminders and promos here.",
      d: new Date().toISOString(),
    },
  ]);
let counter = load("kt_counter", 1000);

/* ---------- navigation ---------- */
function go(v) {
  document
    .querySelectorAll(".view")
    .forEach((e) => e.classList.toggle("show", e.id === v));
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  if (v === "dash") renderDash();
  if (v === "hist") renderHist();
}
document
  .querySelectorAll("[data-view]")
  .forEach((b) => (b.onclick = () => go(b.dataset.view)));
document
  .querySelectorAll("[data-go]")
  .forEach((b) => (b.onclick = () => go(b.dataset.go)));

/* ---------- products ---------- */
function renderCats() {
  const cats = ["All", ...new Set(PRODUCTS.map((p) => p.cat))];
  $("#cats").innerHTML = cats
    .map(
      (c) =>
        `<button class="chip ${c === cat ? "active" : ""}" data-c="${c}">${c}</button>`,
    )
    .join("");
  $("#cats")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          cat = b.dataset.c;
          renderCats();
          renderGrid();
        }),
    );
}
function renderGrid() {
  const q = $("#search").value.trim().toLowerCase();
  const list = PRODUCTS.filter(
    (p) => (cat === "All" || p.cat === cat) && p.name.toLowerCase().includes(q),
  );
  $("#grid").innerHTML = list.length
    ? list
        .map(
          (p) => `
    <div class="col-6 col-md-4"><button class="product" data-id="${p.id}">
      <div>${p.name}</div><small>${p.cat}</small><div class="price mt-1">${peso(p.price)}</div>
    </button></div>`,
        )
        .join("")
    : '<p class="text-secondary">No products found.</p>';
  $("#grid")
    .querySelectorAll(".product")
    .forEach((b) => (b.onclick = () => add(+b.dataset.id)));
}
$("#search").oninput = renderGrid;

/* ---------- order ---------- */
const add = (id) => {
  cart[id] = (cart[id] || 0) + 1;
  renderCart();
};
const change = (id, d) => {
  cart[id] += d;
  if (cart[id] <= 0) delete cart[id];
  renderCart();
};
const remove = (id) => {
  delete cart[id];
  renderCart();
};

function totals() {
  const sub = Object.entries(cart).reduce(
    (s, [id, q]) => s + PRODUCTS.find((p) => p.id == id).price * q,
    0,
  );
  const rate = +$("#disc").value,
    d = Math.round(sub * rate * 100) / 100;
  return { sub, rate, d, total: sub - d };
}
function renderCart() {
  const ids = Object.keys(cart);
  $("#cart").innerHTML = ids.length
    ? ids
        .map((id) => {
          const p = PRODUCTS.find((x) => x.id == id);
          return `<div class="row-item">
      <div class="flex-grow-1"><div>${p.name}</div><small class="text-secondary">${peso(p.price)} each</small></div>
      <div class="qty d-flex align-items-center gap-2">
        <button class="btn btn-line" data-d="-1" data-id="${id}">−</button>
        <span style="min-width:1.2rem;text-align:center">${cart[id]}</span>
        <button class="btn btn-line" data-d="1" data-id="${id}">+</button>
      </div>
      <div style="min-width:70px;text-align:right">${peso(p.price * cart[id])}</div>
      <button class="x" data-rm="${id}" title="Remove">✕</button></div>`;
        })
        .join("")
    : '<p class="text-secondary py-3 m-0">Tap a product to begin.</p>';
  $("#cart")
    .querySelectorAll("[data-d]")
    .forEach((b) => (b.onclick = () => change(b.dataset.id, +b.dataset.d)));
  $("#cart")
    .querySelectorAll("[data-rm]")
    .forEach((b) => (b.onclick = () => remove(b.dataset.rm)));
  calc();
}
function calc() {
  const t = totals();
  $("#sub").textContent = peso(t.sub);
  $("#discAmt").textContent = "−" + peso(t.d);
  $("#total").textContent = peso(t.total);
  const cash = parseFloat($("#cash").value) || 0;
  const ok = t.total > 0 && cash >= t.total;
  $("#change").textContent = peso(ok ? cash - t.total : 0);
  $("#warn").textContent =
    t.total > 0 && $("#cash").value && !ok
      ? `Short by ${peso(t.total - cash)}`
      : "";
  $("#pay").disabled = !ok;
  const q = [t.total, 50, 100, 200, 500, 1000]
    .filter((v) => v > 0)
    .map((v) => Math.ceil(v));
  $("#quick").innerHTML = [...new Set(q)]
    .slice(0, 5)
    .map(
      (v, i) =>
        `<button class="btn btn-line btn-sm" data-q="${v}">${i === 0 && t.total > 0 ? "Exact" : peso(v).replace(".00", "")}</button>`,
    )
    .join("");
  $("#quick")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("#cash").value = b.dataset.q;
          calc();
        }),
    );
}
$("#cash").oninput = calc;
$("#disc").onchange = calc;
$("#clear").onclick = newTransaction;

function newTransaction() {
  cart = {};
  $("#cash").value = "";
  $("#disc").value = "0";
  $("#orderNo").textContent = "No. " + (counter + 1);
  renderCart();
}

/* ---------- payment + receipt ---------- */
$("#pay").onclick = () => {
  const t = totals(),
    cash = parseFloat($("#cash").value);
  counter++;
  save("kt_counter", counter);
  const tx = {
    no: counter,
    time: new Date().toISOString(),
    cash,
    change: cash - t.total,
    ...t,
    lines: Object.entries(cart).map(([id, q]) => {
      const p = PRODUCTS.find((x) => x.id == id);
      return { name: p.name, price: p.price, q };
    }),
  };
  history.unshift(tx);
  save("kt_history", history);
  showReceipt(tx);
};
function showReceipt(tx) {
  const dt = new Date(tx.time).toLocaleString("en-PH");
  const row = (a, b) =>
    `<div class="d-flex justify-content-between"><span>${a}</span><span>${b}</span></div>`;
  $("#receiptBody").innerHTML = `
    <div class="text-center"><strong>KAPE TALA</strong><br>Official Receipt<br>${dt}<br>Order No. ${tx.no}</div><hr>
    ${tx.lines.map((l) => `<div>${l.name}</div>` + row(`&nbsp;&nbsp;${l.q} × ${peso(l.price)}`, peso(l.q * l.price))).join("")}<hr>
    ${row("Subtotal", peso(tx.sub))}
    ${tx.rate ? row(`Discount (${tx.rate * 100}%)`, "−" + peso(tx.d)) : ""}
    <strong>${row("TOTAL", peso(tx.total))}</strong><hr>
    ${row("Cash", peso(tx.cash))}${row("Change", peso(tx.change))}<hr>
    <div class="text-center">Thank you! Come again.</div>`;
  bootstrap.Modal.getOrCreateInstance("#receiptModal").show();
}
$("#receiptModal").addEventListener("hidden.bs.modal", () => {
  if (!Object.keys(cart).length) return;
  newTransaction();
});
$("#newTx").onclick = newTransaction;

/* ---------- dashboard ---------- */
const isToday = (iso) =>
  new Date(iso).toDateString() === new Date().toDateString();
function renderDash() {
  $("#today").textContent = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const td = history.filter((h) => isToday(h.time));
  const sales = td.reduce((s, h) => s + h.total, 0),
    items = td.reduce((s, h) => s + h.lines.reduce((a, l) => a + l.q, 0), 0);
  $("#sSales").textContent = peso(sales);
  $("#sTx").textContent = td.length;
  $("#sItems").textContent = items;
  $("#sAvg").textContent = peso(td.length ? sales / td.length : 0);
  $("#recent").innerHTML = history.length
    ? history
        .slice(0, 5)
        .map(
          (h) =>
            `<div class="d-flex justify-content-between border-bottom py-2 text-body"><span>#${h.no} <small class="text-secondary">${new Date(h.time).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })}</small></span><span>${peso(h.total)}</span></div>`,
        )
        .join("")
    : "No sales yet.";
  $("#notes").innerHTML = notes.length
    ? notes
        .map(
          (n, i) =>
            `<div class="note d-flex justify-content-between gap-2"><div><div>${esc(n.t)}</div><small class="text-secondary">${new Date(n.d).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</small></div><button class="x" data-n="${i}" title="Delete">✕</button></div>`,
        )
        .join("")
    : '<p class="text-secondary">No announcements.</p>';
  $("#notes")
    .querySelectorAll("[data-n]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          notes.splice(+b.dataset.n, 1);
          save("kt_notes", notes);
          renderDash();
        }),
    );
}
const esc = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
function addNote() {
  const v = $("#noteIn").value.trim();
  if (!v) return;
  notes.unshift({ t: v, d: new Date().toISOString() });
  save("kt_notes", notes);
  $("#noteIn").value = "";
  renderDash();
}
$("#noteAdd").onclick = addNote;
$("#noteIn").onkeydown = (e) => {
  if (e.key === "Enter") addNote();
};

/* ---------- history ---------- */
function renderHist() {
  $("#histBody").innerHTML = history.length
    ? history
        .map(
          (h, i) =>
            `<tr><td>#${h.no}</td><td>${new Date(h.time).toLocaleString("en-PH")}</td><td>${h.lines.reduce((a, l) => a + l.q, 0)}</td><td class="text-end">${peso(h.total)}</td><td class="text-end"><button class="btn btn-line btn-sm" data-r="${i}">Receipt</button></td></tr>`,
        )
        .join("")
    : '<tr><td colspan="5" class="text-secondary">Nothing here yet.</td></tr>';
  $("#histBody")
    .querySelectorAll("[data-r]")
    .forEach((b) => (b.onclick = () => showReceipt(history[+b.dataset.r])));
}

/* ---------- init ---------- */
renderCats();
renderGrid();
newTransaction();
renderDash();
