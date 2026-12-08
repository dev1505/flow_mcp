# Gaon Ka Sukoon – Manual Run Pack (New Project)

**Topic (final):** `Gaon Ka Sukoon | शांति जो शहर में नहीं मिलती`  
**Language:** Hindi narrator only (1 stable narrator voice)  
**Style:** Ghibli hand-drawn anime, soft watercolor, natural light, cinematic, kid-friendly, peaceful  
**Length:** 16 clips x 8 sec = ~2 min 8 sec (2-3 min with transitions)  
**Aspect:** 16:9  
**Audio priority:** Nature sounds MAXIMUM (wind, leaves, birds, animals, water, insects, village ambience). Narrator short + calm + same voice throughout.

---

## What to fix (learned from previous project)
- **Videos were weak because prompts were too static/vague.** Every video prompt must include: subject action + camera movement + environment motion + timing beat + what NOT to change.
- **No sudden randomization.** Use a Consistency Bible and carry anchors from previous clip.
- **Use previous image as reference for every video.** Video prompt must say "keep same composition/character/colors as reference image".
- **Connected clips:** for clips in same sequence, repeat previous prompt anchors (same place, same character, same outfit, same time of day).

## Consistency Bible (use in every prompt)
**Visual anchors (keep same across whole video):**
- Indian village setting, mud houses, banyan/neem/peepal trees, fields, handpump/well, dirt path
- Ghibli hand-drawn watercolor anime, soft outlines, warm natural palette
- No text, no logo, no modern cars/phones, no harsh neon

**Main recurring characters (reuse for continuity):**
- `Baba`: elderly village man, white kurta, white dhoti, gamcha on shoulder, gentle smile
- `Gudiya`: small girl (6-8), simple cotton frock, two braids, curious happy face
- `Amma`: village woman, simple saree, calm caring face
- `Moti`: brown village dog
- Cow/calf, goats, hens, sparrows, peacock, butterflies appear naturally

**Narrator rule:**
- 1 narrator only, same Hindi voice in all clips
- calm, warm, slow
- 1 short line per clip (max ~6-8 words)
- do not overtalk; silence + nature is good

**Sound rule (MAX nature):**
- 70% nature/ambience (wind, leaves, birds, animals, water, insects, distant village sounds)
- 20% narrator (one stable voice)
- 10% soft human/prop sounds (footsteps, pot, bell, handpump, laughter softly)
- no loud music, no beat drops, no multiple narrators

---

## Flow project
Use existing project only (do not create new project):  
https://flow.google.com/project/3222b38e-2c27-4f91-a788-d6abb93b0a9f

## Working method (must follow)
1. Generate **all 16 reference images first** (or 8+8 batch), save `ref-01..ref-16.png`.
2. Check each image for continuity (same style/character/place when required).
3. Generate videos one by one using **same-number ref image as ingredient/reference**.
4. After each video, download immediately as `clip-01..clip-16.mp4`.
5. If a clip feels random/wrong motion: regenerate only that clip with stronger continuity line.
6. Do not waste credits: no spam retries; one fix at a time.

---

## Phase 1 — Reference Images (16)

### Ref 01 — village dawn (establishing)
**Save as:** `ref-01.png`  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime wide establishing shot of a peaceful Indian village at dawn, mud houses, dirt path, banyan tree, soft mist, warm sunrise, birds in sky, calm earthy mood, watercolor texture, cinematic 16:9, no text, no logo
```

### Ref 02 — Baba opens door (continuity: same village morning)
**Save as:** `ref-02.png`  
**Continuity:** same village/morning as Ref 01.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene in the same peaceful Indian village morning from previous shot, elderly man Baba (white kurta, white dhoti, gamcha) opening wooden door of mud house, soft sunrise light, misty path, banyan tree visible, calm mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 03 — Gudiya feeds birds (continuity: same courtyard)
**Save as:** `ref-03.png`  
**Continuity:** same mud-house courtyard/morning, connected to Ref 02.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene in same village courtyard as previous shot, small girl Gudiya (cotton frock, two braids) scattering grains to sparrows, Baba watching gently nearby, morning sunlight, mud house and tulsi plant, peaceful watercolor cinematic 16:9, no text, no logo
```

### Ref 04 — cow and calf (continuity: same morning lane)
**Save as:** `ref-04.png`  
**Continuity:** same village lane/morning.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene on same village morning lane, cow and calf standing peacefully near mud wall, Gudiya petting calf, soft sunlight, trees and birds, rural calm mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 05 — handpump water (continuity: same village)
**Save as:** `ref-05.png`  
**Continuity:** same village, morning moving to day.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene at village handpump, Amma in simple saree filling steel pot, water splashing, Moti the brown dog nearby, green trees, soft morning light, peaceful rural life, watercolor cinematic 16:9, no text, no logo
```

### Ref 06 — walking to field path (continuity: same family/village)
**Save as:** `ref-06.png`  
**Continuity:** Baba, Gudiya, Moti from earlier.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene of Baba, Gudiya and brown dog Moti walking on village dirt path toward green fields, same outfits as before, baskets and trees, warm late morning light, peaceful countryside mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 07 — field breeze (continuity: same path leads to field)
**Save as:** `ref-07.png`  
**Continuity:** same characters reaching fields.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime wide shot of green village fields, Baba and Gudiya standing near crop plants swaying in wind, Moti sitting beside them, butterflies, blue sky, peaceful nature mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 08 — under banyan tree rest (continuity: same field area)
**Save as:** `ref-08.png`  
**Continuity:** same Baba/Gudiya/Moti, midday rest.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene under big banyan tree near fields, Baba resting on charpai, Gudiya playing with leaves, Moti sleeping nearby, dappled shade, soft breeze, calm village sukoon, watercolor cinematic 16:9, no text, no logo
```

### Ref 09 — lunch at home courtyard (continuity: return home)
**Save as:** `ref-09.png`  
**Continuity:** same family/home courtyard.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime courtyard scene at same village mud house, Amma serving simple lunch, Baba and Gudiya sitting on mat, Moti nearby, clay pots and tulsi plant, warm afternoon light, peaceful family moment, watercolor cinematic 16:9, no text, no logo
```

### Ref 10 — butterflies and garden (continuity: same courtyard)
**Save as:** `ref-10.png`  
**Continuity:** same courtyard/afternoon.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime close wide scene in same village courtyard garden, Gudiya watching butterflies around marigold flowers, Amma watering plants, soft afternoon breeze, calm happy mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 11 — pond/well side (continuity: village afternoon)
**Save as:** `ref-11.png`  
**Continuity:** same village environment.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene near village pond/well, ducks in water, ripples, neem tree shade, Gudiya and Moti watching quietly, peaceful afternoon, watercolor cinematic 16:9, no text, no logo
```

### Ref 12 — goats returning (continuity: late afternoon)
**Save as:** `ref-12.png`  
**Continuity:** same village lane, late afternoon.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime scene of goats walking back through village lane in late afternoon, dust in golden light, Baba guiding gently, village mud houses and trees, calm rural rhythm, watercolor cinematic 16:9, no text, no logo
```

### Ref 13 — evening chai (continuity: same home)
**Save as:** `ref-13.png`  
**Continuity:** same family/home.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime evening scene at same village courtyard, Baba and Amma sitting with chai cups, Gudiya listening happily, Moti resting, warm golden hour light, peaceful sukoon, watercolor cinematic 16:9, no text, no logo
```

### Ref 14 — sunset at fields (continuity: same characters)
**Save as:** `ref-14.png`  
**Continuity:** same family goes to field edge.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime sunset scene at edge of village fields, Baba Gudiya Amma and Moti sitting together watching orange sky, crops swaying, birds flying home, emotional peaceful mood, watercolor cinematic 16:9, no text, no logo
```

### Ref 15 — oil lamp evening (continuity: same home night start)
**Save as:** `ref-15.png`  
**Continuity:** same home after sunset.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime early night scene in same village courtyard, oil lamp glowing, Amma lighting diya, Baba and Gudiya sitting peacefully, crickets-night mood, warm soft light, watercolor cinematic 16:9, no text, no logo
```

### Ref 16 — moonlit sleep (ending continuity)
**Save as:** `ref-16.png`  
**Continuity:** same village/home, peaceful ending.  
**Image Prompt:**
```text
Ghibli-style hand-drawn anime moonlit night wide shot of same peaceful village, mud houses quiet, moon over banyan tree, Moti sleeping near door, soft fireflies, cool calm breeze feeling, cinematic watercolor 16:9, no text, no logo
```

### Ref checkpoint
- [ ] ref-01.png ... ref-16.png saved
- [ ] characters/outfits/place look consistent where needed
- [ ] no random modern objects/text

---

## Phase 2 — Videos (16) — use matching ref as reference

**Global video rule (paste this mental rule into every generation):**  
Use uploaded reference image as the exact visual base. Keep same characters, same outfits, same location, same colors, same art style. Add only natural motion and camera movement. No scene change, no new characters, no text.

### Clip 01 (ref-01)
**Video Prompt:**
```text
Use this reference image as the exact visual base. Animate this peaceful Indian village dawn scene with slow cinematic left-to-right pan. Soft mist moves gently, tree leaves sway in light wind, birds fly slowly across sky, sunlight gradually brightens. Keep same houses, path, colors, and Ghibli watercolor style. 8 seconds, smooth natural motion, no text, no logo, no scene change.
```
**Narration (1 voice):** `Gaon ki subah... dil ko sukoon.`

### Clip 02 (ref-02)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba, same mud house, same morning village from previous clip. Animate Baba slowly opening the wooden door, gamcha and kurta move slightly in breeze, morning mist drifts, leaves sway, birds pass in background. Slow camera push-in. 8 seconds, smooth motion, no new characters, no text.
```
**Narration:** `Baba ne din ko muskaan di.`

### Clip 03 (ref-03)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same courtyard, same Gudiya and Baba from previous clip. Animate Gudiya gently throwing grains, sparrows hop and flutter, tulsi leaves move in breeze, Baba blinks and smiles softly. Gentle handheld cinematic motion. 8 seconds, natural motion, no scene change, no text.
```
**Narration:** `Chidiyaon ke saath meethi subah.`

### Clip 04 (ref-04)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Gudiya, same village lane morning. Animate cow tail swaying, calf nudging gently, Gudiya hand moves to pet calf, leaves rustle, dust floats in soft sunlight. Slow camera pan. 8 seconds, smooth natural motion, no new location, no text.
```
**Narration:** `Gaon mein har jeev apna.`

### Clip 05 (ref-05)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Amma, same Moti dog, same village handpump. Animate water flowing from handpump, Amma's saree pallu moves in wind, Moti tail wags, sunlight sparkles on water drops. Medium cinematic shot with slight camera movement. 8 seconds, smooth motion, no text.
```
**Narration:** `Paani ki awaaz, mann shaant.`

### Clip 06 (ref-06)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba, Gudiya and Moti walking on same village path. Animate slow walking steps, dog trotting happily, leaves swaying, butterflies passing, soft breeze moving clothes. Slow tracking camera from side. 8 seconds, smooth motion, keep same outfits, no text.
```
**Narration:** `Raaste bhi yahan sukoon dete.`

### Clip 07 (ref-07)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba, Gudiya and Moti in same green fields. Animate crop plants swaying strongly in breeze, butterflies flutter, clouds drift slowly, Moti ears move. Wide cinematic shot with gentle pan. 8 seconds, natural motion, no scene change, no text.
```
**Narration:** `Kheton ki hawa dil chhoo le.`

### Clip 08 (ref-08)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba, Gudiya and Moti under same banyan tree. Animate dappled sunlight shifting, leaves rustling, Gudiya playing with leaf, Baba breathing calmly, Moti sleeping. Slow static cinematic camera with subtle movement. 8 seconds, peaceful motion, no text.
```
**Narration:** `Bargad ki chhaon, gehra sukoon.`

### Clip 09 (ref-09)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Amma, Baba, Gudiya and Moti in same courtyard. Animate Amma serving food, steam rising gently, Gudiya smiles, Moti looks up, leaves move in background. Warm afternoon light, slight camera push-in. 8 seconds, smooth motion, no text.
```
**Narration:** `Ghar ka khana, mann ka aaram.`

### Clip 10 (ref-10)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same courtyard and same Gudiya and Amma. Animate butterflies flying around marigold flowers, Amma watering plants, water drops falling, Gudiya head follows butterfly. Soft breeze, close-medium cinematic shot. 8 seconds, natural motion, no text.
```
**Narration:** `Phool, titli, aur shaam sa sukoon.`

### Clip 11 (ref-11)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Gudiya and Moti near same village pond. Animate water ripples, ducks moving gently, leaves reflecting, Moti tail wagging slowly, breeze in trees. Calm cinematic pan. 8 seconds, smooth natural motion, no text.
```
**Narration:** `Talab ke kinare mann halka.`

### Clip 12 (ref-12)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba in same village lane late afternoon. Animate goats walking slowly, dust glowing in golden light, Baba cloth moving, long shadows shifting. Slow tracking shot. 8 seconds, smooth motion, no scene change, no text.
```
**Narration:** `Shaam dhalti, gaon muskurata.`

### Clip 13 (ref-13)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same Baba, Amma, Gudiya, Moti in same courtyard evening. Animate steam rising from chai cups, oil lamp flicker starting, Gudiya nods happily, gentle breeze. Cozy cinematic shot. 8 seconds, smooth motion, no text.
```
**Narration:** `Shaam ki chai, apno ka saath.`

### Clip 14 (ref-14)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same family and Moti at same field edge sunset. Animate crop plants swaying, birds flying home, clouds moving, family slight head movement watching sunset. Wide cinematic slow pan. 8 seconds, emotional peaceful motion, no text.
```
**Narration:** `Sooraj dooba, sukoon reh gaya.`

### Clip 15 (ref-15)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same courtyard and same family at night. Animate diya flame flickering, soft shadows moving, Gudiya blinking sleepily, crickets-night ambience feeling, gentle breeze. Static cozy shot. 8 seconds, subtle natural motion, no text.
```
**Narration:** `Diye ki lau, dil ko araam.`

### Clip 16 (ref-16)
**Video Prompt:**
```text
Use this reference image as exact visual base. Keep same village night scene. Animate moonlight shimmering on ground, fireflies glowing and drifting, tree leaves swaying softly, Moti breathing while sleeping. Slow wide cinematic pan, peaceful ending. 8 seconds, smooth motion, no text.
```
**Narration:** `Gaon ka sukoon... sabse khaas.`

---

## Phase 3 — Download
- Images: `ref-01.png ... ref-16.png`
- Videos: `clip-01.mp4 ... clip-16.mp4`
- Save immediately after each generation.

## Phase 4 — Audio Plan (1 narrator only)
**Voice:** one stable Hindi narrator (same person/voice model for all 16 lines). Calm, warm, slow.  
**Do not use multiple narrators.**

**Mix:**
- 70% nature/ambience
- 20% narrator
- 10% soft human/prop sounds

**Nature layers (use many):** morning birds, sparrows, crow distant, cow moo soft, calf, dog bark soft, goat bleat, wind in leaves, field breeze, handpump water, water splash, ducks, pond ripples, footsteps on dirt, utensils soft, chai pour, diya/crickets night, fireflies-night ambience. Keep continuous bed, no silence.

## Narration lines (one take, same voice)
```text
Gaon ki subah... dil ko sukoon.
Baba ne din ko muskaan di.
Chidiyaon ke saath meethi subah.
Gaon mein har jeev apna.
Paani ki awaaz, mann shaant.
Raaste bhi yahan sukoon dete.
Kheton ki hawa dil chhoo le.
Bargad ki chhaon, gehra sukoon.
Ghar ka khana, mann ka aaram.
Phool, titli, aur shaam sa sukoon.
Talab ke kinare mann halka.
Shaam dhalti, gaon muskurata.
Shaam ki chai, apno ka saath.
Sooraj dooba, sukoon reh gaya.
Diye ki lau, dil ko araam.
Gaon ka sukoon... sabse khaas.
```

## Subtitles (SRT)
```srt
1
00:00:00,500 --> 00:00:03,500
Gaon ki subah... dil ko sukoon.

2
00:00:08,500 --> 00:00:11,500
Baba ne din ko muskaan di.

3
00:00:16,500 --> 00:00:19,500
Chidiyaon ke saath meethi subah.

4
00:00:24,500 --> 00:00:27,500
Gaon mein har jeev apna.

5
00:00:32,500 --> 00:00:35,500
Paani ki awaaz, mann shaant.

6
00:00:40,500 --> 00:00:43,500
Raaste bhi yahan sukoon dete.

7
00:00:48,500 --> 00:00:51,500
Kheton ki hawa dil chhoo le.

8
00:00:56,500 --> 00:00:59,500
Bargad ki chhaon, gehra sukoon.

9
00:01:04,500 --> 00:01:07,500
Ghar ka khana, mann ka aaram.

10
00:01:12,500 --> 00:01:15,500
Phool, titli, aur shaam sa sukoon.

11
00:01:20,500 --> 00:01:23,500
Talab ke kinare mann halka.

12
00:01:28,500 --> 00:01:31,500
Shaam dhalti, gaon muskurata.

13
00:01:36,500 --> 00:01:39,500
Shaam ki chai, apno ka saath.

14
00:01:44,500 --> 00:01:47,500
Sooraj dooba, sukoon reh gaya.

15
00:01:52,500 --> 00:01:55,500
Diye ki lau, dil ko araam.

16
00:02:00,500 --> 00:02:04,000
Gaon ka sukoon... sabse khaas.
```

## YouTube metadata
**Title:** `Gaon Ka Sukoon | शांति जो शहर में नहीं मिलती | Ghibli Style Village Story`  
**Description:**
```text
Gaon Ka Sukoon 🌿
Ek shant Ghibli-style Indian village kahani — subah ki hawa, chidiyaon ki awaaz, khet, bargad ki chhaon, aur parivaar ka pyaar.

Is video mein sirf ek narrator ki awaaz hai aur zyada focus nature sounds par hai: hawa, ped, pakshi, jaanwar, paani aur gaon ka sukoon.

#GaonKaSukoon #VillageLife #IndianVillage #GhibliStyle #NatureSounds #HindiStory #PeacefulVillage
```
**Tags:**
```text
Gaon Ka Sukoon, gaon ka sukoon video, village life india, peaceful village, ghibli style indian village, hindi village story, nature sounds, birds sounds, village ambience, rural life india, sukoon, calming village video, ai ghibli video, hindi kids story
```

## Final checklist
- [ ] 16 refs done
- [ ] 16 videos done from matching refs
- [ ] no duplicate/random clips
- [ ] 1 narrator voice only
- [ ] nature sounds loud/continuous
- [ ] stitched 2+ min
- [ ] subtitles + metadata added
