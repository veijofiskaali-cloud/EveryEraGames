Sluicecraft audio
=================
All music and sound effects in this folder are ORIGINAL, made for this game.
They are synthesized from scratch in Python (numpy/scipy) by tools/audio/synthlib.py,
tools/audio/music.py and tools/audio/sfx.py, and encoded with ffmpeg by tools/audio/build.py.
No third-party samples, loops or recordings are used. Licence: Original (made for the game).

music/  title, terrace, viaduct, vespera, ending   (.m4a AAC 112 kbps + .mp3 128 kbps, stereo, ~-16 LUFS)
        Each file is exactly a whole number of bars and its reverb tail is folded back onto the
        start, so it loops seamlessly:  title 48.000 s, terrace 51.429 s, viaduct 48.000 s,
        vespera 50.909 s, ending 50.000 s.
sfx/    25 effects (.mp3, mono). sfx/flow.mp3 is a periodic water loop with a 2.0 s period:
        for gapless Web Audio looping use loopStart = 0.4 s, loopEnd = 2.4 s.
Formats: MP3 and AAC (.m4a) only. No OGG / WAV files are shipped.
