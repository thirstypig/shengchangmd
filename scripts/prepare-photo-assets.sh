#!/bin/bash
# scripts/prepare-photo-assets.sh
#
# DESTINATIONS MOVED, 2026-11-30. The recognition photos and the family gallery
# now live on life.shengchangmd.com (repo thirstypig/sheng-chang-life), and
# public/images/recognition/, public/images/gallery/ and src/data/galleryPhotos.ts
# were deleted from this repo. Do NOT run this script here: it would recreate
# all three and re-publish photos this site no longer shows. It is kept for its
# BLOCKED list (never remove an entry without a fresh privacy review; see
# tests/routes/gallery-unlisted.test.ts) and its metadata-stripping history.
#
# One-time asset prep for the About-page recognition photos and the personal
# gallery. Run manually from the repo root; not part of `npm run build`.
#
# Source: `_Sheng Chang Photos/` (repo root, untracked). Excludes the 3
# Arcadia Public Library archive photos (no reproduction permission — see
# docs/superpowers/specs/2026-08-25-photo-gallery-and-recognition-design.md)
# and the 8 photos selected for the About page (handled separately below, at
# higher quality since they're few and framed/read-up-close).
#
# Every exported JPEG has its EXIF/IPTC/XMP metadata stripped with
# `exiftool -all=` immediately after `sips` writes it. This is a privacy
# fix, not tidiness: on 2026-09-22, 90 of the 189 JPEGs already published
# under public/images/ — including several on the public, indexed
# /about/ page — were found to carry GPS EXIF, ~70 of them pointing to the
# same coordinates near the doctor's home. This repo had already blocked
# four *photographs* for showing that home address; the address shipped
# anyway, invisibly, inside the metadata of photos that passed that
# review. `sips` does not strip metadata on its own, so this step is not
# optional. `tests/assets/image-metadata.test.ts` guards against this
# recurring.
set -euo pipefail

SRC="_Sheng Chang Photos"
RECOGNITION_DIR="public/images/recognition"
GALLERY_THUMB_DIR="public/images/gallery/thumb"
GALLERY_FULL_DIR="public/images/gallery/full"

mkdir -p "$RECOGNITION_DIR" "$GALLERY_THUMB_DIR" "$GALLERY_FULL_DIR"

# --- Selected photos for the About page, explicit source -> target name ---
# Using parallel indexed arrays for bash 3.2 compatibility.
#
# The first 8 were the original selection. The next 3 (1475/1497/1508.jpg)
# were the Arcadia Public Library archive photos, blocked pending written
# permission — the owner confirmed permission is in hand on 2026-08-26, so
# they moved from BLOCKED into this list. The final 5 were promoted out of
# the gallery the same day (newspaper clippings and two "speaking at a
# podium" photos, chosen over two similar photos that turned out to be home
# karaoke, not public speaking — 1179/1195 copy.HEIC, not 1191/1197).
RECOGNITION_SRC=(
  "IMG_1220.HEIC"
  "IMG_1222.HEIC"
  "IMG_1233.HEIC"
  "IMG_1240.heic"
  "IMG_1181 copy.HEIC"
  "IMG_1227 copy.HEIC"
  "IMG_1259 copy.HEIC"
  "IMG_1182 copy.HEIC"
  "1475.jpg"
  "1497.jpg"
  "1508.jpg"
  "IMG_1172.HEIC"
  "IMG_1179 copy.HEIC"
  "IMG_1195 copy.HEIC"
  "IMG_1229 copy.HEIC"
  "IMG_1242 copy.HEIC"
)
RECOGNITION_DST=(
  "congressional-proclamation-1988.jpg"
  "la-county-commendation-1988.jpg"
  "certificate-of-commendation-1988.jpg"
  "alumni-certificate-2005.jpg"
  "banquet-speech-1987.jpg"
  "welcome-delegation.jpg"
  "plaque-presentation-1989.jpg"
  "culture-symposium.jpg"
  "library-groundbreaking.jpg"
  "city-council-chambers-1.jpg"
  "city-council-chambers-2.jpg"
  "press-clipping-culture-center.jpg"
  "speech-arcadia-new-year.jpg"
  "speech-ntu-alumni.jpg"
  "press-clipping-doctor-helps-immigrants.jpg"
  "press-clipping-aauw.jpg"
)

for i in "${!RECOGNITION_SRC[@]}"; do
  src_name="${RECOGNITION_SRC[$i]}"
  target="${RECOGNITION_DST[$i]}"
  sips -s format jpeg -Z 1200 "$SRC/$src_name" --out "$RECOGNITION_DIR/$target" >/dev/null
  exiftool -all= -overwrite_original "$RECOGNITION_DIR/$target" >/dev/null
  echo "recognition: $src_name -> $target"
done

# --- Everything else, minus the blocked photos and the photos selected above ---
# These 4 were cut after publication review found the owner's home address
# and third-party private correspondence in them (ids 049/063/068/069 in the
# gallery that shipped before this fix) — do not remove them from this list
# without a fresh privacy review. The Arcadia Public Library archive photos
# are no longer here: permission confirmed 2026-08-26, moved to
# RECOGNITION_SRC above.
BLOCKED=(
  "IMG_1171.HEIC" "IMG_1223 copy.HEIC" "IMG_1230.HEIC" "IMG_1232 copy.HEIC"
)
SELECTED=("${RECOGNITION_SRC[@]}")
EXCLUDE=("${BLOCKED[@]}" "${SELECTED[@]}" ".DS_Store")

is_excluded() {
  local name="$1"
  for x in "${EXCLUDE[@]}"; do
    [ "$name" = "$x" ] && return 0
  done
  return 1
}

i=0
> src/data/galleryPhotos.ts.ids
for f in "$SRC"/*; do
  name=$(basename "$f")
  is_excluded "$name" && continue
  i=$((i+1))
  id=$(printf "%03d" "$i")
  sips -s format jpeg -Z 480 "$f" --out "$GALLERY_THUMB_DIR/$id.jpg" >/dev/null
  sips -s format jpeg -Z 1400 "$f" --out "$GALLERY_FULL_DIR/$id.jpg" >/dev/null
  exiftool -all= -overwrite_original "$GALLERY_THUMB_DIR/$id.jpg" "$GALLERY_FULL_DIR/$id.jpg" >/dev/null
  echo "$id" >> src/data/galleryPhotos.ts.ids
done

count=$(wc -l < src/data/galleryPhotos.ts.ids | tr -d ' ')
echo "gallery: $count photos"

{
  echo "// Generated by scripts/prepare-photo-assets.sh — do not hand-edit."
  echo "export interface GalleryPhoto { id: string }"
  echo ""
  echo "export const galleryPhotos: GalleryPhoto[] = ["
  while read -r id; do
    echo "  { id: '$id' },"
  done < src/data/galleryPhotos.ts.ids
  echo "];"
  echo ""
  echo "export const galleryPhotoCount = galleryPhotos.length;"
} > src/data/galleryPhotos.ts

rm src/data/galleryPhotos.ts.ids
echo "wrote src/data/galleryPhotos.ts with $count entries"
