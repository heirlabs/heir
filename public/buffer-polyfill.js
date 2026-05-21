// Buffer polyfill for Web3 libraries
// This must load before any module imports
(function() {
  if (typeof window.Buffer === 'undefined') {
    // Minimal Buffer implementation for Buffer.from
    var Buffer = {
      from: function(data, encoding) {
        if (typeof data === 'string') {
          if (encoding === 'hex') {
            var bytes = [];
            for (var i = 0; i < data.length; i += 2) {
              bytes.push(parseInt(data.substr(i, 2), 16));
            }
            return new Uint8Array(bytes);
          }
          // Default to UTF-8
          var encoder = new TextEncoder();
          return encoder.encode(data);
        }
        if (Array.isArray(data) || data instanceof Uint8Array) {
          return new Uint8Array(data);
        }
        return new Uint8Array(0);
      },
      alloc: function(size) {
        return new Uint8Array(size);
      },
      allocUnsafe: function(size) {
        return new Uint8Array(size);
      },
      isBuffer: function(obj) {
        return obj instanceof Uint8Array;
      },
      concat: function(list, totalLength) {
        if (typeof totalLength === 'undefined') {
          totalLength = 0;
          for (var i = 0; i < list.length; i++) {
            totalLength += list[i].length;
          }
        }
        var result = new Uint8Array(totalLength);
        var offset = 0;
        for (var j = 0; j < list.length; j++) {
          result.set(list[j], offset);
          offset += list[j].length;
        }
        return result;
      }
    };
    window.Buffer = Buffer;
    if (typeof globalThis !== 'undefined') {
      globalThis.Buffer = Buffer;
    }
  }
})();
