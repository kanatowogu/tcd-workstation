# Workstation 302 • Night shift Foley

These are additions to [the existing music and field recording credits](AUDIO_DESIGN_AND_CREDITS.md). All new recordings listed here were offered under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) on the linked author pages at acquisition. Local release assets are mono 44.1 kHz, 112 kbps MP3 edits. The original Lothric music renders, reward cues and their levels remain unchanged.

| Artist and source | Original file / excerpt in seconds | Release file and treatment |
|---|---|---|
| JumboSizedFish • [Chips Bag Sounds](https://opengameart.org/content/chips-bag-sounds) | opening_0.wav, 0.130–0.970 | sfx_wrapper_open.mp3 • skip the full pull-apart, 1.10× speed, 190–9800 Hz |
| JumboSizedFish • [Chips Bag Sounds](https://opengameart.org/content/chips-bag-sounds) | grabbing1_0.wav, 0.068–0.430 | sfx_wrapper_lift.mp3 • short grip, 0.95× speed, 155–9600 Hz |
| Luckius • [Various Paper Sound Effects](https://opengameart.org/content/various-paper-sound-effects) | sounds_6.zip / WAV / Paper Sound - 2.wav, 0.073–0.417 | sfx_paper_draw.mp3 • 145–12500 Hz |
| Luckius • [Various Paper Sound Effects](https://opengameart.org/content/various-paper-sound-effects) | sounds_6.zip / WAV / Paper Sound - 3.wav, 0.041–0.460 | sfx_paper_shift.mp3 • 150–12500 Hz |
| Luckius • [Various Paper Sound Effects](https://opengameart.org/content/various-paper-sound-effects) | sounds_6.zip / WAV / Paper Ripped - 1.wav, 0.050–0.480 | sfx_paper_rip.mp3 • 0.76× speed, 120–14500 Hz |
| OwlishMedia • [87 Clickety Clips](https://opengameart.org/content/87-clickety-clips) | Click_Clips.zip / click11.wav | sfx_carrier_out.mp3 • 0.82× mechanical release at 15 ms, previous pneumatic_send at 40 ms |
| OwlishMedia • [87 Clickety Clips](https://opengameart.org/content/87-clickety-clips) | Click_Clips.zip / click22.wav | sfx_carrier_in.mp3 • 0.82× impact at 810 ms, previous pneumatic_return at 40 ms |
| qubodup • [Dripping water loop](https://opengameart.org/content/dripping-water-loop) | atmosbasement.mp3_.flac, 0.370–2.025 and 5.080–7.605 | amb_pipe_drips.mp3 • 0.94×, 255–3350 Hz, at 1.2 and 12.4 s |

Both carrier cues use the existing 0new4y [compressed gas](https://opengameart.org/content/compressed-gas-leak-sfx) and LFA [equipment recordings](https://opengameart.org/content/equipment-clicks-ii), band-limited to 135–5100 Hz. The latch leads the send and follows the return. The right pan follows the location of the tube.

The basement bed blends 0.72 of the original muffled loop and 0.33 of the direct window loop from Cori Samuel's public-domain [Rain against the window](https://commons.wikimedia.org/wiki/File:Rain_against_the_window.ogg). The two drip excerpts have 210 ms / 230 ms fades, each at 0.14 peak. Their tails clear the 19-second loop boundary. The basement and window loops now share an AudioContext time offset. The first two shifts use this basement cut in place of amb_rain_muffled. Later shifts still use the intact window recording.

On paper grabs, the two new takes alternate with the StarNinjas [book flip](https://opengameart.org/content/10-book-page-flips) already in the game. Manual page turns and tearing retain distinct sounds. Repeated grabs inside 65 ms and repeated marker motion inside 115 ms share a single attack. Checkboxes use a single 78 ms nib tick from the existing marker recording. A moving stroke selects one of two 150 ms sections with short attack and release ramps.
