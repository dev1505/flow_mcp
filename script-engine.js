/**
 * script-engine.js
 * Deterministic production planner for kids AI videos.
 * Input: topic + language + totalDuration (+ options)
 * Output: full plan object used by render-md.js and MCP tools.
 */

const DEFAULT_CLIP_SEC = 8;
const MIN_CLIP_SEC = 5;
const MAX_CLIP_SEC = 10;

export function slugify(s) {
  return String(s || "video")
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80) || "video";
}

export function parseDurationToSec(input) {
  if (input == null || input === "") throw new Error("duration required");
  if (typeof input === "number" && Number.isFinite(input)) return Math.max(1, Math.round(input));
  const s = String(input).trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.max(1, Math.round(parseFloat(s))); // seconds
  let total = 0;
  const min = s.match(/(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes)/);
  const sec = s.match(/(\d+(?:\.\d+)?)\s*(s|sec|secs|second|seconds)/);
  if (min) total += parseFloat(min[1]) * 60;
  if (sec) total += parseFloat(sec[1]);
  if (total > 0) return Math.round(total);
  // formats like 2:30
  const colon = s.match(/^(\d+):(\d{1,2})$/);
  if (colon) return parseInt(colon[1], 10) * 60 + parseInt(colon[2], 10);
  throw new Error(`Could not parse duration: "${input}" (use 90s, 2m, 2m30s, 2.5min)`);
}

export function computeClipPlan(totalDurationSec, clipSec = DEFAULT_CLIP_SEC) {
  const clip = Math.max(MIN_CLIP_SEC, Math.min(MAX_CLIP_SEC, Math.round(clipSec || DEFAULT_CLIP_SEC)));
  const total = Math.max(clip, Math.round(totalDurationSec));
  const clipCount = Math.max(1, Math.ceil(total / clip));
  return { clipCount, clipSec: clip, totalSec: clipCount * clip, requestedSec: total };
}

function pad2(n) { return String(n).padStart(2, "0"); }
export function secToTs(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${pad2(m)}:${pad2(s)}`;
}

function pick(arr, i) { return arr[i % arr.length]; }

function detectTheme(topic) {
  const t = String(topic).toLowerCase();
  if (/river|nadi|stream|pond|lake|water/.test(t)) return "river";
  if (/rain|monsoon|baarish|barish/.test(t)) return "rain";
  if (/farm|khet|harvest|crop/.test(t)) return "farm";
  if (/forest|jungle|woods/.test(t)) return "forest";
  if (/city|school|classroom/.test(t)) return "city";
  if (/village|gaon|gram|sukoon|rural/.test(t)) return "village";
  return "village";
}

function themeBible(theme, topic) {
  const base = {
    style: "Ghibli hand-drawn anime, soft watercolor, natural light, cinematic, kid-friendly, peaceful",
    aspect: "16:9",
    quality: "360p",
    negatives: "no text, no logo, no modern vehicles, no phones, no harsh neon, no violence",
  };
  const map = {
    village: {
      setting: "peaceful Indian village, mud houses, dirt path, banyan/neem/peepal trees, courtyard, handpump/well, fields",
      anchors: ["same mud houses and dirt path", "same banyan/neem tree", "same soft watercolor palette", "same time-of-day progression"],
      locations: [
        { id: "L1", name: "village lane/courtyard", props: "mud house, tulsi plant, wooden door, dirt path" },
        { id: "L2", name: "village field/path edge", props: "green crops, trees, sky horizon" },
        { id: "L3", name: "home courtyard/evening spot", props: "mat/chaarpai, lamp, clay pots" },
      ],
      characters: [
        { id: "C1", name: "Baba", look: "elderly village man, white kurta, white dhoti, gamcha on shoulder, gentle smile" },
        { id: "C2", name: "Gudiya", look: "small girl (6-8), simple cotton frock, two braids, curious happy face" },
        { id: "C3", name: "Amma", look: "village woman, simple saree, calm caring face" },
        { id: "C4", name: "Moti", look: "friendly brown village dog" },
      ],
      nature: ["soft wind", "birds chirping", "leaves rustling", "distant cow moo", "insects ambience"],
    },
    river: {
      setting: "small clear forest river in Indian woodland, smooth grey stones, green moss, wildflowers on bank, curved banyan/peepal root",
      anchors: ["same river bend and stones", "same curved banyan root", "same soft watercolor palette", "same day progression"],
      locations: [
        { id: "L1", name: "river bend/bank", props: "smooth grey stones, moss, wildflowers, curved root" },
        { id: "L2", name: "shallow water mid-river", props: "clear water, reflections, stones" },
        { id: "L3", name: "river bank evening/night", props: "same stones/root, moonlight/fireflies" },
      ],
      characters: [
        { id: "C1", name: "Chintu", look: "small brown sparrow, round fluffy body" },
        { id: "C2", name: "Neeli", look: "blue-orange kingfisher, sleek feathers" },
        { id: "C3", name: "Motu", look: "small brown otter, wet fur, playful eyes" },
        { id: "C4", name: "deer pair", look: "two gentle deer, soft brown coats" },
      ],
      nature: ["gentle river flowing", "birds chirping", "soft breeze", "water ripples", "night crickets"],
    },
    rain: {
      setting: "Indian village during monsoon, mud houses, wet dirt path, puddles, clouds, fields",
      anchors: ["same village houses/path", "same monsoon clouds/puddles", "same soft watercolor palette", "rain intensity progression"],
      locations: [
        { id: "L1", name: "village lane/courtyard", props: "mud house, puddles, tiled roof" },
        { id: "L2", name: "field/open sky", props: "crops, clouds, rain" },
        { id: "L3", name: "home window/courtyard shelter", props: "window, chai/pakora warmth, lamp" },
      ],
      characters: [
        { id: "C1", name: "Kisan", look: "farmer, simple cotton clothes, turban, kind face" },
        { id: "C2", name: "Gudiya", look: "small girl, colorful rain dress/frock, two braids" },
        { id: "C3", name: "Amma", look: "village woman, simple saree, caring face" },
        { id: "C4", name: "Moti", look: "brown village dog" },
      ],
      nature: ["rain on leaves", "soft thunder far away", "puddle ripples", "wind", "frogs/birds after rain"],
    },
    farm: {
      setting: "Indian farm and village edge, green crops, soil, bullock/cart path, trees, open sky",
      anchors: ["same field and path", "same trees/sky", "same watercolor palette", "day progression"],
      locations: [
        { id: "L1", name: "field", props: "crops, soil, scarecrow/tree" },
        { id: "L2", name: "path/well", props: "dirt path, water, shade tree" },
        { id: "L3", name: "home courtyard", props: "mat, food, lamp" },
      ],
      characters: [
        { id: "C1", name: "Kisan", look: "farmer, cotton kurta, turban, warm smile" },
        { id: "C2", name: "Gudiya", look: "small girl, cotton frock, two braids" },
        { id: "C3", name: "Amma", look: "village woman, saree, gentle face" },
        { id: "C4", name: "Moti", look: "brown dog" },
      ],
      nature: ["wind in crops", "birds", "cow/buffalo sounds", "rustling leaves"],
    },
    forest: {
      setting: "peaceful Indian forest, tall trees, sun rays, small clearing, flowers, birds/animals",
      anchors: ["same forest clearing/path", "same big tree", "same watercolor palette", "day progression"],
      locations: [
        { id: "L1", name: "forest clearing", props: "big tree, flowers, stones" },
        { id: "L2", name: "forest path/stream", props: "path, leaves, light rays" },
        { id: "L3", name: "tree/rest spot", props: "shade, roots, safe cozy nook" },
      ],
      characters: [
        { id: "C1", name: "Chintu", look: "small brown sparrow" },
        { id: "C2", name: "Gudiya", look: "small curious girl, simple frock, two braids" },
        { id: "C3", name: "Motu", look: "small friendly rabbit/otter-like forest animal, soft brown" },
        { id: "C4", name: "deer", look: "gentle deer, soft eyes" },
      ],
      nature: ["forest birds", "wind in leaves", "stream/rustle", "insects"],
    },
    city: {
      setting: "calm kid-friendly Indian neighborhood, park, small homes, trees, safe streets (no traffic chaos)",
      anchors: ["same neighborhood/park", "same tree/bench", "same watercolor palette", "day progression"],
      locations: [
        { id: "L1", name: "home/ balcony", props: "plant pot, window, warm light" },
        { id: "L2", name: "park/path", props: "trees, bench, flowers" },
        { id: "L3", name: "home evening", props: "lamp, books, cozy room" },
      ],
      characters: [
        { id: "C1", name: "Aarav", look: "small boy (6-8), simple t-shirt/shorts, friendly face" },
        { id: "C2", name: "Maa", look: "mother, simple kurta/saree, warm smile" },
        { id: "C3", name: "Dadi", look: "grandmother, gentle face" },
        { id: "C4", name: "Moti", look: "friendly pet dog" },
      ],
      nature: ["park birds", "wind", "leaves", "distant soft city ambience"],
    },
  };
  const t = map[theme] || map.village;
  return { ...base, ...t, topic };
}

function arcLabels(n) {
  if (n <= 4) return ["setup", "discovery", "warm moment", "calm ending"];
  if (n <= 8) return ["setup","introduce world","small action","discovery","joy","connection","calm","peaceful ending"];
  const base = ["setup","wake-up","first detail","small action","discovery","play/explore","bonding","gentle challenge/care","joy peak","rest","golden moment","calm ending","night calm","hopeful ending"];
  // scale to n
  const out = [];
  for (let i=0;i<n;i++) out.push(base[Math.floor(i*base.length/n)]);
  out[out.length-1] = "peaceful ending";
  return out;
}

function timeSlots(n) {
  const slots = ["dawn","early morning","morning","late morning","midday","afternoon","late afternoon","golden hour","evening","night","late night","pre-dawn","sunrise"];
  if (n <= slots.length) {
    const out = [];
    for (let i=0;i<n;i++) out.push(slots[Math.floor(i*(slots.length-1)/Math.max(1,n-1))]);
    return out;
  }
  return Array.from({length:n}, (_,i)=>slots[Math.floor(i*slots.length/n)]);
}

function narrationLine(language, theme, beat, topic) {
  const lang = String(language || "English").toLowerCase();
  const t = topic;
  const hi = {
    "setup": `Aaj ki kahani: ${t}.`,
    "wake-up": `Subah hui, dil halka sa.`,
    "first detail": `Chhoti chhoti cheezen muskaan laayi.`,
    "small action": `Dheere dheere din aage badha.`,
    "discovery": `Yahan har pal kuch naya tha.`,
    "play/explore": `Masti bhi thi, sukoon bhi.`,
    "bonding": `Saath rehna sabse pyaara tha.`,
    "gentle challenge/care": `Thoda sa khayal, bahut sa pyaar.`,
    "joy peak": `Yahi pal sabse khaas tha.`,
    "rest": `Thodi der, bas araam.`,
    "golden moment": `Shaam ne sab sona kar diya.`,
    "calm ending": `Mann ko mila gehra sukoon.`,
    "night calm": `Raat shaant thi, sapne meethi.`,
    "hopeful ending": `Kal phir nayi khushi aayegi.`,
    "introduce world": `Yeh duniya bahut pyaari thi.`,
    "joy": `Hansi se din chamak utha.`,
    "connection": `Dil se dil ka rishta mehsoos hua.`,
    "calm": `Sab kuch shaant aur sundar tha.`,
    "peaceful ending": `Yahin milta hai sachcha sukoon.`,
  };
  const en = {
    "setup": `A gentle story: ${t}.`,
    "wake-up": `Morning came, soft and calm.`,
    "first detail": `Small things brought big smiles.`,
    "small action": `The day moved slowly and kindly.`,
    "discovery": `Something new in every moment.`,
    "play/explore": `Joy and peace together.`,
    "bonding": `Being together felt warm.`,
    "gentle challenge/care": `A little care, a lot of love.`,
    "joy peak": `This was the happiest moment.`,
    "rest": `A quiet pause to rest.`,
    "golden moment": `Evening turned everything golden.`,
    "calm ending": `The heart felt deep peace.`,
    "night calm": `Night was quiet, dreams were sweet.`,
    "hopeful ending": `Tomorrow will bring joy again.`,
    "introduce world": `This world felt kind and beautiful.`,
    "joy": `Laughter lit up the day.`,
    "connection": `A warm bond was felt.`,
    "calm": `Everything was peaceful and beautiful.`,
    "peaceful ending": `Here, true peace is found.`,
  };
  const dict = (lang.startsWith("hi") || lang.includes("hindi")) ? hi : en;
  return dict[beat] || (lang.startsWith("hi") ? `Is pal mein sukoon tha.` : `This moment felt peaceful.`);
}

function beatAction(theme, beatLabel, characters, location) {
  const c = characters.map(x=>x.name);
  const main = c[0] || "character";
  const kid = c[1] || c[0] || "small friend";
  const pet = c[3] || c[2] || "animal friend";
  const map = {
    setup: `wide establishing view of ${location.name}, gentle atmosphere, no rush`,
    "wake-up": `${main} begins the day calmly in ${location.name}`,
    "introduce world": `${kid} notices the beauty of ${location.name}`,
    "first detail": `a small natural detail comes alive in ${location.name}`,
    "small action": `${main} and ${kid} do a simple gentle action together`,
    discovery: `${kid} discovers something delightful with ${pet} nearby`,
    "play/explore": `${kid} plays/explores while ${pet} reacts naturally`,
    bonding: `${main} and ${kid} share a warm bonding moment`,
    "gentle challenge/care": `a small moment needs care, handled kindly`,
    "joy peak": `joyful peak moment with natural movement and smiles`,
    joy: `happy moment, light laughter/soft reaction, nature responds`,
    rest: `everyone rests peacefully in ${location.name}`,
    connection: `quiet connection between characters and nature`,
    "golden moment": `golden light wraps ${location.name}, calm togetherness`,
    calm: `slow calm wind-down, environment settles`,
    "calm ending": `peaceful ending at ${location.name}, everything calm`,
    "night calm": `night calm at ${location.name}, soft stillness`,
    "hopeful ending": `gentle closing image with hope and peace`,
    "peaceful ending": `final peaceful wide shot, feeling of sukoon`,
  };
  return map[beatLabel] || `gentle moment in ${location.name}`;
}

function sfxFor(theme, beatLabel, timeLabel) {
  const common = {
    dawn: ["soft morning breeze", "distant birdsong", "gentle ambience"],
    "early morning": ["morning birds", "soft wind", "light nature ambience"],
    morning: ["birds chirping", "soft breeze", "gentle natural ambience"],
    "late morning": ["active birds", "rustling leaves", "soft wind"],
    midday: ["bright day ambience", "rustling leaves", "distant nature sounds"],
    afternoon: ["warm breeze", "soft birds", "calm ambience"],
    "late afternoon": ["soft wind", "distant birds returning", "rustling leaves"],
    "golden hour": ["golden-hour breeze", "calm birds", "soft ambience"],
    evening: ["evening breeze", "crickets starting", "calm settling sounds"],
    night: ["night crickets", "soft breeze", "quiet ambience"],
    "late night": ["quiet crickets", "very soft wind", "still night ambience"],
    "pre-dawn": ["pre-dawn breeze", "faint early bird chirp", "misty quiet ambience"],
    sunrise: ["morning birdsong", "soft sunrise breeze", "fresh dawn ambience"],
  };
  const base = common[timeLabel] || ["soft wind", "nature ambience"];
  const themeExtra = {
    river: ["gentle river flowing", "water ripples"],
    rain: ["rain on leaves", "soft puddle ripples"],
    village: ["distant village ambience", "occasional animal sound"],
    farm: ["wind in crops", "distant animal sound"],
    forest: ["leaves rustling", "forest birds"],
    city: ["park birds", "distant soft ambience"],
  };
  return [...(themeExtra[theme] || []), ...base].slice(0, 4);
}

function humanSfxFor(beatLabel) {
  const map = {
    "small action": ["soft footsteps", "gentle prop sound"],
    "play/explore": ["soft laughter", "light footsteps"],
    bonding: ["soft chuckle", "gentle movement"],
    "joy peak": ["happy giggle", "clapping/soft reaction"],
    rest: ["soft sigh", "quiet settling"],
  };
  return map[beatLabel] || ["soft movement"];
}

function cameraFor(i, n) {
  const cams = ["slow cinematic wide pan", "gentle push-in", "slow left-to-right pan", "soft handheld drift", "steady hold with tiny drift", "slow follow motion", "dreamy lateral pan", "gentle pull-back"];
  if (i === 0) return "slow cinematic establishing pan";
  if (i === n - 1) return "slow cinematic zoom-out / gentle hold for ending";
  return cams[i % cams.length];
}

function buildBeats(plan, bible) {
  const { clipCount, clipSec } = plan;
  const labels = arcLabels(clipCount);
  const times = timeSlots(clipCount);
  const beats = [];
  for (let i = 0; i < clipCount; i++) {
    const n = i + 1;
    const beatLabel = labels[i];
    const timeOfDay = times[i];
    // location progression: early L1, middle L2, late L3/L1
    const loc = i < Math.ceil(clipCount * 0.4) ? bible.locations[0]
      : i < Math.ceil(clipCount * 0.75) ? (bible.locations[1] || bible.locations[0])
      : (bible.locations[2] || bible.locations[0]);
    // recurring characters: rotate but keep continuity
    const chars = [bible.characters[0], bible.characters[1]].filter(Boolean);
    if (i % 3 === 0 && bible.characters[2]) chars.push(bible.characters[2]);
    if (i % 2 === 0 && bible.characters[3]) chars.push(bible.characters[3]);
    const charIds = [...new Set(chars.map(c => c.id))];
    const action = beatAction(bible.theme, beatLabel, bible.characters, loc);
    const narration = narrationLine(plan.language, bible.theme, beatLabel, plan.topic);
    beats.push({
      n,
      clipNo: n,
      beatLabel,
      timeOfDay,
      locationId: loc.id,
      location: loc,
      characterIds: charIds,
      characters: chars,
      action,
      emotion: beatLabel,
      camera: cameraFor(i, clipCount),
      envMotion: "leaves/grass/water/air move gently, natural light shifts subtly",
      narration,
      natureSfx: sfxFor(bible.theme, beatLabel, timeOfDay),
      humanSfx: humanSfxFor(beatLabel),
      durationSec: clipSec,
    });
  }
  return beats;
}

function continuityFor(beats, i, bible) {
  const b = beats[i];
  if (i === 0) {
    return {
      continuityFrom: null,
      continuityTag: "establishing",
      continuityNote: "Establishing shot. Set anchors clearly: location, palette, style, time-of-day.",
      anchorsCarried: [...bible.anchors, `location:${b.locationId}`, `time:${b.timeOfDay}`],
    };
  }
  const prev = beats[i - 1];
  const sameLoc = prev.locationId === b.locationId;
  const sameChars = prev.characterIds.filter(x => b.characterIds.includes(x));
  const sameSeq = sameLoc || sameChars.length > 0;
  return {
    continuityFrom: `Ref/Clip ${pad2(prev.n)}`,
    continuityTag: sameSeq ? `continuity: same ${sameLoc ? "location" : "characters"}` : "scene progression",
    continuityNote: sameSeq
      ? `Continue from Ref ${pad2(prev.n)}. Keep ${sameLoc ? `same ${prev.location.name}` : "same world"}, ${sameChars.length ? `same characters (${sameChars.join(",")})` : "same style"}, and carry forward anchors.`
      : `New beat but same world/style. Keep anchors and color palette consistent with Ref ${pad2(prev.n)}.`,
    anchorsCarried: [
      ...bible.anchors,
      `location:${b.locationId}${sameLoc ? " (same as previous)" : ""}`,
      `characters:${b.characterIds.join(",") || "nature-only"}`,
      `time:${b.timeOfDay}`,
      `carry from Ref ${pad2(prev.n)}: composition logic, palette, character design`,
    ],
  };
}

function charLook(bible, charIds) {
  const chars = bible.characters.filter(c => charIds.includes(c.id));
  if (!chars.length) return "no human characters; nature/animal focus only";
  return chars.map(c => `${c.name} (${c.id}): ${c.look}`).join("; ");
}

function buildImagePrompt(bible, beat, cont) {
  const chars = charLook(bible, beat.characterIds);
  return [
    `${bible.style}, 16:9 cinematic wide composition.`,
    `Topic: ${bible.topic}. Scene: ${beat.beatLabel} (${beat.timeOfDay}).`,
    `Location (${beat.locationId}): ${beat.location.name} — ${beat.location.props}. Setting anchors: ${bible.setting}.`,
    `Action: ${beat.action}.`,
    `Characters: ${chars}.`,
    `Continuity: ${cont.continuityNote} Anchors carried forward: ${cont.anchorsCarried.join("; ")}.`,
    `Lighting/mood: ${beat.timeOfDay}, ${beat.emotion}, peaceful kid-friendly mood.`,
    `Camera/framing: ${beat.camera}, clear subject, clean background, detailed environment.`,
    `Style lock: same Ghibli hand-drawn watercolor look, soft outlines, warm natural palette, consistent across all refs.`,
    `Negative: ${bible.negatives}, no blurry face, no extra limbs, no inconsistent outfits.`,
  ].join("\n");
}

function buildVideoPrompt(bible, beat, cont) {
  const chars = charLook(bible, beat.characterIds);
  return [
    `Use the uploaded reference image ref-${pad2(beat.n)}.png as the EXACT visual base. Keep same composition, same characters, same outfits, same location, same colors, same art style.`,
    `Continuity: ${cont.continuityNote}`,
    `Scene action: ${beat.action}. Characters in frame: ${chars}.`,
    `Camera: ${beat.camera}.`,
    `Environment motion: ${beat.envMotion}; ${beat.natureSfx.slice(0,2).join(", ")} visually implied.`,
    `Timing beats: 0-2s gentle start / establish motion; 2-5s main action progresses naturally; 5-8s settle/calm hold with subtle movement.`,
    `Mood: ${beat.emotion}, peaceful, kid-friendly.`,
    `Negative: no scene change, no new characters, no outfit change, no text, no logo, no morphing, no sudden jump cuts.`,
  ].join("\n");
}

function buildTranscript(beats, plan, audioMode) {
  const rows = [];
  let t = 0;
  for (const b of beats) {
    const start = t;
    const end = t + b.durationSec;
    rows.push({
      clip: b.n,
      startSec: start,
      endSec: end,
      time: `${secToTs(start)}-${secToTs(end)}`,
      narration: audioMode === "nature-only" ? "" : b.narration,
      natureSfx: b.natureSfx.join(", "),
      humanSfx: (audioMode === "nature-only" ? "" : b.humanSfx.join(", ")),
      note: audioMode === "nature-only" ? "nature only, no voice" : "single narrator, calm pace, leave small pause",
    });
    t = end;
  }
  return rows;
}

function buildMetadata(plan, beats, bible) {
  const titleBase = `${plan.topic}`;
  const titles = [
    `${titleBase} | ${plan.language} Kids Story | Ghibli Style`,
    `${titleBase} | Peaceful ${bible.theme} Story for Kids`,
    `${titleBase} | Calm Animated Kids Short`,
  ];
  const chapters = beats.map(b => `${secToTs((b.n - 1) * b.durationSec)} ${b.beatLabel.charAt(0).toUpperCase() + b.beatLabel.slice(1)}`);
  const descLines = [
    `${titleBase} — a gentle ${plan.language} kids story in Ghibli-style hand-drawn animation.`,
    ``,
    `Topic: ${plan.topic}`,
    `Duration: ~${secToTs(plan.totalSec)} (${plan.clipCount} clips x ${plan.clipSec}s)`,
    `Audio: ${plan.audioMode}`,
    ``,
    `Chapters:`,
    ...chapters,
    ``,
    `Made with AI-assisted visuals + nature-first sound design.`,
    ``,
    `#kidsstory #ghibli #${slugify(bible.theme)} #${slugify(plan.language)} #animation #nature`,
  ];
  const tags = [
    "kids story", "ghibli style", "animated story", "nature sounds", "bedtime story",
    plan.language, plan.topic, bible.theme, "calm video", "children animation",
    "village story", "peaceful", "short story"
  ].map(x => String(x)).filter(Boolean);
  return {
    title: titles[0],
    titles,
    description: descLines.join("\n"),
    tags: [...new Set(tags)].slice(0, 25),
    chapters,
    thumbnail: {
      conceptA: `Wide Ghibli scene of ${bible.setting}, warm light, main character visible, peaceful mood`,
      conceptB: `Close emotional moment from ${plan.topic}, soft watercolor glow, simple composition`,
      text: plan.topic.slice(0, 40),
    },
  };
}

export function buildProductionPlan(input = {}) {
  const topic = String(input.topic || "").trim();
  if (!topic) throw new Error("topic is required");
  const language = String(input.language || "Hindi").trim() || "Hindi";
  const totalDurationSec = parseDurationToSec(input.totalDurationSec ?? input.totalDurationMin ?? input.duration ?? input.totalDuration);
  const clipSec = Math.max(MIN_CLIP_SEC, Math.min(MAX_CLIP_SEC, Math.round(input.clipSec || input.durationSec || DEFAULT_CLIP_SEC)));
  const clipPlan = computeClipPlan(totalDurationSec, clipSec);
  const audioMode = (input.audioMode || "mix").toLowerCase(); // mix | nature-only | narrator
  const audience = input.audience || "kids";
  const theme = detectTheme(topic);
  const bibleBase = themeBible(theme, topic);
  const bible = {
    ...bibleBase,
    theme,
    audioMode,
    narratorRule: {
      language,
      voice: "single stable narrator voice, same across full video",
      style: "calm, warm, slow, kid-friendly",
      lineRule: "1 short line per clip (max ~8-12 words). No overtalk. Silence is fine.",
    },
    soundRule: audioMode === "nature-only"
      ? { mix: "100% nature/ambience", notes: ["no narrator", "no dialogue", "no music", "no beats"] }
      : audioMode === "narrator"
      ? { mix: "70% narrator / 20% nature / 10% soft human-prop", notes: ["one stable narrator voice", "nature supports, not overpower"] }
      : { mix: "70% nature/ambience / 20% narrator / 10% soft human-prop", notes: ["nature MAX", "one stable narrator voice", "no loud music"] },
  };

  const plan = {
    version: 1,
    topic,
    slug: slugify(topic),
    language,
    audience,
    audioMode,
    ...clipPlan,
    clipDurationSec: clipPlan.clipSec,
    style: bible.style,
    aspect: bible.aspect,
    quality: bible.quality,
    projectUrl: "https://flow.google.com/project/3222b38e-2c27-4f91-a788-d6abb93b0a9f",
    createdAt: new Date().toISOString(),
  };

  const beats = buildBeats(plan, bible);
  const clips = beats.map((b, i) => {
    const cont = continuityFor(beats, i, bible);
    const imagePrompt = buildImagePrompt(bible, b, cont);
    const videoPrompt = buildVideoPrompt(bible, b, cont);
    return {
      ...b,
      ...cont,
      refFile: `ref-${pad2(b.n)}.png`,
      clipFile: `clip-${pad2(b.n)}.mp4`,
      imagePrompt,
      videoPrompt,
      time: `${secToTs((b.n - 1) * plan.clipSec)}-${secToTs((b.n - 1) * plan.clipSec + b.durationSec)}`,
    };
  });

  const transcript = buildTranscript(clips, plan, audioMode);
  const metadata = buildMetadata(plan, clips, bible);

  return { ...plan, bible, clips, transcript, metadata };
}

export function suggestTopics({ niche = "kids-village", language = "Hindi", count = 5 } = {}) {
  const lang = String(language);
  const pools = {
    "kids-village": [
      ["Gaon Ki Subah", "Morning routine in village, calm nature + family warmth"],
      ["Nadi Kinare Doston Ki Dhoop", "Riverbank play and gentle friendship"],
      ["Dadi Ki Kahani Wala Ped", "Grandmother storytelling under banyan tree"],
      ["Barsaat Ke Baad Ka Gaon", "Post-rain freshness, puddles, peacock, rainbow"],
      ["Khet Ki Sair", "Farm walk, crops, birds, slow life"],
      ["Chulhe Ki Khushboo", "Cozy home evening, food warmth, family bond"],
    ],
    bedtime: [
      ["Chand Mama Ki Yatra", "Moonlit calm journey, sleep-friendly"],
      ["Sone Se Pehle Jungle", "Forest winds down at night"],
      ["Taaron Wali Nadi", "Starry river bedtime calm"],
      ["Neend Ka Gaon", "Village goes to sleep peacefully"],
    ],
    moral: [
      ["Chhota Madadgar", "Small kid helps others, kindness"],
      ["Milkar Kaam Aasaan", "Teamwork in village"],
      ["Sach Ki Jeet", "Truth and courage, gentle"],
      ["Ped Lagao Dost", "Planting trees, care for nature"],
    ],
    nature: [
      ["Ek Din Jungle Mein", "Forest day cycle"],
      ["Titli Ka Safar", "Butterfly journey through flowers"],
      ["Pahadi Jharna", "Mountain stream calm"],
      ["Samundar Kinare Subah", "Sea morning peace"],
    ],
  };
  const pool = pools[niche] || pools["kids-village"];
  return pool.slice(0, Math.max(1, Math.min(8, count))).map((p, i) => ({
    rank: i + 1,
    topic: p[0],
    why: p[1],
    language: lang,
    suggestedDuration: "2m 00s",
    audioMode: "mix",
  }));
}
