# TCD audio design and credits

Lothric designed **THE UNFILED — 03 DISTORTION** (GCAP3173 / A4). The TCD renderer adapts his instrument design to four playable states. The source is a 3:36 one-shot. The four 20-second loops use new note timing and synthesis, with two alternative late-game paths.

## Patch inspection

The Zstandard archive of `final patch.vcv` contains a Rack 2.4.1 patch with 36 modules. Its three TextEditor panels document the timeline, INSTITUTION and ANOMALIES. The Quantizer enables pitch classes 0, 1, 3, 6 and 7 (C, C♯, D♯, F♯, G). The patch lists master, sub, chance and drift as the four control lanes.

| Source cue | Game cue | Treatment |
|---|---|---|
| 00:00 ROUTINE | S1 | Dry 32.7 and 65.4 Hz pressure, 262 Hz saw harmonics under a slowly moving low-pass response and diffuse air. |
| 00:45 IRREGULAR | S2 | Add 291 and 387 Hz stereo sides with slow phase drift. Five sparse FM events trace G, D♯, C♯, F♯, C. |
| 01:35 DISTORTION | S3–4 A, Penance | Lower the cutoff, raise resonance and shorten the dark return. C♯ and F♯ pulses form a fourth. G against C♯ and C against F♯ supply the tritones. |
| 02:52 UNRESOLVED | S3–4 B, Grace | C, D♯ and G open into longer attacks and octave shimmer. The institutional bed persists underneath. |

The patch uses Branches, Marbles, Quantizer, Slew and ADSR for chance, pitch, glide and envelope-controlled FM. The adaptation fixes the main pitch contours, jitters the clock and uses seeded Bernoulli gates for secondary strikes. An 18 ms glide and a shared attack/decay envelope shape pitch transitions, amplitude and FM depth. Two Plateau modules inspired the spatial treatment. Independent synthetic stereo impulse responses wrap the reverb tail into the loop head. The sub bypasses the reverb. At 20 seconds the two sub voices complete 654 and 1,308 cycles. The upper field overlaps for two seconds with complementary squared-sine fades before a shared near-zero cut.

## Playback and reproduction

Run `python scripts/render_tcd_audio.py` with NumPy, SciPy and FFmpeg with libmp3lame. Seed 3173 fixes the performance. A different encoder build may change byte counts. All files are 44.1 kHz MP3 under `public/audio/`. Preserve gapless metadata when deploying.

The first trusted gesture unlocks Web Audio. Effects preload then, while music loads by active mode. Music stays at native pitch with gains of 0.12, 0.15 and 0.18. One-shots vary by ±4% in rate and ±8% in gain. The existing procedural voices cover missing effects. The 52 Hz room oscillator covers music loading and stays independently controllable. Ending room cues also gate the music.

Foley combines filtered friction, clustered fractures, damped inharmonic modes and a short synthetic room response. Send sequences a brass catch, suction and distant impact. Return brings the tube rumble forward before the pressure pop and cradle impact.

## Provenance and rights

Original patch concept and musical direction © Lothric. TCD synthesis, arrangement and Foley are generated locally from equations and seeded noise. No patch recording, sample pack, external impulse response, third-party music or plugin audio is embedded. The reference patch is not redistributed. No additional sample licences are required. This inventory does not grant rights to the underlying work or establish a legal guarantee. Confirm the project's permission from Lothric before external distribution.

## Manifest

| File | Bytes | kbps | Channels |
|---|---:|---:|---|
| bgm_grace.mp3 | 240789 | 96 | Stereo |
| bgm_irregular.mp3 | 240789 | 96 | Stereo |
| bgm_penance.mp3 | 240789 | 96 | Stereo |
| bgm_routine.mp3 | 240789 | 96 | Stereo |
| sfx_biscuit_crunch.mp3 | 9135 | 96 | Mono |
| sfx_coffee_sip.mp3 | 11016 | 96 | Mono |
| sfx_drawer_close.mp3 | 10703 | 96 | Mono |
| sfx_drawer_open.mp3 | 10703 | 96 | Mono |
| sfx_key_click.mp3 | 4120 | 96 | Mono |
| sfx_lock_tick.mp3 | 4433 | 96 | Mono |
| sfx_lock_unlock.mp3 | 7568 | 96 | Mono |
| sfx_marker_stroke.mp3 | 4433 | 96 | Mono |
| sfx_mint_tin.mp3 | 8822 | 96 | Mono |
| sfx_page_flip.mp3 | 8508 | 96 | Mono |
| sfx_paper_rustle.mp3 | 6941 | 96 | Mono |
| sfx_paperclip_snap.mp3 | 5374 | 96 | Mono |
| sfx_pneumatic_return.mp3 | 16972 | 96 | Mono |
| sfx_pneumatic_send.mp3 | 19166 | 96 | Mono |
| sfx_stamp.mp3 | 7568 | 96 | Mono |
| sfx_tape_clunk.mp3 | 7568 | 96 | Mono |
