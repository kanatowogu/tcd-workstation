# TCD audio design and credits

## 1. External real CC0 and public domain recordings

Source names below refer to the extracted packs. Output names are relative to `public/audio/`.

| Author and source | License | Original recording | Output |
|---|---|---|---|
| Cori Samuel (cori), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rain_against_the_window.ogg) | Public domain | Rain_against_the_window.ogg (local rain_against_window.ogg) | amb_rain_window.mp3, amb_rain_muffled.mp3 |
| StarNinjas, [10 Book Page Flips](https://opengameart.org/content/10-book-page-flips) | CC0 | book_flip.6.ogg, book_flip.8.ogg | sfx_page_flip.mp3, sfx_paper_rustle.mp3 respectively |
| rubberduck, [100 CC0 Metal and Wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | CC0 | lock_open_01.ogg | sfx_lock_unlock.mp3 |
| rubberduck, same pack | CC0 | metal_hit_01.ogg | sfx_lock_tick.mp3 |
| rubberduck, same pack | CC0 | door_open_01.ogg | sfx_drawer_open.mp3 |
| rubberduck, same pack | CC0 | wood_close_01.ogg | sfx_drawer_close.mp3 |
| rubberduck, same pack | CC0 | metal_close_01.ogg | sfx_tape_clunk.mp3 |
| rubberduck, same pack | CC0 | wood_slam_01.ogg | sfx_stamp.mp3 |
| rubberduck, same pack | CC0 | keys_04.ogg | sfx_paperclip_snap.mp3 |

Run `python scripts/mix_real_cc0_audio.py <raw_audio>` with NumPy, SciPy and FFmpeg/libmp3lame. This writes only these eleven assets and the four reward cues at 44.1 kHz, 96 kbps. Foley receives a 65 Hz rumble cut, silence trimming, edge fades and peak normalization. Rain uses seconds 35-56 with a two-second equal-power overlap for a 19-second loop. The basement version uses a fourth-order 450 Hz low-pass. Preserve MP3 gapless metadata.

S1 and S2 default to basement rain (0.078), S3 to glass (0.105). S4 follows the music's ending gate. Scene owners can call `soundEngine.setRainSpace('window')` on startup or partition focus and restore `'muffled'` at the early desk or `'window'` in S3. Use `'off'` to fade out rain independently. Setting ambience resets the space.

## 2. Offline procedural / hybrid Foley and reward cues

Run `python scripts/mix_real_cc0_audio.py --v2 <raw_audio_v2>` to rebuild only the eight files below. All use mono 44.1 kHz MP3 at 96 kbps with short edge fades and no added silence. Times are seconds in the supplied local files. All linked OpenGameArt sources use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Output | Seconds | Bytes | Author, local source and cut |
|---|---:|---:|---|
| sfx_biscuit_crunch.mp3 | 0.621 | 8,195 | cogitollc, [crunch-sounds-burnt-toast.ogg](https://opengameart.org/content/crunch-sounds-burnt-toast) 0.245?0.866, brightened dry bite |
| sfx_coffee_sip.mp3 | 0.850 | 11,016 | qubodup, [liquid-bottle-drink-set.mp3](https://opengameart.org/content/liquid-bottle-drink-set) 15.640?16.490, iced tea bottle recording |
| sfx_key_click.mp3 | 0.168 | 2,866 | LFA, [equipment-clicks-ii.wav](https://opengameart.org/content/equipment-clicks-ii) 2.052?2.220 |
| sfx_mint_tin.mp3 | 0.405 | 5,687 | LFA, same file 3.745?4.150, paired snaps for the lid |
| sfx_pneumatic_send.mp3 | 1.280 | 16,031 | 0new4y, [compressed-gas-leak-sfx.ogg](https://opengameart.org/content/compressed-gas-leak-sfx) 0.100?1.380 and LFA click 2.370?2.550 |
| sfx_pneumatic_return.mp3 | 1.120 | 14,151 | 0new4y, same hiss 0.650?1.770 and LFA click 0.093?0.365 |
| sfx_elevator_door.mp3 | 1.990 | 24,809 | sinny, [old-elevator-door.mp3](https://opengameart.org/content/old-elevator-door) 0.740?2.730 |
| sfx_elevator_ding.mp3 | 0.835 | 10,703 | fvcalderan, [elevator-ding.ogg](https://opengameart.org/content/elevator-ding) 0?0.835 |

The hiss is Audacity white noise. Send opens with a latch and recedes toward a distant impact at 0.96 s. Return builds toward the catch at 0.78 s. Both impacts reuse the latch down an octave with a 230 Hz low-pass. The bell is a GarageBand synth. The first two floor cues click and the third rings. Three door cues share one slide when decoded.

The directory contains 28 MP3s totaling 1,673,921 bytes. Only marker_stroke remains from the legacy procedural Foley set. Running `scripts/render_tcd_audio.py` can overwrite music and superseded effects.

The inherited PC plays G4, C5, E5, G5 at fixed playback speed. Under `sfx_reward_*.mp3`, s1 overlaps warm octave tones, s2 adds gentle vibrato and bends the last note down 18 cents, penance breaks the rhythm with detuned tritones and short decays, and grace spreads a Cmaj9 bloom across stereo. Grace is the only stereo effect.

## 3. Real-time Web Audio fallback

The first trusted gesture unlocks audio and preloads effects and rewards. Music and rain decode on demand. Missing effects use procedural voices, including a triangle-wave version of the four-note reward. The 52 Hz room voice covers music loading. Missing rain stays quiet. Ordinary Foley varies by +/-4% in rate and +/-8% in gain. Calling `playCreditChime()` inherits the active stage and route. Explicit arguments override them for one cue.

## 4. Lothric VCV modular adaptation

Original patch concept and musical direction © Lothric. Confirm permission before external distribution. The patch and its recording are not redistributed. The four stereo files `bgm_routine.mp3`, `bgm_irregular.mp3`, `bgm_penance.mp3` and `bgm_grace.mp3` use native pitch and gains of 0.12, 0.15, 0.18 and 0.18 respectively. The original renderer uses seed 3173.

Lothric designed **THE UNFILED — 03 DISTORTION** (GCAP3173 / A4). The TCD renderer adapts his instrument design to four playable states. The source is a 3:36 one-shot. The four 20-second loops use new note timing and synthesis, with two alternative late-game paths.

### Patch inspection

The Zstandard archive of `final patch.vcv` contains a Rack 2.4.1 patch with 36 modules. Its three TextEditor panels document the timeline, INSTITUTION and ANOMALIES. The Quantizer enables pitch classes 0, 1, 3, 6 and 7 (C, C♯, D♯, F♯, G). The patch lists master, sub, chance and drift as the four control lanes.

| Source cue | Game cue | Treatment |
|---|---|---|
| 00:00 ROUTINE | S1 | Dry 32.7 and 65.4 Hz pressure, 262 Hz saw harmonics under a slowly moving low-pass response and diffuse air. |
| 00:45 IRREGULAR | S2 | Add 291 and 387 Hz stereo sides with slow phase drift. Five sparse FM events trace G, D♯, C♯, F♯, C. |
| 01:35 DISTORTION | S3–4 A, Penance | Lower the cutoff, raise resonance and shorten the dark return. C♯ and F♯ pulses form a fourth. G against C♯ and C against F♯ supply the tritones. |
| 02:52 UNRESOLVED | S3–4 B, Grace | C, D♯ and G open into longer attacks and octave shimmer. The institutional bed persists underneath. |

The patch uses Branches, Marbles, Quantizer, Slew and ADSR for chance, pitch, glide and envelope-controlled FM. The adaptation fixes the main pitch contours, jitters the clock and uses seeded Bernoulli gates for secondary strikes. An 18 ms glide and a shared attack/decay envelope shape pitch transitions, amplitude and FM depth. Two Plateau modules inspired the spatial treatment. Independent synthetic stereo impulse responses wrap the reverb tail into the loop head. The sub bypasses the reverb. At 20 seconds the two sub voices complete 654 and 1,308 cycles. The upper field overlaps for two seconds with complementary squared-sine fades before a shared near-zero cut.

## Full-Game CC0 Foley Expansion (S1–S4)

All remaining procedural Foley effects (including `sfx_marker_stroke.mp3`) have been replaced or expanded with verified [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) recordings from OpenGameArt (total `public/audio/`: **34 MP3 files, 1,664.0 KB**):

| Output | Seconds | Bytes | CC0 Source |
|---|---:|---:|---|
| `sfx_marker_stroke.mp3` | 0.380 | 5,374 | OpenGameArt CC0 (`pencil-sounds.ogg`) — real nib-on-paper grain |
| `sfx_footstep.mp3` | 0.380 | 5,374 | OpenGameArt CC0 (`metal-footsteps-on-concrete.ogg`) — corridor footsteps |
| `sfx_lamp_switch.mp3` | 0.069 | 1,612 | OpenGameArt CC0 (`light-switch-turn-on-and-off-sfx-0.mp3`) — desk lamp & monitor switch |
| `sfx_organic_wet.mp3` | 0.720 | 9,449 | OpenGameArt CC0 (`8-wet-squish-slurp-impacts.mp3`) — S2–S4 ink bleed, insect scatter & organic horror |
| `sfx_wall_knock.mp3` | 0.154 | 2,552 | OpenGameArt CC0 (`100-cc0-metal-and-wood-sfx` / `wood_slam_01.ogg`) — hollow wall knock |
| `sfx_metal_latch.mp3` | 0.137 | 2,552 | OpenGameArt CC0 (`100-cc0-metal-and-wood-sfx` / `metal_hit_01.ogg`) — lunchbox, mug, marker rest, reading ruler |
| `sfx_paper_tear.mp3` | 0.550 | 7,568 | OpenGameArt CC0 (`10-book-page-flips` / `book_flip.4.ogg`, high-passed tear) — Ending B tear transition |

## SHIFT-01 · Night Shift Handover (2026-12-15)

One cassette, two playback lengths. S1 keeps the five original cues at 4.3-second intervals and stops at 22.3 s. From S2, Arthur’s five private lines start at 22.3 s and end with transport stop at 43.8 s. Replay starts at cue one. The existing synthesized motor and hiss run under localized text. No recorded speech or new audio asset is used. The postscript is optional and carries no route weight.

Transcripts: [English](story/TCD_MASTER_STORY.md) and [Chinese](story/TCD_MASTER_STORY_ZH.md), stages 1–2.
