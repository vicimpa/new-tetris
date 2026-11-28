export default {
  encode(data: ArrayBuffer) {
    const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  },
  decode(data: ArrayBuffer) {
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  },
};
