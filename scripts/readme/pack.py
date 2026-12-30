"""Turns a folder of frames into an animated AVIF that plays smoothly at exactly 60 frames a second.

Three things matter for that, and Pillow does none of them on its own:

* Time. AVIF frames are timed by the file's own clock. Pillow counts in whole milliseconds, and a
  sixtieth of a second is not a whole number of them, so the clock is set to 60 ticks a second.
* Even work. AV1 likes to hide look-ahead frames that must all be decoded at once, and a slow
  computer stumbles over them. They are switched off, which costs about a tenth in size.
* Keyframes. With only one, a browser that falls behind, or comes back to a picture that has been
  off the screen, has to decode everything it missed. The frames are therefore encoded in short
  pieces, each starting with a keyframe, and the pieces are joined into one file.

    python scripts/readme/pack.py <folder> <file.avif> [quality=55] [speed=5] [still=0] [width=0] [piece=60]
"""

import glob
import io
import struct
import sys
import time
from concurrent.futures import ProcessPoolExecutor

from PIL import Image

INSIDE = {b'moov', b'trak', b'mdia', b'minf', b'stbl', b'edts'}


def frame(name, width):
    picture = Image.open(name)
    clear = picture.mode == 'RGBA' and picture.getextrema()[3][0] < 255
    picture = picture.convert('RGBA' if clear else 'RGB')
    if width and width != picture.width:
        picture = picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
    return picture


def encode(job):
    names, want = job
    pictures = [frame(n, want['width']) for n in names]
    out = io.BytesIO()
    pictures[0].save(out, 'AVIF', save_all=True, append_images=pictures[1:], duration=10, quality=want['quality'],
                     speed=want['speed'], subsampling='4:2:0', codec='aom', max_threads=2,
                     advanced={'auto-alt-ref': '0'})
    return out.getvalue()


def boxes(data):
    at = 0
    while at < len(data):
        size, name = struct.unpack('>I4s', data[at : at + 8])
        assert size >= 8, 'a box this simple reader does not know'
        yield name, data[at + 8 : at + size]
        at += size


def box(name, inside):
    return struct.pack('>I4s', len(inside) + 8, name) + inside


def u32(data, at):
    return struct.unpack('>I', data[at : at + 4])[0]


def tables(moov):
    """The sample tables of every track: colour first, then transparency if there is any."""
    found = []

    def look(data):
        for name, inside in boxes(data):
            if name == b'stbl':
                found.append(dict(boxes(inside)))
            elif name in INSIDE:
                look(inside)

    look(moov)
    return found


def samples(piece):
    tracks = []
    for table in tables(dict(boxes(piece))[b'moov']):
        same, count = u32(table[b'stsz'], 4), u32(table[b'stsz'], 8)
        assert u32(table[b'stco'], 4) == 1, 'one run of samples expected'
        at = u32(table[b'stco'], 8)
        track = []
        for i in range(count):
            size = same or u32(table[b'stsz'], 12 + 4 * i)
            track.append(piece[at : at + size])
            at += size
        tracks.append(track)
    return tracks


def join(pieces):
    cut = [samples(p) for p in pieces]
    tracks = [[s for piece in cut for s in piece[t]] for t in range(len(cut[0]))]
    total = len(tracks[0])
    keys, at = [], 1
    for piece in cut:
        keys.append(at)
        at += len(piece[0])
    parts = dict(boxes(pieces[0]))
    was = [u32(t[b'stco'], 8) for t in tables(parts[b'moov'])]

    def build(starts):
        seen = [0]

        def redo(name, inside):
            head = inside[:4]
            long = inside[:1] == b'\x01'
            if name in (b'mvhd', b'mdhd'):
                spot = 20 if long else 12
                inside = inside[:spot] + struct.pack('>IQ' if long else '>II', 60, total) + inside[spot + (12 if long else 8) :]
            elif name == b'tkhd':
                spot = 28 if long else 20
                forever = inside[spot : spot + (8 if long else 4)].strip(b'\xff') == b''
                if not forever:
                    inside = inside[:spot] + struct.pack('>Q' if long else '>I', total) + inside[spot + (8 if long else 4) :]
            elif name == b'elst':
                inside = inside[:8] + struct.pack('>Q' if long else '>I', total) + inside[16 if long else 12 :]
            elif name == b'stts':
                inside = head + struct.pack('>III', 1, total, 1)
            elif name == b'stss':
                inside = head + struct.pack(f'>I{len(keys)}I', len(keys), *keys)
            elif name == b'stsc':
                inside = head + struct.pack('>IIII', 1, 1, total, u32(inside, 16))
            elif name == b'stsz':
                inside = head + struct.pack(f'>II{total}I', 0, total, *(len(s) for s in tracks[seen[0]]))
            elif name == b'stco':
                inside = head + struct.pack('>II', 1, starts[seen[0]])
                seen[0] += 1
            elif name in INSIDE:
                # Tables that say where samples are come last, so the count above stays with its track.
                inside = b''.join(redo(*b) for b in sorted(boxes(inside), key=lambda b: b[0] == b'stco'))
            return box(name, inside)

        meta = parts[b'meta']
        for old, new in zip(was, starts):
            spot = meta.find(struct.pack('>I', old), meta.find(b'iloc'))
            assert spot > 0, 'the still image is not where it was expected'
            meta = meta[:spot] + struct.pack('>I', new) + meta[spot + 4 :]
        return box(b'ftyp', parts[b'ftyp']) + box(b'meta', meta) + redo(b'moov', parts[b'moov'])

    first = len(build(was)) + 8
    starts = []
    for track in tracks:
        starts.append(first)
        first += sum(map(len, track))
    return build(starts) + box(b'mdat', b''.join(s for track in tracks for s in track))


if __name__ == '__main__':
    folder, target, *rest = sys.argv[1:]
    want = dict(quality=55, speed=5, still=0, width=0, piece=60, stillq=82) | {k: int(v) for k, v in (r.split('=') for r in rest)}
    names = sorted(glob.glob(f'{folder}/*.png'))
    began = time.time()
    with ProcessPoolExecutor(4) as crew:
        pieces = list(crew.map(encode, [(names[i : i + want['piece']], want) for i in range(0, len(names), want['piece'])]))
    data = join(pieces)
    with open(target, 'wb') as file:
        file.write(data)
    frame(names[want['still']], want['width']).save(target.replace('.avif', '.webp'), quality=want['stillq'], method=6)
    with Image.open(target) as check:
        assert check.n_frames == len(names)
        for i in (0, len(names) // 2, len(names) - 1):
            check.seek(i)
            check.load()
    print(target, len(names), 'frames', len(data) // 1024, 'KB', round(time.time() - began), 's')
