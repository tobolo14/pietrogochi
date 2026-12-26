// Pietro, il bulldog con la bandana: un cagnolino da accudire sulla Home.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#1C57B8", "#0E2F69"), INK = "#FFFFFF", SOFT = "#FFFFFF33", RED = "#D9343B";
const { t, second, main, quiet, box, root: base } = system({ ground: GROUND, well: P("#174A9E", "#16407F"), ink: INK, gray: "#FFFFFFD0", accent: INK, muted: "#FFFFFFB8" });
const FOOD_H = 3.5 * 3600000, JOY_H = 4 * 3600000, MESS_H = 6 * 3600000, GAME = "https://claude.ai/artifact/WH6FowCQWq52fjJDmn9fTd";

// il muso: tracciati in una stanza 0...1
const WHITE = "#FFFFFF", FAWN = "#9A6237", EAR = "#4B332A", DARK = "#241A1A", SKIN = "#F1DCD0", ROSE = "#E9808C";
const flip = d => d.map(([k, ...v]) => [k, ...v.map((n, i) => (i % 2 ? n : 1 - n))]);
const EAR_L = [["M", .24, .13], ["Q", .05, .07, .02, .28], ["Q", .01, .45, .10, .47], ["Q", .19, .42, .26, .27], ["Z"]];
const HEAD = [["M", .5, .08], ["Q", .80, .06, .84, .29], ["Q", .93, .48, .90, .62], ["Q", .86, .84, .5, .85], ["Q", .14, .84, .10, .62], ["Q", .07, .48, .16, .29], ["Q", .20, .06, .5, .08], ["Z"]];
const PATCH = [["M", .37, .082], ["Q", .18, .09, .16, .29], ["Q", .08, .46, .097, .58], ["Q", .28, .63, .40, .47], ["Q", .43, .38, .36, .27], ["Q", .33, .18, .37, .082], ["Z"]];
const SPOT = [["M", .745, .135], ["Q", .82, .18, .84, .29], ["Q", .90, .41, .90, .52], ["Q", .80, .36, .745, .135], ["Z"]];
const JOWL = [["M", .5, .50], ["Q", .74, .46, .81, .64], ["Q", .83, .82, .67, .82], ["Q", .56, .82, .5, .75], ["Q", .44, .82, .33, .82], ["Q", .17, .82, .19, .64], ["Q", .26, .46, .5, .50], ["Z"]];
const NOSE = [["M", .5, .47], ["Q", .62, .47, .62, .54], ["Q", .61, .61, .5, .62], ["Q", .39, .61, .38, .54], ["Q", .38, .47, .5, .47], ["Z"]];
const SCARF = [["M", .14, .76], ["Q", .5, .92, .86, .76], ["L", .90, .83], ["Q", .74, .97, .52, .995], ["Q", .26, .97, .10, .83], ["Z"]];
const LIP = [["M", .5, .62], ["L", .5, .72], ["M", .30, .76], ["Q", .44, .76, .5, .70], ["Q", .56, .76, .70, .76]];
const TONGUE = [["M", .43, .745], ["Q", .5, .70, .57, .745], ["L", .57, .83], ["Q", .5, .91, .43, .83], ["Z"]];
const arc = (x, up) => [["M", x - .065, .415], ["Q", x, .415 + (up ? -.075 : .06), x + .065, .415]];
const face = (mood, w) => { const at = (d, o) => Path({ d, width: w, height: w, ...o }), ln = (d, k = .022) => at(d, { stroke: DARK, lineWidth: Math.max(1.5, w * k), lineCap: "round" });
  const dot = (x, y, r, c) => Circle({ fill: c, width: r * w * 2, height: r * w * 2, offset: { x: (x - r) * w, y: (y - r) * w } });
  const eyes = mood === "sleep" ? [ln([...arc(.29), ...arc(.71)], .026)] : mood === "happy" ? [ln([...arc(.29, 1), ...arc(.71, 1)], .03)]
    : [dot(.29, .405, .048, DARK), dot(.71, .405, .048, DARK), dot(.275, .388, .015, WHITE), dot(.695, .388, .015, WHITE), ln(mood === "fine" ? [["M", .22, .335], ["L", .35, .345], ["M", .65, .345], ["L", .78, .335]] : [["M", .21, .36], ["L", .35, .31], ["M", .65, .31], ["L", .79, .36]], .02)];
  return ZStack({ align: "topLeading", width: w, height: w, label: "Pietro, " + MOOD[mood] }, at(SCARF, { fill: RED }), [[.27, .885], [.39, .925], [.61, .925], [.73, .885]].map(([x, y]) => dot(x, y, .013, WHITE)), at(HEAD, { fill: WHITE }), at(PATCH, { fill: FAWN }), at(SPOT, { fill: FAWN }), at(EAR_L, { fill: EAR }), at(flip(EAR_L), { fill: EAR }), at(JOWL, { fill: SKIN }), mood === "happy" ? at(TONGUE, { fill: ROSE }) : null, ln(LIP, .018), at(NOSE, { fill: DARK }), eyes); };
const MOOD = { happy: "Felice", fine: "Tranquillo", hungry: "Affamato", bored: "Annoiato", dirty: "Da pulire", sleep: "Dorme" };

const midnight = at => new Date(at).setHours(0, 0, 0, 0), dayKey = at => { const d = new Date(at); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
const left = (n, at, per, now) => Math.max(0, Math.min(4, n - (now - (at || now)) / per));
const food = ctx => left(ctx.state.food, ctx.state.foodAt, FOOD_H, ctx.now), joy = ctx => left(ctx.state.joy, ctx.state.joyAt, JOY_H, ctx.now);
const mess = ctx => (ctx.state.cleanAt ? Math.max(0, Math.min(3, Math.floor((ctx.now - ctx.state.cleanAt) / MESS_H))) : 0);
const hello = ctx => { const s = ctx.state; if (!s.born) { s.born = s.foodAt = s.joyAt = s.cleanAt = ctx.now; s.log = [{ k: "home", at: ctx.now }]; } };
const note = (ctx, k, say) => { const s = ctx.state; if (k) { s.log = [{ k, at: ctx.now }, ...s.log].slice(0, 12); const d = dayKey(ctx.now); s.days = { ...Object.fromEntries(Object.entries(s.days).filter(([q]) => +q > d - 7)), [d]: (s.days[d] || 0) + 1 }; } s.say = say; s.sayAt = ctx.now; };
const KIND = { meal: ["bowl-food", "Pappa"], pet: ["heart", "Coccole"], clean: ["broom", "Pulizia"], home: ["house", "Arrivato a casa"] };
const moodOf = ctx => { const h = new Date(ctx.now).getHours(), s = ctx.state, fresh = s.say && ctx.now - s.sayAt < 60000 && ctx.now >= s.sayAt;
  const f = Math.ceil(food(ctx)), j = Math.ceil(joy(ctx)), m = mess(ctx), mood = !fresh && (h >= 23 || h < 7) ? "sleep" : f <= 1 ? "hungry" : m > 0 ? "dirty" : j <= 1 ? "bored" : f >= 3 && j >= 3 ? "happy" : "fine";
  return { f, j, m, mood: fresh && mood !== "hungry" ? "happy" : mood, word: fresh ? s.say : MOOD[mood] }; };

widget = {
  layout: 2,
  initialState: { born: 0, food: 1, foodAt: 0, joy: 2, joyAt: 0, cleanAt: 0, log: [], days: {}, say: "", sayAt: 0 }, refreshMinutes: 360,
  async load(ctx) { hello(ctx); },
  timeline(ctx) { const s = ctx.state, out = [s.sayAt + 61000], d = new Date(ctx.now), day = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    if (s.born) { for (let k = 0; k < 4; k++) out.push(s.foodAt + (s.food - k) * FOOD_H + 1000, s.joyAt + (s.joy - k) * JOY_H + 1000); for (let k = 1; k < 4; k++) out.push(s.cleanAt + k * MESS_H + 1000); }
    out.push(day(0, 7), day(0, 23), day(1, 0), day(1, 7)); return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 14).map(at => ({ at, state: {} })); },
  actions: {
    feed(ctx) { hello(ctx); const s = ctx.state, c = food(ctx); if (c > 3) return note(ctx, null, s.say === "È sazio" ? "Pancia piena" : "È sazio"); s.food = Math.min(4, Math.ceil(c) + 1); s.foodAt = ctx.now; note(ctx, "meal", s.say === "Gnam!" ? "Che buono!" : "Gnam!"); },
    pet(ctx) { hello(ctx); const s = ctx.state; s.joy = Math.min(4, Math.ceil(joy(ctx)) + 1); s.joyAt = ctx.now; note(ctx, "pet", s.say === "Che bello!" ? "Ancora!" : "Che bello!"); },
    clean(ctx) { hello(ctx); const s = ctx.state, m = mess(ctx); if (!m) return note(ctx, null, s.say === "È pulito" ? "Già lucido" : "È pulito"); s.cleanAt = ctx.now; note(ctx, "clean", "Pulito!"); },
  },
  render(ctx) { const f = ctx.family, s = ctx.state, w = ctx.width - 40, h = ctx.height - 40, m = moodOf(ctx), D = 36, root = { ...base, design: "rounded" };
    const age = Math.max(0, dayKey(ctx.now) - dayKey(s.born || ctx.now)), clock = (ms, day) => new Intl.DateTimeFormat(ctx.locale, { ...(day ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const pips = (n, what, icon = "heart", size = 15) => HStack({ spacing: 3, label: what + ": " + n + " su 4" }, [0, 1, 2, 3].map(i => Icon(icon, { font: size, style: "fill", color: INK, opacity: i < n ? 1 : 0.28 })));
    const urge = m.f <= 1 ? "feed" : m.m > 0 ? "clean" : m.j <= 1 ? "pet" : "feed", LABEL = { feed: "Pappa", pet: "Coccole", clean: "Pulisci" }, ICON = { feed: "bowl-food", pet: "heart", clean: "broom" };
    const key = a => Button({ action: a, style: "plain" }, Icon(ICON[a], { label: LABEL[a], font: 17, width: D, height: D, clip: "circle", style: "fill", ...(a === urge ? { color: GROUND, background: INK } : { color: INK, background: SOFT }) }));
    const keys = ["feed", "pet", "clean"].map(key), wide = a => (a === urge ? main : quiet)(LABEL[a], a, undefined, { font: 15, maxWidth: "infinity", height: 40, padding: { horizontal: 4 } });
    const word = (font, o) => t(m.word, font, font > 20 ? "bold" : "semibold", { minScale: 0.8, ...o });
    const diary = rh => List({ id: "diary", spacing: 0 }, Header({ height: 28 }, t("Diario", 17, "semibold", LEFT)), s.log.map(e => HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, Icon(KIND[e.k][0], { font: 17, color: INK }), t(KIND[e.k][1], 15, "semibold", LEFT), second(clock(e.at, true), 15, { fixedSize: true }))));
    const need = (name, n, icon) => HStack({ spacing: 8, maxWidth: "infinity" }, second(name, 15, LEFT), pips(n, name, icon, 17));
    if (f === "small") { const top = h - D - 4, other = urge === "pet" ? "feed" : "pet";
      return VStack({ ...root, spacing: 8 }, VStack({ align: "leading", spacing: 4, height: top, maxWidth: "infinity" }, word(15, { ...LEFT, height: 18 }), HStack({ spacing: 10, maxWidth: "infinity" }, face(m.mood, top - 22), VStack({ align: "leading", spacing: 4, ...LEFT }, t(m.f + "/4", 20, "bold", { contentTransition: "numericText" }), second("Pappa", 15)))),
        HStack({ spacing: 8, height: D, margin: { horizontal: -4, bottom: -4 } }, main(LABEL[urge], urge, undefined, { maxWidth: "infinity", height: D, padding: { horizontal: 4 } }), key(other))); }
    if (f === "medium")
      return HStack({ ...root, spacing: 16 }, face(m.mood, h), VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, word(20), Spacer({ minLength: 0 }), second("Pappa", 13), pips(m.f, "Pappa", "bowl-food", 17), second("Felicità", 13), pips(m.j, "Felicità", "heart", 17)), VStack({ spacing: (h + 8 - 3 * D) / 2, width: D, margin: { vertical: -4, trailing: -4 } }, keys));
    const facts = VStack({ align: "leading", spacing: 8, ...LEFT }, word(28), second(age === 0 ? "Primo giorno" : age === 1 ? "1 giorno con te" : age + " giorni con te"), need("Pappa", m.f, "bowl-food"), need("Felicità", m.j, "heart"));
    const buttons = HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, wide("feed"), wide("pet"), wide("clean"));
    const game = Link(GAME, HStack({ spacing: 6, height: 32, maxWidth: "infinity" }, t("Apri il Pietrogochi 3D", 15, "semibold", LEFT), Icon("arrow-up-right", { font: 17, color: INK })));
    const today = dayKey(ctx.now), top7 = Math.max(6, ...Object.values(s.days)), week = VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, HStack({ maxWidth: "infinity" }, t("Cure della settimana", 17, "semibold", LEFT), second(String(s.days[today] || 0) + " oggi")),
      ZStack({ maxWidth: "infinity", label: Object.values(s.days).filter(Boolean).length + " giorni di cure su 7" }, HStack({ spacing: 0, maxWidth: "infinity" }, [6, 5, 4, 3, 2, 1, 0].map(i => { const n = s.days[today - i] || 0; return VStack({ spacing: 4, maxWidth: "infinity" }, ZStack({ align: "bottom", width: 14, height: 44 }, Capsule({ fill: INK, opacity: n ? 1 : i ? 0.28 : 0.6, width: 14, height: Math.max(14, 44 * n / top7) })), second(new Intl.DateTimeFormat(ctx.locale, { weekday: "narrow", timeZone: "UTC" }).format(new Date((today - i) * DAY)), 13)); }))));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ align: "leading", spacing: 12, ...FULL }, HStack({ spacing: 16, maxWidth: "infinity", maxHeight: "infinity" }, face(m.mood, 150), facts), buttons, week), VStack({ spacing: 4, ...FULL }, diary((h - 36 - 28) / 7), game));
    if (f === "large") return VStack({ ...root, spacing: 12 }, HStack({ spacing: 16, height: 120, maxWidth: "infinity" }, face(m.mood, 120), facts), buttons, VStack({ spacing: 0, ...FULL }, diary((h - 120 - 40 - 24 - 32 - 28) / 3), game));
    return VStack({ ...root, spacing: 16 }, HStack({ spacing: 16, height: 120, maxWidth: "infinity" }, face(m.mood, 120), facts), buttons, week, VStack({ spacing: 0, ...FULL }, diary((h - 120 - 40 - 92 - 48 - 32 - 28) / 4), game));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => Gauge({ value: Math.ceil(food(ctx)), max: 4, valueLabel: Math.ceil(food(ctx)) + "/4", label: "Pappa", style: "circularCapacity" }),
    rectangular: ctx => { const m = moodOf(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Pietro", { font: 15, weight: "semibold", lineLimit: 1 }), Text(m.word, { font: 15, lineLimit: 1 }), Text("Pappa " + m.f + "/4", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => Text("Pietro: " + moodOf(ctx).word),
  },
  control: ctx => ({ title: "Dai la pappa", value: "Pappa " + Math.ceil(food(ctx)) + "/4", icon: "fork-knife", action: "feed" }),
};
