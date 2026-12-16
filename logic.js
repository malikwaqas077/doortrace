export const labels = {
  width: "Width · mm",
  height: "Height · mm",
  qty: "Quantity",
  fire: "Fire label",
  db: "Acoustic · dB",
  leaves: "Leaves",
  hand: "Handing",
  finish: "Finish",
  hardware: "Hardware",
};
export const options = {
  leaves: [1, 2],
  hand: ["LH", "RH"],
  finish: ["Oak", "White", "Walnut", "Laminate"],
  hardware: ["Lever", "Access", "Panic"],
  fire: ["FD30", "FD60", "FD30S", "FD60S"],
};
export const types = {
  plan: "Floor plan",
  schedule: "Schedule",
  spec: "Specification",
  site: "Site survey",
};
export const rates = {
  core: 98,
  frame: 19,
  fire30: 42,
  fire60: 97,
  acoustic: 4,
  Oak: 58,
  Walnut: 86,
  White: 30,
  Laminate: 44,
  Lever: 47,
  Access: 175,
  Panic: 120,
  labour: 38,
  hours: 1.6,
  waste: 6,
  markup: 22,
  tax: 20,
  delivery: 95,
};
export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fresh = () => ({
  name: "New project",
  client: "",
  ref: "DT-001",
  docs: [],
  edits: {},
  log: [],
  rates: { ...rates },
  rev: 0,
  sign: null,
});
export function change(p, message) {
  p.rev++;
  p.sign = null;
  p.log.unshift({ date: new Date().toISOString(), message, rev: p.rev });
}
export function replace(p, doc) {
  let prev = p.docs.find((d) => d.kind === doc.kind);
  p.docs = p.docs.filter((d) => d.kind !== doc.kind).concat(doc);
  p.edits = {};
  change(
    p,
    types[doc.kind] +
      " · " +
      doc.name +
      " / " +
      doc.hash.slice(0, 10) +
      (prev ? " replaced " + prev.name + " / " + prev.hash.slice(0, 10) : "") +
      " · design checks reset",
  );
}
export function price(v, r) {
  let area = (v.width * v.height) / 1e6,
    perimeter = (2 * v.height + v.width) / 1000;
  let parts = {
    "Core & waste": round(area * r.core * (1 + r.waste / 100)),
    Frame: round(perimeter * r.frame),
    Finish: round(area * r[v.finish]),
    Hardware: r[v.hardware] * v.leaves,
    "Fire package":
      (v.fire.startsWith("FD60") ? r.fire60 : r.fire30) * v.leaves,
    "Acoustic package": round(Math.max(v.db - 28, 0) * r.acoustic * v.leaves),
    Labour: round(r.hours * r.labour * v.leaves),
  };
  let unit = round(Object.values(parts).reduce((a, b) => a + b, 0));
  let sell = round(unit * (1 + r.markup / 100));
  return { parts, unit, sell, total: round(sell * v.qty) };
}
export function compute(p) {
  const groups = new Map();
  for (let d of p.docs)
    for (let rec of d.records) {
      if (!groups.has(rec.id)) groups.set(rec.id, []);
      groups
        .get(rec.id)
        .push({
          ...rec,
          kind: d.kind,
          name: d.name,
          method: d.methods[rec.page - 1],
        });
    }
  let rows = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([id, src]) => {
      let edit = p.edits[id],
        fields = {},
        issues = [],
        notes = [],
        blocks = [];
      for (let k in labels) {
        let values = [
          ...new Set(
            src.map((s) => s.fields[k]).filter((v) => v !== undefined),
          ),
        ];
        fields[k] = edit?.values[k] ?? values[0] ?? "";
        if (!values.length)
          issues.push("Missing " + labels[k].split(" ·")[0].toLowerCase());
        if (values.length > 1)
          issues.push(labels[k] + " differs: " + values.join(" / "));
      }
      for (let k in types) {
        let count = src.filter((s) => s.kind === k).length;
        if (count > 1) issues.push("Repeated ID in " + types[k]);
        if (
          !count &&
          (k === "schedule" || k === "spec" || p.docs.some((d) => d.kind === k))
        )
          issues.push("Absent from " + types[k]);
      }
      if (src.some((s) => s.method === "OCR" || /^D[-.]?O/i.test(s.raw)))
        issues.push("Verify recognised tag and values");
      const v = fields;
      for (let k of Object.keys(labels)) {
        if (
          options[k]
            ? !options[k].includes(v[k])
            : !Number.isInteger(v[k]) || v[k] < 1
        )
          blocks.push("Check " + labels[k]);
      }
      if (v.qty > 999) blocks.push("Quantity above 999");
      if (
        v.width &&
        v.leaves &&
        (v.width / v.leaves < 550 || v.width / v.leaves > 1200)
      )
        blocks.push("Outside demo width range per leaf (550–1200 mm)");
      if (v.height && (v.height < 1700 || v.height > 2600))
        blocks.push("Outside demo height range (1700–2600 mm)");
      if (v.db && (v.db < 28 || v.db > 45))
        blocks.push("No demo acoustic package at this rating (28–45 dB)");
      if (v.fire.endsWith("S"))
        issues.push("Smoke requirement needs specialist evidence");
      if (v.db >= 40 || (v.leaves === 2 && v.fire.startsWith("FD60")))
        issues.push("Request separate performance evidence");
      if (edit?.reason) notes.push(...issues.splice(0));
      let product = evidence(v, p.products);
      if (p.products && !product)
        blocks.push(
          "No catalogue match. Revise the design or provide a matching product record.",
        );
      let cost = blocks.length ? null : price(v, p.rates);
      let room =
        src
          .find((x) => x.kind === "schedule")
          ?.raw.match(/^\S+?[,| ]+([A-Za-z][A-Za-z .'-]{1,35})[,|]/)?.[1] || "";
      return {
        id,
        room,
        product,
        src,
        v,
        blocks,
        issues,
        notes,
        cost,
        edit,
        held: !!(issues.length + blocks.length),
      };
    });
  let clear = rows.filter((x) => !x.held);
  let subtotal = round(clear.reduce((a, x) => a + x.cost.total, 0));
  let net = round(subtotal + (clear.length ? p.rates.delivery : 0)),
    vat = round((net * p.rates.tax) / 100);
  return {
    rows,
    clear,
    subtotal,
    net,
    vat,
    gross: round(net + vat),
    ready:
      !!rows.length &&
      clear.length === rows.length &&
      p.docs.every((d) => d.records.length > 0) &&
      ["schedule", "spec"].every((k) => p.docs.some((d) => d.kind === k)),
  };
}
export function catalogue(raw) {
  let lines = raw.trim().split(/\r?\n/);
  if (
    lines.shift()?.trim() !==
      "reference,fire,max_db,leaves,max_width_mm,max_height_mm,hardware" ||
    !lines.length ||
    lines.length > 500
  )
    throw Error("Use the sample header and 1–500 product records.");
  return lines.map((line, i) => {
    let parts = line.split(",").map((x) => x.trim()),
      [ref, fire, db, leaves, w, h, hardware] = parts;
    if (
      parts.length !== 7 ||
      !/^[a-z0-9_.-]{1,60}$/i.test(ref) ||
      !options.fire.includes(fire) ||
      !options.hardware.includes(hardware) ||
      ![1, 2].includes(+leaves) ||
      ![w, h, db].every((x) => Number.isInteger(+x) && +x > 0)
    )
      throw Error("Invalid product row " + (i + 2));
    return { ref, fire, db: +db, leaves: +leaves, w: +w, h: +h, hardware };
  });
}
export function evidence(v, products) {
  return products?.find(
    (x) =>
      v.fire === x.fire &&
      v.db <= x.db &&
      v.leaves === x.leaves &&
      v.hardware === x.hardware &&
      v.width <= x.w &&
      v.height <= x.h,
  );
}
