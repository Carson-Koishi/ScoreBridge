import 'jszip'

// JSZip documents this public API but omits it from its bundled declarations.
// https://stuk.github.io/jszip/documentation/api_zipobject/internal_stream.html
declare module 'jszip' {
  interface JSZipObject {
    internalStream(type: 'uint8array'): JSZipStreamHelper<Uint8Array>
  }
}
