// The smallest MP4 that streams: one H.264 track, header first.
const bytes = (...parts) => {
  const flat = parts.map((p) =>
    typeof p === 'string'
      ? new TextEncoder().encode(p)
      : p instanceof Uint8Array
        ? p
        : new Uint8Array(p)
  );
  const whole = new Uint8Array(flat.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of flat) {
    whole.set(p, at);
    at += p.length;
  }
  return whole;
};
const u32 = (...values) =>
  bytes(...values.map((v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
const u16 = (...values) => bytes(...values.map((v) => [(v >> 8) & 255, v & 255]));
const table = (list) => {
  const whole = new Uint8Array(list.length * 4);
  const view = new DataView(whole.buffer);
  list.forEach((v, i) => view.setUint32(i * 4, v));
  return whole;
};
const box = (name, ...parts) => {
  const inside = bytes(...parts);
  return bytes(u32(inside.length + 8), name, inside);
};
const SQUARE = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

export function mp4(width, height, fps) {
  const samples = [];
  const keys = [];
  let avcC;
  let before = -1;
  return {
    add(chunk, meta) {
      if (meta?.decoderConfig?.description)
        avcC ??= new Uint8Array(meta.decoderConfig.description.slice(0));
      if (chunk.timestamp <= before) throw new Error('frames came back out of order');
      before = chunk.timestamp;
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push(data);
      if (chunk.type === 'key') keys.push(samples.length);
    },
    finish() {
      const n = samples.length;
      const colour = box('colr', 'nclx', u16(1, 1, 1), [0]);
      const entry = box(
        'avc1',
        u32(0),
        u16(0, 1),
        u32(0, 0, 0, 0),
        u16(width, height),
        u32(0x480000, 0x480000, 0),
        u16(1),
        new Uint8Array(32),
        u16(24, 0xffff),
        box('avcC', avcC),
        colour
      );
      const head = box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41');
      const moov = (first) =>
        box(
          'moov',
          box(
            'mvhd',
            u32(0, 0, 0, fps, n, 0x10000),
            u16(0x100, 0),
            u32(0, 0),
            SQUARE,
            new Uint8Array(24),
            u32(2)
          ),
          box(
            'trak',
            box(
              'tkhd',
              u32(3, 0, 0, 1, 0, n, 0, 0),
              u16(0, 0, 0, 0),
              SQUARE,
              u32(width * 65536, height * 65536)
            ),
            box(
              'mdia',
              box('mdhd', u32(0, 0, 0, fps, n), u16(0x55c4, 0)),
              box('hdlr', u32(0, 0), 'vide', u32(0, 0, 0), 'Style Ease', [0]),
              box(
                'minf',
                box('vmhd', u32(1), u16(0, 0, 0, 0)),
                box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
                box(
                  'stbl',
                  box('stsd', u32(0, 1), entry),
                  box('stts', u32(0, 1, n, 1)),
                  box('stss', u32(0, keys.length), table(keys)),
                  box('stsc', u32(0, 1, 1, n, 1)),
                  box('stsz', u32(0, 0, n), table(samples.map((s) => s.length))),
                  box('stco', u32(0, 1, first))
                )
              )
            )
          )
        );
      const start = head.length + moov(0).length + 8;
      const size = samples.reduce((sum, s) => sum + s.length, 8);
      return new Blob([head, moov(start), u32(size), 'mdat', ...samples], { type: 'video/mp4' });
    }
  };
}
