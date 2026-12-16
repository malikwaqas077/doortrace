import {
  createIcons,
  PanelsTopLeft,
  DoorOpen,
  Files,
  ClipboardCheck,
  Calculator,
  FileText,
  History,
  Download,
  Plus,
  ChevronRight,
  ArrowRight,
  RotateCcw,
  Settings2,
  Upload,
  TriangleAlert,
  ScanLine,
  CheckCheck,
  Pencil,
  Box,
  Layers,
  FileDown,
  MapPin,
  ChartNoAxesCombined,
  Search,
  X,
  SlidersHorizontal,
} from "lucide";
import { jsPDF } from "jspdf";
import {
  catalogue,
  fresh,
  compute,
  change,
  replace,
  options,
  labels,
  rates,
  types,
  round,
} from "./logic.js";
const icons = {
  PanelsTopLeft,
  DoorOpen,
  Files,
  ClipboardCheck,
  Calculator,
  FileText,
  History,
  Download,
  Plus,
  ChevronRight,
  ArrowRight,
  RotateCcw,
  Settings2,
  Upload,
  TriangleAlert,
  ScanLine,
  CheckCheck,
  Pencil,
  Box,
  Layers,
  FileDown,
  MapPin,
  ChartNoAxesCombined,
  Search,
  X,
  SlidersHorizontal,
};
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("dialog");
const h = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const ic = (n) => `<i data-lucide="${n}" class="icon"></i>`;
const btn = (name, a, i = "", cls = "") =>
  `<button type="button" class="${cls}" data-a="${a}">${i ? ic(i) : ""}${name}</button>`;
const money = (n) =>
  n.toLocaleString("en-GB", { style: "currency", currency: "GBP" });
const badge = (name, w = false) =>
  `<span class="badge ${w ? "amber" : ""}">${h(name)}</span>`;
const line = (a, b) =>
  `<div class="row line"><span>${a}</span><b>${b}</b></div>`;
const head = (a, b = "") => `<div class="head row"><h2>${a}</h2>${b}</div>`;
const card = (a, b, c = "") =>
  `<section class="card">${head(a, c)}<div class="pad">${b}</div></section>`;
const field = (k, label, value, type = "text", attrs = "") =>
  `<label>${h(label)}<input required name="${k}" type="${type}" value="${h(value)}" ${attrs}></label>`;
const tabs = [
  "Workspace",
  "Documents",
  "Design & checks",
  "Costing",
  "Quotation",
  "Activity",
];
const symbols = [
  "PanelsTopLeft",
  "Files",
  "ClipboardCheck",
  "Calculator",
  "FileText",
  "History",
];
const demos = {
  plan: "Level-01.pdf",
  schedule: "Schedule.csv",
  spec: "Specification.txt",
  site: "Site.csv",
};
let sampleProducts,
  p,
  example,
  page = 0,
  id = "D03",
  state,
  focus,
  filter = "",
  only = false,
  layer = 1,
  timer,
  mem = false;
const key = "doortrace-project-v2";
function notify(s) {
  clearTimeout(timer);
  $("#toast").textContent = s;
  timer = setTimeout(() => ($("#toast").textContent = ""), 4200);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    mem = false;
  } catch {
    localStorage.removeItem(key);
    mem = true;
  }
}
function reset() {
  p = {
    ...fresh(),
    name: "Riverside Studios",
    client: "Northbank Interiors",
    ref: "DT-104",
    products: sampleProducts,
    catalogueName: "Illustrative · Evidence.csv",
    docs: structuredClone(example),
  };
  change(p, "Sample enquiry loaded · four source documents");
  id = "D03";
  page = 0;
  layer = 1;
  save();
  render();
}
function pop(title, content, submit, action) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${btn("Close", "close", "X", "small quiet")}</div><form class="stack">${content}${submit ? `<div class="row"><small id="err" class="danger"></small><button class="primary">${submit}</button></div>` : ""}</form>`;
  modal.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    let f = e.target;
    let button = f.querySelector("button:not([type])");
    if (button) button.disabled = true;
    try {
      await action(Object.fromEntries(new FormData(f)));
      modal.close();
      save();
      render();
    } catch (err) {
      $("#err").textContent = err.message;
    } finally {
      if (button) button.disabled = false;
    }
  };
  modal.showModal();
  createIcons({ icons });
}
function project(newOne) {
  const v = newOne ? fresh() : p;
  pop(
    newOne ? "Start a new enquiry" : "Project settings",
    `<p>${newOne ? "This replaces the current browser project. Export a project copy first to keep it." : "These details appear on the draft quotation."}</p>${field("name", "Project", v.name, "text", 'maxlength="60"')}${field("client", "Customer", v.client, "text", 'maxlength="60"')}${field("ref", "Reference", v.ref, "text", 'maxlength="30"')}`,
    "Save project",
    (o) => {
      if (Object.values(o).some((x) => !x.trim()))
        throw Error("Complete all fields.");
      Object.assign(v, o);
      p = v;
      change(
        p,
        newOne ? "Enquiry created" : "Customer or project details updated",
      );
      if (newOne) {
        page = 1;
        layer = 1;
      }
    },
  );
}
function stat(t, v, b, i, w = false) {
  return `<div class="stat ${w ? "warn" : ""}">${ic(i)}<span class="muted">${t}</span><strong>${v}</strong><small>${b}</small></div>`;
}
function stats() {
  let { rows, clear, subtotal } = state,
    n = rows.length - clear.length;
  return `<div class="stats">${stat(
    "Doorsets",
    rows.reduce((a, r) => a + Number(r.v.qty || 0), 0),
    rows.length + " unique door tags",
    "DoorOpen",
  )}${stat("Sources", p.docs.length + " / 4", p.docs.reduce((a, d) => a + d.records.length, 0) + " tagged records", "Files")}${stat("Review queue", n, clear.length + " lines priced", n ? "TriangleAlert" : "CheckCheck", n)}${stat("Priced subtotal", money(subtotal), "Before delivery and VAT", "Calculator")}</div>`;
}
function plan() {
  let doc = p.docs.find((d) => d.kind === "plan");
  if (!doc?.pages.length)
    return card(
      "Floor plan",
      "<p>Upload a labelled PDF or image to locate doors.</p>" +
        btn("Add plan", "add-plan", "Upload"),
    );
  layer = Math.min(doc.pages.length, layer);
  return `<section class="card">${head("Door locations", `<span class="muted">${h(doc.name)} · p${layer}</span>`)}<div class="scroll"><div class="plan"><img alt="Current floor plan" src="${doc.pages[layer - 1]}">${doc.records
    .filter((x) => x.page === layer)
    .map(
      (r) =>
        `<button title="Inspect ${r.id}" data-id="${r.id}" class="pin ${id === r.id ? "sel" : ""} ${state.rows.find((x) => x.id === r.id)?.held ? "hold" : ""}" style="left:${r.x * 100}%;top:${r.y * 100}%">${r.id}</button>`,
    )
    .join(
      "",
    )}</div></div><div class="row foot"><span><i class="dot"></i>Priced　<i class="dot alert"></i>Review</span>${doc.pages.length > 1 ? doc.pages.map((_, i) => btn("p" + (i + 1), "layer-" + (i + 1), "", "small")).join("") : "<small>Select a tag to inspect</small>"}</div></section>`;
}
function drawing(v) {
  let w = Math.max(
      60,
      Math.min(220, (Number(v.width) * 186) / (Number(v.height) || 2100)),
    ),
    l = (320 - w) / 2;
  let color =
    {
      Oak: "#dbb484",
      White: "#f7f8f4",
      Walnut: "#956445",
      Laminate: "#a8c9ce",
    }[v.finish] || "#cdd8da";
  return `<div class="design"><svg viewBox="0 0 320 240" aria-label="Door elevation" role="img"><g stroke="#496375" stroke-width="1.2" fill="none"><path d="M20 216H300 M${l - 5} 216V25h${w + 10}V216" stroke-width="3"/><path d="M${l} 20v-8h${w}v8 M${l - 9} 30h-8v186h8"/>${Array.from(
    { length: v.leaves == 2 ? 2 : 1 },
    (_, i) => {
      let size = w / (v.leaves || 1),
        x = l + size * i,
        lh = (v.hand !== "RH") !== !!i;
      return `<g transform="translate(${lh ? x : x + size} 30) scale(${lh ? 1 : -1} 1)"><rect width="${size}" height="186" fill="${color}"/>${["Oak", "Walnut"].includes(v.finish) ? Array.from({ length: 14 }, (_, j) => `<path d="M${(size * j) / 14} 0q3 56 0 98t0 88" stroke="#552f22" opacity=".12"/>`).join("") : ""}<path d="M0 0L${size} 93L0 186" stroke="#132b3b" stroke-dasharray="4 4" opacity=".6"/><rect x="${size - 10}" y="87" width="5" height="17" fill="#ecede8"/><path d="M${size - 7} 92h-${v.hardware === "Panic" ? size - 14 : 13}" stroke-width="4"/>${v.hardware === "Access" ? `<rect x="${size - 12}" y="74" width="9" height="10" fill="#164451"/>` : ""}</g>`;
    },
  ).join(
    "",
  )}</g><g fill="#294653" font-size="11" text-anchor="middle"><rect x="130" y="2" width="60" height="18" fill="#f6fafb"/><text x="160" y="15">${v.width || "?"} mm</text><text transform="translate(${l - 24} 120) rotate(-90)">${v.height || "?"} mm</text><text x="160" y="233">${h(v.hand)}　/　${h(v.finish)}　/　${h(v.hardware)}</text></g></svg></div>`;
}
function detail(r) {
  return `<section class="card">${head(h(r.id + " " + r.room), badge(r.held ? "Review required" : r.edit ? "Reviewed" : "Matched", r.held))}<div class="pad">${drawing(r.v)}<div class="row line"><b>${h(r.v.fire || "—")}　·　${r.v.db || "—"} dB</b>${btn("Edit design", "design", "Pencil", "small")}</div>${[...r.blocks, ...r.issues].length ? `<div class="note">${[...r.blocks, ...r.issues].map(h).join("<br>")}</div>` : ""}${r.edit ? `<p class="wrap">Decision · ${h(r.edit.reason)}</p>` : ""}<div class="row"><small>${r.held ? "Excluded from estimate" : "Line total"}</small><b>${r.held ? "On hold" : money(r.cost.total)}</b></div>${page === 0 ? btn("Inspect source records", "tab-2", "ArrowRight", "primary widebtn") : ""}</div></section>`;
}
function register() {
  let list = state.rows.filter(
    (x) =>
      (!only || x.held) &&
      (x.id + " " + x.room + " " + x.v.finish)
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  return `<section class="card">${head("Door register", `<div class="flex"><input class="search" placeholder="Find ID or room" value="${h(filter)}">${btn(only ? "Show all" : "On hold", "hold", "", "small")}</div>`)}<div class="scroll"><table><thead><tr>${["Tag", "Room", "Size · mm", "Fire", "Acoustic", "Finish", "Qty", "Check", "Line total"].map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${list.map((r) => `<tr tabindex="0" data-id="${r.id}" class="${r.id === id ? "chosen" : ""}"><td><b>${r.id}</b></td><td>${h(r.room || "—")}</td><td>${r.v.width} × ${r.v.height}</td><td>${h(r.v.fire)}</td><td>${r.v.db || "—"} dB</td><td>${h(r.v.finish)}</td><td>${r.v.qty}</td><td>${badge(r.held ? "On hold" : r.edit ? "Reviewed" : "Matched", r.held)}</td><td class="money">${r.held ? "—" : money(r.cost.total)}</td></tr>`).join("")}</tbody></table>${list.length ? "" : '<p class="pad">No matching records.</p>'}</div></section>`;
}
function sources(r) {
  return card(
    "Source comparison",
    `<p>${h(r.id)} · Original evidence stays visible after design changes.</p>${r.src.map((s) => `<div class="source"><div class="row"><b>${types[s.kind]}</b><small>${h(s.name)} · p${s.page} · ${s.method}${s.method === "OCR" ? " " + Math.round(100 * s.confidence) + "%" : ""}</small></div><code>${h(s.original || s.raw)}</code></div>`).join("")}${r.notes.length ? `<div class="info">Reviewed exceptions<br>${r.notes.map(h).join("<br>")}</div>` : ""}${sampleConflict() ? `<div class="note">In the example, revision C corrects the boardroom label to FD60. Load the revised document to run the comparison again.</div>${btn("Import revision C", "revision", "Upload", "primary")}` : ""}`,
    btn("Next hold", "next", "ChevronRight", "small"),
  );
}
function sampleConflict() {
  return (
    id === "D03" &&
    p.docs.every((d) =>
      example.some((x) => d.hash === x.hash && x.kind === d.kind),
    ) &&
    p.docs.find((d) => d.kind === "spec")?.hash === example[2].hash &&
    p.docs.find((d) => d.kind === "schedule")?.hash === example[1].hash
  );
}
function design() {
  let controls = Object.entries(labels)
    .map(([k, l]) =>
      options[k]
        ? `<label>${l}<select required name="${k}"><option value="">Select…</option>${options[k].map((x) => `<option ${focus.v[k] === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>`
        : field(k, l, focus.v[k], "number", 'min="1" max="9999"'),
    )
    .join("");
  pop(
    "Configure " + id,
    `<div id="sketch">${drawing(focus.v)}</div><div class="form">${controls}</div><div id="estimate"></div><label>Decision and evidence reference<textarea name="reason" required minlength="6" maxlength="360" placeholder="Record who checked the source and why this design was selected."></textarea></label><p>For estimating only. Saving records your review of all exceptions for this tag. No certification is implied.</p>`,
    "Save reviewed design",
    (o) => {
      let result = simulate(o);
      if (result.blocks.length) throw Error(result.blocks.join(" · "));
      if (o.reason.trim().length < 6) throw Error("Record a decision first.");
      p.edits[id] = result.edit;
      change(
        p,
        id +
          " · " +
          Object.entries(result.v)
            .map(([k, v]) => k + " " + v)
            .join(", ") +
          " · " +
          o.reason,
      );
    },
  );
  function simulate(o) {
    const values = {};
    for (let k in labels)
      values[k] = ["width", "height", "qty", "leaves", "db"].includes(k)
        ? Number(o[k])
        : o[k];
    return compute({
      ...p,
      edits: { ...p.edits, [id]: { values, reason: o.reason } },
    }).rows.find((x) => x.id === id);
  }
  let fn = () => {
    let r = simulate(
      Object.fromEntries(new FormData(modal.querySelector("form"))),
    );
    $("#sketch").innerHTML = drawing(r.v);
    $("#estimate").innerHTML = r.cost
      ? line("Proposed line", money(r.cost.total))
      : h(r.blocks.join(" · "));
  };
  modal.querySelector("form").oninput = fn;
  fn();
}

function documents() {
  return `<div class="files">${Object.entries(types)
    .map(([k, t], i) => {
      let d = p.docs.find((x) => x.kind === k);
      return `<div class="card file pad">${ic(["MapPin", "Layers", "FileText", "ScanLine"][i])}<h3>${t}</h3>${badge(d ? d.records.length + " records" : i === 1 || i === 2 ? "Required" : "Optional", !d)}<p>${h(d?.name || "No file loaded")}</p><div class="flex">${btn(d ? "Replace" : "Import", "add-" + k, "Upload", "small")}${d ? btn("Inspect", "view-" + k, "", "small") : ""}</div><br><a download href="${demos[k]}">Download example</a></div>`;
    })
    .join("")}</div>
 <div class="grid">${card("Import your own enquiry", `<p>Start a new project or replace a source. Use non-confidential examples only. Your files are processed on the demo server. The working copy is kept in this browser.</p><p>CSV headers can include ID, Room, Width, Height, Fire, Qty, Hand, Leaves, Finish, Hardware and dB. Use door tags like D01 or D-101. Keep each description on one line. Put sizes in mm, acoustic ratings in dB, quantities after “qty” and handing as LH or RH.</p><div class="source"><code>D01, Office, 926 x 2040, FD30, single, LH, qty 1<br>D01 | FD30 | 32 dB | oak veneer | lever</code></div><p>Survey sizes must describe the doorset, not the structural opening. Plans locate text labels, not untagged geometry. Compare the extracted tags with the drawing before sign-off.</p>`)}
 ${card("Source quality", p.docs.map((d) => line(types[d.kind], h([...new Set(d.methods)].join(", ")))).join("") + `<p>PDF text is read first. Scans and photographs run through RapidOCR. Character-level TF-IDF suggests finishes. Inspect each source for missed records and correct the design before estimating.</p><a href="Revision-C.txt" download>Download sample specification C</a>`)}</div>`;
}
async function readFile(file, kind) {
  if (file.size > 6000000) throw Error("Maximum file size 6 MB.");
  let body = new FormData();
  body.append("file", file);
  let res = await fetch("read", { method: "POST", body });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.detail ||
        "Could not read document.",
    );
  let d = await res.json();
  if (!d.records.length)
    throw Error(
      "No door tags found. Try a clearer scan or paste rows beginning with D01.",
    );
  return { ...d, kind, name: file.name };
}
function upload(kind) {
  pop(
    "Import " + types[kind],
    `<p>PDF (up to five pages), PNG, JPG, TXT or CSV · 6 MB. Replacing a source resets all design decisions and sign-off.</p><label>Choose file<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"></label><label>Or paste tagged rows<textarea name="paste" placeholder="D01, 926 x 2040, FD30, LH, qty 1, single"></textarea></label><small>Use one input. Files are sent to the server for extraction. Do not include confidential information.</small>`,
    "Read document",
    async (o) => {
      if (!!o.file.size === !!o.paste.trim())
        throw Error("Choose one file or paste text.");
      $("#err").textContent = "Reading · OCR can take a few seconds…";
      let d = await readFile(
        o.file.size ? o.file : new File([o.paste], kind + ".txt"),
        kind,
      );
      replace(p, d);
      layer = 1;
      id = d.records[0].id;
      notify(
        d.records.length +
          " tags imported. Inspect the source for missed records.",
      );
    },
  );
}
function inspect(k) {
  let d = p.docs.find((d) => d.kind === k);
  pop(
    h(d.name),
    `<p>${d.records.length} tagged records · ${h(d.methods.join(" / "))}</p>${d.pages.map((x) => `<img style="width:100%" src="${x}">`).join("")}<details open><summary>Read text</summary><pre>${h(d.text)}</pre></details><div class="wrap"><small>SHA-256 ${h(d.hash)}</small></div>${btn("Correct tags", "fix-" + k, "Pencil")} ${btn("Remove source", "remove-" + k, "X", "danger")}`,
  );
}
const rateLabels = {
  core: "Core / m²",
  frame: "Frame / m",
  fire30: "FD30 / leaf",
  fire60: "FD60 / leaf",
  acoustic: "Per dB over 28 / leaf",
  labour: "Labour / hour",
  hours: "Hours / leaf",
  waste: "Core waste %",
  markup: "Markup %",
  tax: "VAT %",
  delivery: "Delivery / order",
};
function pricing() {
  pop(
    "Edit rate card",
    `<p>Illustrative GBP. Finishes are per m², hardware is per leaf. Changes invalidate sign-off.</p><div class="form">${Object.keys(
      rates,
    )
      .map((k) =>
        field(
          k,
          rateLabels[k] || k,
          p.rates[k],
          "number",
          `min="0" step=".01" max="${["tax", "waste"].includes(k) ? 100 : k === "hours" ? 200 : k === "markup" ? 500 : 10000}"`,
        ),
      )
      .join("")}</div>`,
    "Apply rates",
    (o) => {
      let changed = [];
      for (let k in rates)
        if (+o[k] !== p.rates[k]) {
          changed.push(k + " " + p.rates[k] + " → " + o[k]);
          p.rates[k] = +o[k];
        }
      if (changed.length) change(p, "Rates · " + changed.join(", "));
    },
  );
}
function totals() {
  return (
    line("Priced lines", money(state.subtotal)) +
    line("Delivery", money(state.clear.length ? p.rates.delivery : 0)) +
    line("Net", money(state.net)) +
    line("VAT · " + p.rates.tax + "%", money(state.vat)) +
    `<div class="total">${line(state.ready ? "Draft total" : "Partial total", money(state.gross))}</div>`
  );
}
function costing() {
  let c = focus.cost;
  return `<div class="split"><div class="stack">${register()}${card(
    "Rate card · GBP",
    `<div class="grid">${Object.entries(p.rates)
      .map(([k, r]) => line(rateLabels[k] || k, r))
      .join(
        "",
      )}</div><small>Area = width × height. Frame covers both jambs and head. Core waste applies before markup. Values round to pennies per component.</small>`,
    btn("Edit rates", "rates", "SlidersHorizontal"),
  )}</div><div class="stack">${card(
    focus.id + " · cost per set",
    c
      ? Object.entries(c.parts)
          .map(([k, n]) => line(k, money(n)))
          .join("") +
          line("Unit cost", money(c.unit)) +
          line("Sell price · " + p.rates.markup + "% markup", money(c.sell)) +
          line("× " + focus.v.qty + " sets", money(c.total))
      : "Complete the design to calculate costs.",
    badge(focus.held ? "Excluded" : "Included", focus.held),
  )}${card("Order summary", totals() + btn("Review quotation", "tab-4", "ArrowRight", "primary widebtn"))}</div></div>`;
}
function description(r) {
  let v = r.v;
  return `${v.width} x ${v.height} mm / ${v.fire} / ${v.db} dB / ${v.leaves === 2 ? "Pair" : "Single"} ${v.hand} / ${v.finish} / ${v.hardware}`;
}
function quotation() {
  return `<div class="split"><section class="card paper"><div class="eyebrow">Draft quotation　/　${h(p.ref)}　·　R${p.rev}</div><h1>${h(p.client)}</h1><p>${h(p.name)} · Supply only · ${new Date().toLocaleDateString("en-GB")}</p>${state.rows.map((r) => line(`<span><b>${r.id}　${h(r.room)}</b><br><small>${h(description(r))} · Qty ${r.v.qty}</small></span>`, r.held ? "On hold" : money(r.cost.total))).join("")}${totals()}<p>Illustrative pricing. Excludes installation and site works. Performance requirements are unverified. No offer, product certification or manufacturing instruction.</p></section>
 <aside class="stack">${card("Estimator sign-off", !state.ready ? `<p>Resolve held lines and load both schedule and specification before exporting a quote.</p>${btn("Review exceptions", "next", "ArrowRight", "primary")}` : p.sign ? `<p>${h(p.sign.name)} · revision ${p.rev} · ${h(p.sign.date)}</p>${btn("Download quote PDF", "pdf", "FileDown", "primary widebtn")}${btn("Production schedule CSV", "csv", "Download", "widebtn")}` : `<p>Check quantities, rates, source completeness and the illustrative scope. Any change reopens review.</p>${btn("Review and sign", "sign", "ClipboardCheck", "primary")}`)}
 ${card("Technical handover", "<p>Download the source register and outstanding exceptions for a technical review. Every row keeps its reference and original evidence.</p>" + btn("Evidence CSV", "audit", "Download"))}</aside></div>`;
}
function pdf() {
  if (!state.ready || !p.sign) return;
  let doc = new jsPDF(),
    y = 0;
  function text(s, x, dy, size = 10, bold = false, right = false) {
    doc
      .setFont("helvetica", bold ? "bold" : "normal")
      .setFontSize(size)
      .text(String(s), x, dy, { align: right ? "right" : "left" });
  }
  function start() {
    doc
      .setFillColor(15, 48, 64)
      .rect(0, 0, 210, 32, "F")
      .setTextColor(255, 255, 255);
    text("DoorTrace    /    DRAFT ESTIMATE", 15, 19, 15, true);
    text(p.ref.slice(0, 20) + "   R" + p.rev, 195, 19, 10, false, true);
    doc.setTextColor(29, 58, 70);
    text(p.name, 15, 44, 13, true);
    text(p.client, 15, 52);
    text(p.sign.date.slice(0, 10), 195, 52, 10, false, true);
    text("Tag and design requirements", 15, 66, 9, true);
    text("Qty", 144, 66, 9, true, true);
    text("Unit", 168, 66, 9, true, true);
    text("GBP", 195, 66, 9, true, true);
    text(
      "Illustrative only. Supply only. No certification, installation, site works or manufacturing approval.",
      15,
      283,
      8,
    );
    y = 78;
  }
  start();
  for (let r of state.rows) {
    if (y > 247) {
      doc.addPage();
      start();
    }
    text(r.id + "   " + r.room, 15, y, 10, true);
    text(description(r), 15, y + 5, 8);
    text(r.v.qty, 144, y, 10, false, true);
    text(money(r.cost.sell), 168, y, 10, false, true);
    text(money(r.cost.total), 195, y, 10, true, true);
    doc.setDrawColor(214, 222, 227).line(15, y + 9, 195, y + 9);
    y += 16;
  }
  if (y > 222) {
    doc.addPage();
    start();
  }
  for (let [label, val] of [
    ["Subtotal", state.subtotal],
    ["Delivery", p.rates.delivery],
    ["Net", state.net],
    ["VAT " + p.rates.tax + "%", state.vat],
    ["Total", state.gross],
  ]) {
    text(label, 122, y, 10, true);
    text(money(val), 195, y, 10, true, true);
    y += 7;
  }
  text("Reviewed by " + p.sign.name, 15, y + 4, 9);
  doc.save("DoorTrace-R" + p.rev + ".pdf");
}
function download(file, data, mime) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: mime }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function csv(audit) {
  if (!audit && (!state.ready || !p.sign)) return;
  let data = [
    [
      "Revision",
      "Tag",
      "Room",
      ...Object.keys(labels),
      "Status",
      "Product screen",
      "Reason",
      "Evidence",
      "Unit GBP",
      "Total GBP",
    ],
  ];
  for (let r of state.rows)
    data.push([
      p.rev,
      r.id,
      r.room,
      ...Object.keys(labels).map((k) => r.v[k]),
      r.held ? "HOLD" : "Estimate only",
      r.product?.ref || "Unverified",
      r.edit?.reason || [...r.blocks, ...r.issues].join("; "),
      r.src
        .map((s) => s.name + " p" + s.page + ": " + (s.original || s.raw))
        .join(" / "),
      r.held ? "" : r.cost.sell,
      r.held ? "" : r.cost.total,
    ]);
  download(
    audit ? "DoorTrace-source-register.csv" : "Production-review.csv",
    data
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x)
                .replace(/^\s*[=\-+@\t\r]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n"),
    "text/csv",
  );
}

function activity() {
  return `<div class="grid">${card("Revision history", p.log.map((l) => `<div class="timeline"><small>R${l.rev} · ${h(l.date)}</small><div>${h(l.message)}</div></div>`).join(""), btn("Export log", "log", "Download", "small"))}
 <div class="stack">${card("Handover checklist", line("Sales · customer details", badge(p.client ? "Recorded" : "Missing", !p.client)) + line("Estimating · matched or reviewed", state.clear.length + " / " + state.rows.length) + line("Technical · evidence register", btn("Export", "audit", "Download", "small")) + line("Production · schedule", p.sign ? btn("Download", "csv", "Download", "small") : "Awaiting review") + "<p>Estimates use a fictional rate card. Fire and acoustic labels are customer requirements. A competent reviewer must check current product evidence, permitted configurations and applicable requirements independently.</p>")}
 ${card("Project data", `<p>One local project per browser. A new project replaces this one. Export an archive of the current sources, designs, rates and decisions for your records. No shared account or server database.</p>${btn("Download archive", "archive", "Download")}`)}</div></div>`;
}
function render() {
  state = compute(p);
  focus =
    state.rows.find((r) => r.id === id) ||
    state.rows.find((r) => r.held) ||
    state.rows[0];
  id = focus?.id;
  let empty = `<section class="card empty"><h2>Import a schedule to begin</h2><p>Use a tagged document or start with the example.</p>${btn("Documents", "tab-1", "Files", "primary")} ${btn("Load example", "reset", "RotateCcw")}</section>`;
  let content =
    page === 1
      ? documents() + productTable()
      : page === 5
        ? activity()
        : !focus
          ? empty
          : page === 0
            ? stats() +
              `<div class="split">${plan()}${detail(focus)}</div>` +
              register()
            : page === 2
              ? `<div class="split">${sources(focus)}${detail(focus)}</div>` +
                register()
              : page === 3
                ? costing()
                : quotation();
  root.innerHTML = `<header><b>${ic("DoorOpen")}DoorTrace</b><span>Estimating studio</span><div class="push flex">${btn("Sample project", "reset", "RotateCcw", "small")}${btn("New project", "new", "Plus", "small")}</div></header>
 <nav>${tabs.map((t, i) => btn(t, "tab-" + i, symbols[i], page === i ? "active" : "")).join("")}</nav>
 <main><div class="title"><div class="wrap"><div class="eyebrow">${h(p.ref)}　/　REV ${p.rev}　·　${h(p.client || "Enquiry")}</div><h1>${h(p.name)}</h1></div><div class="flex">${btn("Settings", "project", "Settings2")}${page === 0 ? btn("Import files", "tab-1", "Upload", "primary") : page === 4 ? btn("Back to costing", "tab-3", "Calculator") : btn("Quotation", "tab-4", "ArrowRight", "primary")}</div></div>
 ${mem ? '<div class="note">Browser storage is full. Export this project before leaving.</div>' : ""}${content}
 <footer class="row"><span>DoorTrace 2.0　/　Independent prototype by Waqas Ahmad　·　Illustrative pricing and design checks only</span><span>${mem ? "Session only" : "Saved in this browser"}　·　${p.sign ? "Estimate reviewed" : "Draft"}</span></footer></main>`;
  createIcons({ icons });
}
function jump(n) {
  page = n;
  only = false;
  filter = "";
  render();
  window.scrollTo(0, 0);
}
document.addEventListener("click", async (e) => {
  let el = e.target.closest("[data-a],[data-id]");
  if (!el) return;
  if (el.dataset.id) {
    id = el.dataset.id;
    let r = state.rows.find((r) => r.id === id);
    layer = r.src.find((x) => x.kind === "plan")?.page || layer;
    render();
    if (!el.classList.contains("pin") || innerWidth < 1000)
      document.querySelector(".design")?.scrollIntoView({ block: "center" });
    return;
  }
  let a = el.dataset.a,
    [op, k] = a.split("-");
  if (op === "tab") return jump(+k);
  if (op === "layer") {
    layer = +k;
    return render();
  }
  if (op === "add") return upload(k);
  if (op === "view") return inspect(k);
  if (op === "fix") {
    modal.close();
    return correction(k);
  }
  if (op === "remove") {
    if (confirm("Remove this source and reset all reviewed designs?")) {
      p.docs = p.docs.filter((d) => d.kind !== k);
      p.edits = {};
      change(p, "Removed " + types[k]);
      modal.close();
      save();
      render();
    }
    return;
  }
  switch (a) {
    case "samplecat":
      useProducts(
        await (await fetch("Evidence.csv")).text(),
        "Illustrative · Evidence.csv",
      );
      break;
    case "catalogue":
      pop(
        "Product evidence CSV",
        '<p>Use the downloadable example column order. Only load non-confidential data.</p><input required type="file" name="file" accept=".csv">',
        "Run checks",
        async (o) => {
          if (o.file.size > 100000) throw Error("Maximum 100 KB");
          useProducts(await o.file.text(), o.file.name);
        },
      );
      break;
    case "close":
      modal.close();
      break;
    case "reset":
      if (confirm("Replace this browser project with Riverside Studios?"))
        reset();
      break;
    case "new":
      project(true);
      break;
    case "project":
      project(false);
      break;
    case "hold":
      only = !only;
      render();
      break;
    case "design":
      design();
      break;
    case "rates":
      pricing();
      break;
    case "next": {
      let held = state.rows.filter((r) => r.held);
      if (!held.length) {
        if (!state.ready) return jump(1);
        return notify("All lines priced. Review costing next.");
      }
      id = held[(held.findIndex((r) => r.id === id) + 1) % held.length].id;
      jump(2);
      break;
    }
    case "revision": {
      if (
        Object.keys(p.edits).length &&
        !confirm(
          "Replacing the specification clears all design decisions. Continue?",
        )
      )
        return;
      el.disabled = true;
      try {
        let f = await fetch("Revision-C.txt");
        let d = await readFile(
          new File([await f.blob()], "Revision-C.txt"),
          "spec",
        );
        replace(p, d);
        save();
        render();
        notify("Revision C imported. Comparison updated.");
      } catch (err) {
        notify(err.message);
        el.disabled = false;
      }
      break;
    }
    case "sign":
      if (state.ready)
        pop(
          "Review draft estimate",
          `<p>${state.rows.length} tags · ${money(state.gross)} including illustrative VAT</p>${field("name", "Reviewer name or initials", "", "text", 'maxlength="40"')}<label><input required type="checkbox">I have checked source coverage, design decisions, quantities and prices. This estimate does not establish technical compliance.</label>`,
          "Confirm estimate",
          (o) => {
            if (!o.name.trim()) throw Error("Add a reviewer.");
            p.sign = { name: o.name, date: new Date().toISOString() };
            p.log.unshift({
              ...p.sign,
              rev: p.rev,
              message: "Draft reviewed by " + o.name,
            });
          },
        );
      break;
    case "pdf":
      pdf();
      break;
    case "csv":
    case "audit":
      csv(a === "audit");
      break;
    case "archive":
    case "log":
      download(
        "DoorTrace-" + a + ".json",
        JSON.stringify(a === "log" ? p.log : p, null, 2),
        "application/json",
      );
      break;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.matches(".search")) {
    filter = e.target.value;
    render();
    $(".search").focus();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("tr[data-id]")) e.target.click();
});
async function start() {
  example = await (await fetch("example.json")).json();
  sampleProducts = catalogue(await (await fetch("Evidence.csv")).text());
  try {
    p = JSON.parse(localStorage.getItem(key));
    if (!p) return reset();
    render();
  } catch {
    reset();
  }
}
start().catch((err) => {
  root.textContent = "Could not load workspace. Please refresh.";
  console.error(err);
});

function productTable() {
  return `<section class="card">${head("Product evidence screen", btn("Import catalogue", "catalogue", "Upload", "small"))}<div class="pad"><p>${p.products ? h(p.catalogueName) + " · " + p.products.length + " records." : "No catalogue loaded. Estimates will be marked unverified."} Compare requested labels, acoustic target, size, leaf count and hardware. This limited lookup cannot verify a tested assembly, legal compliance or suitability for construction.</p>
 <div class="flex"><a class="btn small" download href="Evidence.csv">Example CSV</a>${btn("Load illustrative catalogue", "samplecat", "", "small")}</div></div>
 ${
   p.products
     ? `<div class="scroll"><table><thead><tr><th>Record</th><th>Label</th><th>Max dB</th><th>Leaves</th><th>Max size</th><th>Hardware</th><th>Tags</th></tr></thead><tbody>${p.products
         .map(
           (x) =>
             `<tr><td>${h(x.ref)}</td><td>${x.fire}</td><td>${x.db}</td><td>${x.leaves}</td><td>${x.w} × ${x.h}</td><td>${x.hardware}</td><td>${
               state.rows
                 .filter((r) => r.product === x)
                 .map((r) => r.id)
                 .join(", ") || "—"
             }</td></tr>`,
         )
         .join("")}</tbody></table></div>`
     : ""
 }</section>`;
}
function useProducts(raw, name) {
  p.products = catalogue(raw);
  p.catalogueName = name;
  change(p, "Product screen updated · " + name);
  save();
  render();
}
function correction(k) {
  let d = p.docs.find((x) => x.kind === k);
  pop(
    "Correct extracted tags",
    `<p>Match each raw line to its verified tag. The original text stays in the evidence register. Corrections reset design decisions.</p>${d.records.map((r, i) => field("tag" + i, r.raw, r.id, "text", 'pattern="D[0-9]{1,5}[A-Z]?"')).join("")}<label>Source of correction<input required minlength="5" name="why"></label>`,
    "Reconcile corrected tags",
    (o) => {
      let edits = [];
      d.records.forEach((r, i) => {
        if (r.id !== o["tag" + i]) {
          edits.push(r.id + " → " + o["tag" + i]);
          r.id = o["tag" + i];
          r.corrected = true;
        }
      });
      if (!edits.length) throw Error("No tags changed.");
      p.edits = {};
      change(p, d.name + " · " + edits.join(", ") + " · " + o.why);
    },
  );
}
