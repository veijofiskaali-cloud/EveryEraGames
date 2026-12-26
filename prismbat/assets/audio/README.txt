Sound effects in sfx/ are original work made for Prismbat: synthesized from scratch (additive, FM, modal and Karplus-Strong synthesis with synthetic reverb) by the Python scripts in tools/audio and encoded to MP3 with ffmpeg/LAME. Licence: Original (made for the game).

The nine music tracks in music/ are relaxing pieces from Freesound, trimmed to remove fades, made seamless with a crossfaded loop, loudness-normalized to about -18 LUFS and encoded to MP3 (112 kb/s). They play from the start and loop over the whole file (loopStart 0, period = file length), as listed in manifest.json.
  title.mp3, ending.mp3        "Harmonious Serenade" by ViraMiller  https://freesound.org/s/744334/  CC BY 4.0
  wing1.mp3 - wing3.mp3        "shoreline healing" by wkalmar       https://freesound.org/s/755797/  CC0 1.0
  wing4.mp3 - wing6.mp3        "Warm Hug" by mellotrix9898          https://freesound.org/s/771838/  CC0 1.0
  boss.mp3                     "Gentle Landscapes" by ViraMiller    https://freesound.org/s/743842/  CC BY 4.0
Running tools/audio/build.py would regenerate the old synthesized music and overwrite these files.
