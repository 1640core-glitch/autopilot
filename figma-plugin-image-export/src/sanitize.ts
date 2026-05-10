// クロスプラットフォーム対応ファイル名サニタイズ
// - 禁止文字置換 (\ / : * ? " < > |)
// - 制御文字 (0x00-0x1F, 0x7F) 除去
// - 先頭末尾空白 trim、先頭/末尾ドット除去
// - Windows 予約名 (CON/PRN/AUX/NUL/COM1-9/LPT1-9) 回避
// - UTF-8 byte 長 255 制限 (マルチバイト境界保護)
// - 空文字フォールバック

var WINDOWS_RESERVED = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

var FALLBACK_NAME = 'untitled';
var MAX_BYTES = 255;

function utf8ByteLength(ch: string): number {
  var code = ch.charCodeAt(0);
  if (code < 0x80) return 1;
  if (code < 0x800) return 2;
  // サロゲートペアは1文字あたり4バイト (2 char コードユニットで4バイト = 平均2バイト/コードユニットだが、分割禁止)
  if (code >= 0xD800 && code <= 0xDBFF) return 4;
  if (code >= 0xDC00 && code <= 0xDFFF) return 0; // 低サロゲートは高サロゲート側でカウント済み
  return 3;
}

function truncateUtf8Bytes(name: string, maxBytes: number): string {
  var bytes = 0;
  var out = '';
  for (var i = 0; i < name.length; i++) {
    var ch = name.charAt(i);
    var code = name.charCodeAt(i);
    var size: number;
    var unit: string;
    if (code >= 0xD800 && code <= 0xDBFF && i + 1 < name.length) {
      // サロゲートペアをまとめて処理
      unit = name.substr(i, 2);
      size = 4;
    } else {
      unit = ch;
      size = utf8ByteLength(ch);
    }
    if (bytes + size > maxBytes) break;
    out += unit;
    bytes += size;
    if (unit.length === 2) i++;
  }
  return out;
}

export function sanitizeFileName(input: string): string {
  var s = input == null ? '' : String(input);
  // 禁止文字置換 (G1〜G3 互換)
  s = s.replace(/[\\/:*?"<>|]/g, '_');
  // 制御文字 (NUL含む 0x00-0x1F, 0x7F) を除去
  s = s.replace(/[\x00-\x1F\x7F]/g, '');
  // 先頭末尾空白除去
  s = s.replace(/^\s+|\s+$/g, '');
  // 先頭/末尾ドット除去
  s = s.replace(/^\.+|\.+$/g, '');
  // 再 trim (ドット除去で末尾空白が露出する場合)
  s = s.replace(/^\s+|\s+$/g, '');

  if (s.length === 0) return FALLBACK_NAME;

  // 拡張子分離 (Windows 予約名は拡張子付きでも予約扱い)
  var dotIdx = s.lastIndexOf('.');
  var stem = dotIdx > 0 ? s.substring(0, dotIdx) : s;
  var ext = dotIdx > 0 ? s.substring(dotIdx) : '';

  if (WINDOWS_RESERVED.test(stem)) {
    stem = stem + '_';
    s = stem + ext;
  }

  // UTF-8 byte 長制限
  s = truncateUtf8Bytes(s, MAX_BYTES);
  // 切り詰めで末尾ドットや空白が出現した場合の再処理
  s = s.replace(/[\s.]+$/g, '');
  if (s.length === 0) return FALLBACK_NAME;
  return s;
}
