#!/bin/bash
# Build apps/activity/public/opening/evo-opening.mp4 and evo-opening.jpg (plan 028, unit MEDIA;
# docs/completion/028-MEDIA.md; sources and licences in ../SOURCES.md, "evo-opening.mp4").
#
# The wildfire and flood build scripts were lost (docs/completion/028-OP.md section 3); this one is kept
# in the repo so it is not. It matches wildfire-opening.mp4 as measured with ffprobe on 2026-12-10:
# 1280x720, 30 fps, H.264 High, yuv420p, x264 preset slow, crf 21, no audio, moov first (faststart),
# four hard cuts of 3.5 / 4.0 / 3.5 / 3.5 s, and the captions burned in with wildfire's measured face,
# size, box and timing: Museo Sans 700 at 41 px, white, on a black box at 55 % opacity with a 20 px
# border, centred, box bottom 42 px above the frame's bottom edge (box 984x78 at x 148, y 600 for
# wildfire's caption 2, reproduced pixel for pixel), each caption shown 4.4 s with 0.3 s linear fades
# (wildfire: 0.33-4.73, 5.07-9.47, 9.83-14.23 s, measured frame by frame).
#
# Usage: build_evo.sh <downloads-dir> <out-dir>
#   <downloads-dir> holds one folder per approved file, as fetched (never committed):
#     OPV-1/original.webm  OPV-3/original.ogv  OPV-5/original.webm  OPV-7/original.webm
#   The sha1 of each is in ../SOURCES.md; the script refuses a file whose sha1 differs.
# Needs ffmpeg built with libx264 and libfreetype (drawtext), and the font file below.
set -euo pipefail
D=${1:?downloads dir}; OUT=${2:?out dir}
FONT=${FONT:-/Library/Fonts/MuseoSans_700.otf}
[ -f "$FONT" ] || { echo "font not found: $FONT" >&2; exit 1; }
mkdir -p "$OUT"

check() { # file sha1
  local got; got=$(shasum -a 1 "$1" | cut -d' ' -f1)
  [ "$got" = "$2" ] || { echo "sha1 mismatch for $1: $got (want $2)" >&2; exit 1; }
}
S1="$D/OPV-1/original.webm"; check "$S1" 3f56840c8ec29d980807c60a8108415bf447e8bb
S2="$D/OPV-3/original.ogv";  check "$S2" 54e58e04b5431484c9bcb2cdb72911a6f0a830b0
S3="$D/OPV-5/original.webm"; check "$S3" 05bb0fd8cc0174bce1f63aa067c45538f4931c33
S4="$D/OPV-7/original.webm"; check "$S4" bcd84650efe1f3ecf22b37590bf7ffb094711202

# In/out seconds in each source (chosen by looking at frames; 028-MEDIA.md section 2).
IN1=16.5; OUT1=20.0   # OPV-1 cactus flower, a bee working it
IN2=64.0; OUT2=68.0   # OPV-3 two white rock ptarmigans on snow
IN3=46.0; OUT3=49.5   # OPV-5 pika on a rock, close
IN4=5.9;  OUT4=9.4    # OPV-7 bumblebee on garden flowers

# Centre-fill to 1280x720 (every source is already 16:9, so nothing is cropped), 30 fps.
FIT="scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30,setsar=1,format=yuv420p"

# One caption: drawn from $2 to $3 s with 0.3 s fades in and out (box and text together).
dt() {
  echo "drawtext=fontfile=$FONT:text='$1':fontsize=41:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=20:x=(w-text_w)/2:y=h-th-62:enable='between(t,$2,$3)':alpha='if(lt(t,$2+0.3),(t-$2)/0.3,if(gt(t,$3-0.3),($3-t)/0.3,1))'"
}
CAPS="$(dt 'Plants and animals live almost everywhere on Earth.' 0.333 4.733),$(dt 'Some do well in one place and poorly in another.' 5.067 9.467),$(dt 'You may have noticed this where you live.' 9.833 14.233)"

# Shots, hard cuts, captions, one encode. Audio is dropped (-an).
ffmpeg -y -v error \
  -i "$S1" -i "$S2" -i "$S3" -i "$S4" \
  -filter_complex "\
[0:v]trim=$IN1:$OUT1,setpts=PTS-STARTPTS,$FIT[a];\
[1:v]trim=$IN2:$OUT2,setpts=PTS-STARTPTS,$FIT[b];\
[2:v]trim=$IN3:$OUT3,setpts=PTS-STARTPTS,$FIT[c];\
[3:v]trim=$IN4:$OUT4,setpts=PTS-STARTPTS,$FIT[d];\
[a][b][c][d]concat=n=4:v=1:a=0[j];\
[j]$CAPS[v]" \
  -map "[v]" -an -c:v libx264 -preset slow -crf 21 -profile:v high -pix_fmt yuv420p -r 30 \
  -movflags +faststart "$OUT/evo-opening.mp4"

# Poster: an uncaptioned frame of shot 1 (captions start at 0.333 s), as wildfire-opening.jpg is.
ffmpeg -y -v error -ss 0.2 -i "$OUT/evo-opening.mp4" -frames:v 1 -q:v 3 "$OUT/evo-opening.jpg"

ffprobe -v error -show_entries stream=codec_type,codec_name,profile,width,height,pix_fmt,r_frame_rate,nb_frames:format=duration,size -of compact "$OUT/evo-opening.mp4"
