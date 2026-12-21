var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../node_modules/qrcode-generator/qrcode.js
var require_qrcode = __commonJS({
  "../node_modules/qrcode-generator/qrcode.js"(exports, module) {
    var qrcode2 = function() {
      var qrcode3 = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
        var PAD0 = 236;
        var PAD1 = 17;
        var _typeNumber = typeNumber;
        var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
        var _modules = null;
        var _moduleCount = 0;
        var _dataCache = null;
        var _dataList = [];
        var _this = {};
        var makeImpl = /* @__PURE__ */ __name(function(test, maskPattern) {
          _moduleCount = _typeNumber * 4 + 17;
          _modules = function(moduleCount) {
            var modules = new Array(moduleCount);
            for (var row = 0; row < moduleCount; row += 1) {
              modules[row] = new Array(moduleCount);
              for (var col = 0; col < moduleCount; col += 1) {
                modules[row][col] = null;
              }
            }
            return modules;
          }(_moduleCount);
          setupPositionProbePattern(0, 0);
          setupPositionProbePattern(_moduleCount - 7, 0);
          setupPositionProbePattern(0, _moduleCount - 7);
          setupPositionAdjustPattern();
          setupTimingPattern();
          setupTypeInfo(test, maskPattern);
          if (_typeNumber >= 7) {
            setupTypeNumber(test);
          }
          if (_dataCache == null) {
            _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
          }
          mapData(_dataCache, maskPattern);
        }, "makeImpl");
        var setupPositionProbePattern = /* @__PURE__ */ __name(function(row, col) {
          for (var r = -1; r <= 7; r += 1) {
            if (row + r <= -1 || _moduleCount <= row + r)
              continue;
            for (var c = -1; c <= 7; c += 1) {
              if (col + c <= -1 || _moduleCount <= col + c)
                continue;
              if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }, "setupPositionProbePattern");
        var getBestMaskPattern = /* @__PURE__ */ __name(function() {
          var minLostPoint = 0;
          var pattern = 0;
          for (var i = 0; i < 8; i += 1) {
            makeImpl(true, i);
            var lostPoint = QRUtil.getLostPoint(_this);
            if (i == 0 || minLostPoint > lostPoint) {
              minLostPoint = lostPoint;
              pattern = i;
            }
          }
          return pattern;
        }, "getBestMaskPattern");
        var setupTimingPattern = /* @__PURE__ */ __name(function() {
          for (var r = 8; r < _moduleCount - 8; r += 1) {
            if (_modules[r][6] != null) {
              continue;
            }
            _modules[r][6] = r % 2 == 0;
          }
          for (var c = 8; c < _moduleCount - 8; c += 1) {
            if (_modules[6][c] != null) {
              continue;
            }
            _modules[6][c] = c % 2 == 0;
          }
        }, "setupTimingPattern");
        var setupPositionAdjustPattern = /* @__PURE__ */ __name(function() {
          var pos = QRUtil.getPatternPosition(_typeNumber);
          for (var i = 0; i < pos.length; i += 1) {
            for (var j = 0; j < pos.length; j += 1) {
              var row = pos[i];
              var col = pos[j];
              if (_modules[row][col] != null) {
                continue;
              }
              for (var r = -2; r <= 2; r += 1) {
                for (var c = -2; c <= 2; c += 1) {
                  if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                    _modules[row + r][col + c] = true;
                  } else {
                    _modules[row + r][col + c] = false;
                  }
                }
              }
            }
          }
        }, "setupPositionAdjustPattern");
        var setupTypeNumber = /* @__PURE__ */ __name(function(test) {
          var bits = QRUtil.getBCHTypeNumber(_typeNumber);
          for (var i = 0; i < 18; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
          }
          for (var i = 0; i < 18; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
          }
        }, "setupTypeNumber");
        var setupTypeInfo = /* @__PURE__ */ __name(function(test, maskPattern) {
          var data = _errorCorrectionLevel << 3 | maskPattern;
          var bits = QRUtil.getBCHTypeInfo(data);
          for (var i = 0; i < 15; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            if (i < 6) {
              _modules[i][8] = mod;
            } else if (i < 8) {
              _modules[i + 1][8] = mod;
            } else {
              _modules[_moduleCount - 15 + i][8] = mod;
            }
          }
          for (var i = 0; i < 15; i += 1) {
            var mod = !test && (bits >> i & 1) == 1;
            if (i < 8) {
              _modules[8][_moduleCount - i - 1] = mod;
            } else if (i < 9) {
              _modules[8][15 - i - 1 + 1] = mod;
            } else {
              _modules[8][15 - i - 1] = mod;
            }
          }
          _modules[_moduleCount - 8][8] = !test;
        }, "setupTypeInfo");
        var mapData = /* @__PURE__ */ __name(function(data, maskPattern) {
          var inc = -1;
          var row = _moduleCount - 1;
          var bitIndex = 7;
          var byteIndex = 0;
          var maskFunc = QRUtil.getMaskFunction(maskPattern);
          for (var col = _moduleCount - 1; col > 0; col -= 2) {
            if (col == 6)
              col -= 1;
            while (true) {
              for (var c = 0; c < 2; c += 1) {
                if (_modules[row][col - c] == null) {
                  var dark = false;
                  if (byteIndex < data.length) {
                    dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                  }
                  var mask = maskFunc(row, col - c);
                  if (mask) {
                    dark = !dark;
                  }
                  _modules[row][col - c] = dark;
                  bitIndex -= 1;
                  if (bitIndex == -1) {
                    byteIndex += 1;
                    bitIndex = 7;
                  }
                }
              }
              row += inc;
              if (row < 0 || _moduleCount <= row) {
                row -= inc;
                inc = -inc;
                break;
              }
            }
          }
        }, "mapData");
        var createBytes = /* @__PURE__ */ __name(function(buffer, rsBlocks) {
          var offset = 0;
          var maxDcCount = 0;
          var maxEcCount = 0;
          var dcdata = new Array(rsBlocks.length);
          var ecdata = new Array(rsBlocks.length);
          for (var r = 0; r < rsBlocks.length; r += 1) {
            var dcCount = rsBlocks[r].dataCount;
            var ecCount = rsBlocks[r].totalCount - dcCount;
            maxDcCount = Math.max(maxDcCount, dcCount);
            maxEcCount = Math.max(maxEcCount, ecCount);
            dcdata[r] = new Array(dcCount);
            for (var i = 0; i < dcdata[r].length; i += 1) {
              dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
            }
            offset += dcCount;
            var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
            var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
            var modPoly = rawPoly.mod(rsPoly);
            ecdata[r] = new Array(rsPoly.getLength() - 1);
            for (var i = 0; i < ecdata[r].length; i += 1) {
              var modIndex = i + modPoly.getLength() - ecdata[r].length;
              ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
            }
          }
          var totalCodeCount = 0;
          for (var i = 0; i < rsBlocks.length; i += 1) {
            totalCodeCount += rsBlocks[i].totalCount;
          }
          var data = new Array(totalCodeCount);
          var index = 0;
          for (var i = 0; i < maxDcCount; i += 1) {
            for (var r = 0; r < rsBlocks.length; r += 1) {
              if (i < dcdata[r].length) {
                data[index] = dcdata[r][i];
                index += 1;
              }
            }
          }
          for (var i = 0; i < maxEcCount; i += 1) {
            for (var r = 0; r < rsBlocks.length; r += 1) {
              if (i < ecdata[r].length) {
                data[index] = ecdata[r][i];
                index += 1;
              }
            }
          }
          return data;
        }, "createBytes");
        var createData = /* @__PURE__ */ __name(function(typeNumber2, errorCorrectionLevel2, dataList) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
          var buffer = qrBitBuffer();
          for (var i = 0; i < dataList.length; i += 1) {
            var data = dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
            data.write(buffer);
          }
          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i += 1) {
            totalDataCount += rsBlocks[i].dataCount;
          }
          if (buffer.getLengthInBits() > totalDataCount * 8) {
            throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
          }
          if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
            buffer.put(0, 4);
          }
          while (buffer.getLengthInBits() % 8 != 0) {
            buffer.putBit(false);
          }
          while (true) {
            if (buffer.getLengthInBits() >= totalDataCount * 8) {
              break;
            }
            buffer.put(PAD0, 8);
            if (buffer.getLengthInBits() >= totalDataCount * 8) {
              break;
            }
            buffer.put(PAD1, 8);
          }
          return createBytes(buffer, rsBlocks);
        }, "createData");
        _this.addData = function(data, mode) {
          mode = mode || "Byte";
          var newData = null;
          switch (mode) {
            case "Numeric":
              newData = qrNumber(data);
              break;
            case "Alphanumeric":
              newData = qrAlphaNum(data);
              break;
            case "Byte":
              newData = qr8BitByte(data);
              break;
            case "Kanji":
              newData = qrKanji(data);
              break;
            default:
              throw "mode:" + mode;
          }
          _dataList.push(newData);
          _dataCache = null;
        };
        _this.isDark = function(row, col) {
          if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
            throw row + "," + col;
          }
          return _modules[row][col];
        };
        _this.getModuleCount = function() {
          return _moduleCount;
        };
        _this.make = function() {
          if (_typeNumber < 1) {
            var typeNumber2 = 1;
            for (; typeNumber2 < 40; typeNumber2++) {
              var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
              var buffer = qrBitBuffer();
              for (var i = 0; i < _dataList.length; i++) {
                var data = _dataList[i];
                buffer.put(data.getMode(), 4);
                buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
                data.write(buffer);
              }
              var totalDataCount = 0;
              for (var i = 0; i < rsBlocks.length; i++) {
                totalDataCount += rsBlocks[i].dataCount;
              }
              if (buffer.getLengthInBits() <= totalDataCount * 8) {
                break;
              }
            }
            _typeNumber = typeNumber2;
          }
          makeImpl(false, getBestMaskPattern());
        };
        _this.createTableTag = function(cellSize, margin) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var qrHtml = "";
          qrHtml += '<table style="';
          qrHtml += " border-width: 0px; border-style: none;";
          qrHtml += " border-collapse: collapse;";
          qrHtml += " padding: 0px; margin: " + margin + "px;";
          qrHtml += '">';
          qrHtml += "<tbody>";
          for (var r = 0; r < _this.getModuleCount(); r += 1) {
            qrHtml += "<tr>";
            for (var c = 0; c < _this.getModuleCount(); c += 1) {
              qrHtml += '<td style="';
              qrHtml += " border-width: 0px; border-style: none;";
              qrHtml += " border-collapse: collapse;";
              qrHtml += " padding: 0px; margin: 0px;";
              qrHtml += " width: " + cellSize + "px;";
              qrHtml += " height: " + cellSize + "px;";
              qrHtml += " background-color: ";
              qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
              qrHtml += ";";
              qrHtml += '"/>';
            }
            qrHtml += "</tr>";
          }
          qrHtml += "</tbody>";
          qrHtml += "</table>";
          return qrHtml;
        };
        _this.createSvgTag = function(cellSize, margin, alt, title) {
          var opts = {};
          if (typeof arguments[0] == "object") {
            opts = arguments[0];
            cellSize = opts.cellSize;
            margin = opts.margin;
            alt = opts.alt;
            title = opts.title;
          }
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          alt = typeof alt === "string" ? { text: alt } : alt || {};
          alt.text = alt.text || null;
          alt.id = alt.text ? alt.id || "qrcode-description" : null;
          title = typeof title === "string" ? { text: title } : title || {};
          title.text = title.text || null;
          title.id = title.text ? title.id || "qrcode-title" : null;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var c, mc, r, mr, qrSvg = "", rect;
          rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
          qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
          qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
          qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
          qrSvg += ' preserveAspectRatio="xMinYMin meet"';
          qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
          qrSvg += ">";
          qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
          qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
          qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
          qrSvg += '<path d="';
          for (r = 0; r < _this.getModuleCount(); r += 1) {
            mr = r * cellSize + margin;
            for (c = 0; c < _this.getModuleCount(); c += 1) {
              if (_this.isDark(r, c)) {
                mc = c * cellSize + margin;
                qrSvg += "M" + mc + "," + mr + rect;
              }
            }
          }
          qrSvg += '" stroke="transparent" fill="black"/>';
          qrSvg += "</svg>";
          return qrSvg;
        };
        _this.createDataURL = function(cellSize, margin) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          return createDataURL(size, size, function(x, y) {
            if (min <= x && x < max && min <= y && y < max) {
              var c = Math.floor((x - min) / cellSize);
              var r = Math.floor((y - min) / cellSize);
              return _this.isDark(r, c) ? 0 : 1;
            } else {
              return 1;
            }
          });
        };
        _this.createImgTag = function(cellSize, margin, alt) {
          cellSize = cellSize || 2;
          margin = typeof margin == "undefined" ? cellSize * 4 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var img = "";
          img += "<img";
          img += ' src="';
          img += _this.createDataURL(cellSize, margin);
          img += '"';
          img += ' width="';
          img += size;
          img += '"';
          img += ' height="';
          img += size;
          img += '"';
          if (alt) {
            img += ' alt="';
            img += escapeXml(alt);
            img += '"';
          }
          img += "/>";
          return img;
        };
        var escapeXml = /* @__PURE__ */ __name(function(s) {
          var escaped = "";
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charAt(i);
            switch (c) {
              case "<":
                escaped += "&lt;";
                break;
              case ">":
                escaped += "&gt;";
                break;
              case "&":
                escaped += "&amp;";
                break;
              case '"':
                escaped += "&quot;";
                break;
              default:
                escaped += c;
                break;
            }
          }
          return escaped;
        }, "escapeXml");
        var _createHalfASCII = /* @__PURE__ */ __name(function(margin) {
          var cellSize = 1;
          margin = typeof margin == "undefined" ? cellSize * 2 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          var y, x, r1, r2, p;
          var blocks = {
            "██": "█",
            "█ ": "▀",
            " █": "▄",
            "  ": " "
          };
          var blocksLastLineNoMargin = {
            "██": "▀",
            "█ ": "▀",
            " █": " ",
            "  ": " "
          };
          var ascii = "";
          for (y = 0; y < size; y += 2) {
            r1 = Math.floor((y - min) / cellSize);
            r2 = Math.floor((y + 1 - min) / cellSize);
            for (x = 0; x < size; x += 1) {
              p = "█";
              if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
                p = " ";
              }
              if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
                p += " ";
              } else {
                p += "█";
              }
              ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
            }
            ascii += "\n";
          }
          if (size % 2 && margin > 0) {
            return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
          }
          return ascii.substring(0, ascii.length - 1);
        }, "_createHalfASCII");
        _this.createASCII = function(cellSize, margin) {
          cellSize = cellSize || 1;
          if (cellSize < 2) {
            return _createHalfASCII(margin);
          }
          cellSize -= 1;
          margin = typeof margin == "undefined" ? cellSize * 2 : margin;
          var size = _this.getModuleCount() * cellSize + margin * 2;
          var min = margin;
          var max = size - margin;
          var y, x, r, p;
          var white = Array(cellSize + 1).join("██");
          var black = Array(cellSize + 1).join("  ");
          var ascii = "";
          var line = "";
          for (y = 0; y < size; y += 1) {
            r = Math.floor((y - min) / cellSize);
            line = "";
            for (x = 0; x < size; x += 1) {
              p = 1;
              if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
                p = 0;
              }
              line += p ? white : black;
            }
            for (r = 0; r < cellSize; r += 1) {
              ascii += line + "\n";
            }
          }
          return ascii.substring(0, ascii.length - 1);
        };
        _this.renderTo2dContext = function(context, cellSize) {
          cellSize = cellSize || 2;
          var length = _this.getModuleCount();
          for (var row = 0; row < length; row++) {
            for (var col = 0; col < length; col++) {
              context.fillStyle = _this.isDark(row, col) ? "black" : "white";
              context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
            }
          }
        };
        return _this;
      }, "qrcode");
      qrcode3.stringToBytesFuncs = {
        "default": function(s) {
          var bytes = [];
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charCodeAt(i);
            bytes.push(c & 255);
          }
          return bytes;
        }
      };
      qrcode3.stringToBytes = qrcode3.stringToBytesFuncs["default"];
      qrcode3.createStringToBytes = function(unicodeData, numChars) {
        var unicodeMap = function() {
          var bin = base64DecodeInputStream(unicodeData);
          var read = /* @__PURE__ */ __name(function() {
            var b = bin.read();
            if (b == -1)
              throw "eof";
            return b;
          }, "read");
          var count = 0;
          var unicodeMap2 = {};
          while (true) {
            var b0 = bin.read();
            if (b0 == -1)
              break;
            var b1 = read();
            var b2 = read();
            var b3 = read();
            var k = String.fromCharCode(b0 << 8 | b1);
            var v = b2 << 8 | b3;
            unicodeMap2[k] = v;
            count += 1;
          }
          if (count != numChars) {
            throw count + " != " + numChars;
          }
          return unicodeMap2;
        }();
        var unknownChar = "?".charCodeAt(0);
        return function(s) {
          var bytes = [];
          for (var i = 0; i < s.length; i += 1) {
            var c = s.charCodeAt(i);
            if (c < 128) {
              bytes.push(c);
            } else {
              var b = unicodeMap[s.charAt(i)];
              if (typeof b == "number") {
                if ((b & 255) == b) {
                  bytes.push(b);
                } else {
                  bytes.push(b >>> 8);
                  bytes.push(b & 255);
                }
              } else {
                bytes.push(unknownChar);
              }
            }
          }
          return bytes;
        };
      };
      var QRMode = {
        MODE_NUMBER: 1 << 0,
        MODE_ALPHA_NUM: 1 << 1,
        MODE_8BIT_BYTE: 1 << 2,
        MODE_KANJI: 1 << 3
      };
      var QRErrorCorrectionLevel = {
        L: 1,
        M: 0,
        Q: 3,
        H: 2
      };
      var QRMaskPattern = {
        PATTERN000: 0,
        PATTERN001: 1,
        PATTERN010: 2,
        PATTERN011: 3,
        PATTERN100: 4,
        PATTERN101: 5,
        PATTERN110: 6,
        PATTERN111: 7
      };
      var QRUtil = function() {
        var PATTERN_POSITION_TABLE = [
          [],
          [6, 18],
          [6, 22],
          [6, 26],
          [6, 30],
          [6, 34],
          [6, 22, 38],
          [6, 24, 42],
          [6, 26, 46],
          [6, 28, 50],
          [6, 30, 54],
          [6, 32, 58],
          [6, 34, 62],
          [6, 26, 46, 66],
          [6, 26, 48, 70],
          [6, 26, 50, 74],
          [6, 30, 54, 78],
          [6, 30, 56, 82],
          [6, 30, 58, 86],
          [6, 34, 62, 90],
          [6, 28, 50, 72, 94],
          [6, 26, 50, 74, 98],
          [6, 30, 54, 78, 102],
          [6, 28, 54, 80, 106],
          [6, 32, 58, 84, 110],
          [6, 30, 58, 86, 114],
          [6, 34, 62, 90, 118],
          [6, 26, 50, 74, 98, 122],
          [6, 30, 54, 78, 102, 126],
          [6, 26, 52, 78, 104, 130],
          [6, 30, 56, 82, 108, 134],
          [6, 34, 60, 86, 112, 138],
          [6, 30, 58, 86, 114, 142],
          [6, 34, 62, 90, 118, 146],
          [6, 30, 54, 78, 102, 126, 150],
          [6, 24, 50, 76, 102, 128, 154],
          [6, 28, 54, 80, 106, 132, 158],
          [6, 32, 58, 84, 110, 136, 162],
          [6, 26, 54, 82, 110, 138, 166],
          [6, 30, 58, 86, 114, 142, 170]
        ];
        var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
        var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
        var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
        var _this = {};
        var getBCHDigit = /* @__PURE__ */ __name(function(data) {
          var digit = 0;
          while (data != 0) {
            digit += 1;
            data >>>= 1;
          }
          return digit;
        }, "getBCHDigit");
        _this.getBCHTypeInfo = function(data) {
          var d = data << 10;
          while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
            d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
          }
          return (data << 10 | d) ^ G15_MASK;
        };
        _this.getBCHTypeNumber = function(data) {
          var d = data << 12;
          while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
            d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
          }
          return data << 12 | d;
        };
        _this.getPatternPosition = function(typeNumber) {
          return PATTERN_POSITION_TABLE[typeNumber - 1];
        };
        _this.getMaskFunction = function(maskPattern) {
          switch (maskPattern) {
            case QRMaskPattern.PATTERN000:
              return function(i, j) {
                return (i + j) % 2 == 0;
              };
            case QRMaskPattern.PATTERN001:
              return function(i, j) {
                return i % 2 == 0;
              };
            case QRMaskPattern.PATTERN010:
              return function(i, j) {
                return j % 3 == 0;
              };
            case QRMaskPattern.PATTERN011:
              return function(i, j) {
                return (i + j) % 3 == 0;
              };
            case QRMaskPattern.PATTERN100:
              return function(i, j) {
                return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
              };
            case QRMaskPattern.PATTERN101:
              return function(i, j) {
                return i * j % 2 + i * j % 3 == 0;
              };
            case QRMaskPattern.PATTERN110:
              return function(i, j) {
                return (i * j % 2 + i * j % 3) % 2 == 0;
              };
            case QRMaskPattern.PATTERN111:
              return function(i, j) {
                return (i * j % 3 + (i + j) % 2) % 2 == 0;
              };
            default:
              throw "bad maskPattern:" + maskPattern;
          }
        };
        _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
          var a = qrPolynomial([1], 0);
          for (var i = 0; i < errorCorrectLength; i += 1) {
            a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
          }
          return a;
        };
        _this.getLengthInBits = function(mode, type) {
          if (1 <= type && type < 10) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 10;
              case QRMode.MODE_ALPHA_NUM:
                return 9;
              case QRMode.MODE_8BIT_BYTE:
                return 8;
              case QRMode.MODE_KANJI:
                return 8;
              default:
                throw "mode:" + mode;
            }
          } else if (type < 27) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 12;
              case QRMode.MODE_ALPHA_NUM:
                return 11;
              case QRMode.MODE_8BIT_BYTE:
                return 16;
              case QRMode.MODE_KANJI:
                return 10;
              default:
                throw "mode:" + mode;
            }
          } else if (type < 41) {
            switch (mode) {
              case QRMode.MODE_NUMBER:
                return 14;
              case QRMode.MODE_ALPHA_NUM:
                return 13;
              case QRMode.MODE_8BIT_BYTE:
                return 16;
              case QRMode.MODE_KANJI:
                return 12;
              default:
                throw "mode:" + mode;
            }
          } else {
            throw "type:" + type;
          }
        };
        _this.getLostPoint = function(qrcode4) {
          var moduleCount = qrcode4.getModuleCount();
          var lostPoint = 0;
          for (var row = 0; row < moduleCount; row += 1) {
            for (var col = 0; col < moduleCount; col += 1) {
              var sameCount = 0;
              var dark = qrcode4.isDark(row, col);
              for (var r = -1; r <= 1; r += 1) {
                if (row + r < 0 || moduleCount <= row + r) {
                  continue;
                }
                for (var c = -1; c <= 1; c += 1) {
                  if (col + c < 0 || moduleCount <= col + c) {
                    continue;
                  }
                  if (r == 0 && c == 0) {
                    continue;
                  }
                  if (dark == qrcode4.isDark(row + r, col + c)) {
                    sameCount += 1;
                  }
                }
              }
              if (sameCount > 5) {
                lostPoint += 3 + sameCount - 5;
              }
            }
          }
          ;
          for (var row = 0; row < moduleCount - 1; row += 1) {
            for (var col = 0; col < moduleCount - 1; col += 1) {
              var count = 0;
              if (qrcode4.isDark(row, col))
                count += 1;
              if (qrcode4.isDark(row + 1, col))
                count += 1;
              if (qrcode4.isDark(row, col + 1))
                count += 1;
              if (qrcode4.isDark(row + 1, col + 1))
                count += 1;
              if (count == 0 || count == 4) {
                lostPoint += 3;
              }
            }
          }
          for (var row = 0; row < moduleCount; row += 1) {
            for (var col = 0; col < moduleCount - 6; col += 1) {
              if (qrcode4.isDark(row, col) && !qrcode4.isDark(row, col + 1) && qrcode4.isDark(row, col + 2) && qrcode4.isDark(row, col + 3) && qrcode4.isDark(row, col + 4) && !qrcode4.isDark(row, col + 5) && qrcode4.isDark(row, col + 6)) {
                lostPoint += 40;
              }
            }
          }
          for (var col = 0; col < moduleCount; col += 1) {
            for (var row = 0; row < moduleCount - 6; row += 1) {
              if (qrcode4.isDark(row, col) && !qrcode4.isDark(row + 1, col) && qrcode4.isDark(row + 2, col) && qrcode4.isDark(row + 3, col) && qrcode4.isDark(row + 4, col) && !qrcode4.isDark(row + 5, col) && qrcode4.isDark(row + 6, col)) {
                lostPoint += 40;
              }
            }
          }
          var darkCount = 0;
          for (var col = 0; col < moduleCount; col += 1) {
            for (var row = 0; row < moduleCount; row += 1) {
              if (qrcode4.isDark(row, col)) {
                darkCount += 1;
              }
            }
          }
          var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
          lostPoint += ratio * 10;
          return lostPoint;
        };
        return _this;
      }();
      var QRMath = function() {
        var EXP_TABLE = new Array(256);
        var LOG_TABLE = new Array(256);
        for (var i = 0; i < 8; i += 1) {
          EXP_TABLE[i] = 1 << i;
        }
        for (var i = 8; i < 256; i += 1) {
          EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
        }
        for (var i = 0; i < 255; i += 1) {
          LOG_TABLE[EXP_TABLE[i]] = i;
        }
        var _this = {};
        _this.glog = function(n) {
          if (n < 1) {
            throw "glog(" + n + ")";
          }
          return LOG_TABLE[n];
        };
        _this.gexp = function(n) {
          while (n < 0) {
            n += 255;
          }
          while (n >= 256) {
            n -= 255;
          }
          return EXP_TABLE[n];
        };
        return _this;
      }();
      function qrPolynomial(num, shift) {
        if (typeof num.length == "undefined") {
          throw num.length + "/" + shift;
        }
        var _num = function() {
          var offset = 0;
          while (offset < num.length && num[offset] == 0) {
            offset += 1;
          }
          var _num2 = new Array(num.length - offset + shift);
          for (var i = 0; i < num.length - offset; i += 1) {
            _num2[i] = num[i + offset];
          }
          return _num2;
        }();
        var _this = {};
        _this.getAt = function(index) {
          return _num[index];
        };
        _this.getLength = function() {
          return _num.length;
        };
        _this.multiply = function(e) {
          var num2 = new Array(_this.getLength() + e.getLength() - 1);
          for (var i = 0; i < _this.getLength(); i += 1) {
            for (var j = 0; j < e.getLength(); j += 1) {
              num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
            }
          }
          return qrPolynomial(num2, 0);
        };
        _this.mod = function(e) {
          if (_this.getLength() - e.getLength() < 0) {
            return _this;
          }
          var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
          var num2 = new Array(_this.getLength());
          for (var i = 0; i < _this.getLength(); i += 1) {
            num2[i] = _this.getAt(i);
          }
          for (var i = 0; i < e.getLength(); i += 1) {
            num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
          }
          return qrPolynomial(num2, 0).mod(e);
        };
        return _this;
      }
      __name(qrPolynomial, "qrPolynomial");
      ;
      var QRRSBlock = function() {
        var RS_BLOCK_TABLE = [
          // L
          // M
          // Q
          // H
          // 1
          [1, 26, 19],
          [1, 26, 16],
          [1, 26, 13],
          [1, 26, 9],
          // 2
          [1, 44, 34],
          [1, 44, 28],
          [1, 44, 22],
          [1, 44, 16],
          // 3
          [1, 70, 55],
          [1, 70, 44],
          [2, 35, 17],
          [2, 35, 13],
          // 4
          [1, 100, 80],
          [2, 50, 32],
          [2, 50, 24],
          [4, 25, 9],
          // 5
          [1, 134, 108],
          [2, 67, 43],
          [2, 33, 15, 2, 34, 16],
          [2, 33, 11, 2, 34, 12],
          // 6
          [2, 86, 68],
          [4, 43, 27],
          [4, 43, 19],
          [4, 43, 15],
          // 7
          [2, 98, 78],
          [4, 49, 31],
          [2, 32, 14, 4, 33, 15],
          [4, 39, 13, 1, 40, 14],
          // 8
          [2, 121, 97],
          [2, 60, 38, 2, 61, 39],
          [4, 40, 18, 2, 41, 19],
          [4, 40, 14, 2, 41, 15],
          // 9
          [2, 146, 116],
          [3, 58, 36, 2, 59, 37],
          [4, 36, 16, 4, 37, 17],
          [4, 36, 12, 4, 37, 13],
          // 10
          [2, 86, 68, 2, 87, 69],
          [4, 69, 43, 1, 70, 44],
          [6, 43, 19, 2, 44, 20],
          [6, 43, 15, 2, 44, 16],
          // 11
          [4, 101, 81],
          [1, 80, 50, 4, 81, 51],
          [4, 50, 22, 4, 51, 23],
          [3, 36, 12, 8, 37, 13],
          // 12
          [2, 116, 92, 2, 117, 93],
          [6, 58, 36, 2, 59, 37],
          [4, 46, 20, 6, 47, 21],
          [7, 42, 14, 4, 43, 15],
          // 13
          [4, 133, 107],
          [8, 59, 37, 1, 60, 38],
          [8, 44, 20, 4, 45, 21],
          [12, 33, 11, 4, 34, 12],
          // 14
          [3, 145, 115, 1, 146, 116],
          [4, 64, 40, 5, 65, 41],
          [11, 36, 16, 5, 37, 17],
          [11, 36, 12, 5, 37, 13],
          // 15
          [5, 109, 87, 1, 110, 88],
          [5, 65, 41, 5, 66, 42],
          [5, 54, 24, 7, 55, 25],
          [11, 36, 12, 7, 37, 13],
          // 16
          [5, 122, 98, 1, 123, 99],
          [7, 73, 45, 3, 74, 46],
          [15, 43, 19, 2, 44, 20],
          [3, 45, 15, 13, 46, 16],
          // 17
          [1, 135, 107, 5, 136, 108],
          [10, 74, 46, 1, 75, 47],
          [1, 50, 22, 15, 51, 23],
          [2, 42, 14, 17, 43, 15],
          // 18
          [5, 150, 120, 1, 151, 121],
          [9, 69, 43, 4, 70, 44],
          [17, 50, 22, 1, 51, 23],
          [2, 42, 14, 19, 43, 15],
          // 19
          [3, 141, 113, 4, 142, 114],
          [3, 70, 44, 11, 71, 45],
          [17, 47, 21, 4, 48, 22],
          [9, 39, 13, 16, 40, 14],
          // 20
          [3, 135, 107, 5, 136, 108],
          [3, 67, 41, 13, 68, 42],
          [15, 54, 24, 5, 55, 25],
          [15, 43, 15, 10, 44, 16],
          // 21
          [4, 144, 116, 4, 145, 117],
          [17, 68, 42],
          [17, 50, 22, 6, 51, 23],
          [19, 46, 16, 6, 47, 17],
          // 22
          [2, 139, 111, 7, 140, 112],
          [17, 74, 46],
          [7, 54, 24, 16, 55, 25],
          [34, 37, 13],
          // 23
          [4, 151, 121, 5, 152, 122],
          [4, 75, 47, 14, 76, 48],
          [11, 54, 24, 14, 55, 25],
          [16, 45, 15, 14, 46, 16],
          // 24
          [6, 147, 117, 4, 148, 118],
          [6, 73, 45, 14, 74, 46],
          [11, 54, 24, 16, 55, 25],
          [30, 46, 16, 2, 47, 17],
          // 25
          [8, 132, 106, 4, 133, 107],
          [8, 75, 47, 13, 76, 48],
          [7, 54, 24, 22, 55, 25],
          [22, 45, 15, 13, 46, 16],
          // 26
          [10, 142, 114, 2, 143, 115],
          [19, 74, 46, 4, 75, 47],
          [28, 50, 22, 6, 51, 23],
          [33, 46, 16, 4, 47, 17],
          // 27
          [8, 152, 122, 4, 153, 123],
          [22, 73, 45, 3, 74, 46],
          [8, 53, 23, 26, 54, 24],
          [12, 45, 15, 28, 46, 16],
          // 28
          [3, 147, 117, 10, 148, 118],
          [3, 73, 45, 23, 74, 46],
          [4, 54, 24, 31, 55, 25],
          [11, 45, 15, 31, 46, 16],
          // 29
          [7, 146, 116, 7, 147, 117],
          [21, 73, 45, 7, 74, 46],
          [1, 53, 23, 37, 54, 24],
          [19, 45, 15, 26, 46, 16],
          // 30
          [5, 145, 115, 10, 146, 116],
          [19, 75, 47, 10, 76, 48],
          [15, 54, 24, 25, 55, 25],
          [23, 45, 15, 25, 46, 16],
          // 31
          [13, 145, 115, 3, 146, 116],
          [2, 74, 46, 29, 75, 47],
          [42, 54, 24, 1, 55, 25],
          [23, 45, 15, 28, 46, 16],
          // 32
          [17, 145, 115],
          [10, 74, 46, 23, 75, 47],
          [10, 54, 24, 35, 55, 25],
          [19, 45, 15, 35, 46, 16],
          // 33
          [17, 145, 115, 1, 146, 116],
          [14, 74, 46, 21, 75, 47],
          [29, 54, 24, 19, 55, 25],
          [11, 45, 15, 46, 46, 16],
          // 34
          [13, 145, 115, 6, 146, 116],
          [14, 74, 46, 23, 75, 47],
          [44, 54, 24, 7, 55, 25],
          [59, 46, 16, 1, 47, 17],
          // 35
          [12, 151, 121, 7, 152, 122],
          [12, 75, 47, 26, 76, 48],
          [39, 54, 24, 14, 55, 25],
          [22, 45, 15, 41, 46, 16],
          // 36
          [6, 151, 121, 14, 152, 122],
          [6, 75, 47, 34, 76, 48],
          [46, 54, 24, 10, 55, 25],
          [2, 45, 15, 64, 46, 16],
          // 37
          [17, 152, 122, 4, 153, 123],
          [29, 74, 46, 14, 75, 47],
          [49, 54, 24, 10, 55, 25],
          [24, 45, 15, 46, 46, 16],
          // 38
          [4, 152, 122, 18, 153, 123],
          [13, 74, 46, 32, 75, 47],
          [48, 54, 24, 14, 55, 25],
          [42, 45, 15, 32, 46, 16],
          // 39
          [20, 147, 117, 4, 148, 118],
          [40, 75, 47, 7, 76, 48],
          [43, 54, 24, 22, 55, 25],
          [10, 45, 15, 67, 46, 16],
          // 40
          [19, 148, 118, 6, 149, 119],
          [18, 75, 47, 31, 76, 48],
          [34, 54, 24, 34, 55, 25],
          [20, 45, 15, 61, 46, 16]
        ];
        var qrRSBlock = /* @__PURE__ */ __name(function(totalCount, dataCount) {
          var _this2 = {};
          _this2.totalCount = totalCount;
          _this2.dataCount = dataCount;
          return _this2;
        }, "qrRSBlock");
        var _this = {};
        var getRsBlockTable = /* @__PURE__ */ __name(function(typeNumber, errorCorrectionLevel) {
          switch (errorCorrectionLevel) {
            case QRErrorCorrectionLevel.L:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
            case QRErrorCorrectionLevel.M:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
            case QRErrorCorrectionLevel.Q:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
            case QRErrorCorrectionLevel.H:
              return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
            default:
              return void 0;
          }
        }, "getRsBlockTable");
        _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
          var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
          if (typeof rsBlock == "undefined") {
            throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
          }
          var length = rsBlock.length / 3;
          var list = [];
          for (var i = 0; i < length; i += 1) {
            var count = rsBlock[i * 3 + 0];
            var totalCount = rsBlock[i * 3 + 1];
            var dataCount = rsBlock[i * 3 + 2];
            for (var j = 0; j < count; j += 1) {
              list.push(qrRSBlock(totalCount, dataCount));
            }
          }
          return list;
        };
        return _this;
      }();
      var qrBitBuffer = /* @__PURE__ */ __name(function() {
        var _buffer = [];
        var _length = 0;
        var _this = {};
        _this.getBuffer = function() {
          return _buffer;
        };
        _this.getAt = function(index) {
          var bufIndex = Math.floor(index / 8);
          return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
        };
        _this.put = function(num, length) {
          for (var i = 0; i < length; i += 1) {
            _this.putBit((num >>> length - i - 1 & 1) == 1);
          }
        };
        _this.getLengthInBits = function() {
          return _length;
        };
        _this.putBit = function(bit) {
          var bufIndex = Math.floor(_length / 8);
          if (_buffer.length <= bufIndex) {
            _buffer.push(0);
          }
          if (bit) {
            _buffer[bufIndex] |= 128 >>> _length % 8;
          }
          _length += 1;
        };
        return _this;
      }, "qrBitBuffer");
      var qrNumber = /* @__PURE__ */ __name(function(data) {
        var _mode = QRMode.MODE_NUMBER;
        var _data = data;
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _data.length;
        };
        _this.write = function(buffer) {
          var data2 = _data;
          var i = 0;
          while (i + 2 < data2.length) {
            buffer.put(strToNum(data2.substring(i, i + 3)), 10);
            i += 3;
          }
          if (i < data2.length) {
            if (data2.length - i == 1) {
              buffer.put(strToNum(data2.substring(i, i + 1)), 4);
            } else if (data2.length - i == 2) {
              buffer.put(strToNum(data2.substring(i, i + 2)), 7);
            }
          }
        };
        var strToNum = /* @__PURE__ */ __name(function(s) {
          var num = 0;
          for (var i = 0; i < s.length; i += 1) {
            num = num * 10 + chatToNum(s.charAt(i));
          }
          return num;
        }, "strToNum");
        var chatToNum = /* @__PURE__ */ __name(function(c) {
          if ("0" <= c && c <= "9") {
            return c.charCodeAt(0) - "0".charCodeAt(0);
          }
          throw "illegal char :" + c;
        }, "chatToNum");
        return _this;
      }, "qrNumber");
      var qrAlphaNum = /* @__PURE__ */ __name(function(data) {
        var _mode = QRMode.MODE_ALPHA_NUM;
        var _data = data;
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _data.length;
        };
        _this.write = function(buffer) {
          var s = _data;
          var i = 0;
          while (i + 1 < s.length) {
            buffer.put(
              getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
              11
            );
            i += 2;
          }
          if (i < s.length) {
            buffer.put(getCode(s.charAt(i)), 6);
          }
        };
        var getCode = /* @__PURE__ */ __name(function(c) {
          if ("0" <= c && c <= "9") {
            return c.charCodeAt(0) - "0".charCodeAt(0);
          } else if ("A" <= c && c <= "Z") {
            return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
          } else {
            switch (c) {
              case " ":
                return 36;
              case "$":
                return 37;
              case "%":
                return 38;
              case "*":
                return 39;
              case "+":
                return 40;
              case "-":
                return 41;
              case ".":
                return 42;
              case "/":
                return 43;
              case ":":
                return 44;
              default:
                throw "illegal char :" + c;
            }
          }
        }, "getCode");
        return _this;
      }, "qrAlphaNum");
      var qr8BitByte = /* @__PURE__ */ __name(function(data) {
        var _mode = QRMode.MODE_8BIT_BYTE;
        var _data = data;
        var _bytes = qrcode3.stringToBytes(data);
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return _bytes.length;
        };
        _this.write = function(buffer) {
          for (var i = 0; i < _bytes.length; i += 1) {
            buffer.put(_bytes[i], 8);
          }
        };
        return _this;
      }, "qr8BitByte");
      var qrKanji = /* @__PURE__ */ __name(function(data) {
        var _mode = QRMode.MODE_KANJI;
        var _data = data;
        var stringToBytes = qrcode3.stringToBytesFuncs["SJIS"];
        if (!stringToBytes) {
          throw "sjis not supported.";
        }
        !function(c, code) {
          var test = stringToBytes(c);
          if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
            throw "sjis not supported.";
          }
        }("友", 38726);
        var _bytes = stringToBytes(data);
        var _this = {};
        _this.getMode = function() {
          return _mode;
        };
        _this.getLength = function(buffer) {
          return ~~(_bytes.length / 2);
        };
        _this.write = function(buffer) {
          var data2 = _bytes;
          var i = 0;
          while (i + 1 < data2.length) {
            var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
            if (33088 <= c && c <= 40956) {
              c -= 33088;
            } else if (57408 <= c && c <= 60351) {
              c -= 49472;
            } else {
              throw "illegal char at " + (i + 1) + "/" + c;
            }
            c = (c >>> 8 & 255) * 192 + (c & 255);
            buffer.put(c, 13);
            i += 2;
          }
          if (i < data2.length) {
            throw "illegal char at " + (i + 1);
          }
        };
        return _this;
      }, "qrKanji");
      var byteArrayOutputStream = /* @__PURE__ */ __name(function() {
        var _bytes = [];
        var _this = {};
        _this.writeByte = function(b) {
          _bytes.push(b & 255);
        };
        _this.writeShort = function(i) {
          _this.writeByte(i);
          _this.writeByte(i >>> 8);
        };
        _this.writeBytes = function(b, off, len) {
          off = off || 0;
          len = len || b.length;
          for (var i = 0; i < len; i += 1) {
            _this.writeByte(b[i + off]);
          }
        };
        _this.writeString = function(s) {
          for (var i = 0; i < s.length; i += 1) {
            _this.writeByte(s.charCodeAt(i));
          }
        };
        _this.toByteArray = function() {
          return _bytes;
        };
        _this.toString = function() {
          var s = "";
          s += "[";
          for (var i = 0; i < _bytes.length; i += 1) {
            if (i > 0) {
              s += ",";
            }
            s += _bytes[i];
          }
          s += "]";
          return s;
        };
        return _this;
      }, "byteArrayOutputStream");
      var base64EncodeOutputStream = /* @__PURE__ */ __name(function() {
        var _buffer = 0;
        var _buflen = 0;
        var _length = 0;
        var _base64 = "";
        var _this = {};
        var writeEncoded = /* @__PURE__ */ __name(function(b) {
          _base64 += String.fromCharCode(encode(b & 63));
        }, "writeEncoded");
        var encode = /* @__PURE__ */ __name(function(n) {
          if (n < 0) {
          } else if (n < 26) {
            return 65 + n;
          } else if (n < 52) {
            return 97 + (n - 26);
          } else if (n < 62) {
            return 48 + (n - 52);
          } else if (n == 62) {
            return 43;
          } else if (n == 63) {
            return 47;
          }
          throw "n:" + n;
        }, "encode");
        _this.writeByte = function(n) {
          _buffer = _buffer << 8 | n & 255;
          _buflen += 8;
          _length += 1;
          while (_buflen >= 6) {
            writeEncoded(_buffer >>> _buflen - 6);
            _buflen -= 6;
          }
        };
        _this.flush = function() {
          if (_buflen > 0) {
            writeEncoded(_buffer << 6 - _buflen);
            _buffer = 0;
            _buflen = 0;
          }
          if (_length % 3 != 0) {
            var padlen = 3 - _length % 3;
            for (var i = 0; i < padlen; i += 1) {
              _base64 += "=";
            }
          }
        };
        _this.toString = function() {
          return _base64;
        };
        return _this;
      }, "base64EncodeOutputStream");
      var base64DecodeInputStream = /* @__PURE__ */ __name(function(str) {
        var _str = str;
        var _pos = 0;
        var _buffer = 0;
        var _buflen = 0;
        var _this = {};
        _this.read = function() {
          while (_buflen < 8) {
            if (_pos >= _str.length) {
              if (_buflen == 0) {
                return -1;
              }
              throw "unexpected end of file./" + _buflen;
            }
            var c = _str.charAt(_pos);
            _pos += 1;
            if (c == "=") {
              _buflen = 0;
              return -1;
            } else if (c.match(/^\s$/)) {
              continue;
            }
            _buffer = _buffer << 6 | decode(c.charCodeAt(0));
            _buflen += 6;
          }
          var n = _buffer >>> _buflen - 8 & 255;
          _buflen -= 8;
          return n;
        };
        var decode = /* @__PURE__ */ __name(function(c) {
          if (65 <= c && c <= 90) {
            return c - 65;
          } else if (97 <= c && c <= 122) {
            return c - 97 + 26;
          } else if (48 <= c && c <= 57) {
            return c - 48 + 52;
          } else if (c == 43) {
            return 62;
          } else if (c == 47) {
            return 63;
          } else {
            throw "c:" + c;
          }
        }, "decode");
        return _this;
      }, "base64DecodeInputStream");
      var gifImage = /* @__PURE__ */ __name(function(width, height) {
        var _width = width;
        var _height = height;
        var _data = new Array(width * height);
        var _this = {};
        _this.setPixel = function(x, y, pixel) {
          _data[y * _width + x] = pixel;
        };
        _this.write = function(out) {
          out.writeString("GIF87a");
          out.writeShort(_width);
          out.writeShort(_height);
          out.writeByte(128);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(0);
          out.writeByte(255);
          out.writeByte(255);
          out.writeByte(255);
          out.writeString(",");
          out.writeShort(0);
          out.writeShort(0);
          out.writeShort(_width);
          out.writeShort(_height);
          out.writeByte(0);
          var lzwMinCodeSize = 2;
          var raster = getLZWRaster(lzwMinCodeSize);
          out.writeByte(lzwMinCodeSize);
          var offset = 0;
          while (raster.length - offset > 255) {
            out.writeByte(255);
            out.writeBytes(raster, offset, 255);
            offset += 255;
          }
          out.writeByte(raster.length - offset);
          out.writeBytes(raster, offset, raster.length - offset);
          out.writeByte(0);
          out.writeString(";");
        };
        var bitOutputStream = /* @__PURE__ */ __name(function(out) {
          var _out = out;
          var _bitLength = 0;
          var _bitBuffer = 0;
          var _this2 = {};
          _this2.write = function(data, length) {
            if (data >>> length != 0) {
              throw "length over";
            }
            while (_bitLength + length >= 8) {
              _out.writeByte(255 & (data << _bitLength | _bitBuffer));
              length -= 8 - _bitLength;
              data >>>= 8 - _bitLength;
              _bitBuffer = 0;
              _bitLength = 0;
            }
            _bitBuffer = data << _bitLength | _bitBuffer;
            _bitLength = _bitLength + length;
          };
          _this2.flush = function() {
            if (_bitLength > 0) {
              _out.writeByte(_bitBuffer);
            }
          };
          return _this2;
        }, "bitOutputStream");
        var getLZWRaster = /* @__PURE__ */ __name(function(lzwMinCodeSize) {
          var clearCode = 1 << lzwMinCodeSize;
          var endCode = (1 << lzwMinCodeSize) + 1;
          var bitLength = lzwMinCodeSize + 1;
          var table = lzwTable();
          for (var i = 0; i < clearCode; i += 1) {
            table.add(String.fromCharCode(i));
          }
          table.add(String.fromCharCode(clearCode));
          table.add(String.fromCharCode(endCode));
          var byteOut = byteArrayOutputStream();
          var bitOut = bitOutputStream(byteOut);
          bitOut.write(clearCode, bitLength);
          var dataIndex = 0;
          var s = String.fromCharCode(_data[dataIndex]);
          dataIndex += 1;
          while (dataIndex < _data.length) {
            var c = String.fromCharCode(_data[dataIndex]);
            dataIndex += 1;
            if (table.contains(s + c)) {
              s = s + c;
            } else {
              bitOut.write(table.indexOf(s), bitLength);
              if (table.size() < 4095) {
                if (table.size() == 1 << bitLength) {
                  bitLength += 1;
                }
                table.add(s + c);
              }
              s = c;
            }
          }
          bitOut.write(table.indexOf(s), bitLength);
          bitOut.write(endCode, bitLength);
          bitOut.flush();
          return byteOut.toByteArray();
        }, "getLZWRaster");
        var lzwTable = /* @__PURE__ */ __name(function() {
          var _map = {};
          var _size = 0;
          var _this2 = {};
          _this2.add = function(key) {
            if (_this2.contains(key)) {
              throw "dup key:" + key;
            }
            _map[key] = _size;
            _size += 1;
          };
          _this2.size = function() {
            return _size;
          };
          _this2.indexOf = function(key) {
            return _map[key];
          };
          _this2.contains = function(key) {
            return typeof _map[key] != "undefined";
          };
          return _this2;
        }, "lzwTable");
        return _this;
      }, "gifImage");
      var createDataURL = /* @__PURE__ */ __name(function(width, height, getPixel) {
        var gif = gifImage(width, height);
        for (var y = 0; y < height; y += 1) {
          for (var x = 0; x < width; x += 1) {
            gif.setPixel(x, y, getPixel(x, y));
          }
        }
        var b = byteArrayOutputStream();
        gif.write(b);
        var base64 = base64EncodeOutputStream();
        var bytes = b.toByteArray();
        for (var i = 0; i < bytes.length; i += 1) {
          base64.writeByte(bytes[i]);
        }
        base64.flush();
        return "data:image/gif;base64," + base64;
      }, "createDataURL");
      return qrcode3;
    }();
    !function() {
      qrcode2.stringToBytesFuncs["UTF-8"] = function(s) {
        function toUTF8Array(str) {
          var utf8 = [];
          for (var i = 0; i < str.length; i++) {
            var charcode = str.charCodeAt(i);
            if (charcode < 128)
              utf8.push(charcode);
            else if (charcode < 2048) {
              utf8.push(
                192 | charcode >> 6,
                128 | charcode & 63
              );
            } else if (charcode < 55296 || charcode >= 57344) {
              utf8.push(
                224 | charcode >> 12,
                128 | charcode >> 6 & 63,
                128 | charcode & 63
              );
            } else {
              i++;
              charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
              utf8.push(
                240 | charcode >> 18,
                128 | charcode >> 12 & 63,
                128 | charcode >> 6 & 63,
                128 | charcode & 63
              );
            }
          }
          return utf8;
        }
        __name(toUTF8Array, "toUTF8Array");
        return toUTF8Array(s);
      };
    }();
    (function(factory) {
      if (typeof define === "function" && define.amd) {
        define([], factory);
      } else if (typeof exports === "object") {
        module.exports = factory();
      }
    })(function() {
      return qrcode2;
    });
  }
});

// src/index.js
var import_qrcode_generator = __toESM(require_qrcode());

// src/config.js
var STORE_NAME = "MG SCRUB";
var STORE_NAME_AR = "الزي التمريضي";
var SUBTITLE = "كلية التمريض \xB7 الجامعة المصرية الصينية";
var TAGLINE = "زي تمريضي معتمد لطلبة كلية التمريض";
var WORKER_URL = "https://ecu-scrubs-api.ecu-lms.workers.dev";
var SITE_URL = "https://mgscrub-ecu.pages.dev/";
var CONTACT_PHONE = "01212654956";
var CONTACT_DISPLAY = "0121 265 4956";
var PAY_NUMBER = "01212654956";
var PAY_NUMBER_DISPLAY = "0121 265 4956";
var PRICES = { scrub: 1e3, coat: 1300 };
var SIZES = ["S", "M", "L", "XL", "2XL", "3XL"];
var YEARS = {
  "1": "الفرقة الأولى",
  "2": "الفرقة الثانية"
};
var ALLOWED_ORIGINS = [
  "https://mgscrub-ecu.pages.dev"
];
var MAX_IMAGE_CHARS = 15e4;

// src/util.js
var te = new TextEncoder();
var hex = /* @__PURE__ */ __name((buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""), "hex");
var fromHex = /* @__PURE__ */ __name((s) => new Uint8Array((s.match(/.{2}/g) || []).map((h) => parseInt(h, 16))), "fromHex");
var nowIso = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "nowIso");
var S = /* @__PURE__ */ __name((v) => typeof v === "string" ? v.trim() : "", "S");
var CODE_RE = /^(129250|129260)\d{3}$/;
var CODE_MSG = "الكود الجامعي غير صحيح";
function normName(v) {
  return String(v == null ? "" : v).toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function nameMatches(want, stored) {
  const have = normName(stored);
  if (!want || !have) return false;
  if (have === want) return true;
  /* the whole name must match: every word of the stored name has to appear in what the
     student typed (extra words are fine), so one shared first name is not enough */
  const typed = want.split(" ");
  return have.split(" ").every((t) => typed.includes(t));
}
var normRef = /* @__PURE__ */ __name((v) => S(v).toUpperCase().replace(/[\s-]/g, ""), "normRef");
function sniffImage(dataUrl) {
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) return false;
  let bytes;
  try {
    bytes = atob(m[2].slice(0, 24));
  } catch {
    return false;
  }
  const b = [...bytes].map((c) => c.charCodeAt(0));
  if (b.length < 12) return false;
  const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255;
  const png = b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71 && b[4] === 13 && b[5] === 10 && b[6] === 26 && b[7] === 10;
  const webp = b[0] === 82 && b[1] === 73 && b[2] === 70 && b[3] === 70 && b[8] === 87 && b[9] === 69 && b[10] === 66 && b[11] === 80;
  const kind = jpeg ? "jpeg" : png ? "png" : webp ? "webp" : "";
  if (!kind) return false;
  return (m[1] === "jpg" ? "jpeg" : m[1]) === kind;
}
__name(sniffImage, "sniffImage");
function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Device,X-Device-Id",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}
__name(corsHeaders, "corsHeaders");
/* the delivery code never leaves the server for an admin surface: only the
   student's own handover call returns it, and delivery is checked server-side */
function stripCode(o) {
  if (!o || typeof o !== "object") return o;
  const copy = { ...o };
  delete copy.delivery_code;
  return copy;
}
function json(obj, status, origin, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(origin),
      ...extra || {}
    }
  });
}
__name(json, "json");
function html(body, status, extra) {
  return new Response(body, {
    status: status || 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; font-src https://mgscrub-ecu.pages.dev; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      ...extra || {}
    }
  });
}
__name(html, "html");
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", te.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, te.encode(msg)));
}
__name(hmac, "hmac");
var PBKDF2_ITER = 210000;
async function pbkdf2(password, saltHex, iter) {
  const rounds = Number(iter) || PBKDF2_ITER;
  const key = await crypto.subtle.importKey("raw", te.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex), iterations: rounds, hash: "SHA-256" },
    key,
    256
  );
  return hex(bits);
}
__name(pbkdf2, "pbkdf2");
function safeEqual(a, b) {
  a = String(a);
  b = String(b);
  if (a.length !== b.length)
    return false;
  let out = 0;
  for (let i = 0; i < a.length; i++)
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}
__name(safeEqual, "safeEqual");
function randToken(len, alphabet) {
  const abc = alphabet || "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const b = crypto.getRandomValues(new Uint8Array(len));
  return [...b].map((x) => abc[x % abc.length]).join("");
}
__name(randToken, "randToken");
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "0.0.0.0";
}
__name(clientIp, "clientIp");
function validateOrder(b) {
  const e = {};
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 5) : null;
  if (rawItems && rawItems.length) {
    const first = rawItems[0] || {};
    b = { ...b, size: first.size, sleeves: first.sleeves, labcoat: first.labcoat === true || first.labcoat === "true" };
  }
  const name = S(b.name).replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 70 || !/^[\u0621-\u064AA-Za-z][\u0621-\u064AA-Za-z '\-]{2,69}$/.test(name))
    e.name = "\u0627\u0644\u0627\u0633\u0645 \u0628\u0627\u0644\u062d\u0631\u0648\u0641 \u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0623\u0648 \u0627\u0644\u0625\u0646\u062c\u0644\u064a\u0632\u064a\u0629 \u0641\u0642\u0637";
  const phone = S(b.phone).replace(/[\s-]/g, "");
  if (!/^01\d{9}$/.test(phone))
    e.phone = "رقم الهاتف يجب أن يكون 11 رقمًا ويبدأ بـ 01";
  const code = S(b.code).replace(/[\s-]/g, "");
  if (!CODE_RE.test(code))
    e.code = CODE_MSG;
  const year = S(b.year);
  if (!YEARS[year])
    e.year = "اختيار الفرقة الدراسية";
  const size = S(b.size).toUpperCase();
  if (!SIZES.includes(size))
    e.size = "يُرجى اختيار المقاس";
  const sleeves = S(b.sleeves);
  if (!["with", "without"].includes(sleeves))
    e.sleeves = "اختر نوع الأكمام";
  const labcoat = b.labcoat === true || b.labcoat === "true";
  const method = S(b.method);
  if (!["wallet", "instapay", "cash"].includes(method))
    e.method = "اختر وسيلة الدفع";
  const transfer = method === "cash" ? "" : S(b.transfer).replace(/\s/g, "");
  if (method === "wallet" && !/^01\d{9}$/.test(transfer))
    e.transfer = "رقم المحفظة يجب أن يكون 11 رقمًا ويبدأ بـ 01";
  if (method === "instapay" && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transfer))
    e.transfer = "يُرجى إدخال رقم هاتف أو بريد إلكتروني أو اسم مستخدم صحيح";
  const pay_plan = ["full", "half"].includes(S(b.pay_plan)) ? S(b.pay_plan) : "";
  if (!pay_plan)
    e.pay_plan = "اختر طريقة السداد";
  const image = typeof b.image === "string" ? b.image : "";
  if (method === "cash") {
    /* cash orders carry no transfer account and no proof image */
  } else if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))
    e.image = "يُرجى إرفاق صورة إثبات التحويل";
  else if (image.length > MAX_IMAGE_CHARS)
    e.image = "حجم الصورة كبير، أعد المحاولة";
  else if (!sniffImage(image))
    e.image = "الملف المرفق ليس صورة صحيحة، يُرجى إرفاق صورة التحويل";
  let items = [{ size, sleeves, labcoat }];
  if (rawItems && rawItems.length > 1) {
    items = rawItems.map((it) => ({
      size: S(it && it.size).toUpperCase(),
      sleeves: S(it && it.sleeves),
      labcoat: !!(it && (it.labcoat === true || it.labcoat === "true"))
    }));
    for (const it of items) {
      if (!SIZES.includes(it.size)) { e.size = "يُرجى اختيار المقاس لكل قطعة"; break; }
      if (!["with", "without"].includes(it.sleeves)) { e.sleeves = "اختر نوع الأكمام لكل قطعة"; break; }
    }
  }
  return { errors: e, clean: { name, phone, code, year, size, sleeves, labcoat, method, transfer, pay_plan, image, items } };
}
__name(validateOrder, "validateOrder");
function validateEdit(b) {
  const e = {};
  const year = S(b.year);
  if (!YEARS[year])
    e.year = "اختيار الفرقة الدراسية";
  const size = S(b.size).toUpperCase();
  if (!SIZES.includes(size))
    e.size = "يُرجى اختيار المقاس";
  const sleeves = S(b.sleeves);
  if (!["with", "without"].includes(sleeves))
    e.sleeves = "اختر نوع الأكمام";
  const labcoat = b.labcoat === true || b.labcoat === "true";
  const method = S(b.method);
  if (!["wallet", "instapay", "cash"].includes(method))
    e.method = "اختر وسيلة الدفع";
  const transfer = method === "cash" ? "" : S(b.transfer).replace(/\s/g, "");
  if (method === "wallet" && !/^01\d{9}$/.test(transfer))
    e.transfer = "رقم المحفظة يجب أن يكون 11 رقمًا ويبدأ بـ 01";
  if (method === "instapay" && !/^[A-Za-z0-9@._+-]{4,45}$/.test(transfer))
    e.transfer = "يُرجى إدخال رقم هاتف أو بريد إلكتروني أو اسم مستخدم صحيح";
  const phone = S(b.phone).replace(/[\s-]/g, "");
  if (!/^01\d{9}$/.test(phone))
    e.phone = "رقم الهاتف يجب أن يكون 11 رقمًا ويبدأ بـ 01";
  const pay_plan = S(b.pay_plan);
  if (!["full", "half"].includes(pay_plan))
    e.pay_plan = "اختر طريقة السداد";
  const image = typeof b.image === "string" ? b.image : "";
  if (image) {
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image))
      e.image = "يُرجى إرفاق صورة إثبات التحويل";
    else if (image.length > MAX_IMAGE_CHARS)
      e.image = "حجم الصورة كبير، أعد المحاولة";
    else if (!sniffImage(image))
      e.image = "الملف المرفق ليس صورة صحيحة، يُرجى إرفاق صورة التحويل";
  }
  return { errors: e, clean: { year, size, sleeves, labcoat, method, transfer, phone, pay_plan }, image };
}
__name(validateEdit, "validateEdit");

// src/pages.js
var esc = /* @__PURE__ */ __name((s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
function maskName(name) {
  const parts = String(name || "").split(" ").filter(Boolean);
  if (!parts.length)
    return "—";
  const first = parts[0];
  const shown = first.length > 2 ? first.slice(0, 2) + "…" : first.charAt(0) + "…";
  const rest = parts.slice(1).map((p) => p.charAt(0) + "\xB7");
  return [shown, ...rest].join(" ");
}
__name(maskName, "maskName");
var fmtDate = /* @__PURE__ */ __name((iso) => {
  try {
    return new Date(iso).toLocaleString("ar-EG-u-nu-latn", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return iso || "—";
  }
}, "fmtDate");
var shell = /* @__PURE__ */ __name((title, body) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0d1a16">
<title>${esc(title)}</title>
<link rel="preload" href="https://mgscrub-ecu.pages.dev/assets/fonts/tajawal-arabic-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="https://mgscrub-ecu.pages.dev/assets/fonts/tajawal-arabic-800.woff2" as="font" type="font/woff2" crossorigin>
<style>
  @font-face{font-family:'Tajawal';font-style:normal;font-weight:400;font-display:swap;src:url('https://mgscrub-ecu.pages.dev/assets/fonts/tajawal-arabic-400.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+0000-00FF,U+2000-206F,U+20AC,U+2212}
  @font-face{font-family:'Tajawal';font-style:normal;font-weight:700;font-display:swap;src:url('https://mgscrub-ecu.pages.dev/assets/fonts/tajawal-arabic-700.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+0000-00FF,U+2000-206F,U+20AC,U+2212}
  @font-face{font-family:'Tajawal';font-style:normal;font-weight:800;font-display:swap;src:url('https://mgscrub-ecu.pages.dev/assets/fonts/tajawal-arabic-800.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+0000-00FF,U+2000-206F,U+20AC,U+2212}
  :root{--ink:#1a1a1a;--forest:#cc0000;--forest-2:#e01010;--gold:#cc0000;--ivory:#f6f6f6;--muted:#6b6b6b;--line:rgba(0,0,0,.10)}
  *{box-sizing:border-box}
  body{margin:0;background:var(--ivory);color:var(--ink);
       font-family:"Tajawal",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;min-height:100vh;
       display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 18px 40px;line-height:1.7}
  .card{width:100%;max-width:460px;background:#fff;border:1px solid var(--line);border-radius:22px;
        box-shadow:0 1px 3px rgba(0,0,0,.07);padding:28px 22px 24px;
        }
  @keyframes rise{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}
  .brand{display:flex;align-items:center;gap:10px;justify-content:center;margin-bottom:18px;text-decoration:none;color:inherit}
  .brand b{font-size:15px;letter-spacing:.14em}
  .seal{width:34px;height:34px;flex:0 0 auto}
  .status{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:16px;margin:0 0 18px;border:1px solid transparent}
  .status .dot{width:10px;height:10px;border-radius:50%;flex:0 0 auto}
  .ok{background:#eef6f0;border-color:#cfe6d8}.ok .dot{background:#1f8a5b}
  .wait{background:#fbf4e6;border-color:#efe0c0}.wait .dot{background:#b98a2e}
  .bad{background:#fbeeee;border-color:#f0cfcf}.bad .dot{background:#b33b3b}
  .status b{display:block;font-size:16px}
  .status span{display:block;font-size:13px;color:var(--muted)}
  dl{display:grid;grid-template-columns:auto 1fr;gap:10px 14px;margin:0;font-size:14px}
  dt{color:var(--muted)}
  dd{margin:0;font-weight:700;text-align:left;direction:ltr}
  dd.ar{direction:rtl;text-align:right;font-weight:600}
  .foot{margin-top:22px;padding-top:16px;border-top:1px solid var(--line);font-size:12.5px;color:var(--muted);text-align:center}
  .foot a{color:var(--forest);font-weight:700;text-decoration:none}
  .big{font-size:22px;font-weight:800;letter-spacing:.02em;direction:ltr}
  .support{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 18px}
  .support a{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;
             background:#fff;border:1px solid #f0cfcf;color:#b3261e;font-weight:700;font-size:14px;text-decoration:none}
</style>
</head>
<body><main class="card">
<a class="brand" href="${esc(SITE_URL)}" aria-label="${esc(STORE_NAME)}"><svg class="seal" viewBox="0 0 96 96" aria-hidden="true"><rect x="2.6" y="2.6" width="90.8" height="90.8" rx="19" fill="#fff"/><rect x="4.4" y="4.4" width="87.2" height="87.2" rx="17.4" fill="none" stroke="#cc0000" stroke-width="3.6"/><path d="M25 69V27l13.5 17.5L52 27v42" fill="none" stroke="#cc0000" stroke-width="6.6" stroke-linecap="square"/><path d="M76.5 38.5a15.5 15.5 0 1 0 2.2 19" fill="none" stroke="#cc0000" stroke-width="6.6"/><path d="M66.5 55.5h11" stroke="#cc0000" stroke-width="6.6"/></svg><b>${esc(STORE_NAME)}</b></a>
${body}
<div class="foot">${esc(STORE_NAME_AR)} \xB7 ${esc(STORE_NAME)}<br>للتواصل: <a href="tel:${esc(CONTACT_PHONE)}" dir="ltr">${esc(CONTACT_DISPLAY)}</a></div>
</main></body></html>`, "shell");
function verifyPage(order, valid) {
  if (!valid) {
    return shell(
      "رابط تحقق غير صالح",
      `<div class="status bad"><span class="dot"></span><div><b>الرابط غير صالح</b><span>رمز التحقق غير مطابق لأي طلب صادر من المتجر.</span></div></div>
       <p style="margin:0;font-size:14px;color:var(--muted)">يُرجى عدم اعتماد هذا الرابط، وللتحقق من الطلب يُرجى التواصل مع خدمة العملاء.</p>`
    );
  }
  const st = order.status === "paid" ? "paid" : order.status === "unpaid" ? "unpaid" : "pending";
  const label = st === "paid" ? "تم التأكد من الدفع" : st === "unpaid" ? "لم يتم استلام النقود" : "جاري المراجعة";
  const sub = st === "paid" ? "تم التأكد من استلام الدفع، والطلب مؤكد من إدارة المتجر." : st === "unpaid" ? "لم يتم استلام مبلغ الطلب. يُرجى التواصل مع الدعم لتسوية الأمر." : "الطلب مسجَّل لدى المتجر، وهو بانتظار تأكيد استلام الدفع.";
  const tone = st === "paid" ? "ok" : st === "unpaid" ? "bad" : "wait";
  const items = order.labcoat ? "سكرب + بالطو" : "سكرب فقط";
  const pieceList = Array.isArray(order.items) && order.items.length > 1
    ? order.items.map((it) => `${it.size} · ${it.sleeves === "with" ? "بأكمام" : "بدون أكمام"} · ${it.labcoat ? "سكرب + بالطو" : "سكرب فقط"}`).join("  +  ")
    : "";
  const sleeves = order.sleeves === "with" ? "بأكمام" : "بدون أكمام";
  return shell(
    "تحقق من الطلب \xB7 " + STORE_NAME,
    `<div class="status ${tone}"><span class="dot"></span><div><b>${esc(label)}</b><span>${esc(sub)}</span></div></div>
     ${st === "unpaid" ? `<div class="support"><a href="tel:${esc(CONTACT_PHONE)}">اتصال بالدعم</a><a href="https://wa.me/${esc(CONTACT_PHONE.replace(/[^0-9]/g, ""))}">واتساب الدعم</a></div>` : ""}
     <dl>
       <dt>رقم الطلب</dt><dd class="big">${esc(order.no)}</dd>
       <dt>الطالب</dt><dd class="ar">${esc(maskName(order.name))}</dd>
       <dt>الفرقة</dt><dd class="ar">${esc(YEARS[order.year] || "—")}</dd>
       <dt>المقاس</dt><dd>${esc(order.size)}${SIZES.includes(order.size) ? "" : ""}</dd>
       <dt>الأكمام</dt><dd class="ar">${esc(sleeves)}</dd>
       <dt>الطلب</dt><dd class="ar">${esc(items)}</dd>${pieceList ? `
       <dt>القطع</dt><dd class="ar">${esc(pieceList)}</dd>` : ""}
       <dt>الإجمالي</dt><dd>${esc(Number(order.price).toLocaleString("en-US"))} ج.م</dd>
       <dt>تاريخ الطلب</dt><dd class="ar">${esc(fmtDate(order.created_at))}</dd>
       <dt>التسليم</dt><dd class="ar">${order.delivered_at ? "تم التسليم في " + esc(fmtDate(order.delivered_at)) : "لم يتم التسليم بعد"}</dd>
     </dl>`
  );
}
__name(verifyPage, "verifyPage");

// src/store.js
var EDIT_KEEP = 10;
var IMG_RETENTION_DAYS = 30;
var UNDELIVERED_IMG_DAYS = 90;
var b64 = (bytes) => {
  let out = "";
  const arr = new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) out += String.fromCharCode(arr[i]);
  return btoa(out);
};
var unb64 = (str) => {
  const raw = atob(String(str || ""));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};
var imgKey = async (env) => {
  const secret = String((env && (env.IMG_KEY || env.SIGN_SECRET)) || "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("mg-scrub-img|" + secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
};
var encImg = async (env, dataUrl) => {
  const v = String(dataUrl || "");
  if (!v || v.startsWith("enc:v1:")) return dataUrl;
  const key = await imgKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(v));
  return "enc:v1:" + b64(iv) + ":" + b64(new Uint8Array(ct));
};
var decImg = async (env, stored) => {
  const v = String(stored || "");
  if (!v.startsWith("enc:v1:")) return stored;
  const parts = v.split(":");
  if (parts.length !== 4) return stored;
  try {
    const key = await imgKey(env);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(parts[2]) }, key, unb64(parts[3]));
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
};
/* counters + version: the panel polls these two keys instead of re-reading every order */
var idxGet = async (s) => {
  try { const raw = await s.get("idx:orders"); return Array.isArray(raw) ? raw : null; } catch (e) { return null; }
};
var idxAdd = async (s, no, seq) => {
  const idx = await idxGet(s) || [];
  idx.push({ no, seq: Number(seq) || 0 });
  await s.put("idx:orders", idx);
};
var idxDel = async (s, no) => {
  const idx = await idxGet(s);
  if (!idx) return;
  await s.put("idx:orders", idx.filter((x) => x.no !== no));
};
var statsBump = async (s, order, dir) => {
  let st = null;
  try { st = await s.get("meta:stats"); } catch (e) {}
  if (!st) return;
  const add = (k, d) => { st[k] = (st[k] || 0) + d; };
  add("size:" + String(order.size || "?"), dir);
  add("sleeves:" + String(order.sleeves || "?"), dir);
  add("year:" + String(order.year || "?"), dir);
  add("item:" + (order.labcoat ? "coat" : "scrub"), dir);
  await s.put("meta:stats", st);
};
/* the counters, the size/sleeves stats and the order index are derived from the orders
   themselves: every path that changes an order recomputes them, so a student edit, an admin
   edit, a delivery or a restore can never leave the panel showing numbers that disagree */
var recount = async (s) => {
  const all = await listAll(s, "order:");
  const full = all.map(([, o]) => o);
  const c = { all: full.length, pending: 0, paid: 0, unpaid: 0, ready: 0, delivered: 0, undelivered: 0 };
  const st = {};
  const add = (k) => { st[k] = (st[k] || 0) + 1; };
  for (const o of full) {
    const k = String(o.status || "pending");
    /* delivered is a delivery state, not a status: an order marked delivered either way
       counts once, and never at the same time as not-delivered */
    if (k !== "delivered") c[k] = (c[k] || 0) + 1;
    if (o.delivered_at || k === "delivered") c.delivered += 1; else c.undelivered += 1;
    add("size:" + String(o.size || "?"));
    add("sleeves:" + String(o.sleeves || "?"));
    add("year:" + String(o.year || "?"));
    add("item:" + (o.labcoat ? "coat" : "scrub"));
  }
  await s.put("meta:counters", c);
  await s.put("meta:stats", st);
  await s.put("idx:orders", full.map((o) => ({ no: o.no, seq: Number(o.seq) || 0 })));
  await s.put("meta:ver", ((await s.get("meta:ver")) || 0) + 1);
  return c;
};
var bumpMeta = async (s, delta) => { try { return await recount(s); } catch (e) { return null; } };
var listAll = async (s, prefix) => {
  const out = [];
  let startAfter;
  for (;;) {
    const page = await s.list({ prefix, startAfter, limit: 500 });
    for (const [k, v] of page) out.push([k, v]);
    if (page.size < 500) break;
    startAfter = [...page.keys()].pop();
  }
  return out;
};
var Store = class {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    const { op, args } = await request.json();
    // one operation at a time per object: two taps at once, or a retry, must not interleave
    const job = () => this.runOp(op, args);
    this.q = (this.q || Promise.resolve()).then(job, job);
    return this.q;
  }
  async runOp(op, args) {
    const s = this.state.storage;
    try {
      switch (op) {
        case "create": {
          const code = args.order.code;
          const used = await s.get("code:" + code);
          if (used) return Response.json({ ok: false, error: "code_used" });
          const n = await s.get("meta:counter") || 0;
          const next = n + 1;
          await s.put("meta:counter", next);
          const year = (/* @__PURE__ */ new Date()).getUTCFullYear();
          const no = `SC-${year}-${String(next).padStart(4, "0")}`;
          const at = nowIso();
          // probe the delivery-code index instead of scanning every order
          let deliveryCode = "";
          for (let i = 0; i < 400 && !deliveryCode; i++) {
            const cand = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
            if (!(await s.get("dcode:" + cand))) deliveryCode = cand;
          }
          if (!deliveryCode) deliveryCode = String(1000 + Math.floor(Math.random() * 9000));
          const order = {
            no,
            ref: randToken(10),
            vkey: randToken(16),
            seq: next,
            status: "pending",
            created_at: at,
            paid_at: null,
            delivered_at: null,
            delivery_code: deliveryCode,
            status_history: [{ status: "pending", at, by: "system" }],
            name: args.order.name,
            phone: args.order.phone,
            code,
            year: args.order.year,
            size: args.order.size,
            sleeves: args.order.sleeves,
            labcoat: args.order.labcoat,
            items: Array.isArray(args.order.items) && args.order.items.length ? args.order.items : [{ size: args.order.size, sleeves: args.order.sleeves, labcoat: args.order.labcoat }],
            method: args.order.method,
            transfer: args.order.method === "cash" ? "" : args.order.transfer,
            pay_plan: args.order.pay_plan === "half" ? "half" : "full",
            paid_now: args.order.pay_plan === "half" ? Math.round(args.order.price / 2) : args.order.price,
            due_later: args.order.pay_plan === "half" ? args.order.price - Math.round(args.order.price / 2) : 0,
            price: args.order.price,
            has_image: args.order.method !== "cash" && !!args.order.image,
            image_versions: args.order.method !== "cash" && args.order.image ? 1 : 0
          };
          await s.put("order:" + no, order);
          if (args.order.method !== "cash" && args.order.image) await s.put("img:" + no, await encImg(this.env, args.order.image));
          await s.put("code:" + code, no);
          await s.put("dcode:" + deliveryCode, no);
          await s.put("daycode:" + code + ":" + String(at).slice(0, 10), { no, created_at: at });
          await bumpMeta(s, { all: 1, pending: 1, undelivered: 1 });
          await idxAdd(s, no, order.seq);
          await statsBump(s, order, 1);
          return Response.json({ ok: true, order });
        }
        case "version": {
          const ver = (await s.get("meta:ver")) || 0;
          const counters = (await s.get("meta:counters")) || { all: 0, pending: 0, paid: 0, unpaid: 0, delivered: 0, undelivered: 0 };
          return Response.json({ ok: true, ver, counters });
        }
        case "daycodeCheck": {
          const v = await s.get("daycode:" + args.code + ":" + args.day);
          return Response.json({ ok: true, no: v && v.no ? v.no : null, created_at: v && v.created_at ? v.created_at : null });
        }
        case "migrateIndexes": {
          const all = await listAll(s, "order:");
          let codes = 0, dcodes = 0, days = 0;
          for (const [, o] of all) {
            if (o.code && !(await s.get("code:" + o.code))) { await s.put("code:" + o.code, o.no); codes += 1; }
            if (o.delivery_code && !(await s.get("dcode:" + o.delivery_code))) { await s.put("dcode:" + o.delivery_code, o.no); dcodes += 1; }
            if (o.code && o.created_at) {
              const k = "daycode:" + o.code + ":" + String(o.created_at).slice(0, 10);
              if (!(await s.get(k))) { await s.put(k, { no: o.no, created_at: o.created_at }); days += 1; }
            }
          }
          const idx = all.map(([, o]) => ({ no: o.no, seq: Number(o.seq) || 0 }));
          await s.put("idx:orders", idx);
          const acc = {};
          const add = (k) => { acc[k] = (acc[k] || 0) + 1; };
          let revenue = 0;
          for (const [, o] of all) {
            add("size:" + String(o.size || "?")); add("sleeves:" + String(o.sleeves || "?")); add("year:" + String(o.year || "?")); add("item:" + (o.labcoat ? "coat" : "scrub"));
            if (o.status === "paid") revenue += Number(o.price) || 0;
          }
          await s.put("meta:stats", acc);
          await s.put("meta:revenue", revenue);
          const counters = { all: all.length, pending: 0, paid: 0, unpaid: 0, delivered: 0, undelivered: 0 };
          for (const [, o] of all) {
            const stt = o.status || "pending";
            counters[stt] = (counters[stt] || 0) + 1;
            if (o.delivered_at) counters.delivered += 1; else counters.undelivered += 1;
          }
          await s.put("meta:counters", counters);
          return Response.json({ ok: true, orders: all.length, codes, dcodes, days, indexed: idx.length, counters });
        }
        case "loginFail": {
          const key = "lf:" + String(args.ip || "0");
          const now = Date.now();
          const cur = (await s.get(key)) || { count: 0, level: 0, until: 0 };
          if (args.mode === "check") {
            return Response.json({ ok: true, locked: Number(cur.until || 0) > now, retryAfter: Math.max(0, Math.ceil((Number(cur.until || 0) - now) / 1000)), level: Number(cur.level || 0) });
          }
          if (args.mode === "fail") {
            cur.count = Number(cur.count || 0) + 1;
            let locked = false, retryAfter = 0;
            if (cur.count >= 3) {
              const DUR = [300, 1800, 3600];
              const d = DUR[Math.min(Number(cur.level || 0), 2)];
              cur.until = now + d * 1000;
              cur.count = 0;
              cur.level = Math.min(Number(cur.level || 0) + 1, 2);
              locked = true; retryAfter = d;
            }
            await s.put(key, cur);
            return Response.json({ ok: true, locked, retryAfter, level: Number(cur.level || 0) });
          }
          await s.delete(key);
          return Response.json({ ok: true });
        }
        case "statsCache": {
          let st = null;
          try { st = await s.get("meta:stats"); } catch (e) {}
          const counters = (await s.get("meta:counters")) || null;
          if (!st || !counters) return Response.json({ ok: false });
          const bySize = {}, bySleeves = { with: 0, without: 0 }, byItem = { coat: 0, scrub: 0 };
          for (const [k, v] of Object.entries(st)) {
            const [kind, val] = k.split(":");
            if (kind === "size") bySize[val] = v;
            else if (kind === "sleeves") bySleeves[val === "with" ? "with" : "without"] += v;
            else if (kind === "item") byItem[val === "coat" ? "coat" : "scrub"] += v;
          }
          return Response.json({ ok: true, stats: {
            total: counters.all || 0, bySize, bySleeves, byItem,
            revenue: Number((await s.get("meta:revenue")) || 0), counters
          } });
        }
        case "snapshot": {
          const all = await listAll(s, "order:");
          const fbs = await listAll(s, "fb:");
          const at = nowIso();
          const payload = { at, orders: all.map(([, o]) => o), feedback: fbs.map(([, v]) => v) };
          const key = "bak:" + at.replace(/[:.]/g, "-");
          await s.put(key, payload);
          const keys = (await listAll(s, "bak:")).map(([k]) => k).sort();
          const drop = Math.max(0, keys.length - 14);
          for (const k of keys.slice(0, drop)) await s.delete(k);
          return Response.json({ ok: true, key, orders: payload.orders.length, kept: Math.min(14, keys.length) });
        }
        case "snapshots": {
          const keys = await listAll(s, "bak:");
          const items = keys.map(([k, v]) => ({ key: k, at: v && v.at, orders: v && v.orders ? v.orders.length : 0 })).sort((a, b) => (a.at < b.at ? 1 : -1));
          return Response.json({ ok: true, items });
        }
        case "get": {
          const order = await s.get("order:" + args.no);
          if (!order || order.ref !== args.ref)
            return Response.json({ ok: false, error: "not_found" });
          return Response.json({ ok: true, order });
        }
        case "list": {
          const hasFilter = !!(S(args.q) || S(args.size) || S(args.year) || S(args.from) || S(args.to) || args.overdue ||
            (S(args.status) && S(args.status) !== "all"));
          if (!hasFilter && !args.all) {
            const idx = await idxGet(s);
            if (idx) {
              const sorted = idx.slice().sort((a, b) => (b.seq || 0) - (a.seq || 0));
              const offset0 = Math.max(0, Number(args.offset) || 0);
              const limit0 = Math.min(200, Math.max(1, Number(args.limit) || 60));
              const orders0 = [];
              for (const it of sorted.slice(offset0, offset0 + limit0)) {
                const o = await s.get("order:" + it.no);
                if (o) orders0.push(o);
              }
              const counters0 = (await s.get("meta:counters")) || {};
              const ver0 = (await s.get("meta:ver")) || 0;
              return Response.json({ ok: true, orders: orders0, total: sorted.length, counters: counters0, ver: ver0 });
            }
          }
          const all = await listAll(s, "order:");
          const full = all.map(([, o]) => o).sort((a, b) => b.seq - a.seq);
          let orders = full;
          const counters = { all: full.length, pending: 0, paid: 0, unpaid: 0, ready: 0, delivered: 0, undelivered: 0 };
          for (const o of full) {
            const st = o.status || "pending";
            /* delivered is a delivery state, not a status: counted once, never twice */
            if (st !== "delivered") counters[st] = (counters[st] || 0) + 1;
            if (o.delivered_at || st === "delivered") counters.delivered += 1;
            else counters.undelivered += 1;
          }
          const q = S(args.q).toLowerCase();
          const status = S(args.status);
          if (S(args.size)) orders = orders.filter((o) => String(o.size || "").toUpperCase() === S(args.size).toUpperCase());
          if (S(args.year)) orders = orders.filter((o) => String(o.year || "") === S(args.year));
          if (args.overdue) {
            const cut = Date.now() - 24 * 3600e3;
            orders = orders.filter((o) => (o.status || "pending") === "pending" && !o.paid_at && Date.parse(o.created_at || 0) < cut);
          }
          if (S(args.from)) orders = orders.filter((o) => String(o.created_at || "") >= S(args.from));
          if (S(args.to)) orders = orders.filter((o) => String(o.created_at || "") <= S(args.to) + "\uffff");
          if (status && status !== "all") {
            if (status === "delivered") orders = orders.filter((o) => !!o.delivered_at);
            else if (status === "undelivered") orders = orders.filter((o) => !o.delivered_at);
            else orders = orders.filter((o) => (o.status || "pending") === status);
          }
          if (q) {
            orders = orders.filter((o) => [o.name, o.phone, o.code, o.no, o.ref].some((v) => String(v || "").toLowerCase().includes(q)));
          }
          const total = orders.length;
          /* the index, the counters and the stats always describe the WHOLE store:
             a filtered view must never shrink them, or the panel loses the orders it filtered out */
          try { await s.put("meta:counters", counters); } catch {}
          try { await s.put("idx:orders", full.map((o) => ({ no: o.no, seq: Number(o.seq) || 0 }))); } catch {}
          try {
            const acc = {};
            const add = (k) => { acc[k] = (acc[k] || 0) + 1; };
            for (const o of full) { add("size:" + String(o.size || "?")); add("sleeves:" + String(o.sleeves || "?")); add("year:" + String(o.year || "?")); add("item:" + (o.labcoat ? "coat" : "scrub")); }
            await s.put("meta:stats", acc);
          } catch {}
          const ver = (await s.get("meta:ver")) || 0;
          if (args.all) return Response.json({ ok: true, orders, total, counters, ver });
          const offset = Math.max(0, Number(args.offset) || 0);
          const limit = Math.min(200, Math.max(1, Number(args.limit) || 60));
          return Response.json({ ok: true, orders: orders.slice(offset, offset + limit), total, counters, ver });
        }
        case "adminGet": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          const image = await decImg(this.env, await s.get("img:" + args.no));
          const versions = order.image_versions || 1;
          const previous = [];
          for (let i = 1; i < versions; i++) {
            const v = await s.get(`img:${args.no}:${i}`);
            if (v) previous.push({ version: i, image: await decImg(this.env, v) });
          }
          return Response.json({ ok: true, order: { ...order, image: image || null, previous_images: previous } });
        }
        case "setStatus": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          // idempotent: asking for the status the order is already in changes nothing,
          // so a repeated tap, a double submit or a retry after a lost response is a no-op
          if (String(order.status || "pending") === String(args.status)) {
            return Response.json({ ok: true, unchanged: true, order });
          }
          const at = nowIso();
          const prevStatus = String(order.status || "pending");
          order.status = args.status;
          order.paid_at = args.status === "paid" ? order.paid_at || at : null;
          order.status_history = (order.status_history || []).concat([{ status: args.status, at, by: args.by || "admin" }]).slice(-40);
          await s.put("order:" + args.no, order);
          await bumpMeta(s, { [prevStatus]: -1, [String(args.status)]: 1 });
          return Response.json({ ok: true, order });
        }
        case "update": {
          const order = await s.get("order:" + args.no);
          if (!order || order.ref !== args.ref)
            return Response.json({ ok: false, error: "not_found" });
          if (order.status !== "pending")
            return Response.json({ ok: false, error: "locked" });
          const age = Date.now() - Date.parse(order.created_at);
          if (!(age >= 0) || age > args.windowMs)
            return Response.json({ ok: false, error: "edit_window_closed" });
          const diff = [];
          for (const [k, v] of Object.entries(args.changes)) {
            if (order[k] === v) continue;
            diff.push({ field: k, from: order[k], to: v });
            order[k] = v;
          }
          if (args.image) {
            const current = await s.get("img:" + args.no);
            const version = order.image_versions || 1;
            if (current) await s.put(`img:${args.no}:${version}`, current);
            order.image_versions = version + 1;
            diff.push({ field: "image", from: null, to: "new" });
            await s.put("img:" + args.no, await encImg(this.env, args.image));
          }
          if (Array.isArray(args.items) && args.items.length) {
            const curItems = JSON.stringify(order.items || []);
            const nextItems = JSON.stringify(args.items);
            if (curItems !== nextItems) {
              diff.push({ field: "items", from: order.items || null, to: args.items });
              order.items = args.items;
            }
          }
          if (diff.length) {
            order.price = args.price;
            order.paid_now = order.pay_plan === "half" ? Math.round(args.price / 2) : args.price;
            order.due_later = order.pay_plan === "half" ? args.price - order.paid_now : 0;
            order.updated_at = nowIso();
            order.edits = (order.edits || []).concat([{ at: order.updated_at, changes: diff }]).slice(-EDIT_KEEP);
            await s.put("order:" + args.no, order);
            await bumpMeta(s, {});
          }
          return Response.json({ ok: true, order, changed: diff.length });
        }
        case "adminEdit": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          const prevStatus = String(order.status || "pending");
          const FIELDS = ["name", "phone", "code", "year", "size", "sleeves", "labcoat", "method", "transfer", "pay_plan", "price", "status", "notes"];
          const changes = args.changes || {};
          const diff = [];
          for (const k of FIELDS) {
            if (!(k in changes)) continue;
            let v = changes[k];
            if (k === "price" || k === "year") v = Number(v);
            if (k === "labcoat") v = !!v;
            if (order[k] === v) continue;
            diff.push({ field: k, from: order[k] === undefined ? null : order[k], to: v });
            order[k] = v;
          }
          const rawItems = Array.isArray(changes.items) ? changes.items.slice(0, 8) : null;
          if (rawItems) {
            const nextItems = rawItems.map((it) => ({
              size: S(it && it.size).toUpperCase(),
              sleeves: S(it && it.sleeves),
              labcoat: !!(it && (it.labcoat === true || it.labcoat === "true"))
            }));
            if (!nextItems.length) return Response.json({ ok: false, error: "items_empty" });
            for (const it of nextItems) {
              if (!SIZES.includes(it.size)) return Response.json({ ok: false, error: "items_size" });
              if (!["with", "without"].includes(it.sleeves)) return Response.json({ ok: false, error: "items_sleeves" });
            }
            const before = order.items && order.items.length ? order.items : [{ size: order.size, sleeves: order.sleeves, labcoat: !!order.labcoat }];
            if (JSON.stringify(before) !== JSON.stringify(nextItems)) {
              diff.push({ field: "items", from: before, to: nextItems });
              order.items = nextItems;
              const first = nextItems[0];
              if (order.size !== first.size) { diff.push({ field: "size", from: order.size === undefined ? null : order.size, to: first.size }); order.size = first.size; }
              if (order.sleeves !== first.sleeves) { diff.push({ field: "sleeves", from: order.sleeves === undefined ? null : order.sleeves, to: first.sleeves }); order.sleeves = first.sleeves; }
              if (!!order.labcoat !== first.labcoat) { diff.push({ field: "labcoat", from: !!order.labcoat, to: first.labcoat }); order.labcoat = first.labcoat; }
              const total = nextItems.reduce((sum, it) => sum + (it.labcoat ? PRICES.coat : PRICES.scrub), 0);
              if (Number(order.price) !== total) { diff.push({ field: "price", from: Number(order.price) || 0, to: total }); order.price = total; }
            }
          }
          if (!diff.length) return Response.json({ ok: true, order, changed: 0, diff: [] });
          const codeChange = diff.find((d) => d.field === "code");
          if (codeChange) {
            const used = await s.get("code:" + order.code);
            if (used && used !== order.no) return Response.json({ ok: false, error: "code_used" });
            if (codeChange.from) await s.delete("code:" + codeChange.from);
            await s.put("code:" + order.code, order.no);
          }
          const at = nowIso();
          if (diff.some((d) => d.field === "status")) {
            if (order.status === "paid" && !order.paid_at) order.paid_at = at;
            if (order.status === "pending") order.paid_at = null;
            order.status_history = (order.status_history || []).concat([{ status: order.status, at, by: args.by || "admin" }]).slice(-30);
          }
          if (diff.some((d) => d.field === "price" || d.field === "pay_plan")) {
            order.paid_now = order.pay_plan === "half" ? Math.round(order.price / 2) : order.price;
            order.due_later = order.pay_plan === "half" ? order.price - order.paid_now : 0;
          }
          order.updated_at = at;
          order.edits = (order.edits || []).concat([{ at, changes: diff, by: args.by || "admin", admin: true }]).slice(-EDIT_KEEP);
          await s.put("order:" + order.no, order);
          const nextStatus = String(order.status || "pending");
          await bumpMeta(s, {});
          return Response.json({ ok: true, order, changed: diff.length, diff });
        }
        case "delete": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          await s.delete("order:" + args.no);
          await s.delete("img:" + args.no);
          const versions = order.image_versions || 1;
          for (let i = 1; i <= versions; i++) await s.delete(`img:${args.no}:${i}`);
          if (order.code) {
            await s.delete("code:" + order.code);
            await s.delete("daycode:" + order.code + ":" + String(order.created_at || "").slice(0, 10));
          }
          if (order.delivery_code) await s.delete("dcode:" + order.delivery_code);
          await s.put("del:" + args.no, { no: args.no, code: order.code || null, at: nowIso(), by: args.by || "admin" });
          await bumpMeta(s, { all: -1, [String(order.status || "pending")]: -1, [order.delivered_at ? "delivered" : "undelivered"]: -1 });
          await idxDel(s, args.no);
          await statsBump(s, order, -1);
          return Response.json({ ok: true, code: order.code || null });
        }
        case "purgeImage": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          await s.delete("img:" + args.no);
          const versions = order.image_versions || 1;
          for (let i = 1; i <= versions; i++) await s.delete(`img:${args.no}:${i}`);
          order.has_image = false;
          order.image_purged_at = nowIso();
          await s.put("order:" + args.no, order);
          return Response.json({ ok: true, order });
        }
        case "wipe": {
          const orders = await listAll(s, "order:");
          const imgs = await listAll(s, "img:");
          const codes = await listAll(s, "code:");
          const dcodes = await listAll(s, "dcode:");
          const days = await listAll(s, "daycode:");
          for (const [k] of [...orders, ...imgs, ...codes, ...dcodes, ...days]) await s.delete(k);
          await s.put("meta:counters", { all: 0, pending: 0, paid: 0, unpaid: 0, delivered: 0, undelivered: 0 });
          await s.put("meta:ver", ((await s.get("meta:ver")) || 0) + 1);
          return Response.json({ ok: true, deleted: orders.length, images: imgs.length });
        }
        case "deliver": {
          const order = await s.get("order:" + args.no);
          if (!order) return Response.json({ ok: false, error: "not_found" });
          if (args.delivered) {
            if (!["paid", "ready", "delivered"].includes(order.status)) return Response.json({ ok: false, error: "not_paid" });
            /* the code is checked first, even when the order is already marked delivered: a wrong
               code must never come back as a success */
            if (!order.delivery_code) return Response.json({ ok: false, error: "no_code" });
            const wantCode = String(args.code == null ? "" : args.code).replace(/\D/g, "");
            if (!wantCode) return Response.json({ ok: false, error: "code_required" });
            if (wantCode !== String(order.delivery_code)) return Response.json({ ok: false, error: "bad_code" });
            if (order.delivered_at) return Response.json({ ok: true, unchanged: true, order, changed: 0 });
            const at = nowIso();
            order.delivered_at = at;
            order.delivered_by = args.by || "admin";
            order.status_history = (order.status_history || []).concat([{ status: "delivered", at, by: args.by || "admin" }]).slice(-40);
          } else {
            const at = nowIso();
            if (order.delivered_at) {
              order.status_history = (order.status_history || []).concat([{ status: "undelivered", at, by: args.by || "admin" }]).slice(-40);
            }
            order.delivered_at = null;
            order.delivered_by = null;
          }
          await s.put("order:" + args.no, order);
          await bumpMeta(s, {});
          return Response.json({ ok: true, order, changed: 1 });
        }
        case "imagesDump": {
          const imgs = await listAll(s, "img:");
          const out = {};
          for (const [k, v] of imgs) out[k.slice(4)] = v;
          return Response.json({ ok: true, images: out });
        }
        case "restore": {
          const list = await listAll(s, "order:");
          const existing = new Set(list.map(([k]) => k.slice(6)));
          const takenCodes = new Set(list.map(([, o]) => String(o.delivery_code || "")));
          let added = 0, skipped = 0, replaced = 0, coded = 0, deliveryReset = 0;
          for (const o of args.orders || []) {
            const no = String((o && o.no) || "").toUpperCase();
            if (!/^SC-\d{4}-\d{4,5}$/.test(no) || !o.ref || !o.code) { skipped++; continue; }
            if (existing.has(no)) {
              if (!args.replace) { skipped++; continue; }
              replaced++;
            } else added++;
            /* a backup can bring the order back, but not a verified handover: the delivery is
               cleared and has to be recorded again with the student's pickup code */
            if (o.delivered_at || o.delivered_by) {
              const at = nowIso();
              o.delivered_at = null;
              o.delivered_by = null;
              o.status_history = (o.status_history || []).concat([{ status: "undelivered", at, by: "restore" }]).slice(-40);
              o.delivery_reset_on_restore = at;
              deliveryReset++;
            }
            if (String(o.status || "") === "delivered") o.status = "paid";
            if (!o.delivery_code) {
              let fresh = "";
              for (let i = 0; i < 400 && !fresh; i++) {
                const cand = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
                if (!takenCodes.has(cand)) fresh = cand;
              }
              if (!fresh) fresh = String(1000 + Math.floor(Math.random() * 9000));
              takenCodes.add(fresh);
              o.delivery_code = fresh;
              coded++;
            }
            await s.put("order:" + no, o);
            if (o.code) {
              await s.put("code:" + o.code, no);
              if (o.created_at) await s.put("daycode:" + o.code + ":" + String(o.created_at).slice(0, 10), { no, created_at: o.created_at });
            }
            if (o.delivery_code) await s.put("dcode:" + o.delivery_code, no);
            const img = args.images && args.images[no];
            if (img) await s.put("img:" + no, img);
          }
          if (args.replace) {
            const maxSeq = (await s.get("meta:seq")) || 0;
            let m = maxSeq;
            for (const o of args.orders || []) {
              const n = Number(String(o && o.no || "").slice(-4));
              if (n > m) m = n;
            }
            if (m > maxSeq) await s.put("meta:seq", m);
          }
          try { await recount(s); } catch (e) {}
          return Response.json({ ok: true, added, skipped, replaced, coded, deliveryReset });
        }
        case "auditAdd": {
          const key = "meta:audit";
          const cur = (await s.get(key)) || [];
          cur.push(args.entry);
          const trimmed = cur.slice(-800);
          await s.put(key, trimmed);
          return Response.json({ ok: true, total: trimmed.length });
        }
        case "pushAdd": {
          const cur = (await s.get("meta:push")) || [];
          const sub = args.sub || {};
          if (!sub.endpoint || !sub.p256dh || !sub.auth) return Response.json({ ok: false, error: "bad_sub" });
          const dev = S(sub.device).slice(0, 40);
          /* one entry per browser: a device that re-subscribes from another worker replaces its old one */
          const next = cur.filter((x) => x.endpoint !== sub.endpoint && !(dev && x.device === dev));
          next.push({ endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, scope: sub.scope === "/admin" ? "/admin" : "/", device: dev, at: new Date().toISOString(), ua: S(sub.ua).slice(0, 120) });
          await s.put("meta:push", next.slice(-20));
          return Response.json({ ok: true, count: Math.min(next.length, 20) });
        }
        case "metaGet": {
          const v = await s.get(S(args.key));
          return Response.json({ ok: true, value: v || null });
        }
        case "pushLog": {
          await s.put("meta:push:last", args.log || null);
          return Response.json({ ok: true });
        }
        case "pushList": {
          const cur = (await s.get("meta:push")) || [];
          return Response.json({ ok: true, subs: cur });
        }
        case "pushClear": {
          const cur = (await s.get("meta:push")) || [];
          await s.put("meta:push", []);
          return Response.json({ ok: true, removed: cur.length });
        }
        case "pushDel": {
          const cur = (await s.get("meta:push")) || [];
          const next = cur.filter((x) => x.endpoint !== args.endpoint);
          await s.put("meta:push", next);
          return Response.json({ ok: true, count: next.length });
        }
        case "auditList": {
          const cur = (await s.get("meta:audit")) || [];
          const limit = Math.min(300, Math.max(1, Number(args.limit) || 100));
          const entries = cur.slice(-limit).reverse();
          return Response.json({ ok: true, entries, total: cur.length });
        }
        case "sweep": {
          const last = await s.get("meta:swept") || 0;
          if (Date.now() - last < 6 * 36e5) return Response.json({ ok: true, purged: 0, skipped: true });
          const all = await listAll(s, "order:");
          const cutoff = Date.now() - IMG_RETENTION_DAYS * 864e5;
          let purged = 0;
          const staleCut = Date.now() - UNDELIVERED_IMG_DAYS * 864e5;
          for (const [k, o] of all) {
            if (!o.has_image) continue;
            const old = Date.parse(o.created_at || 0) < staleCut;
            if (!o.delivered_at && !old) continue;
            if (Date.parse(o.delivered_at) > cutoff) continue;
            await s.delete("img:" + o.no);
            const versions = o.image_versions || 1;
            for (let i = 1; i <= versions; i++) await s.delete(`img:${o.no}:${i}`);
            o.has_image = false;
            o.image_purged_at = nowIso();
            await s.put(k, o);
            purged += 1;
          }
          await s.put("meta:swept", Date.now());
          return Response.json({ ok: true, purged });
        }
        case "addReport": {
          const existing = await listAll(s, "rep:");
          if (existing.length > 300) return Response.json({ ok: true, skipped: true });
          const id = Date.now().toString(36) + randToken(4);
          await s.put("rep:" + id, { code: args.code, phone: args.phone || "", note: args.note || "", at: nowIso() });
          return Response.json({ ok: true, id });
        }
        case "listReports": {
          const all = await listAll(s, "rep:");
          const reports = all.map(([k, v]) => ({ id: k.slice(4), ...v })).sort((a, b) => (a.at < b.at ? 1 : -1));
          return Response.json({ ok: true, reports });
        }
        case "delReport": {
          await s.delete("rep:" + args.id);
          return Response.json({ ok: true });
        }
        case "credential": {
          return Response.json({ ok: true, credential: await s.get("admin") || null });
        }
        case "setCredential": {
          await s.put("admin", { salt: args.salt, hash: args.hash, iter: Number(args.iter) || PBKDF2_ITER, set_at: nowIso() });
          return Response.json({ ok: true });
        }
        case "epoch": {
          const cur = await s.get("meta:epoch") || 0;
          if (args.bump) {
            await s.put("meta:epoch", cur + 1);
            return Response.json({ ok: true, epoch: cur + 1 });
          }
          // signing out kills every token issued to that device before the sign-out, not just
          // the one in the browser's hand: checked here so this stays one call instead of two
          let revoked = false;
          const dev = S(args.dev);
          const exp = Number(args.exp) || 0;
          if (dev && exp) {
            const list = (await s.get("meta:revoked")) || {};
            const until = Number(list[dev]) || 0;
            if (until >= exp) revoked = true;
          }
          return Response.json({ ok: true, epoch: cur, revoked });
        }
        case "revoke": {
          const dev = S(args.dev);
          const exp = Number(args.exp) || 0;
          if (!dev || !exp) return Response.json({ ok: false });
          const list = (await s.get("meta:revoked")) || {};
          const now = Date.now();
          for (const k of Object.keys(list)) if (!(Number(list[k]) > now)) delete list[k];
          list[dev] = Math.max(Number(list[dev]) || 0, exp);
          await s.put("meta:revoked", list);
          return Response.json({ ok: true, devices: Object.keys(list).length });
        }
        case "metric": {
          const k = "m:" + String(args.day) + ":" + String(args.event);
          const cur = (await s.get(k)) || 0;
          await s.put(k, cur + 1);
          return Response.json({ ok: true, value: cur + 1 });
        }
        case "metrics": {
          const rows = await listAll(s, "m:");
          return Response.json({ ok: true, rows: rows.map(([k, v]) => ({ k, v })) });
        }
        case "addFeedback": {
          const id = randToken(10);
          const imgs = Array.isArray(args.images) ? args.images.slice(0, 5) : [];
          const item = {
            id,
            kind: args.kind === "complaint" ? "complaint" : "question",
            name: args.name || "",
            phone: args.phone || "",
            order_no: args.order_no || "",
            message: args.message,
            image_count: imgs.length,
            at: nowIso()
          };
          await s.put("fb:" + id, item);
          for (let i = 0; i < imgs.length; i++) {
            await s.put(`fbimg:${id}:${i}`, await encImg(this.env, imgs[i]));
          }
          return Response.json({ ok: true, id });
        }
        case "feedbackImages": {
          const n = Math.min(5, Math.max(0, Number(args.count) || 0));
          const out = [];
          for (let i = 0; i < n; i++) {
            const v = await decImg(this.env, await s.get(`fbimg:${args.id}:${i}`));
            if (v) out.push(v);
          }
          return Response.json({ ok: true, images: out });
        }
        case "listFeedback": {
          const rows = await listAll(s, "fb:");
          const items = rows.map(([, v]) => v).sort((a, b) => (a.at < b.at ? 1 : -1));
          return Response.json({ ok: true, items });
        }
        case "delFeedback": {
          await s.delete("fb:" + args.id);
          for (let i = 0; i < 5; i++) await s.delete(`fbimg:${args.id}:${i}`);
          return Response.json({ ok: true });
        }
        case "addError": {
          const id = randToken(10);
          const item = {
            id,
            at: nowIso(),
            where: args.where || "server",
            path: args.path || "",
            method: args.method || "",
            message: String(args.message || "").slice(0, 300),
            detail: String(args.detail || "").slice(0, 900),
            agent: String(args.agent || "").slice(0, 120)
          };
          await s.put("err:" + id, item);
          const all = await listAll(s, "err:");
          if (all.length > 300) {
            const old = all.sort((a, b) => (a[1].at < b[1].at ? -1 : 1)).slice(0, all.length - 300);
            for (const [k] of old) await s.delete(k);
          }
          return Response.json({ ok: true, id });
        }
        case "listErrors": {
          const rows = await listAll(s, "err:");
          const items = rows.map(([, v]) => v).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 100);
          return Response.json({ ok: true, items });
        }
        case "delError": {
          await s.delete("err:" + args.id);
          return Response.json({ ok: true });
        }
        case "sinceGet": {
          const cur = await s.get("meta:since:" + String(args.name || "alert"));
          return Response.json({ ok: true, since: cur === undefined || cur === null ? null : String(cur) });
        }
        case "sinceSet": {
          await s.put("meta:since:" + String(args.name || "alert"), String(args.value));
          return Response.json({ ok: true, since: String(args.value) });
        }
        case "alertSince": {
          const cur = await s.get("meta:alert_since");
          if (args && args.set) {
            await s.put("meta:alert_since", String(args.set));
            return Response.json({ ok: true, since: String(args.set) });
          }
          return Response.json({ ok: true, since: cur === undefined || cur === null ? null : String(cur) });
        }
        case "formOnce": {
          const nonce = String(args.nonce || "").slice(0, 40);
          if (!nonce) return Response.json({ ok: false });
          const key = "form:" + nonce;
          const now = Date.now();
          const seen = await s.get(key);
          if (seen) return Response.json({ ok: true, fresh: false });
          await s.put(key, now);
          const lastPrune = await s.get("meta:formPrune") || 0;
          if (now - lastPrune > 36e5) {
            const keys = await listAll(s, "form:");
            for (const [k, v] of keys) {
              if (!v || now - Number(v) > 2 * 36e5) await s.delete(k);
            }
            await s.put("meta:formPrune", now);
          }
          return Response.json({ ok: true, fresh: true });
        }
        case "rate": {
          const key = "rate:" + args.key;
          const now = Date.now();
          let cur = await s.get(key);
          if (!cur || now > cur.reset) cur = { count: 0, reset: now + args.windowMs };
          if (args.peek) {
            const left = Math.max(0, Number(args.max || 0) - cur.count);
            return Response.json({ ok: true, allowed: cur.count < Number(args.max || 0), remaining: left, retryAfter: Math.max(0, cur.reset - now) });
          }
          cur.count += 1;
          await s.put(key, cur);
          const lastPrune = await s.get("meta:ratePrune") || 0;
          if (now - lastPrune > 6 * 36e5) {
            const keys = await listAll(s, "rate:");
            for (const [k, v] of keys) {
              if (!v || now > v.reset) await s.delete(k);
            }
            await s.put("meta:ratePrune", now);
          }
          const allowed = cur.count <= args.max;
          return Response.json({ ok: true, allowed, retryAfter: allowed ? 0 : Math.ceil((cur.reset - now) / 1e3) });
        }
        default:
          return Response.json({ ok: false, error: "unknown_op" }, { status: 400 });
      }
    } catch (err) {
      console.error("store op failed", op, String(err && err.message ? err.message : err));
      return Response.json({ ok: false, error: "server_error" }, { status: 500 });
    }
  }
};
__name(Store, "Store");

// src/index.js
var EDIT_WINDOW_MS = 60 * 60 * 1e3;
var SESSION_MS = 1 * 3600 * 1e3;
var NO_RE = /^SC-\d{4}-\d{4,5}$/;
var doCall = /* @__PURE__ */ __name(async (env, op, args) => {
  const res = await env.STORE.get(env.STORE.idFromName("main")).fetch("https://do.internal/op", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, args: args || {} })
  });
  return res.json();
}, "doCall");
var makeToken = /* @__PURE__ */ __name(async (env, device, keepExp) => {
  const keep = Number(keepExp) || 0;
  const exp = keep > Date.now() ? keep : Date.now() + SESSION_MS;
  const epoch = (await doCall(env, "epoch", {})).epoch || 0;
  // every token is bound to the device string it was issued for
  const dev = S(device).slice(0, 40) || "admin";
  return `${exp}.${await hmac(env.SIGN_SECRET, "admin|" + exp + "|" + epoch + "|" + dev)}.${epoch}`;
}, "makeToken");
var checkToken = /* @__PURE__ */ __name(async (env, header, device) => {
  const t = S(header).replace(/^Bearer\s+/i, "");
  const [exp, sig, ep] = t.split(".");
  if (!exp || !sig || !/^\d{10,16}$/.test(exp)) return false;
  if (Number(exp) < Date.now()) return false;
  const dev = S(device).slice(0, 40) || "admin";
  const want = await hmac(env.SIGN_SECRET, "admin|" + exp + "|" + (ep || 0) + "|" + dev);
  if (!safeEqual(sig, want)) return false;
  const st = await doCall(env, "epoch", { dev, exp: Number(exp) });
  if (st && st.revoked) return false;
  return Number(ep || 0) === Number(st ? st.epoch || 0 : 0);
}, "checkToken");
var verifySig = /* @__PURE__ */ __name(async (env, order) => {
  if (order.vkey) return (await hmac(env.QR_SECRET || env.SIGN_SECRET, "verify|" + order.no + "|" + order.vkey)).slice(0, 32);
  return (await hmac(env.SIGN_SECRET, "verify|" + order.no)).slice(0, 32);
}, "verifySig");
function qrData(text) {
  const qr = (0, import_qrcode_generator.default)(0, "H");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const matrix = [];
  for (let r = 0; r < n; r++) {
    let row = "";
    for (let c = 0; c < n; c++) row += qr.isDark(r, c) ? "1" : "0";
    matrix.push(row);
  }
  return { size: n, matrix };
}
__name(qrData, "qrData");
var editUntil = /* @__PURE__ */ __name((o) => new Date(Date.parse(o.created_at) + EDIT_WINDOW_MS).toISOString(), "editUntil");
var editable = /* @__PURE__ */ __name((o) => o.status === "pending" && Date.now() < Date.parse(o.created_at) + EDIT_WINDOW_MS, "editable");
var publicOrder = /* @__PURE__ */ __name((o) => ({
  no: o.no,
  ref: o.ref,
  status: o.status,
  created_at: o.created_at,
  paid_at: o.paid_at,
  delivered_at: o.delivered_at || null,
  name: o.name,
  code: o.code,
  method: o.method,
  pay_plan: o.pay_plan === "half" ? "half" : "full",
  paid_now: o.paid_now != null ? o.paid_now : o.price,
  due_later: o.due_later != null ? o.due_later : 0,
  phone: o.phone,
  transfer: o.transfer,
  size: o.size,
  sleeves: o.sleeves,
  labcoat: o.labcoat,
  year: o.year,
  price: o.price,
  items: (o.items || []).length ? o.items : null,
  updated_at: o.updated_at || null,
  edits: (o.edits || []).length,
  edit_until: editUntil(o),
  editable: editable(o)
}), "publicOrder");
/* every time a limit actually stops someone, count it for the day and leave one line in the
   panel's error list (at most once every 6 hours per limit), so a trip is visible, not silent */
var limitHit = async (env, name, detail) => {
  try { await doCall(env, "metric", { day: new Date().toISOString().slice(0, 10), event: "limit_" + name }); } catch (e) {}
  try {
    const once = await doCall(env, "rate", { key: "limitalert:" + name, max: 1, windowMs: 6 * 36e5 });
    if (once.allowed) {
      await doCall(env, "addError", {
        where: "server", path: "/limit/" + name, method: "POST",
        message: "\u062d\u062f \u0627\u062a\u0644\u0645\u0633: " + name,
        detail: String(detail || "").slice(0, 200)
      });
    }
  } catch (e) {}
};
var notify = (env, ctx, text) => {
  const send = async () => {
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
    try {
      await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
      });
    } catch (e) {
      console.error("telegram failed", String(e && e.message ? e.message : e));
    }
  };
  if (ctx && ctx.waitUntil) ctx.waitUntil(send());
  else send();
};
var verifyTurnstile = async (env, token, ip) => {
  // fail closed: no secret or no token means no entry
  if (!env.TURNSTILE_SECRET) return false;
  const t = S(token);
  if (!t) return false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: t, remoteip: ip });
      const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
      const data = await res.json();
      return !!data.success;
    } catch (e) {
      if (attempt === 0) { await new Promise((r) => setTimeout(r, 300)); continue; }
      const msg = String(e && e.message ? e.message : e);
      console.error("turnstile unreachable", msg);
      try {
        await doCall(env, "addError", { where: "server", path: "/turnstile", method: "POST", message: "turnstile unreachable", detail: msg.slice(0, 400) });
      } catch (e2) {}
      return "unavailable";
    }
  }
  return false;
};
var FORM_TOKEN_MS = 30 * 60 * 1e3;
var FORM_MIN_MS = 4e3;
var formSig = async (env, ts, nonce) => (await hmac(env.SIGN_SECRET, "form|" + ts + "|" + nonce)).slice(0, 32);
var issueFormToken = async (env) => {
  const ts = Date.now();
  const nonce = crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  return { token: `${ts}.${nonce}.${await formSig(env, ts, nonce)}`, min_ms: FORM_MIN_MS };
};
var checkFormToken = async (env, token) => {
  const parts = S(token).split(".");
  if (parts.length !== 3) return { ok: false, reason: "missing" };
  const [ts, nonce, sig] = parts;
  if (!/^\d{10,16}$/.test(ts) || !/^[a-f0-9]{8,32}$/i.test(nonce) || !/^[a-f0-9]{8,40}$/i.test(sig)) return { ok: false, reason: "missing" };
  const age = Date.now() - Number(ts);
  if (age < 0 || age > FORM_TOKEN_MS) return { ok: false, reason: "expired" };
  if (age < FORM_MIN_MS) return { ok: false, reason: "too_fast" };
  if (!safeEqual(sig, await formSig(env, ts, nonce))) return { ok: false, reason: "missing" };
  const used = await doCall(env, "formOnce", { nonce });
  if (!used.ok || !used.fresh) return { ok: false, reason: "used" };
  return { ok: true, age };
};
var deviceKey = async (request, env) => {
  // keyed on server-visible facts only: a client-supplied device id could be rotated to reset the limit
  const ua = S(request.headers.get("User-Agent")) + "|" + S(request.headers.get("Accept-Language"));
  return "ua:" + (await hmac(env.SIGN_SECRET, clientIp(request) + "|" + ua)).slice(0, 20);
};
var originAllowed = (request, strict) => {
  const o = request.headers.get("Origin");
  if (!o) return !strict;
  return ALLOWED_ORIGINS.includes(o);
};
var alertPage = (url, rows) => {
  const total = rows.length;
  const rawLimit = Number(url.searchParams.get("limit"));
  const limit = rawLimit > 0 ? Math.min(1000, Math.floor(rawLimit)) : Math.max(total, 1);
  const offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset")) || 0));
  return { total, offset, limit, page: rows.slice(offset, offset + limit) };
};
var alertsKeyOk = (request, url, env) => {
  if (!env.ALERT_KEY) return false;
  const hdr = S(request.headers.get("X-Alerts-Key"));
  if (!hdr) return false;
  return safeEqual(hdr, env.ALERT_KEY);
};
var csvCell = (v) => {
  let s = String(v == null ? "" : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
var csvOf = (orders) => {
  const head = ["رقم الطلب", "الكود الجامعي", "الاسم", "الهاتف", "الفرقة", "المقاس", "الأكمام", "الطلب", "الإجمالي", "طريقة السداد", "المدفوع الآن", "المتبقي", "طريقة الدفع", "رقم التحويل", "الحالة", "التاريخ", "تأكيد الدفع", "التسليم"];
  const rows = orders.map((o) => [
    o.no,
    o.code,
    o.name,
    o.phone,
    o.year,
    o.size,
    o.sleeves === "with" ? "بأكمام" : "بدون أكمام",
    o.labcoat ? "سكرب + بالطو" : "سكرب فقط",
    o.price,
    o.pay_plan === "half" ? "ديبوزيت نصف المبلغ" : "المبلغ كامل",
    o.paid_now != null ? o.paid_now : o.price,
    o.due_later != null ? o.due_later : 0,
    o.method,
    o.transfer,
    o.status,
    o.created_at,
    o.paid_at || "",
    o.delivered_at || ""
  ]);
  return "\uFEFF" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
};
var src_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const origin = request.headers.get("Origin") || "";
    const method = request.method;
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    try {
      if (path === "/" || path === "/api/config") {
        return json({
          ok: true,
          store: STORE_NAME,
          store_ar: STORE_NAME_AR,
          subtitle: SUBTITLE,
          tagline: TAGLINE,
          site: SITE_URL,
          phone: CONTACT_PHONE,
          contact_display: CONTACT_DISPLAY,
          pay_number: PAY_NUMBER,
          pay_number_display: PAY_NUMBER_DISPLAY,
          prices: PRICES,
          sizes: SIZES,
          years: YEARS,
          turnstile_site_key: env.TURNSTILE_SITE_KEY || null
        }, 200, origin);
      }
      if (path.indexOf("/api/alerts/") === 0) {
        const ipA = clientIp(request);
        const rlA = await doCall(env, "rate", { key: "alerts:ip:" + ipA, max: 120, windowMs: 36e5 });
        if (!rlA.allowed) return json({ ok: false, error: "rate_limited", retry_after: rlA.retryAfter }, 429, origin);
      }
      if (path === "/api/alerts/new" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const cur = await doCall(env, "alertSince", {});
        let since = cur.since || null;
        if (!since) {
          since = new Date().toISOString();
          await doCall(env, "alertSince", { set: since });
        }
        const list = await doCall(env, "list", { all: true });
        const fresh = (list.orders || []).filter((o) => (o.created_at || "") > since);
        fresh.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
        const pgNew = alertPage(url, fresh);
        return json({
          ok: true,
          since,
          count: pgNew.total,
          total: pgNew.total,
          offset: pgNew.offset,
          limit: pgNew.limit,
          orders: pgNew.page.map((o) => ({
            no: o.no,
            name: o.name,
            code: o.code,
            phone: o.phone,
            size: o.size,
            sleeves: o.sleeves,
            labcoat: !!o.labcoat,
            price: o.price,
            status: o.status,
            created_at: o.created_at
          }))
        }, 200, origin);
      }
      if (path === "/api/alerts/feedback" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const cur = await doCall(env, "sinceGet", { name: "feedback" });
        let since = cur.since || null;
        if (!since) {
          since = new Date().toISOString();
          await doCall(env, "sinceSet", { name: "feedback", value: since });
        }
        const out = await doCall(env, "listFeedback", {});
        const fresh = (out.items || []).filter((f) => (f.at || "") > since);
        const pgFb = alertPage(url, fresh);
        return json({ ok: true, since, count: pgFb.total, total: pgFb.total, offset: pgFb.offset, limit: pgFb.limit, items: pgFb.page }, 200, origin);
      }
      if (path === "/api/alerts/feedback/ack" && method === "POST") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const upTo = S(body.up_to).slice(0, 40);
        if (!upTo) return json({ ok: false, error: "missing_up_to" }, 422, origin);
        const out = await doCall(env, "sinceSet", { name: "feedback", value: upTo });
        return json({ ok: true, since: out.since || upTo }, 200, origin);
      }
      if (path === "/api/alerts/errors" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const cur = await doCall(env, "sinceGet", { name: "errors" });
        let since = cur.since || null;
        if (!since) {
          since = new Date().toISOString();
          await doCall(env, "sinceSet", { name: "errors", value: since });
        }
        const out = await doCall(env, "listErrors", {});
        const fresh = (out.items || []).filter((f) => (f.at || "") > since);
        const pgErr = alertPage(url, fresh);
        return json({ ok: true, since, count: pgErr.total, total: pgErr.total, offset: pgErr.offset, limit: pgErr.limit, items: pgErr.page }, 200, origin);
      }
      if (path === "/api/alerts/errors/ack" && method === "POST") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const upTo = S(body.up_to).slice(0, 40);
        if (!upTo) return json({ ok: false, error: "missing_up_to" }, 422, origin);
        const out = await doCall(env, "sinceSet", { name: "errors", value: upTo });
        return json({ ok: true, since: out.since || upTo }, 200, origin);
      }
      if (path === "/api/alerts/export" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const list = await doCall(env, "list", { all: true });
        const rows = (list.orders || []).slice().sort((a, b) => (a.no < b.no ? 1 : -1));
        const fields = ["no", "created_at", "status", "paid_at", "delivered_at", "delivered_by", "name", "phone", "code", "year", "size", "sleeves", "labcoat", "items", "method", "transfer", "price"];
        const flat = (o) => ({
          ...Object.fromEntries(fields.filter((f) => f !== "items").map((f) => [f, o[f] == null ? "" : o[f]])),
          items: (o.items || []).map((it) => `${it.size}/${it.sleeves === "with" ? "with" : "without"}/${it.labcoat ? "coat" : "scrub"}`).join(" + ")
        });
        const format = S(url.searchParams.get("format")).toLowerCase();
        if (format === "csv") {
          const head = fields.join(",");
          const cell = csvCell;
          const body = rows.map((o) => { const f = flat(o); return fields.map((k) => cell(f[k])).join(","); }).join("\n");
          return new Response("\ufeff" + head + "\n" + body, {
            status: 200,
            headers: {
              "Content-Type": "text/csv; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "Content-Disposition": `attachment; filename="mg-scrub-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
              "Cache-Control": "no-store",
              ...corsHeaders(origin)
            }
          });
        }
        return json({ ok: true, generated_at: new Date().toISOString(), count: rows.length, orders: rows.map(flat) }, 200, origin);
      }
      if (path === "/api/alerts/overdue" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const hours = Math.min(720, Math.max(1, Number(url.searchParams.get("hours")) || 24));
        const list = await doCall(env, "list", { all: true });
        const cut = Date.now() - hours * 3600e3;
        const late = (list.orders || [])
          .filter((o) => (o.status || "pending") === "pending" && !o.paid_at && Date.parse(o.created_at || 0) < cut)
          .map((o) => ({
            no: o.no,
            name: o.name,
            code: o.code,
            phone: o.phone,
            size: o.size,
            price: o.price,
            created_at: o.created_at,
            hours_waiting: Math.round((Date.now() - Date.parse(o.created_at || 0)) / 3600e3)
          }))
          .sort((a, b) => b.hours_waiting - a.hours_waiting);
        return json({ ok: true, hours, count: late.length, orders: late }, 200, origin);
      }
      if (path === "/api/alerts/summary" && method === "GET") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const day = S(url.searchParams.get("day")) || new Date().toISOString().slice(0, 10);
        const list = await doCall(env, "list", { all: true });
        const orders = list.orders || [];
        const created = orders.filter((o) => String(o.created_at || "").slice(0, 10) === day);
        const confirmed = orders.filter((o) => String(o.paid_at || "").slice(0, 10) === day || (!o.paid_at && String(o.delivered_at || "").slice(0, 10) === day));
        const bySize = {};
        for (const o of created) bySize[o.size] = (bySize[o.size] || 0) + 1;
        return json({
          ok: true,
          day,
          created: created.length,
          pending_created: created.filter((o) => (o.status || "pending") === "pending").length,
          unpaid_created: created.filter((o) => o.status === "unpaid").length,
          paid_created: created.filter((o) => o.status === "paid" || o.delivered_at).length,
          confirmed_today: confirmed.length,
          money_confirmed_today: confirmed.reduce((sum, o) => sum + (Number(o.price) || 0), 0),
          by_size: bySize
        }, 200, origin);
      }
      if (path === "/api/alerts/ack" && method === "POST") {
        if (!env.ALERT_KEY) return json({ ok: false, error: "not_configured" }, 409, origin);
        if (!alertsKeyOk(request, url, env)) return json({ ok: false, error: "forbidden" }, 403, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const upTo = S(body.up_to).slice(0, 40);
        if (!upTo) return json({ ok: false, error: "missing_up_to" }, 422, origin);
        const out = await doCall(env, "alertSince", { set: upTo });
        return json({ ok: true, since: out.since || upTo }, 200, origin);
      }
      if (path === "/api/push/key" && method === "GET") {
        return json({ ok: true, key: pushPublicKey(env) }, 200, origin);
      }
      if (path === "/api/form-token" && method === "GET") {
        if (!originAllowed(request)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "formtok:ip:" + ip, max: 1200, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        const out = await issueFormToken(env);
        return json({ ok: true, token: out.token, min_ms: out.min_ms }, 200, origin);
      }
      if (path === "/api/orders" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        /* one college network shares a single public IP: 900 students ordering at once must
           never hit this. The per-device daily cap and Turnstile are the real abuse guards */
        const rlIp = await doCall(env, "rate", { key: "order:ip:" + ip, max: 4000, windowMs: 36e5 });
        if (!rlIp.allowed) { await limitHit(env, "order_ip", "ip=" + ip); return json({ ok: false, error: "rate_limited", retry_after: rlIp.retryAfter }, 429, origin); }
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        if (S(body.website) || S(body.hp) || S(body.company)) {
          return json({ ok: false, error: "rejected", message: "\u062a\u0639\u0630\u0651\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628\u060c \u0627\u0639\u0645\u0644 \u062a\u062d\u062f\u064a\u062b \u0644\u0644\u0635\u0641\u062d\u0629 \u0648\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a." }, 400, origin);
        }
        const rejLog = async (reason, extra) => {
          try {
            const once = await doCall(env, "rate", { key: "rejlog:" + reason, max: 1, windowMs: 6e5 });
            if (!once.allowed) return;
            await doCall(env, "addError", { where: "server", path: "/order/reject", method: "POST", message: "رفض طلب: " + reason, detail: String(extra || "").slice(0, 200), agent: S(request.headers.get("User-Agent")).slice(0, 120) });
          } catch (e) {}
        };
        const ft = await checkFormToken(env, body.form_token);
        if (!ft.ok) {
          await rejLog("form_" + ft.reason, "age=" + (Date.now() - Number(S(body.form_token).split(".")[0] || 0)) + "ms");
          if (ft.reason === "too_fast") {
            return json({ ok: false, error: "too_fast", message: "\u0627\u0633\u062a\u0646\u0649 \u0644\u062d\u0638\u0629 \u0635\u063a\u064a\u0631\u0629 \u0648\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a." }, 429, origin);
          }
          return json({ ok: false, error: "form_expired", message: "\u0627\u0646\u062a\u0647\u062a \u0635\u0644\u0627\u062d\u064a\u0629 \u0627\u0644\u0635\u0641\u062d\u0629\u060c \u0627\u0639\u0645\u0644 \u062a\u062d\u062f\u064a\u062b \u0644\u0644\u0635\u0641\u062d\u0629 \u0648\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a." }, 403, origin);
        }
        const { errors, clean } = validateOrder(body || {});
        if (Object.keys(errors).length) return json({ ok: false, errors }, 422, origin);
        const tsr = await verifyTurnstile(env, body.turnstile, ip);
        if (tsr === "unavailable") { await rejLog("turnstile_unavailable", "ip=" + ip); return json({ ok: false, error: "service_busy", message: "\u0627\u0644\u062e\u062f\u0645\u0629 \u0645\u0634\u063a\u0648\u0644\u0629\u060c \u062c\u0631\u0651\u0628 \u0628\u0639\u062f \u0642\u0644\u064a\u0644" }, 503, origin); }
        if (!tsr) {
          /* the widget sometimes cannot issue a token on a phone (in-app browser, weak
             network). A real student must not lose the order for that: allow a few such
             submissions per IP per hour, log every one, and keep every other guard. */
          const soft = await doCall(env, "rate", { key: "tssoft:ip:" + ip, max: 3, windowMs: 36e5 });
          if (!soft.allowed) {
            await rejLog("turnstile_failed", "ip=" + ip + " empty=" + (S(body.turnstile) ? 0 : 1));
            return json({ ok: false, error: "turnstile_failed" }, 403, origin);
          }
          await rejLog("turnstile_soft", "ip=" + ip + " empty=" + (S(body.turnstile) ? 0 : 1));
        }
        const dev = await deviceKey(request, env);
        const subs = [
          { key: "order:ipok:" + ip, max: 4000, windowMs: 36e5 },
          { key: "order:devok:" + dev, max: 5, windowMs: 864e5 },
          { key: "order:all", max: 6000, windowMs: 36e5 }
        ];
        for (const c of subs) {
          const r = await doCall(env, "rate", { key: c.key, max: c.max, windowMs: c.windowMs, peek: true });
          if (!r.allowed) {
            const which = c.key.indexOf("devok") >= 0 ? "order_device" : c.key.indexOf("ipok") >= 0 ? "order_ip_ok" : "order_all";
            await limitHit(env, which, c.key.indexOf("devok") >= 0 ? "device=" + dev : "ip=" + ip);
            return json({ ok: false, error: "rate_limited", retry_after: r.retryAfter }, 429, origin);
          }
        }
        const rlCode = await doCall(env, "rate", { key: "order:code:" + clean.code, max: 8, windowMs: 36e5 });
        if (!rlCode.allowed) { await limitHit(env, "order_code", "code=" + String(clean.code).slice(0, 4) + "***"); await rejLog("code_limit", "retry=" + rlCode.retryAfter); return json({ ok: false, error: "rate_limited", retry_after: rlCode.retryAfter }, 429, origin); }
        const price = (clean.items && clean.items.length ? clean.items : [{ labcoat: clean.labcoat }])
          .reduce((sum, it) => sum + (it.labcoat ? PRICES.coat : PRICES.scrub), 0);
        const today = new Date().toISOString().slice(0, 10);
        // one indexed lookup instead of reading every order on every submission
        const sameDay = await doCall(env, "daycodeCheck", { code: clean.code, day: today });
        if (sameDay && sameDay.no) {
          await rejLog("code_used_today", "no=" + sameDay.no);
          return json({ ok: false, error: "code_used_today", existing: { no: sameDay.no, created_at: sameDay.created_at }, errors: { code: `هذا الكود الجامعي مسجَّل اليوم في الطلب ${sameDay.no}. افتح «تتبّع طلب» وابحث برقم الموبايل والكود لمتابعته، أو تواصل مع خدمة العملاء.` } }, 409, origin);
        }
        const created = await doCall(env, "create", { order: { ...clean, price } });
        if (!created.ok) {
          if (created.error === "code_used") {
            return json({ ok: false, error: "code_used", errors: { code: "هذا الكود الجامعي مسجَّل بطلب سابق. يُرجى التواصل مع خدمة العملاء لتسوية الأمر." } }, 409, origin);
          }
          return json({ ok: false, error: "server_error" }, 500, origin);
        }
        const order = created.order;
        for (const c of subs) {
          try { await doCall(env, "rate", { key: c.key, max: c.max, windowMs: c.windowMs }); } catch {}
        }
        await doCall(env, "metric", { day: new Date().toISOString().slice(0, 10), event: "order" });
        if (ctx && ctx.waitUntil) {
          ctx.waitUntil(pushAll(env, ctx, {
            title: "طلب جديد",
            body: `${order.name} · ${order.price} ج.م · ${order.no}`,
            url: "/admin/orders?tab=pending",
            tag: "mg-order-" + order.no,
          }));
        } else {
          pushAll(env, ctx, { title: "طلب جديد", body: `${order.name} · ${order.price} ج.م · ${order.no}`, url: "/admin/orders?tab=pending", tag: "mg-order-" + order.no });
        }
        notify(env, ctx, `طلب جديد ${order.no}\n${order.name} · ${order.code}\n${(order.items || [{ size: order.size, sleeves: order.sleeves, labcoat: order.labcoat }]).map((it) => `${it.size} · ${it.sleeves === "with" ? "بأكمام" : "بدون"} · ${it.labcoat ? "سكرب + بالطو" : "سكرب"}`).join("\n")} · ${order.price} ج.م${order.pay_plan === "half" ? `\nديبوزيت: ${order.paid_now} ج.م الآن · الباقي ${order.due_later} ج.م عند الاستلام` : ""}`);
        const sig = await verifySig(env, order);
        return json({
          ok: true,
          order: publicOrder(order),
          verify_url: `${WORKER_URL}/v/${order.no}.${sig}`,
          qr: qrData(`${WORKER_URL}/v/${order.no}.${sig}`),
          phone: CONTACT_PHONE,
          contact_display: CONTACT_DISPLAY
        }, 200, origin);
      }
      if (path === "/api/orders/lookup" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        /* the page-open health check has its own bucket: it must never use up a student's searches */
        if (body && body.probe) {
          const rlProbe = await doCall(env, "rate", { key: "probe:ip:" + ip, max: 2000, windowMs: 36e5 });
          if (!rlProbe.allowed) { await limitHit(env, "probe_ip", "ip=" + ip); return json({ ok: false, error: "rate_limited", retry_after: rlProbe.retryAfter }, 429, origin); }
          const v = await doCall(env, "version", {});
          if (!v || v.ver == null) return json({ ok: false, error: "service_busy" }, 503, origin);
          return json({ ok: true, svc: "up" }, 200, origin);
        }
        /* a status poll from an open tracking page is not a search: it has its own, much
           larger bucket so 900 students on one college IP can keep their page open */
        const isPoll = !!(body && body.w);
        const rl = isPoll
          ? await doCall(env, "rate", { key: "poll:ip:" + ip, max: 60000, windowMs: 36e5 })
          : await doCall(env, "rate", { key: "lookup:ip:" + ip, max: 6000, windowMs: 36e5 });
        if (!rl.allowed) { await limitHit(env, isPoll ? "poll_ip" : "lookup_ip", "ip=" + ip); return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin); }
        const no = S(body.no).toUpperCase();
        const ref = normRef(body.ref);
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!NO_RE.test(no) || ref.length < 6 || !CODE_RE.test(code)) return json({ ok: false, error: "not_found" }, 404, origin);
        const got = await doCall(env, "get", { no, ref });
        if (!got.ok || String(got.order.code || "") !== code) return json({ ok: false, error: "not_found" }, 404, origin);
        await doCall(env, "metric", { day: new Date().toISOString().slice(0, 10), event: "lookup" });
        const sig = await verifySig(env, got.order);
        const vurl = `${WORKER_URL}/v/${no}.${sig}`;
        return json({
          ok: true,
          order: publicOrder(got.order),
          verify_url: vurl,
          qr: qrData(vurl),
          phone: CONTACT_PHONE,
          contact_display: CONTACT_DISPLAY
        }, 200, origin);
      }
      if (path === "/api/feedback" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "fb:ip:" + ip, max: 30, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const tsr2 = await verifyTurnstile(env, body && body.turnstile, ip);
        if (tsr2 === "unavailable") return json({ ok: false, error: "service_busy", message: "\u0627\u0644\u062e\u062f\u0645\u0629 \u0645\u0634\u063a\u0648\u0644\u0629\u060c \u062c\u0631\u0651\u0628 \u0628\u0639\u062f \u0642\u0644\u064a\u0644" }, 503, origin);
        if (!tsr2) return json({ ok: false, error: "turnstile_failed" }, 403, origin);
        const message = S(body.message).slice(0, 1000);
        if (message.length < 5) return json({ ok: false, error: "too_short" }, 422, origin);
        const name = S(body.name).slice(0, 70);
        const phone = S(body.phone).replace(/[\s-]/g, "").slice(0, 15);
        const orderNo = S(body.order_no).toUpperCase().slice(0, 20);
        const kind = body.kind === "complaint" ? "complaint" : "question";
        const rawImgs = Array.isArray(body.images) ? body.images.slice(0, 5) : [];
        const images = [];
        for (const raw of rawImgs) {
          const one = typeof raw === "string" ? raw : "";
          if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(one)) return json({ ok: false, error: "bad_image" }, 422, origin);
          if (one.length > MAX_IMAGE_CHARS) return json({ ok: false, error: "image_too_big" }, 422, origin);
          if (!sniffImage(one)) return json({ ok: false, error: "bad_image" }, 422, origin);
          images.push(one);
        }
        const out = await doCall(env, "addFeedback", { kind, name, phone, order_no: orderNo, message, images });
        notify(env, ctx, `رسالة جديدة من الطالب (${kind === "complaint" ? "شكوى" : "استفسار"})\n${name || "بدون اسم"}${phone ? " · " + phone : ""}${orderNo ? " · " + orderNo : ""}\n${message.slice(0, 200)}${images.length ? `\n· ${images.length} صور مرفقة` : ""}`);
        return json({ ok: true, id: out.id || null }, 200, origin);
      }
      if (path === "/api/errors" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "err:ip:" + ip, max: 5, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false }, 200, origin);
        const rlAllErr = await doCall(env, "rate", { key: "err:all", max: 100, windowMs: 36e5 });
        if (!rlAllErr.allowed) return json({ ok: false }, 200, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false }, 200, origin);
        }
        await doCall(env, "addError", {
          where: "browser",
          path: S(body.page).slice(0, 120),
          message: S(body.message),
          detail: S(body.stack),
          agent: S(request.headers.get("User-Agent"))
        });
        return json({ ok: true }, 200, origin);
      }
      if (path === "/api/metrics" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "metrics:ip:" + ip, max: 120, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const event = S(body.event);
        if (!["view", "lookup"].includes(event)) return json({ ok: false, error: "bad_event" }, 422, origin);
        const day = new Date().toISOString().slice(0, 10);
        await doCall(env, "metric", { day, event });
        return json({ ok: true }, 200, origin);
      }
      if (path === "/api/orders/find" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
                const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "find:ip:" + ip, max: 3000, windowMs: 36e5 });
        if (!rl.allowed) { await limitHit(env, "find_ip", "ip=" + ip); return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin); }
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const phone = S(body.phone).replace(/[\s-]/g, "");
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!/^01\d{9}$/.test(phone) || !CODE_RE.test(code)) return json({ ok: false, error: "not_found" }, 404, origin);
        /* the phone and the university code are known to classmates: the student's own name is
           what turns a hit into a reference number, so a code search cannot read a stranger's order */
        const wantName = normName(body.name);
        if (wantName.length < 2) return json({ ok: false, error: "name_required", message: "\u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0643\u0645\u0627 \u0647\u0648 \u0641\u064a \u0627\u0644\u0643\u0644\u064a\u0629" }, 400, origin);
        const rlPhone = await doCall(env, "rate", { key: "find:phone:" + phone, max: 5, windowMs: 36e5 });
        if (!rlPhone.allowed) { await limitHit(env, "find_phone", "phone=" + phone.slice(0, 6) + "***"); return json({ ok: false, error: "rate_limited", retry_after: rlPhone.retryAfter }, 429, origin); }
        const list = await doCall(env, "list", { all: true });
        const hits = (list.orders || []).filter((o) => String(o.phone || "") === phone && String(o.code || "") === code && nameMatches(wantName, o.name));
        if (!hits.length) {
          try {
            const miss = await doCall(env, "rate", { key: "findfail:" + phone, max: 3, windowMs: 36e5 });
            if (!miss.allowed) {
              const once = await doCall(env, "rate", { key: "findalert:" + phone, max: 1, windowMs: 6 * 36e5 });
              if (once.allowed) notify(env, ctx, `\u0645\u062d\u0627\u0648\u0644\u0627\u062a \u0628\u062d\u062b \u0641\u0627\u0634\u0644\u0629 \u0645\u062a\u0643\u0631\u0631\u0629\n\u0631\u0642\u0645: ${phone}\nIP: ${ip}`);
            }
          } catch {}
          return json({ ok: false, error: "not_found" }, 404, origin);
        }
        return json({
          ok: true,
          count: hits.length,
          orders: hits.map((o) => ({ no: o.no, ref: o.ref, status: o.status, created_at: o.created_at }))
        }, 200, origin);
      }
      if (path === "/api/orders/receipt-token" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "rtok:ip:" + ip, max: 4000, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const no = S(body.no).toUpperCase();
        const ref = normRef(body.ref);
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!NO_RE.test(no) || ref.length < 6 || !CODE_RE.test(code)) return json({ ok: false, error: "not_found" }, 404, origin);
        const got = await doCall(env, "get", { no, ref });
        if (!got.ok || String(got.order.code || "") !== code) return json({ ok: false, error: "not_found" }, 404, origin);
        const exp = Date.now() + 36e5;
        const sig = (await hmac(env.SIGN_SECRET, "receipt|" + no + "|" + exp)).slice(0, 32);
        return json({ ok: true, token: no + "." + exp + "." + sig, expires_in: 3600 }, 200, origin);
      }
      if (path === "/api/orders/receipt" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "rcpt:ip:" + ip, max: 120, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const parts = S(body.token).split(".");
        if (parts.length !== 3) return json({ ok: false, error: "not_found" }, 404, origin);
        const [rno, rexp, rsig] = parts;
        if (!NO_RE.test(rno) || !/^\d{10,16}$/.test(rexp)) return json({ ok: false, error: "not_found" }, 404, origin);
        if (Number(rexp) < Date.now()) return json({ ok: false, error: "expired" }, 401, origin);
        const want = (await hmac(env.SIGN_SECRET, "receipt|" + rno + "|" + rexp)).slice(0, 32);
        if (!safeEqual(rsig, want)) return json({ ok: false, error: "not_found" }, 404, origin);
        const full = await doCall(env, "adminGet", { no: rno });
        if (!full.ok) return json({ ok: false, error: "not_found" }, 404, origin);
        const order = full.order;
        const vsig = await verifySig(env, order);
        const vurl = `${WORKER_URL}/v/${order.no}.${vsig}`;
        return json({
          ok: true,
          order: publicOrder(order),
          verify_url: vurl,
          qr: qrData(vurl),
          phone: CONTACT_PHONE,
          contact_display: CONTACT_DISPLAY
        }, 200, origin);
      }
      if (path === "/api/orders/handover" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
                const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "handover:ip:" + ip, max: 120, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const no = S(body.no).toUpperCase();
        const ref = normRef(body.ref);
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!NO_RE.test(no) || ref.length < 6 || !CODE_RE.test(code)) return json({ ok: false, error: "not_found" }, 404, origin);
        const got = await doCall(env, "get", { no, ref });
        if (!got.ok || String(got.order.code || "") !== code) return json({ ok: false, error: "not_found" }, 404, origin);
        if (!["paid", "ready", "delivered"].includes(got.order.status)) {
          return json({ ok: false, error: "not_paid", message: "\u0643\u0648\u062f \u0627\u0644\u062a\u0633\u0644\u064a\u0645 \u064a\u0638\u0647\u0631 \u0628\u0639\u062f \u062a\u0623\u0643\u064a\u062f \u0627\u0644\u062f\u0641\u0639" }, 409, origin);
        }
        return json({ ok: true, delivery_code: got.order.delivery_code || null }, 200, origin);
      }
      if (path.startsWith("/v/")) {
        const token = decodeURIComponent(path.slice(3));
        const [no, sig] = token.split(".");
        if (!no || !sig || !NO_RE.test(no)) return html(verifyPage(null, false), 404);
        const full = await doCall(env, "adminGet", { no });
        if (!full.ok) return html(verifyPage(null, false), 404);
        const expected = await verifySig(env, full.order);
        if (!safeEqual(sig, expected)) return html(verifyPage(null, false), 404);
        return html(verifyPage(full.order, true), 200);
      }
      if (path === "/api/orders/report" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
                const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "report:ip:" + ip, max: 5, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!CODE_RE.test(code)) return json({ ok: false, error: "bad_code" }, 422, origin);
        const phone = S(body.phone).replace(/[\s-]/g, "");
        if (phone && !/^01\d{9}$/.test(phone)) return json({ ok: false, error: "bad_phone" }, 422, origin);
        const note = S(body.note).slice(0, 300);
        const out = await doCall(env, "addReport", { code, phone, note });
        notify(env, ctx, `بلاغ عن كود مسجَّل: ${code}${phone ? " · " + phone : ""}${note ? "\n" + note : ""}`);
        return json({ ok: true, id: out.id || null }, 200, origin);
      }
      if (path === "/api/orders/edit" && method === "POST") {
        if (!originAllowed(request, true)) return json({ ok: false, error: "bad_origin" }, 403, origin);
                const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "edit:ip:" + ip, max: 1500, windowMs: 36e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const no = S(body.no).toUpperCase();
        const ref = normRef(body.ref);
        const code = S(body.code).replace(/[\s-]/g, "");
        if (!NO_RE.test(no) || ref.length < 6 || !CODE_RE.test(code)) return json({ ok: false, error: "not_found" }, 404, origin);
        const got = await doCall(env, "get", { no, ref });
        if (!got.ok || String(got.order.code || "") !== code) return json({ ok: false, error: "not_found" }, 404, origin);
        if (got.order.status !== "pending") return json({ ok: false, error: "locked" }, 409, origin);
        if (!editable(got.order)) return json({ ok: false, error: "edit_window_closed" }, 409, origin);
        const planIn = S((body || {}).pay_plan) || S(got.order.pay_plan) || "full";
        const { errors, clean, image } = validateEdit({ ...(body || {}), pay_plan: planIn });
        if (Object.keys(errors).length) return json({ ok: false, errors }, 422, origin);
        const stored = got.order;
        const baseItems = Array.isArray(stored.items) && stored.items.length
          ? stored.items.map((it) => ({ size: it.size, sleeves: it.sleeves, labcoat: !!it.labcoat }))
          : [{ size: stored.size, sleeves: stored.sleeves, labcoat: !!stored.labcoat }];
        const nextItems = baseItems.map((it, i) => i === 0
          ? { size: clean.size, sleeves: clean.sleeves, labcoat: clean.labcoat }
          : it);
        const price = nextItems.reduce((sum, it) => sum + (it.labcoat ? PRICES.coat : PRICES.scrub), 0);
        const upd = await doCall(env, "update", { no, ref, changes: clean, items: nextItems, price, image, windowMs: EDIT_WINDOW_MS });
        if (!upd.ok) {
          const st = upd.error === "not_found" ? 404 : 409;
          return json({ ok: false, error: upd.error }, st, origin);
        }
        const order = upd.order;
        const sig = await verifySig(env, order);
        return json({
          ok: true,
          changed: upd.changed,
          order: publicOrder(order),
          verify_url: `${WORKER_URL}/v/${order.no}.${sig}`,
          qr: qrData(`${WORKER_URL}/v/${order.no}.${sig}`),
          phone: CONTACT_PHONE,
          contact_display: CONTACT_DISPLAY
        }, 200, origin);
      }
      if (path === "/api/admin/setup" && method === "POST") {
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "setup:ip:" + ip, max: 5, windowMs: 9e5 });
        if (!rl.allowed) return json({ ok: false, error: "rate_limited", retry_after: rl.retryAfter }, 429, origin);
        const already = await doCall(env, "credential", {});
        if (already.ok && already.credential) return json({ ok: false, error: "already_configured" }, 409, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        if (!env.ADMIN_SETUP_KEY || !safeEqual(S(body.setup_key), env.ADMIN_SETUP_KEY)) return json({ ok: false, error: "forbidden" }, 403, origin);
        const pw = S(body.password);
        if (pw.length < 10 || pw.length > 100) return json({ ok: false, error: "weak_password" }, 422, origin);
        const salt = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
        const hash = await pbkdf2(pw, salt, PBKDF2_ITER);
        await doCall(env, "setCredential", { salt, hash, iter: PBKDF2_ITER });
        await doCall(env, "epoch", { bump: true });
        return json({ ok: true }, 200, origin);
      }
      if (path === "/api/admin/login" && method === "POST") {
        const ip = clientIp(request);
        const rl = await doCall(env, "rate", { key: "login:ip:" + ip, max: 6, windowMs: 6e4 });
        if (!rl.allowed) return json({ ok: false, error: "locked", retry_after: rl.retryAfter }, 429, origin);
        const rlAll = await doCall(env, "rate", { key: "login:all", max: 300, windowMs: 9e5, peek: true });
        if (!rlAll.allowed) return json({ ok: false, error: "locked", retry_after: rlAll.retryAfter }, 429, origin);
        // three wrong passwords lock this IP, with a longer lock each time
        const gate = await doCall(env, "loginFail", { ip, mode: "check" });
        if (gate && gate.locked) return json({ ok: false, error: "locked", retry_after: gate.retryAfter }, 429, origin);
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "bad_json" }, 400, origin);
        }
        const cred = await doCall(env, "credential", {});
        if (!cred.ok || !cred.credential) return json({ ok: false, error: "not_configured" }, 409, origin);
        const storedIter = Number(cred.credential.iter) || 100000;
        const hash = await pbkdf2(S(body.password), cred.credential.salt, storedIter);
        if (safeEqual(hash, cred.credential.hash) && storedIter < PBKDF2_ITER) {
          try {
            const newHash = await pbkdf2(S(body.password), cred.credential.salt, PBKDF2_ITER);
            await doCall(env, "setCredential", { salt: cred.credential.salt, hash: newHash, iter: PBKDF2_ITER });
          } catch {}
        }
        if (!safeEqual(hash, cred.credential.hash)) {
          let lock = null;
          try { lock = await doCall(env, "loginFail", { ip, mode: "fail" }); } catch {}
          if (lock && lock.locked) {
            try { await doCall(env, "auditAdd", { entry: { at: new Date().toISOString(), by: S(request.headers.get("X-Device")).slice(0, 40) || "admin", action: "login_locked", ip, minutes: Math.round(lock.retryAfter / 60) } }); } catch {}
            try { await doCall(env, "addError", { where: "server", path: "/api/admin/login", method: "POST", message: "admin login locked", detail: "ip=" + ip + " for " + lock.retryAfter + "s (level " + lock.level + ")" }); } catch {}
            try { notify(env, ctx, `\u0645\u062d\u0627\u0648\u0644\u0627\u062a \u062f\u062e\u0648\u0644 \u0641\u0627\u0634\u0644\u0629 \u0644\u0644\u0648\u062d\u0629\nIP: ${ip}\n\u062a\u0645 \u0627\u0644\u0642\u0641\u0644 ${Math.round(lock.retryAfter / 60)} \u062f\u0642\u064a\u0642\u0629`); } catch {}
            return json({ ok: false, error: "locked", retry_after: lock.retryAfter }, 429, origin);
          }
          try { await doCall(env, "rate", { key: "login:all", max: 300, windowMs: 9e5 }); } catch {}
          try { await doCall(env, "auditAdd", { entry: { at: new Date().toISOString(), by: S(request.headers.get("X-Device")).slice(0, 40) || "admin", action: "login_failed", ip } }); } catch {}
          return json({ ok: false, error: "bad_password" }, 401, origin);
        }
        try { await doCall(env, "loginFail", { ip, mode: "clear" }); } catch {}
        try { await doCall(env, "auditAdd", { entry: { at: new Date().toISOString(), by: S(request.headers.get("X-Device")).slice(0, 40) || "admin", action: "login", ip } }); } catch {}
        return json({ ok: true, token: await makeToken(env, request.headers.get("X-Device") || "") }, 200, origin);
      }
      if (path.startsWith("/api/admin/")) {
        if (!originAllowed(request)) return json({ ok: false, error: "bad_origin" }, 403, origin);
        if (!await checkToken(env, request.headers.get("Authorization") || "", request.headers.get("X-Device") || "")) {
          return json({ ok: false, error: "unauthorized" }, 401, origin);
        }
        const device = S(request.headers.get("X-Device")).slice(0, 40) || "admin";
        const audit = async (action, extra) => {
          try {
            await doCall(env, "auditAdd", { entry: { at: new Date().toISOString(), by: device, action, ...(extra || {}) } });
          } catch {}
        };
        if (path === "/api/admin/password" && method === "POST") {
          const ipPw = clientIp(request);
          const rlPw = await doCall(env, "rate", { key: "pw:ip:" + ipPw, max: 5, windowMs: 9e5 });
          if (!rlPw.allowed) return json({ ok: false, error: "rate_limited", retry_after: rlPw.retryAfter }, 429, origin);
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          const curPw = S(body.current);
          const nextPw = S(body.next);
          if (nextPw.length < 10 || nextPw.length > 100) return json({ ok: false, error: "weak_password", message: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062c\u062f\u064a\u062f\u0629 \u0644\u0627\u0632\u0645 10 \u0623\u062d\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, 422, origin);
          if (nextPw === curPw) return json({ ok: false, error: "same_password", message: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062c\u062f\u064a\u062f\u0629 \u0647\u064a \u0646\u0641\u0633 \u0627\u0644\u062d\u0627\u0644\u064a\u0629" }, 422, origin);
          const cred = await doCall(env, "credential", {});
          if (!cred.ok || !cred.credential) return json({ ok: false, error: "not_configured" }, 409, origin);
          const curHash = await pbkdf2(curPw, cred.credential.salt, Number(cred.credential.iter) || 100000);
          if (!safeEqual(curHash, cred.credential.hash)) {
            await audit("password_change_failed");
            return json({ ok: false, error: "bad_current", message: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062d\u0627\u0644\u064a\u0629 \u063a\u064a\u0631 \u0635\u062d\u064a\u062d\u0629" }, 401, origin);
          }
          const salt = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
          const nextHash = await pbkdf2(nextPw, salt, PBKDF2_ITER);
          const saved = await doCall(env, "setCredential", { salt, hash: nextHash, iter: PBKDF2_ITER });
          if (!saved.ok) return json({ ok: false, error: "server_error" }, 500, origin);
          await audit("password_changed");
          try { await doCall(env, "epoch", { bump: true }); } catch {}
          return json({ ok: true, token: await makeToken(env, request.headers.get("X-Device") || "") }, 200, origin);
        }
        if (path === "/api/admin/touch" && method === "POST") {
          // real user activity extends the session: a fresh hour from now
          return json({ ok: true, token: await makeToken(env, request.headers.get("X-Device") || "") }, 200, origin);
        }
        if (path === "/api/admin/refresh" && method === "POST") {
          // a refresh never extends the session: the token keeps its original expiry,
          // and inside the last 5 minutes it is refused so the panel asks for the password
          const cur = S(request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
          const curExp = Number(String(cur).split(".")[0] || 0);
          if (!curExp || curExp - Date.now() < 5 * 60 * 1e3) {
            return json({ ok: false, error: "session_expired" }, 401, origin);
          }
          return json({ ok: true, token: await makeToken(env, request.headers.get("X-Device") || "", curExp) }, 200, origin);
        }
        if (path === "/api/admin/backup" && method === "GET") {
          const list = await doCall(env, "list", { all: true });
          const withImages = url.searchParams.get("images") === "1";
          let images = null;
          if (withImages) {
            const got = await doCall(env, "imagesDump", {});
            images = got.images || {};
          }
          await audit("backup", { count: (list.orders || []).length, images: withImages });
          const safeOrders = (list.orders || []).map((o) => {
            const copy = { ...o };
            delete copy.delivery_code;
            return copy;
          });
          const payload = {
            version: 1,
            generated_at: new Date().toISOString(),
            count: safeOrders.length,
            orders: safeOrders,
            images
          };
          return new Response(JSON.stringify(payload), {
            status: 200,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "Content-Disposition": `attachment; filename="mg-scrub-backup-${new Date().toISOString().slice(0, 10)}.json"`,
              "Cache-Control": "no-store",
              ...corsHeaders(origin)
            }
          });
        }
        if (path === "/api/admin/restore" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          if (S(body.confirm) !== "RESTORE") return json({ ok: false, error: "confirm_required" }, 422, origin);
          const orders = Array.isArray(body.orders) ? body.orders.slice(0, 5000) : [];
          if (!orders.length) return json({ ok: false, error: "empty" }, 422, origin);
          const replace = body.replace === true;
          const out = await doCall(env, "restore", { orders, images: body.images || null, replace });
          await audit("restore", { count: out.added || 0, skipped: out.skipped || 0 });
          return json({ ok: true, added: out.added || 0, skipped: out.skipped || 0, replaced: out.replaced || 0, deliveryReset: out.deliveryReset || 0 }, 200, origin);
        }
        if (path === "/api/admin/snapshot" && method === "POST") {
          const snap = await doCall(env, "snapshot", {});
          await audit("backup", { count: snap.orders });
          return json({ ok: true, key: snap.key, orders: snap.orders, kept: snap.kept }, 200, origin);
        }
        if (path === "/api/admin/snapshots" && method === "GET") {
          const snaps = await doCall(env, "snapshots", {});
          return json({ ok: true, items: snaps.items || [] }, 200, origin);
        }
        if (path === "/api/admin/push/subscribe" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          const sub = body && body.subscription;
          if (!sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
            return json({ ok: false, error: "bad_sub" }, 422, origin);
          }
          const out = await doCall(env, "pushAdd", { sub: { endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, scope: body && body.scope === "/admin" ? "/admin" : "/", device: body && body.device, ua: request.headers.get("User-Agent") || "" } });
          await audit("push_on", { count: out.count || 0 });
          return json({ ok: true, count: out.count || 0 }, 200, origin);
        }
        if (path === "/api/admin/push/off" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          const out = await doCall(env, "pushDel", { endpoint: S(body && body.endpoint) });
          await audit("push_off", { count: out.count || 0 });
          return json({ ok: true, count: out.count || 0 }, 200, origin);
        }
        if (path === "/api/admin/push/clear" && method === "POST") {
          const out = await doCall(env, "pushClear", {});
          await audit("push_clear", { count: out.removed || 0 });
          return json({ ok: true, removed: out.removed || 0 }, 200, origin);
        }
        if (path === "/api/admin/push/list" && method === "GET") {
          const out = await doCall(env, "pushList", {});
          const subs = ((out && out.subs) || []).map((x) => ({ scope: x.scope || "/", device: x.device || "", at: x.at || "", ua: S(x.ua).slice(0, 40), endpoint: S(x.endpoint) }));
          const last = await doCall(env, "metaGet", { key: "meta:push:last" }).catch(() => null);
          return json({ ok: true, count: subs.length, subs, last: (last && last.value) || null }, 200, origin);
        }
        if (path === "/api/admin/push/send" && method === "POST") {
          let body = {};
          try { body = await request.json(); } catch {}
          const payload = {
            title: S(body.title).slice(0, 80) || "MG SCRUB",
            body: S(body.body).slice(0, 200),
            tag: S(body.tag).slice(0, 60) || "mg-manual",
            url: S(body.url).slice(0, 120) || "/admin/orders"
          };
          const out = await doCall(env, "pushList", {});
          const subs = (out && out.subs) || [];
          if (!subs.length) return json({ ok: false, error: "no_devices" }, 409, origin);
          const results = await Promise.all(subs.map((sub) => pushSend(env, sub, Object.assign({ icon: PUSH_ICON, badge: PUSH_BADGE }, payload))));
          const rows = subs.map((sub, i) => ({ scope: sub.scope || "/", ua: S(sub.ua).slice(0, 30), ok: !!(results[i] && results[i].ok), status: (results[i] && results[i].status) || 0 }));
          for (let i = 0; i < subs.length; i++) {
            if (rows[i].status === 404 || rows[i].status === 410) { try { await doCall(env, "pushDel", { endpoint: subs[i].endpoint }); } catch {} }
          }
          try { await doCall(env, "pushLog", { log: { at: new Date().toISOString(), title: payload.title, tag: payload.tag, results: rows } }); } catch {}
          await audit("push_send", { sent: rows.filter((r) => r.ok).length, devices: rows.length });
          return json({ ok: rows.some((r) => r.ok), devices: rows.length, sent: rows.filter((r) => r.ok).length, results: rows }, 200, origin);
        }
        if (path === "/api/admin/push/test" && method === "POST") {
          const out = await doCall(env, "pushList", {});
          const subs = (out && out.subs) || [];
          if (!subs.length) return json({ ok: false, error: "no_devices" }, 409, origin);
          const results = [];
          for (const sub of subs) {
            results.push(await pushSend(env, sub, { title: "MG SCRUB", body: "الإشعارات شغالة على هذا الجهاز", url: "/admin/orders", tag: "mg-test", icon: PUSH_ICON, badge: PUSH_BADGE }));
          }
          const sent = results.filter((r) => r && r.ok).length;
          return json({ ok: sent > 0, devices: subs.length, sent, results }, 200, origin);
        }
        if (path === "/api/admin/audit" && method === "GET") {
          const limit = Math.min(300, Math.max(1, Number(url.searchParams.get("limit")) || 100));
          const out = await doCall(env, "auditList", { limit });
          return json({ ok: true, entries: out.entries || [], total: out.total || 0 }, 200, origin);
        }
        if (path === "/api/admin/logout" && method === "POST") {
          // signing out kills this exact token server-side, not just in the browser
          const cur = S(request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
          const cexp = Number(String(cur).split(".")[0]) || 0;
          const cdev = S(request.headers.get("X-Device")).slice(0, 40) || "admin";
          try { await doCall(env, "revoke", { dev: cdev, exp: cexp }); } catch {}
          await audit("logout");
          return json({ ok: true }, 200, origin);
        }
        if (path === "/api/admin/logout-all" && method === "POST") {
          const out = await doCall(env, "epoch", { bump: true });
          await audit("logout_all");
          return json({ ok: true, epoch: out.epoch }, 200, origin);
        }
        if (path === "/api/admin/scan" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          const raw = S(body.url);
          const m2 = raw.match(/\/v\/(SC-\d{4}-\d{4,5})\.([a-f0-9]{8,64})/i);
          if (!m2) return json({ ok: false, error: "not_our_code" }, 422, origin);
          const no = m2[1].toUpperCase();
          const got = await doCall(env, "adminGet", { no });
          if (!got.ok) return json({ ok: false, error: "not_found" }, 404, origin);
          const expected = await verifySig(env, got.order);
          if (!safeEqual(m2[2].toLowerCase(), expected)) return json({ ok: false, error: "bad_signature" }, 422, origin);
          return json({ ok: true, order: stripCode(got.order) }, 200, origin);
        }
        if (path === "/api/admin/find" && method === "POST") {
          const ipFind = clientIp(request);
          const rlFind = await doCall(env, "rate", { key: "afind:ip:" + ipFind, max: 60, windowMs: 6e4 });
          if (!rlFind.allowed) { await limitHit(env, "admin_find_ip", "ip=" + ipFind); return json({ ok: false, error: "rate_limited", retry_after: rlFind.retryAfter }, 429, origin); }
          const rlFindH = await doCall(env, "rate", { key: "afind:h:" + ipFind, max: 600, windowMs: 36e5 });
          if (!rlFindH.allowed) { await limitHit(env, "admin_find_hour", "ip=" + ipFind); return json({ ok: false, error: "rate_limited", retry_after: rlFindH.retryAfter }, 429, origin); }
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          const ref = normRef(body.ref);
          const code = S(body.code).replace(/[\s-]/g, "");
          if (!ref || !code) return json({ ok: false, error: "missing" }, 422, origin);
          const list = await doCall(env, "list", { all: true });
          const hit = (list.orders || []).find((o) => normRef(o.ref) === ref && String(o.code || "") === code);
          if (!hit) return json({ ok: false, error: "not_found" }, 404, origin);
          const full = await doCall(env, "adminGet", { no: hit.no });
          if (!full.ok) return json({ ok: false, error: "not_found" }, 404, origin);
          return json({ ok: true, order: stripCode(full.order) }, 200, origin);
        }
        if (path === "/api/admin/reports" && method === "GET") {
          const out = await doCall(env, "listReports", {});
          return json({ ok: true, reports: out.reports || [] }, 200, origin);
        }
        const rm = path.match(/^\/api\/admin\/reports\/([A-Za-z0-9_-]+)$/);
        if (rm && method === "DELETE") {
          await doCall(env, "delReport", { id: rm[1] });
          return json({ ok: true }, 200, origin);
        }
        if (path === "/api/admin/feedback" && method === "GET") {
          const out = await doCall(env, "listFeedback", {});
          return json({ ok: true, items: out.items || [] }, 200, origin);
        }
        const fbm = path.match(/^\/api\/admin\/feedback\/([A-Za-z0-9_-]+)\/images$/);
        if (fbm && method === "GET") {
          const out = await doCall(env, "feedbackImages", { id: fbm[1], count: 5 });
          return json({ ok: true, images: out.images || [] }, 200, origin);
        }
        if (path.match(/^\/api\/admin\/feedback\/[A-Za-z0-9_-]+$/) && method === "DELETE") {
          await doCall(env, "delFeedback", { id: path.split("/").pop() });
          return json({ ok: true }, 200, origin);
        }
        if (path === "/api/admin/errors" && method === "GET") {
          const out = await doCall(env, "listErrors", {});
          // opaque cross-origin "Script error." reports carry no usable detail: keep them out of the panel
          const items = (out.items || []).filter((e) => !/^\s*script error\.?\s*$/i.test(String(e && e.message || "")));
          return json({ ok: true, items, hidden: (out.items || []).length - items.length }, 200, origin);
        }
        if (path.match(/^\/api\/admin\/errors\/[A-Za-z0-9_-]+$/) && method === "DELETE") {
          await doCall(env, "delError", { id: path.split("/").pop() });
          return json({ ok: true }, 200, origin);
        }
        if (path === "/api/admin/metrics" && method === "GET") {
          const out = await doCall(env, "metrics", {});
          const days = {};
          for (const row of out.rows || []) {
            const parts = String(row.k || "").split(":");
            if (parts.length < 3) continue;
            const day = parts[1];
            const event = parts[2];
            days[day] = days[day] || { view: 0, lookup: 0, order: 0, limit: 0 };
            if (String(event).indexOf("limit_") === 0) days[day].limit += Number(row.v) || 0;
            else days[day][event] = Number(row.v) || 0;
          }
          const liveOrders = (await doCall(env, "list", { all: true })).orders || [];
          const createdByDay = {};
          for (const o of liveOrders) {
            const d = String(o.created_at || "").slice(0, 10);
            if (d) createdByDay[d] = (createdByDay[d] || 0) + 1;
          }
          for (const d of Object.keys(createdByDay)) {
            days[d] = days[d] || { view: 0, lookup: 0, order: 0 };
            days[d].order = createdByDay[d];
          }
          for (const d of Object.keys(days)) days[d].order = createdByDay[d] || 0;
          const list = Object.keys(days).sort().slice(-7).map((d) => ({ day: d, ...days[d] }));
          const total = list.reduce((a, d) => ({ view: a.view + d.view, lookup: a.lookup + d.lookup, order: a.order + d.order, limit: a.limit + (d.limit || 0) }), { view: 0, lookup: 0, order: 0, limit: 0 });
          return json({ ok: true, days: list, total }, 200, origin);
        }
        if (path === "/api/admin/stats" && method === "GET") {
          const list = await doCall(env, "list", { all: true });
          const orders = list.orders || [];
          const bySize = {};
          const bySleeves = { with: 0, without: 0 };
          const byItem = { coat: 0, scrub: 0 };
          let revenue = 0;
          for (const o of orders) {
            bySize[o.size] = (bySize[o.size] || 0) + 1;
            bySleeves[o.sleeves === "with" ? "with" : "without"] += 1;
            byItem[o.labcoat ? "coat" : "scrub"] += 1;
            /* money confirmed: paid, ready, or already delivered */
            if (["paid", "ready", "delivered"].includes(o.status) || o.delivered_at) revenue += Number(o.price) || 0;
          }
          return json({ ok: true, total: orders.length, bySize, bySleeves, byItem, revenue, counters: list.counters }, 200, origin);
        }
        if (path === "/api/admin/orders.csv" && method === "GET") {
          const list = await doCall(env, "list", { all: true });
          await audit("export_csv", { count: (list.orders || []).length });
          return new Response(csvOf(list.orders || []), {
            status: 200,
            headers: {
              "Content-Type": "text/csv; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "Content-Disposition": 'attachment; filename="mg-scrub-orders.csv"',
              "Cache-Control": "no-store",
              ...corsHeaders(origin)
            }
          });
        }
        if (path === "/api/admin/orders/version" && method === "GET") {
          const v = await doCall(env, "version", {});
          return json({ ok: true, ver: v.ver || 0, counters: v.counters || null }, 200, origin);
        }
        if (path === "/api/admin/orders" && method === "GET") {
          await doCall(env, "sweep", {});
          const list = await doCall(env, "list", {
            q: url.searchParams.get("q") || "",
            status: url.searchParams.get("status") || "all",
            size: url.searchParams.get("size") || "",
            year: url.searchParams.get("year") || "",
            from: url.searchParams.get("from") || "",
            to: url.searchParams.get("to") || "",
            overdue: url.searchParams.get("overdue") === "1",
            limit: Number(url.searchParams.get("limit") || 60),
            offset: Number(url.searchParams.get("offset") || 0)
          });
          return json({ ok: true, orders: (list.orders || []).map(stripCode), total: list.total || 0, counters: list.counters || {} }, 200, origin);
        }
        if (path === "/api/admin/migrate-indexes" && method === "POST") {
          const out = await doCall(env, "migrateIndexes", {});
          await audit("migrate_indexes", { orders: out.orders || 0 });
          return json({ ok: true, ...out }, 200, origin);
        }
        if (path === "/api/admin/wipe" && method === "POST") {
          let body;
          try {
            body = await request.json();
          } catch {
            return json({ ok: false, error: "bad_json" }, 400, origin);
          }
          if (S(body.confirm) !== "DELETE ALL") return json({ ok: false, error: "confirm_required" }, 422, origin);
          const cred = await doCall(env, "credential", {});
          if (!cred.ok || !cred.credential) return json({ ok: false, error: "not_configured" }, 409, origin);
          const hash = await pbkdf2(S(body.password), cred.credential.salt, Number(cred.credential.iter) || 100000);
          if (!safeEqual(hash, cred.credential.hash)) return json({ ok: false, error: "bad_password" }, 401, origin);
          const out = await doCall(env, "wipe", {});
          await audit("wipe", { deleted: out.deleted || 0, images: out.images || 0 });
          return json({ ok: true, deleted: out.deleted || 0, images: out.images || 0 }, 200, origin);
        }
        const m = path.match(/^\/api\/admin\/orders\/(SC-\d{4}-\d{4,5})(\/status|\/deliver|\/purge-image|\/edit)?$/);
        if (m) {
          const no = m[1];
          if (!m[2] && method === "GET") {
            const got = await doCall(env, "adminGet", { no });
            if (!got.ok) return json({ ok: false, error: "not_found" }, 404, origin);
            // the printed receipt carries the same verification QR the student sees;
            // the delivery code still never leaves the server for an admin surface
            const sig = await verifySig(env, got.order);
            const vurl = `${WORKER_URL}/v/${no}.${sig}`;
            return json({ ok: true, order: stripCode(got.order), verify_url: vurl, qr: qrData(vurl) }, 200, origin);
          }
          if (!m[2] && method === "DELETE") {
            const out = await doCall(env, "delete", { no, by: device });
            if (!out.ok) return json({ ok: false, error: "not_found" }, 404, origin);
            await audit("delete_order", { no });
            return json({ ok: true, code: out.code }, 200, origin);
          }
          if (m[2] === "/edit" && method === "POST") {
            let body;
            try {
              body = await request.json();
            } catch {
              return json({ ok: false, error: "bad_json" }, 400, origin);
            }
            const ch = body && body.changes;
            if (!ch || typeof ch !== "object") return json({ ok: false, error: "no_changes" }, 422, origin);
            const clean = {};
            if ("name" in ch) {
              const v = S(ch.name).trim();
              if (v.length < 3 || v.length > 60) return json({ ok: false, error: "bad_name" }, 422, origin);
              clean.name = v;
            }
            if ("phone" in ch) {
              const v = S(ch.phone).replace(/\D/g, "");
              if (!/^0?1\d{8,11}$/.test(v)) return json({ ok: false, error: "bad_phone" }, 422, origin);
              clean.phone = v;
            }
            if ("code" in ch) {
              const v = S(ch.code).replace(/\D/g, "");
              if (!/^\d{6,12}$/.test(v)) return json({ ok: false, error: "bad_code" }, 422, origin);
              clean.code = v;
            }
            if ("year" in ch) {
              const v = Number(ch.year);
              if (![1, 2, 3, 4].includes(v)) return json({ ok: false, error: "bad_year" }, 422, origin);
              clean.year = v;
            }
            if ("size" in ch) {
              const v = S(ch.size).toUpperCase();
              if (!["S", "M", "L", "XL", "2XL", "3XL"].includes(v)) return json({ ok: false, error: "bad_size" }, 422, origin);
              clean.size = v;
            }
            if ("sleeves" in ch) {
              const v = S(ch.sleeves);
              if (!["with", "without"].includes(v)) return json({ ok: false, error: "bad_sleeves" }, 422, origin);
              clean.sleeves = v;
            }
            if ("labcoat" in ch) clean.labcoat = !!ch.labcoat;
            if ("method" in ch) {
              const v = S(ch.method);
              if (!["cash", "wallet", "instapay", "vodafone"].includes(v)) return json({ ok: false, error: "bad_method" }, 422, origin);
              clean.method = v;
            }
            if ("transfer" in ch) clean.transfer = S(ch.transfer).slice(0, 40);
            if ("pay_plan" in ch) {
              const v = S(ch.pay_plan);
              if (!["full", "half"].includes(v)) return json({ ok: false, error: "bad_plan" }, 422, origin);
              clean.pay_plan = v;
            }
            if ("price" in ch) {
              const v = Number(ch.price);
              if (!isFinite(v) || v < 0 || v > 100000) return json({ ok: false, error: "bad_price" }, 422, origin);
              clean.price = Math.round(v);
            }
            if ("status" in ch) {
              const v = S(ch.status);
              /* "delivered" is not a status you can type in: delivery only happens through the
                 pickup-code check */
              if (!["pending", "paid", "unpaid", "ready"].includes(v)) return json({ ok: false, error: "bad_status" }, 422, origin);
              clean.status = v;
            }
            /* the pickup code is never edited from the panel: it is the student's proof at handover */
            if ("delivery_code" in ch) return json({ ok: false, error: "locked_field" }, 422, origin);
            if ("items" in ch) {
              if (!Array.isArray(ch.items) || !ch.items.length || ch.items.length > 8) return json({ ok: false, error: "bad_items" }, 422, origin);
              const its = [];
              for (const it of ch.items) {
                const isize = S(it && it.size).toUpperCase();
                const islv = S(it && it.sleeves);
                if (!["S", "M", "L", "XL", "2XL", "3XL"].includes(isize)) return json({ ok: false, error: "bad_items" }, 422, origin);
                if (!["with", "without"].includes(islv)) return json({ ok: false, error: "bad_items" }, 422, origin);
                its.push({ size: isize, sleeves: islv, labcoat: !!(it && it.labcoat) });
              }
              clean.items = its;
            }
            if ("notes" in ch) clean.notes = S(ch.notes).slice(0, 500);
            const out = await doCall(env, "adminEdit", { no, changes: clean, by: device });
            if (!out.ok) {
              const st2 = out.error === "code_used" ? 409 : String(out.error || "").indexOf("items_") === 0 ? 422 : 404;
              return json({ ok: false, error: out.error }, st2, origin);
            }
            await audit("edit_order", { no, changed: out.changed || 0, diff: (out.diff || []).slice(0, 20) });
            return json({ ok: true, order: stripCode(out.order), changed: out.changed || 0, diff: out.diff || [] }, 200, origin);
          }
          if (m[2] === "/purge-image" && method === "POST") {
            const out = await doCall(env, "purgeImage", { no });
            if (!out.ok) return json({ ok: false, error: "not_found" }, 404, origin);
            await audit("purge_image", { no });
            return json({ ok: true, order: stripCode(out.order) }, 200, origin);
          }
          if (m[2] === "/deliver" && method === "POST") {
            let body;
            try {
              body = await request.json();
            } catch {
              return json({ ok: false, error: "bad_json" }, 400, origin);
            }
            const rlIp = await doCall(env, "rate", { key: "deliver:ip:" + clientIp(request), max: 240, windowMs: 6e5 });
            if (!rlIp.allowed) return json({ ok: false, error: "too_many_attempts", retry_after: rlIp.retryAfter }, 429, origin);
            const rlNo = await doCall(env, "rate", { key: "deliver:no:" + no, max: 5, windowMs: 6e5 });
            if (!rlNo.allowed) return json({ ok: false, error: "too_many_attempts", retry_after: rlNo.retryAfter }, 429, origin);
            const out = await doCall(env, "deliver", { no, delivered: body.delivered !== false, code: body.code == null ? "" : body.code, by: device });
            if (out.ok) await audit(body.delivered !== false ? "deliver" : "undeliver", { no });
            if (!out.ok) {
              if (out.error === "not_paid") return json({ ok: false, error: "not_paid" }, 409, origin);
              if (out.error === "no_code") return json({ ok: false, error: "no_code" }, 409, origin);
              if (out.error === "code_required" || out.error === "bad_code") return json({ ok: false, error: out.error }, 422, origin);
              return json({ ok: false, error: "not_found" }, 404, origin);
            }
            return json({ ok: true, order: stripCode(out.order) }, 200, origin);
          }
          if (m[2] && method === "POST") {
            let body;
            try {
              body = await request.json();
            } catch {
              return json({ ok: false, error: "bad_json" }, 400, origin);
            }
            const status = S(body.status);
            if (!["paid", "pending", "unpaid", "ready"].includes(status)) return json({ ok: false, error: "bad_status" }, 422, origin);
            const got = await doCall(env, "setStatus", { no, status, by: device });
            if (!got.ok) return json({ ok: false, error: "not_found" }, 404, origin);
            if (!got.unchanged) await audit("status", { no, status });
            return json({ ok: true, unchanged: !!got.unchanged, order: stripCode(got.order) }, 200, origin);
          }
        }
        return json({ ok: false, error: "not_found" }, 404, origin);
      }
      return json({ ok: false, error: "not_found" }, 404, origin);
    } catch (err) {
      console.error("request failed", path, String(err && err.message ? err.message : err));
      return json({ ok: false, error: "server_error" }, 500, origin);
    }
  },
  async scheduled(event, env, ctx) {
    try {
      const snap = await doCall(env, "snapshot", {});
      console.log("daily snapshot", snap.key, snap.orders, "orders");
    } catch (err) {
      console.error("snapshot failed", String(err && err.message ? err.message : err));
    }
  }
};
/* ---------------- Web Push (aes128gcm + VAPID) ---------------- */
const PUSH_TE = new TextEncoder();
const pB64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const pFromB64u = (str) => {
  const b = atob(String(str).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
};
async function pHkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8);
  return new Uint8Array(bits);
}
async function pushEncrypt(uaPublicB64u, authB64u, plaintext) {
  const uaPublic = pFromB64u(uaPublicB64u);
  const auth = pFromB64u(authB64u);
  const eph = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, eph.privateKey, 256));
  const info = new Uint8Array([...PUSH_TE.encode("WebPush: info\0"), ...uaPublic, ...asPublic]);
  const ikm = await pHkdf(auth, secret, info, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await pHkdf(salt, ikm, PUSH_TE.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await pHkdf(salt, ikm, PUSH_TE.encode("Content-Encoding: nonce\0"), 12);
  const body = new Uint8Array([...PUSH_TE.encode(plaintext), 2]);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, key, body));
  return new Uint8Array([...salt, 0, 0, 0x10, 0, 65, ...asPublic, ...ct]);
}
async function vapidAuth(env, audience) {
  const jwk = JSON.parse(env.VAPID_JWK || "{}");
  if (!jwk.d) return null;
  const header = pB64u(PUSH_TE.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = pB64u(PUSH_TE.encode(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || "mailto:admin@mgscrub.store",
  })));
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, PUSH_TE.encode(`${header}.${claims}`)));
  const pub = pB64u(new Uint8Array([4, ...pFromB64u(jwk.x.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")), ...pFromB64u(jwk.y.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""))]));
  return `vapid t=${header}.${claims}.${pB64u(sig)}, k=${pub}`;
}
function pushPublicKey(env) {
  try {
    const jwk = JSON.parse(env.VAPID_JWK || "{}");
    if (!jwk.x || !jwk.y) return "";
    const x = pFromB64u(jwk.x.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    const y = pFromB64u(jwk.y.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    return pB64u(new Uint8Array([4, ...x, ...y]));
  } catch { return ""; }
}
async function pushSend(env, sub, payload, retried) {
  try {
    const url = new URL(sub.endpoint);
    const auth = await vapidAuth(env, url.origin);
    if (!auth) return { ok: false, error: "no_keys" };
    const body = await pushEncrypt(sub.p256dh, sub.auth, JSON.stringify(payload));
    const res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        TTL: "86400",
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        Authorization: auth,
      },
      body,
    });
    return { ok: res.ok || res.status === 201, status: res.status };
  } catch (err) {
    /* no answer at all: one retry, because a lost order alert is worse than a rare duplicate */
    if (!retried) {
      await new Promise((r) => setTimeout(r, 400));
      return pushSend(env, sub, payload, true);
    }
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}
var PUSH_ICON = SITE_URL + "/assets/icon-512.png";
var PUSH_BADGE = SITE_URL + "/assets/badge-96.png?v=2";
async function pushAll(env, ctx, payload) {
  try {
    const out = await doCall(env, "pushList", {});
    const subs = (out && out.subs) || [];
    if (!subs.length) return;
    const body = Object.assign({ icon: PUSH_ICON, badge: PUSH_BADGE }, payload);
    const results = await Promise.all(subs.map((sub) => pushSend(env, sub, body)));
    try {
      await doCall(env, "pushLog", {
        log: {
          at: new Date().toISOString(),
          title: S(payload && payload.title).slice(0, 60),
          tag: S(payload && payload.tag).slice(0, 60),
          results: subs.map((sub, i) => ({ scope: sub.scope || "/", ua: S(sub.ua).slice(0, 30), ok: !!(results[i] && results[i].ok), status: (results[i] && results[i].status) || 0 }))
        }
      });
    } catch {}
    /* a push service that answers 404/410 means the device is gone: drop it */
    for (let i = 0; i < subs.length; i++) {
      if (results[i] && (results[i].status === 404 || results[i].status === 410)) {
        try { await doCall(env, "pushDel", { endpoint: subs[i].endpoint }); } catch {}
      }
    }
  } catch {}
}

export {
  Store,
  src_default as default
};
