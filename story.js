/**
 * story.js
 * Backward-compatible scene builder + new production plan builder.
 */

import { buildProductionPlan, suggestTopics } from "./script-engine.js";

const GHIBLI = "Studio Ghibli animation style, hand-drawn, soft pastel colors, whimsical, gentle lighting, detailed nature, cozy atmosphere, 360p";

const SCENES = [
  { scene: "village home", image: "a cozy Ghibli village cottage with a thatched roof, wooden fence, flower garden, big oak tree, soft sunlight, hand-drawn anime", video: "a cozy Ghibli village cottage with a thatched roof and flower garden, soft sunlight, hand-drawn anime style, gentle breeze moving leaves, 360p", audio: ["birds chirping", "soft wind", "distant cow moo"] },
  { scene: "family", image: "a Ghibli-style Indian family, mother in orange saree walking on a dirt path carrying a metal bucket, child beside her, village background, hand-drawn anime", video: "Ghibli mother in orange saree carrying a metal bucket along a dirt path with her child, village home behind, soft pastoral movement, 360p", audio: ["footsteps on dirt", "bucket handle clink", "child giggle"] },
  { scene: "rainfall", image: "Ghibli village street in gentle rainfall, coconut palms, tiled roofs, wet earth, soft grey sky, hand-drawn anime", video: "rain falling on Ghibli village roofs and palms, raindrops splashing in puddles, wet earth scent vibe, 360p", audio: ["rainfall on leaves", "light thunder rumble", "gutter dripping"] },
  { scene: "animals", image: "Ghibli village farm, brown cow and white goat near a fence, haystack, golden hour, hand-drawn anime", video: "cow chewing hay, goat wagging tail near wooden fence, golden hour village farm, 360p", audio: ["cow moo", "goat bleat", "hay rustle"] },
  { scene: "birds", image: "Ghibli sky full of colorful birds flying over paddy fields, marigold garlands, palm trees, sunrise, hand-drawn anime", video: "flock of birds flying over green paddy fields at sunrise, wings flapping, marigold garlands in foreground, 360p", audio: ["birds chirping", "wings flapping", "morning breeze"] },
  { scene: "people walking", image: "Ghibli villagers walking on a dirt road, women in sarees, children playing, small village shops, soft afternoon light, hand-drawn anime", video: "villagers in sarees walking along a village dirt road, children running beside them, small shops, 360p", audio: ["footsteps", "distant chatter", "bicycle bell"] },
];

export function buildScenes(topic, clipCount = 6, durationSec = 8) {
  clipCount = Math.max(2, Math.min(clipCount, SCENES.length));
  durationSec = Math.max(7, Math.min(10, durationSec));

  const clips = [];
  for (let i = 0; i < clipCount; i++) {
    const sc = SCENES[i % SCENES.length];
    const clipNo = i + 1;
    clips.push({
      clipNo,
      scene: sc.scene,
      topic,
      durationSec,
      imagePrompt: `${sc.image}, ${GHIBLI}, topic: ${topic}`,
      videoPrompt: `Use the reference image. ${sc.video}. Reference-image-driven generation, ${GHIBLI}, no character voice, narrator scene only, topic: ${topic}, 360p, ${durationSec}s`,
      audioPlan: {
        naturePct: 50,
        narratorPct: 30,
        reactionPct: 20,
        natureSounds: sc.audio,
        narratorCue: `Narrator: ${sc.scene} in the village. ${topic}.`,
        reactionCue: "Soft character reaction sound (giggle / gasp / sigh), no words.",
      },
      storyNote: `Disconnected scene ${clipNo}: ${sc.scene}. Story resets each clip; no cross-clip character consistency needed.`,
    });
  }

  const checklist = [
    "1. Open Chrome with Dev Shah 'Profile 4' (devshah152004@gmail.com); go to flow.google.com (log in if prompted).",
    "2. Generate 1 reference image per clip using the image prompt (Ghibli style).",
    "3. Use each image as reference to generate a 7-10s video clip at 360p.",
    "4. Download each clip (or zip of all clips).",
    "5. Stitch all clips into one video.",
    "6. Generate Kokoro narrator audio + layer nature/reaction sounds (50/30/20).",
    "7. Replace clip audio with synced narrator+nature mix (no gaps).",
    "8. Write YouTube description, tags, and make thumbnail.",
  ];

  return {
    topic,
    clipCount,
    durationSec,
    style: "Ghibli hand-drawn anime",
    quality: "360p",
    audioMix: "50% nature / 30% narrator / 20% reaction",
    storyType: "disconnected scenes (resets every clip)",
    clips,
    checklist,
    metadataDraft: {
      title: `${topic} - A Ghibli Village Story for Kids`,
      description: `A gentle ${topic} story for kids in Studio Ghibli style. Village home, family, rainfall, animals, birds and people walking. Narrated with nature sounds. No character voices.`,
      tags: ["ghibli", "kids story", "animated village", "nature sounds", "bedtime story", "anime", "children"],
    },
  };
}

export function buildPlan(input) {
  return buildProductionPlan(input);
}

export { suggestTopics };
