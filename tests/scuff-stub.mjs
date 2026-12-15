// A stand-in for the Scuff server's get_share, for tests only. No dependencies.
// GET /__log lists the codes asked for; POST /__reset clears it.
import { createServer } from "node:http";

const ex = (name, extra = {}) => ({
  name,
  slug: null,
  kind: "weight_reps",
  muscle: "upper_back",
  equipment: "Barbell",
  perSide: false,
  cue: null,
  ...extra,
});

const WORKOUT = {
  v: 1,
  name: "Pull day",
  items: [
    { exercise: ex("Barbell row"), sets: 3, min: 8, max: 12, rest: 90 },
    { exercise: ex("Pull-up", { kind: "bodyweight_reps", equipment: "pull_up_bar" }), sets: 4, min: 5, max: 5, rest: 120 },
    { exercise: ex("Dead hang", { kind: "hold", equipment: "Bar", cue: "Shoulders down" }), sets: 3, min: 20, max: 40, rest: 60 },
  ],
};

const ROUTINE = {
  v: 1,
  name: "Four day split",
  days: [
    {
      name: "Day one",
      items: [
        { block: "warmup", exercise: ex("Arm circles", { muscle: "Shoulders", equipment: "Other" }), sets: 2, min: 10, max: 10, rest: null, ramp: 0, effort: "none" },
        { block: "main", exercise: ex("Back squat", { muscle: "Legs" }), sets: 3, min: 5, max: 8, rest: 150, ramp: 2, effort: "rir_1_2" },
        { block: "skill", ladder: { slug: "pull-up-ladder", name: "Pull-up ladder" }, sets: null, min: null, max: null, rest: null, ramp: 0, effort: "none" },
      ],
    },
    { name: "Day two", items: [] },
  ],
};

const HTML = {
  v: 1,
  name: "<b>Bold</b> <script>alert(1)</script>",
  items: [{ exercise: ex("<img src=x onerror=\"window.__pwned=1\">", { cue: "<a href=\"https://example.com\">click</a>" }), sets: 1, min: 1, max: 1, rest: 0 }],
};

const ANSWERS = {
  "2d4f6h8j0k": { kind: "workout", payload: WORKOUT, by: "Sam" },
  "3e5g7j9k1m": { kind: "routine", payload: ROUTINE, by: null },
  "5q7s9w1x3y": { kind: "workout", payload: { v: 1, name: "Odd", items: [{ exercise: ex("X"), sets: 99, min: 1, max: 2, rest: 0 }] }, by: null },
  "7a9c1e3g5j": { kind: "workout", payload: HTML, by: "<i>me</i>" },
  "8m2n4p6q8r": { kind: "exercise", payload: { v: 1, exercise: ex("Solo") }, by: null },
};

const log = [];

const server = createServer((req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.method === "GET") return send(200, req.url === "/__log" ? log : { ok: true });
  if (req.url === "/__reset") {
    log.length = 0;
    return send(200, {});
  }
  if (req.url !== "/rest/v1/rpc/get_share" || req.method !== "POST") return send(404, {});
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    if (!req.headers.apikey) return send(401, { message: "no key" });
    const code = JSON.parse(raw || "{}").p_code;
    log.push(code);
    if (code === "6z8b0d2f4h") return send(500, { message: "down" });
    send(200, ANSWERS[code] ?? null);
  });
});
server.listen(3201, "127.0.0.1");
