declare module 'heic-decode' {
  interface HeicDecodeOptions {
    buffer: Buffer | ArrayBuffer | Uint8Array;
  }

  interface DecodedImage {
    width: number;
    height: number;
    data: ArrayBuffer;
  }

  function decode(options: HeicDecodeOptions): Promise<DecodedImage>;

  export default decode;
}

