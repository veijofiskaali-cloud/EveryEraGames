Sound effects are ORIGINAL, made for this game: synthesized from scratch in Python (numpy/scipy) by
tools/audio/synthlib.py and tools/audio/sfx.py, and encoded with ffmpeg. Licence: Original (made for the game).

Music (music/*.mp3 + *.m4a) comes from Freesound. Each track was trimmed of leading/trailing silence,
made seamless with a crossfaded loop, loudness-normalized to about -17 LUFS and encoded to MP3 (128 kb/s)
and AAC (.m4a, 112 kb/s). Each file loops over its whole length.

  title.mp3/.m4a      "Sierra Serenade" by city11                      https://freesound.org/s/735624/  CC0 1.0
  terrace.mp3/.m4a    "shoreline healing" by wkalmar                   https://freesound.org/s/755797/  CC0 1.0
  viaduct.mp3/.m4a    "Calming Background Music Guitar Loop" by Migfus20  https://freesound.org/s/560450/  CC BY 4.0
  vespera.mp3/.m4a    "Soft Piano and Acoustic Guitar" by ViraMiller   https://freesound.org/s/744879/  CC BY 4.0
  ending.mp3/.m4a     "Easy Going Music Loop" by Seth_Makes_Sounds     https://freesound.org/s/691837/  CC0 1.0

sfx/ (embedded in index.html): 25 original effects. flow.mp3 is a periodic water loop with a 2.0 s period.
Formats: MP3 and AAC (.m4a) only. No OGG / WAV files are shipped.
Running tools/audio/music.py + build.py would regenerate the old synthesized music and overwrite these files.
