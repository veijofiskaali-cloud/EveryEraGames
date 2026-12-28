Sound effects in sfx/ are original work made for Prismbat: synthesized from scratch (additive, FM, modal and Karplus-Strong synthesis with synthetic reverb) by the Python scripts in tools/audio and encoded to MP3 with ffmpeg/LAME. Licence: Original (made for the game).

The nine music tracks in music/ are relaxing pieces from Freesound, trimmed to remove fades, made seamless with a crossfaded loop, loudness-normalized to about -18 LUFS and encoded to MP3 (112 kb/s). They play from the start and loop over the whole file (loopStart 0, period = file length), as listed in manifest.json.
  title.mp3, ending.mp3        "Harmonious Serenade" by ViraMiller  https://freesound.org/s/744334/  CC BY 4.0
  wing1.mp3 - wing3.mp3        "shoreline healing" by wkalmar       https://freesound.org/s/755797/  CC0 1.0
  wing4.mp3 - wing6.mp3        "Warm Hug" by mellotrix9898          https://freesound.org/s/771838/  CC0 1.0
  boss.mp3                     "Gentle Landscapes" by ViraMiller    https://freesound.org/s/743842/  CC BY 4.0
Running tools/audio/build.py would regenerate the old synthesized music and overwrite these files.

Added for the in-game music picker (27 Dec 2026), processed the same way (silence trimmed, seamless crossfaded loop, loudness about -18 LUFS, MP3 112 kb/s):
  extra1.mp3                   "Joyful Game Loop - Kitty Yarn Play" by Venus17   https://freesound.org/s/840648/  CC0 1.0
  extra2.mp3                   "Respectable Chartered Accountancy (music sample) (free to use)" by DontCallMeTwinky  https://freesound.org/s/876602/  CC0 1.0

Added 28 Dec 2026, original serenades generated for Prismbat (Codex native sound generation), about 111-115 s, loudness about -18 LUFS, MP3 160 kb/s. They are in the pause-menu Music list. "Harmonious Serenade" stays the default track. "Joyful Game Loop" and "Respectable Chartered Accountancy" are no longer offered in the picker.
  prismbat_glasshouse_waltz.mp3   "Glasshouse Waltz"
  prismbat_moonlit_atrium.mp3     "Moonlit Atrium"
  prismbat_crystal_garden.mp3     "Crystal Garden"
