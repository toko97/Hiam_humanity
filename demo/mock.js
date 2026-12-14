// שכבת הדגמה: מחליפה את השרת בתוך הדפדפן, כדי שאפשר יהיה לראות את התוכנה בדף ב-claude.ai.
// התשובות של "Claude" והתמונות כאן הן דוגמאות. הכל נשמר רק בדפדפן של מי שצופה.
// window.DEMO_CONFIG מוזרק בזמן הבנייה (scripts/build-demo.mjs).
(function () {
  "use strict";
  document.documentElement.lang = "he";
  document.documentElement.dir = "rtl";

  const CFG = window.DEMO_CONFIG;
  const KEY = "hiam-demo-v1";

  // ---------- אחסון ----------
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { db = null; }
  const fresh = !db;
  if (fresh) db = structuredClone(CFG.emptyDb);
  db.images ??= {};
  db.styleSamples ??= {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* מלא או חסום: ממשיכים בזיכרון */ } };

  const uid = () => crypto.randomUUID();
  window.DEMO_IMG = (file) => db.images[file] || CFG.backgroundImages?.[file] || "";

  // ---------- תמונות מופשטות על קנבס ----------
  function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const PALETTES = [
    ["#F2B880", "#9CC5C0", "#E7C9A0", "#F7E3C6", "#EADFCF"],
    ["#E07A5F", "#3D405B", "#81B29A", "#F2CC8F", "#F4F1DE"],
    ["#B5654A", "#D99A6C", "#8C4B3A", "#E9C9A8", "#F3E6D6"],
    ["#A7C4BC", "#DCC7AA", "#6B8F71", "#F1E3D3", "#E8EFE6"],
    ["#C98986", "#F6BD60", "#84A59D", "#F7EDE2", "#F5CAC3"],
  ];
  function paint(seedText, style) {
    const W = 360, H = 540;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const r = rng(hash(seedText + style));
    const pal = PALETTES[Math.floor(r() * PALETTES.length)];
    g.fillStyle = pal[4]; g.fillRect(0, 0, W, H);
    const blob = (blur, n) => {
      g.filter = `blur(${blur}px)`;
      for (let i = 0; i < n; i++) {
        g.globalAlpha = 0.55 + r() * 0.4; g.fillStyle = pal[i % 4];
        g.beginPath(); g.arc(r() * W, r() * H, 60 + r() * 120, 0, Math.PI * 2); g.fill();
      }
      g.filter = "none"; g.globalAlpha = 1;
    };
    if (style === "abstract_geo" || style === "illustration") {
      g.fillStyle = pal[1]; g.fillRect(0, H * (0.5 + r() * 0.2), W, H);
      g.fillStyle = pal[0]; g.beginPath(); g.arc(W * (0.3 + r() * 0.4), H * (0.3 + r() * 0.15), 50 + r() * 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = pal[2]; g.beginPath(); g.arc(W * r(), H, 120 + r() * 60, Math.PI, 0); g.fill();
    } else if (style === "abstract_lines") {
      g.strokeStyle = pal[1]; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(W / 2, H * 1.05, 40 + i * 26, Math.PI, 0); g.stroke(); }
      g.fillStyle = pal[0]; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(r() * W, r() * H * 0.6, 3 + r() * 4, 0, Math.PI * 2); g.fill(); }
    } else if (style === "abstract_texture" || style === "pastel") {
      for (let i = 0; i < 180; i++) {
        g.save(); g.translate(r() * W, r() * H); g.rotate(-0.6 + r() * 0.3);
        g.globalAlpha = 0.5 + r() * 0.5; g.fillStyle = pal[Math.floor(r() * 4)];
        g.fillRect(-30, -6, 50 + r() * 60, 10 + r() * 14); g.restore();
      }
      g.globalAlpha = 1;
    } else if (style === "collage") {
      for (let i = 0; i < 5; i++) {
        g.fillStyle = pal[i % 4]; g.beginPath();
        g.moveTo(r() * W, 0); g.lineTo(W, r() * H); g.lineTo(r() * W, H); g.lineTo(0, r() * H); g.closePath(); g.fill();
      }
    } else if (style === "photo") {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, pal[3]); gr.addColorStop(0.6, pal[2]); gr.addColorStop(1, pal[1]);
      g.fillStyle = gr; g.fillRect(0, 0, W, H); blob(40, 3);
    } else {
      blob(style === "abstract_watercolor" || style === "watercolor" ? 18 : 34, 6);
    }
    // גרעיניות עדינה
    const img = g.getImageData(0, 0, W, H); const d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
    return cv.toDataURL("image/jpeg", 0.82);
  }
  function storeImage(dataUrl) { const file = `${uid()}.jpg`; db.images[file] = dataUrl; return file; }

  // ---------- תוכן לדוגמה ----------
  function seed() {
    const ex = [
      { topic: "חמלה", quote: "חמלה היא לעצור רגע ולהקשיב באמת, גם כשכולם ממהרים.", style: "abstract_soft", d: { background: "#FBF1E6", text: "#3A2A20", accent: "#B4563A", font: "Frank Ruhl Libre", layout: "top" } },
      { topic: "שייכות", quote: "אני שייכת למקום שבו מחכים לי.", style: "abstract_geo", d: { background: "#E7EFE6", text: "#2D3B2D", accent: "#6B8F71", font: "Heebo", layout: "frame" } },
      { topic: "טכנולוגיה וקשר אנושי", quote: "הטלפון מחבר אותי לכולם, אבל חיבוק עדיין לא עובר בהודעה.", style: "abstract_watercolor", d: { background: "#FCE8DA", text: "#4A2C2A", accent: "#C0643F", font: "Suez One", layout: "full" } },
    ];
    for (const e of ex) {
      const file = storeImage(paint(e.quote, e.style));
      const now = new Date(Date.now() - Math.random() * 6e8).toISOString();
      const card = {
        id: uid(), createdAt: now, updatedAt: now, topic: e.topic, quote: e.quote, signature: "כרטיס לדוגמה",
        transcript: [], image: { file, prompt: "", style: e.style }, status: "approved",
        design: { ...e.d, textSize: 1 },
      };
      db.cards.push(card); db.booklet.order.push(card.id);
    }
    save();
  }
  if (fresh) seed();

  const QUESTIONS = (t) => [
    { q: `מה המילה "${t}" מעוררת בך?`, s: "מה עולה לך בראש?", c: ["רגע מהבית", "אדם קרוב", "תחושה בגוף"] },
    { q: `ספרי על רגע אחד שבו הרגשת ${t}.`, s: "מתי זה קרה לך?", c: ["השבוע", "לפני הרבה שנים", "בכל יום"] },
    { q: `איך ${t} נראה היום, בעולם של טלפונים ומהירות?`, s: "מה השתנה היום?", c: ["יותר קשה", "יותר קל", "אותו דבר"] },
    { q: `מה היית רוצה שאנשים יבינו על ${t}?`, s: "מה חשוב לך שידעו?", c: [] },
    { q: `אם ${t} היה צבע, איזה צבע הוא היה?`, s: "איזה צבע מתאים?", c: ["כתום חם", "ירוק רך", "כחול שקט"] },
  ];
  const IDEAS = [
    { title: "שני צבעים נוגעים", description: "כתמי צבע חמים וקרירים שנמזגים זה בזה" },
    { title: "גל רך", description: "תנועה איטית של אור מלמטה למעלה" },
    { title: "נשימה", description: "מעגלים שמתרחבים לאט מהמרכז" },
  ];

  // ---------- נתבים ----------
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const bookletIds = () => new Set(db.cards.map((c) => c.id));

  async function route(method, path, body) {
    let m;
    if (method === "GET" && path === "/api/status") return json({ ...CFG.status, claude: true, images: true, demo: true });
    if (method === "GET" && path === "/api/backgrounds") return json(CFG.backgrounds || []);
    if (method === "GET" && path === "/api/state") { const { images, ...rest } = db; return json(rest); }

    if (method === "PUT" && path === "/api/project") { db.project.theme = String(body.theme || "").slice(0, 80); save(); return json(db.project); }
    if (method === "POST" && path === "/api/topics") { const t = { id: uid(), name: String(body.name).slice(0, 40) }; db.topics.push(t); save(); return json(t); }
    if (method === "DELETE" && (m = path.match(/^\/api\/topics\/(.+)$/))) { db.topics = db.topics.filter((t) => t.id !== m[1]); save(); return json({ ok: true }); }

    if (method === "POST" && path === "/api/cards") {
      const now = new Date().toISOString();
      const card = { ...body, id: uid(), createdAt: now, updatedAt: now };
      db.cards.push(card); db.booklet.order.push(card.id); save(); return json(card);
    }
    if (method === "PUT" && (m = path.match(/^\/api\/cards\/(.+)$/))) {
      const i = db.cards.findIndex((c) => c.id === m[1]);
      if (i < 0) return json({ error: "הכרטיס לא נמצא." }, 404);
      db.cards[i] = { ...db.cards[i], ...body, id: m[1], updatedAt: new Date().toISOString() }; save(); return json(db.cards[i]);
    }
    if (method === "DELETE" && (m = path.match(/^\/api\/cards\/(.+)$/))) {
      db.cards = db.cards.filter((c) => c.id !== m[1]); db.booklet.order = db.booklet.order.filter((id) => id !== m[1]); save(); return json({ ok: true });
    }
    if (method === "PUT" && path === "/api/booklet") {
      if (Array.isArray(body.order)) { const ids = bookletIds(); db.booklet.order = body.order.filter((id) => ids.has(id)); }
      for (const k of ["title", "subtitle", "coverImage", "coverDesign"]) if (body[k] !== undefined) db.booklet[k] = body[k];
      save(); return json(db.booklet);
    }

    if (method === "POST" && path === "/api/ai/question") {
      await wait(700);
      const n = (body.transcript || []).length;
      const q = QUESTIONS(body.topic)[n % 5];
      return json({ question: q.q, simpler: q.s, choices: q.c, ready_to_write: n >= 3, pause_suggested: false, note_for_guide: n >= 3 ? "יש מספיק חומר למשפט." : "" });
    }
    if (method === "POST" && path === "/api/ai/sentences") {
      await wait(900);
      const ans = (body.transcript || []).map((t) => t.a).filter(Boolean);
      const clean = (s) => s.replace(/[.!?]+$/, "");
      const opts = [{ text: `${clean(ans[0])}.`, note: "כמעט מילה במילה, מהתשובה הראשונה" }];
      if (ans.length > 1) opts.push({ text: `${clean(ans[0])}, ו${clean(ans[ans.length - 1])}.`, note: "מחבר בין שתי תשובות" });
      opts.push({ text: `${body.topic} זה ${clean(ans[ans.length - 1])}.`, note: "קצר וחד" });
      return json({ options: opts });
    }
    if (method === "POST" && path === "/api/ai/design") {
      await wait(900);
      return json({
        images: IDEAS.map((x, i) => ({ ...x, prompt_en: `${body.quote}#${i}` })),
        palettes: [{ name: "חום שקט", background: "#FBF1E6", text: "#3A2A20", accent: "#B4563A" }, { name: "מרווה", background: "#E7EFE6", text: "#2D3B2D", accent: "#6B8F71" }],
        fonts: ["Frank Ruhl Libre", "Heebo"],
      });
    }
    if (method === "POST" && path === "/api/images/generate") {
      await wait(1100);
      const file = storeImage(paint(body.prompt + Math.random(), body.style)); save();
      return json({ file, prompt: body.prompt, style: body.style });
    }
    if (method === "POST" && path === "/api/images/upload") { const file = storeImage(body.dataUrl); save(); return json({ file, prompt: "", style: "upload" }); }
    if (method === "POST" && (m = path.match(/^\/api\/style-samples\/(.+)$/))) {
      await wait(300);
      const file = storeImage(paint("sample", m[1])); db.styleSamples[m[1]] = file; save();
      return json({ style: m[1], file });
    }
    return json({ error: "לא נמצא." }, 404);
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.startsWith("/api/")) return realFetch(input, init);
    const body = init.body ? JSON.parse(init.body) : {};
    try { return await route((init.method || "GET").toUpperCase(), url, body); }
    catch (err) { console.error(err); return json({ error: "משהו השתבש בהדגמה." }, 500); }
  };
})();
