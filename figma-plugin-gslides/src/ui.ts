interface RGBColor { r: number; g: number; b: number; a: number; }

interface ShadowInfo {
  color: RGBColor;
  offsetX: number;
  offsetY: number;
  blur: number;
  spread: number;
}

type TextAlign = 'left' | 'center' | 'right' | 'justify';

interface TextSegment {
  text: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  color: RGBColor;
  lineHeight: number | null;
  letterSpacing: number;
}

interface TextElement {
  type: 'text';
  x: number; y: number; w: number; h: number;
  characters: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  color: RGBColor;
  align: TextAlign;
  lineHeight: number | null;
  letterSpacing: number;
  segments: TextSegment[];
  opacity: number;
  textAutoResize: 'NONE' | 'HEIGHT' | 'WIDTH_AND_HEIGHT' | 'TRUNCATE';
  textAlignVertical: 'TOP' | 'CENTER' | 'BOTTOM';
  shadow?: ShadowInfo | null;
}

interface ShapeElement {
  type: 'rect' | 'ellipse';
  x: number; y: number; w: number; h: number;
  fill: RGBColor | null;
  stroke: RGBColor | null;
  strokeWidth: number;
  cornerRadius: number;
  opacity: number;
  shadow?: ShadowInfo | null;
}

interface ImageElement {
  type: 'image';
  x: number; y: number; w: number; h: number;
  data: number[];
  opacity: number;
  shadow?: ShadowInfo | null;
}

interface LineElement {
  type: 'line';
  x: number; y: number; w: number; h: number;
  stroke: RGBColor | null;
  strokeWidth: number;
  opacity: number;
  beginArrowType: string;
  endArrowType: string;
  flipH: boolean;
  flipV: boolean;
  lineDash?: string;
  shadow?: ShadowInfo | null;
}

type SlideElement = TextElement | ShapeElement | ImageElement | LineElement;

interface SlideData {
  name: string;
  width: number;
  height: number;
  background: RGBColor | null;
  backgroundImage: number[] | null;
  backgroundFingerprint: string | null;
  elements: SlideElement[];
}

interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

const selectionInfoEl = document.getElementById('selection-info') as HTMLElement;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLElement;
const progressBar = document.getElementById('progress-bar') as HTMLElement;
const authBtn = document.getElementById('auth-btn') as HTMLButtonElement;
const disconnectBtn = document.getElementById('disconnect-btn') as HTMLButtonElement;
const authStatusEl = document.getElementById('auth-status') as HTMLElement;

function rgbToHex(c: RGBColor): string {
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
  const toHex = (v: number) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0');
  return toHex(c.r) + toHex(c.g) + toHex(c.b);
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...Array.from(chunk));
  }
  return btoa(binary);
}

// Font size conversion: Figma px -> PPTX points
// pptxgenjs fontSize is in points (1pt = 1/72 inch).
// Coordinates are scaled by: scale = SLIDE_W / frameWidth (inches per px)
// Font size must be scaled identically: fontSizePt = figmaFontSizePx * scale * 72
// This is computed per-slide since frameWidth varies.

// Google Slides safe fonts (commonly available)
const GOOGLE_SLIDES_SAFE_FONTS = new Set([
  'Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New',
  'Trebuchet MS', 'Comic Sans MS', 'Impact', 'Lucida Console', 'Tahoma',
  'Palatino Linotype', 'Book Antiqua', 'Garamond',
  // Google Fonts commonly available
  'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Oswald', 'Raleway',
  'Poppins', 'Noto Sans', 'Noto Sans JP', 'Noto Serif', 'Noto Serif JP',
  'Source Sans Pro', 'PT Sans', 'PT Serif', 'Ubuntu', 'Playfair Display',
  'Merriweather', 'Nunito', 'Rubik', 'Work Sans', 'Inter', 'DM Sans',
  'Orbitron', 'Zen Dots', 'Bebas Neue',
  // Japanese fonts
  'M PLUS 1p', 'M PLUS Rounded 1c', 'Kosugi', 'Kosugi Maru',
  'Sawarabi Gothic', 'Sawarabi Mincho', 'Shippori Mincho',
  'Zen Kaku Gothic New', 'Zen Maru Gothic', 'BIZ UDPGothic', 'BIZ UDGothic',
  'BIZ UDPMincho', 'BIZ UDMincho',
]);

// Fallback font for alphanumeric text when original font is unavailable
const ALPHA_NUM_FALLBACK_FONT = 'Zen Dots';
// Fallback for Japanese text
const JP_FALLBACK_FONT = 'Noto Sans JP';

function isAlphaNumeric(text: string): boolean {
  return /^[\x00-\x7F]*$/.test(text);
}

function resolveFontFamily(fontFamily: string, text: string): string {
  if (GOOGLE_SLIDES_SAFE_FONTS.has(fontFamily)) return fontFamily;
  // Unknown font: fallback based on content
  if (isAlphaNumeric(text)) return ALPHA_NUM_FALLBACK_FONT;
  return JP_FALLBACK_FONT;
}

const POSITION_TOLERANCE = 5;

interface MasterInfo {
  background: RGBColor | null;
  backgroundImage: number[] | null;
  masterElements: SlideElement[];
  slideOverrideBackground: Array<{ color: RGBColor | null; image: number[] | null } | null>;
}

function elementsMatch(a: SlideElement, b: SlideElement): boolean {
  if (a.type !== b.type) return false;
  if (Math.abs(a.x - b.x) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.y - b.y) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.w - b.w) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.h - b.h) > POSITION_TOLERANCE) return false;
  if (a.type === 'text' && b.type === 'text') {
    return a.characters === b.characters;
  }
  if ((a.type === 'rect' || a.type === 'ellipse') && (b.type === 'rect' || b.type === 'ellipse')) {
    const fillMatch = (a.fill === null && b.fill === null) ||
      (a.fill !== null && b.fill !== null && rgbToHex(a.fill) === rgbToHex(b.fill));
    const strokeMatch = (a.stroke === null && b.stroke === null) ||
      (a.stroke !== null && b.stroke !== null && rgbToHex(a.stroke) === rgbToHex(b.stroke));
    return fillMatch && strokeMatch;
  }
  if (a.type === 'image' && b.type === 'image') {
    return a.data.length === b.data.length;
  }
  if (a.type === 'line' && b.type === 'line') {
    const strokeMatch = (a.stroke === null && b.stroke === null) ||
      (a.stroke !== null && b.stroke !== null && rgbToHex(a.stroke) === rgbToHex(b.stroke));
    return strokeMatch && Math.abs(a.strokeWidth - b.strokeWidth) <= 0.5;
  }
  return false;
}

function detectCommonMaster(slides: SlideData[]): MasterInfo | null {
  if (slides.length < 2) return null;

  const masterInfo: MasterInfo = {
    background: null,
    backgroundImage: null,
    masterElements: [],
    slideOverrideBackground: new Array(slides.length).fill(null),
  };

  // Use fingerprint-based comparison for reliable background detection.
  // Fingerprints are computed from Figma fill properties (not exported PNG bytes).
  const bgKey = (s: SlideData): string => {
    if (s.backgroundFingerprint) return s.backgroundFingerprint;
    if (s.background) return `color:${rgbToHex(s.background)}`;
    return 'none';
  };

  const freq = new Map<string, number>();
  for (const s of slides) {
    const k = bgKey(s);
    freq.set(k, (freq.get(k) ?? 0) + 1);
  }
  let majorityKey = '';
  let majorityCount = 0;
  for (const [k, c] of freq) {
    if (c > majorityCount) { majorityKey = k; majorityCount = c; }
  }

  if (majorityKey !== 'none' && majorityCount > slides.length / 2) {
    const majoritySlide = slides.find(s => bgKey(s) === majorityKey)!;
    if (majoritySlide.backgroundImage) {
      masterInfo.backgroundImage = majoritySlide.backgroundImage;
    } else if (majoritySlide.background) {
      masterInfo.background = majoritySlide.background;
    }
    for (let i = 0; i < slides.length; i++) {
      if (bgKey(slides[i]) !== majorityKey) {
        masterInfo.slideOverrideBackground[i] = {
          color: slides[i].background,
          image: slides[i].backgroundImage,
        };
      }
    }
  }

  for (const el of slides[0].elements) {
    if (el.type === 'ellipse') continue;
    if (el.type === 'text' && el.segments.length > 1) continue;
    const presentInAll = slides.slice(1).every(s => s.elements.some(e => elementsMatch(el, e)));
    if (presentInAll) masterInfo.masterElements.push(el);
  }

  if (masterInfo.background === null && masterInfo.backgroundImage === null && masterInfo.masterElements.length === 0) {
    return null;
  }
  return masterInfo;
}

// ---- Google OAuth2 / API constants (replace with your Google Cloud credentials) ----
const CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const CLIENT_SECRET = 'YOUR_CLIENT_SECRET';
const REDIRECT_URI = 'https://YOUR_DOMAIN/oauth-callback.html'; // must match Google Cloud Console
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const SLIDES_BASE = 'https://slides.googleapis.com/v1';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
const DRIVE_PERMS = (id: string) => `https://www.googleapis.com/drive/v3/files/${id}/permissions`;

const SLIDE_W_INCHES = 10;
const SLIDE_W_EMU = 9144000; // 10 inches × 914400 EMU/inch

function pxToEmu(px: number, slideWidthPx: number): number {
  return Math.round(px * 914400 * SLIDE_W_INCHES / slideWidthPx);
}

function fontSizePt(px: number, slideWidthPx: number): number {
  return px * 72 * SLIDE_W_INCHES / slideWidthPx;
}

async function generatePKCE(): Promise<{ verifier: string; challenge: string }> {
  const array = new Uint8Array(96);
  crypto.getRandomValues(array);
  const verifier = btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  return { verifier, challenge };
}

function saveTokenToStorage(data: TokenData): void {
  parent.postMessage({ pluginMessage: { type: 'save-token', data } }, '*');
}

function deleteTokenFromStorage(): void {
  parent.postMessage({ pluginMessage: { type: 'delete-token' } }, '*');
}

let tokenResolve: ((data: TokenData | null) => void) | null = null;

function loadTokenFromStorage(): Promise<TokenData | null> {
  return new Promise((resolve) => {
    tokenResolve = resolve;
    parent.postMessage({ pluginMessage: { type: 'load-token' } }, '*');
    // resolved in message listener when 'token-data' arrives
  });
}

async function refreshAccessToken(token: TokenData): Promise<TokenData | null> {
  const params = new URLSearchParams({
    refresh_token: token.refreshToken,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    grant_type: 'refresh_token',
  });
  const res = await fetch(TOKEN_ENDPOINT, { method: 'POST', body: params });
  if (!res.ok) return null;
  const json = await res.json();
  const updated: TokenData = {
    accessToken: json.access_token,
    refreshToken: token.refreshToken,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
  saveTokenToStorage(updated);
  return updated;
}

async function ensureValidToken(token: TokenData): Promise<TokenData | null> {
  if (Date.now() < token.expiresAt - 60000) return token;
  return refreshAccessToken(token);
}

let oauthResolve: ((code: string | null) => void) | null = null;

async function startOAuthFlow(): Promise<TokenData | null> {
  const { verifier, challenge } = await generatePKCE();
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/presentations https://www.googleapis.com/auth/drive.file',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'consent',
  });
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;

  return new Promise((resolve) => {
    oauthResolve = async (code: string | null) => {
      oauthResolve = null;
      if (!code) { resolve(null); return; }
      // Exchange code for tokens
      const body = new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
        code_verifier: verifier,
      });
      const res = await fetch(TOKEN_ENDPOINT, { method: 'POST', body });
      if (!res.ok) { resolve(null); return; }
      const json = await res.json();
      const tokenData: TokenData = {
        accessToken: json.access_token,
        refreshToken: json.refresh_token,
        expiresAt: Date.now() + json.expires_in * 1000,
      };
      saveTokenToStorage(tokenData);
      resolve(tokenData);
    };
    window.open(authUrl, 'oauth', 'width=520,height=620,noopener');
  });
}

const imageCache = new Map<string, string>(); // fingerprint → Drive fileId

async function uploadImageToDrive(pngBytes: number[], cacheKey: string, accessToken: string): Promise<string> {
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey)!;

  const boundary = 'fig_boundary_' + Math.random().toString(36).slice(2);
  const meta = JSON.stringify({ name: `figma-img-${cacheKey.slice(0, 8)}.png`, mimeType: 'image/png' });
  const bytes = new Uint8Array(pngBytes);

  // Build multipart body
  const enc = new TextEncoder();
  const metaPart = enc.encode(`--${boundary}\r\nContent-Type: application/json\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: image/png\r\n\r\n`);
  const endPart = enc.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(metaPart.length + bytes.length + endPart.length);
  body.set(metaPart, 0);
  body.set(bytes, metaPart.length);
  body.set(endPart, metaPart.length + bytes.length);

  const uploadRes = await fetch(DRIVE_UPLOAD, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!uploadRes.ok) throw new Error(`Drive upload failed: ${await uploadRes.text()}`);
  const { id: fileId } = await uploadRes.json();

  // Make publicly readable so Slides API can fetch it
  await fetch(DRIVE_PERMS(fileId), {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'anyone', role: 'reader' }),
  });

  const url = `https://drive.google.com/uc?export=download&id=${fileId}`;
  imageCache.set(cacheKey, fileId);
  return fileId;
}

function driveUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

function buildBatchRequests(
  slideData: SlideData,
  slideObjectId: string,
  accessToken: string, // needed for image upload (async — handled outside)
): object[] {
  // This function returns ONLY sync requests (no images).
  // Image upload is async and handled in generateGSlides before calling batchUpdate.
  throw new Error('Use buildSlideRequestsAsync instead');
}

async function buildSlideRequests(
  slideData: SlideData,
  slideObjectId: string,
  slideIdx: number,
  accessToken: string,
): Promise<object[]> {
  const sw = slideData.width;
  const emu = (px: number) => pxToEmu(px, sw);
  const pt = (px: number) => fontSizePt(px, sw);
  const requests: object[] = [];

  // Background
  const bgOverrideFromCaller: { type: 'color' | 'image'; value: any } | null = null;
  // (caller sets slide bg via separate updateSlideProperties — see generateGSlides)

  // Elements
  for (let elIdx = 0; elIdx < slideData.elements.length; elIdx++) {
    const el = slideData.elements[elIdx];
    const objId = `${slideObjectId}_el${elIdx}`;
    const pos = {
      pageObjectId: slideObjectId,
      size: {
        width: { magnitude: emu(Math.max(el.w, 1)), unit: 'EMU' },
        height: { magnitude: emu(Math.max(el.h, 1)), unit: 'EMU' },
      },
      transform: {
        scaleX: 1, scaleY: 1,
        translateX: emu(el.x), translateY: emu(el.y),
        unit: 'EMU',
      },
    };

    if (el.type === 'text') {
      // 1. createShape TEXT_BOX
      requests.push({ createShape: { objectId: objId, shapeType: 'TEXT_BOX', elementProperties: pos } });

      // 2. Build full text string (join segments, preserve \n)
      const fullText = el.segments.length > 0
        ? el.segments.map(s => s.text).join('')
        : el.characters;
      if (fullText) {
        requests.push({ insertText: { objectId: objId, insertionIndex: 0, text: fullText } });

        // 3. updateTextStyle per segment
        let charIndex = 0;
        for (const seg of el.segments) {
          const segLen = seg.text.length;
          if (segLen > 0) {
            requests.push({
              updateTextStyle: {
                objectId: objId,
                textRange: { type: 'FIXED_RANGE', startIndex: charIndex, endIndex: charIndex + segLen },
                style: {
                  fontFamily: resolveFontFamily(seg.fontFamily, seg.text),
                  fontSize: { magnitude: pt(seg.fontSize), unit: 'PT' },
                  bold: seg.bold,
                  italic: seg.italic,
                  foregroundColor: {
                    opaqueColor: {
                      rgbColor: {
                        red: Math.min(1, seg.color.r * el.opacity),
                        green: Math.min(1, seg.color.g * el.opacity),
                        blue: Math.min(1, seg.color.b * el.opacity),
                      },
                    },
                  },
                },
                fields: 'fontFamily,fontSize,bold,italic,foregroundColor',
              },
            });
          }
          charIndex += segLen;
        }
        // If no segments, apply defaults
        if (el.segments.length === 0) {
          requests.push({
            updateTextStyle: {
              objectId: objId,
              textRange: { type: 'ALL' },
              style: {
                fontFamily: resolveFontFamily(el.fontFamily, el.characters),
                fontSize: { magnitude: pt(el.fontSize), unit: 'PT' },
                bold: el.bold,
                italic: el.italic,
                foregroundColor: {
                  opaqueColor: {
                    rgbColor: { red: el.color.r * el.opacity, green: el.color.g * el.opacity, blue: el.color.b * el.opacity },
                  },
                },
              },
              fields: 'fontFamily,fontSize,bold,italic,foregroundColor',
            },
          });
        }
      }

      // 4. updateParagraphStyle
      const alignMap: Record<string, string> = { left: 'START', center: 'CENTER', right: 'END', justify: 'JUSTIFIED' };
      const lineHeightPx = el.lineHeight ?? (el.fontSize * 1.2);
      const lineSpacingHundredths = Math.round((lineHeightPx / el.fontSize) * 10000);
      requests.push({
        updateParagraphStyle: {
          objectId: objId,
          textRange: { type: 'ALL' },
          style: {
            alignment: alignMap[el.align] ?? 'START',
            lineSpacing: lineSpacingHundredths,
            spaceAbove: { magnitude: 0, unit: 'PT' },
            spaceBelow: { magnitude: 0, unit: 'PT' },
          },
          fields: 'alignment,lineSpacing,spaceAbove,spaceBelow',
        },
      });

      // 5. updateShapeProperties (vertical align + no autofit)
      const valignMap: Record<string, string> = { TOP: 'TOP', CENTER: 'MIDDLE', BOTTOM: 'BOTTOM' };
      requests.push({
        updateShapeProperties: {
          objectId: objId,
          shapeProperties: {
            contentAlignment: valignMap[el.textAlignVertical] ?? 'TOP',
            autofit: { autofitType: 'NONE' },
          },
          fields: 'contentAlignment,autofit',
        },
      });

    } else if (el.type === 'rect' || el.type === 'ellipse') {
      const shapeType =
        el.type === 'ellipse' ? 'ELLIPSE'
        : el.cornerRadius > 0 ? 'ROUND_RECTANGLE'
        : 'RECTANGLE';
      requests.push({ createShape: { objectId: objId, shapeType, elementProperties: pos } });

      const shapeProps: any = {};
      if (el.fill) {
        shapeProps.shapeBackgroundFill = {
          solidFill: {
            color: { rgbColor: { red: el.fill.r, green: el.fill.g, blue: el.fill.b } },
            alpha: el.fill.a * el.opacity,
          },
        };
      } else {
        shapeProps.shapeBackgroundFill = { propertyState: 'NOT_RENDERED' };
      }
      if (el.stroke) {
        shapeProps.outline = {
          outlineFill: {
            solidFill: {
              color: { rgbColor: { red: el.stroke.r, green: el.stroke.g, blue: el.stroke.b } },
              alpha: el.stroke.a * el.opacity,
            },
          },
          weight: { magnitude: emu(el.strokeWidth), unit: 'EMU' },
        };
      } else {
        shapeProps.outline = { propertyState: 'NOT_RENDERED' };
      }
      requests.push({
        updateShapeProperties: {
          objectId: objId,
          shapeProperties: shapeProps,
          fields: 'shapeBackgroundFill,outline',
        },
      });

    } else if (el.type === 'image') {
      // Upload image to Drive first (async, done in caller before buildSlideRequests)
      // Caller stores fileId in a map; pass the resolved fileId here
      // Implementation: in generateGSlides, upload all images first, then call
      // This function receives pre-resolved imageUrlMap
      // For simplicity, accept imageUrlMap as parameter — see generateGSlides
      // SKIP here — handled separately in generateGSlides
      (el as any).__objId = objId; // mark for later createImage request
      (el as any).__pos = pos;

    } else if (el.type === 'line') {
      const flipH = (el as LineElement).flipH;
      const flipV = (el as LineElement).flipV;
      const linePos = {
        pageObjectId: slideObjectId,
        size: {
          width: { magnitude: emu(Math.max(el.w, 1)), unit: 'EMU' },
          height: { magnitude: emu(Math.max(el.h, 1)), unit: 'EMU' },
        },
        transform: {
          scaleX: flipH ? -1 : 1,
          scaleY: flipV ? -1 : 1,
          translateX: emu(el.x) + (flipH ? emu(el.w) : 0),
          translateY: emu(el.y) + (flipV ? emu(el.h) : 0),
          unit: 'EMU',
        },
      };
      requests.push({ createLine: { objectId: objId, lineCategory: 'STRAIGHT', elementProperties: linePos } });

      const dashMap: Record<string, string> = {
        sysDot: 'DOT', sysDash: 'DASH', lgDash: 'LONG_DASH',
      };
      const arrowMap: Record<string, string> = {
        none: 'NONE', arrow: 'OPEN_ARROW', triangle: 'FILL_ARROW',
        diamond: 'FILL_DIAMOND', oval: 'FILL_CIRCLE',
      };
      const lineEl = el as LineElement;
      const lineProps: any = {
        dashStyle: lineEl.lineDash ? (dashMap[lineEl.lineDash] ?? 'SOLID') : 'SOLID',
        startArrow: arrowMap[lineEl.beginArrowType] ?? 'NONE',
        endArrow: arrowMap[lineEl.endArrowType] ?? 'NONE',
      };
      if (lineEl.stroke) {
        lineProps.lineFill = {
          solidFill: {
            color: { rgbColor: { red: lineEl.stroke.r, green: lineEl.stroke.g, blue: lineEl.stroke.b } },
            alpha: lineEl.stroke.a * lineEl.opacity,
          },
        };
        lineProps.weight = { magnitude: emu(Math.max(lineEl.strokeWidth, 1)), unit: 'EMU' };
      }
      requests.push({
        updateLineProperties: {
          objectId: objId,
          lineProperties: lineProps,
          fields: lineEl.stroke
            ? 'lineFill,weight,dashStyle,startArrow,endArrow'
            : 'dashStyle,startArrow,endArrow',
        },
      });
    }
  }
  return requests;
}

async function generateGSlides(slides: SlideData[]): Promise<void> {
  // 1. Load or acquire token
  let token = await loadTokenFromStorage();
  if (!token) {
    throw new Error('Googleアカウントに接続してください');
  }
  const validToken = await ensureValidToken(token);
  if (!validToken) {
    throw new Error('トークンの更新に失敗しました。再接続してください');
  }
  token = validToken;
  const accessToken = token.accessToken;

  imageCache.clear();

  // 2. Create presentation
  statusEl.textContent = 'プレゼンテーション作成中...';
  const createRes = await fetch(`${SLIDES_BASE}/presentations`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: slides.length === 1 ? slides[0].name : 'Figma Export' }),
  });
  if (!createRes.ok) throw new Error(`presentations.create failed: ${await createRes.text()}`);
  const presentation = await createRes.json();
  const presId: string = presentation.presentationId;
  const defaultSlideId: string = presentation.slides?.[0]?.objectId ?? '';
  const masterId: string = presentation.masters?.[0]?.objectId ?? '';

  const slideWidthPx = slides.length > 0 ? slides[0].width : 960;
  const slideHeightEmu = Math.round(SLIDE_W_EMU * (slides.length > 0 ? slides[0].height / slides[0].width : 9 / 16));

  // 3. Build initial batchUpdate: set page size, delete default slide, create slides, set master bg
  const masterInfo = detectCommonMaster(slides);
  const batchInit: object[] = [];

  // Set page size
  batchInit.push({
    updatePresentationProperties: {
      presentationProperties: {
        pageSize: {
          width: { magnitude: SLIDE_W_EMU, unit: 'EMU' },
          height: { magnitude: slideHeightEmu, unit: 'EMU' },
        },
      },
      fields: 'pageSize',
    },
  });

  // Delete default blank slide
  if (defaultSlideId) {
    batchInit.push({ deleteObject: { objectId: defaultSlideId } });
  }

  // Create one slide per SlideData
  const slideObjectIds: string[] = slides.map((_, i) => `slide_${presId}_${i}`);
  for (const sid of slideObjectIds) {
    batchInit.push({
      createSlide: {
        objectId: sid,
        slideLayoutReference: { predefinedLayout: 'BLANK' },
      },
    });
  }

  // Set master background
  if (masterInfo && masterId) {
    if (masterInfo.backgroundImage) {
      statusEl.textContent = 'マスター背景画像をアップロード中...';
      const masterSlide = slides.find(s => s.backgroundImage === masterInfo.backgroundImage);
      const fp = masterSlide?.backgroundFingerprint ?? `master_${masterInfo.backgroundImage.length}`;
      const fileId = await uploadImageToDrive(masterInfo.backgroundImage, fp, accessToken);
      batchInit.push({
        updatePageProperties: {
          objectId: masterId,
          pageProperties: {
            pageBackgroundFill: {
              stretchedPictureFill: { contentUrl: driveUrl(fileId) },
            },
          },
          fields: 'pageBackgroundFill',
        },
      });
    } else if (masterInfo.background) {
      const bg = masterInfo.background;
      batchInit.push({
        updatePageProperties: {
          objectId: masterId,
          pageProperties: {
            pageBackgroundFill: {
              solidFill: {
                color: { rgbColor: { red: bg.r, green: bg.g, blue: bg.b } },
                alpha: 1.0,
              },
            },
          },
          fields: 'pageBackgroundFill',
        },
      });
    }
  }

  // Execute initial batchUpdate
  const initRes = await fetch(`${SLIDES_BASE}/presentations/${presId}:batchUpdate`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: batchInit }),
  });
  if (!initRes.ok) throw new Error(`batchUpdate (init) failed: ${await initRes.text()}`);

  // 4. Per-slide batchUpdate
  for (let i = 0; i < slides.length; i++) {
    const slideData = slides[i];
    const slideObjectId = slideObjectIds[i];
    statusEl.textContent = `スライド ${i + 1}/${slides.length} 処理中...`;

    const slideRequests: object[] = [];
    const sw = slideData.width;
    const emu = (px: number) => pxToEmu(px, sw);

    // Slide background
    const bgOverride = masterInfo?.slideOverrideBackground[i];
    const hasMaster = !!masterInfo;
    if (!hasMaster || bgOverride !== undefined) {
      const bgSource = bgOverride !== null ? bgOverride : { color: slideData.background, image: slideData.backgroundImage };
      const bgImg = bgOverride ? bgOverride.image : slideData.backgroundImage;
      const bgColor = bgOverride ? bgOverride.color : slideData.background;

      if (bgImg) {
        const fp = slideData.backgroundFingerprint ?? `slide_${i}_bg`;
        const fileId = await uploadImageToDrive(bgImg, fp, accessToken);
        slideRequests.push({
          updateSlideProperties: {
            objectId: slideObjectId,
            slideProperties: {
              pageBackgroundFill: { stretchedPictureFill: { contentUrl: driveUrl(fileId) } },
            },
            fields: 'slideProperties.pageBackgroundFill',
          },
        });
      } else if (bgColor) {
        slideRequests.push({
          updateSlideProperties: {
            objectId: slideObjectId,
            slideProperties: {
              pageBackgroundFill: {
                solidFill: {
                  color: { rgbColor: { red: bgColor.r, green: bgColor.g, blue: bgColor.b } },
                  alpha: 1.0,
                },
              },
            },
            fields: 'slideProperties.pageBackgroundFill',
          },
        });
      }
    }

    // Elements
    for (let elIdx = 0; elIdx < slideData.elements.length; elIdx++) {
      const el = slideData.elements[elIdx];
      const objId = `${slideObjectId}_el${elIdx}`;
      const pos = {
        pageObjectId: slideObjectId,
        size: {
          width: { magnitude: emu(Math.max(el.w, 1)), unit: 'EMU' },
          height: { magnitude: emu(Math.max(el.h, 1)), unit: 'EMU' },
        },
        transform: {
          scaleX: 1, scaleY: 1,
          translateX: emu(el.x), translateY: emu(el.y),
          unit: 'EMU',
        },
      };

      if (el.type === 'text') {
        slideRequests.push({ createShape: { objectId: objId, shapeType: 'TEXT_BOX', elementProperties: pos } });
        const fullText = el.segments.length > 0 ? el.segments.map(s => s.text).join('') : el.characters;
        if (fullText) {
          slideRequests.push({ insertText: { objectId: objId, insertionIndex: 0, text: fullText } });
          let charIndex = 0;
          const segsToUse = el.segments.length > 0 ? el.segments : [{
            text: el.characters, fontSize: el.fontSize, fontFamily: el.fontFamily,
            bold: el.bold, italic: el.italic, color: el.color,
            lineHeight: el.lineHeight, letterSpacing: el.letterSpacing,
          }];
          for (const seg of segsToUse) {
            const segLen = seg.text.length;
            if (segLen > 0) {
              slideRequests.push({
                updateTextStyle: {
                  objectId: objId,
                  textRange: { type: 'FIXED_RANGE', startIndex: charIndex, endIndex: charIndex + segLen },
                  style: {
                    fontFamily: resolveFontFamily(seg.fontFamily, seg.text),
                    fontSize: { magnitude: fontSizePt(seg.fontSize, sw), unit: 'PT' },
                    bold: seg.bold,
                    italic: seg.italic,
                    foregroundColor: {
                      opaqueColor: {
                        rgbColor: {
                          red: Math.min(1, seg.color.r) * el.opacity,
                          green: Math.min(1, seg.color.g) * el.opacity,
                          blue: Math.min(1, seg.color.b) * el.opacity,
                        },
                      },
                    },
                  },
                  fields: 'fontFamily,fontSize,bold,italic,foregroundColor',
                },
              });
            }
            charIndex += segLen;
          }
          const alignMap: Record<string, string> = { left: 'START', center: 'CENTER', right: 'END', justify: 'JUSTIFIED' };
          const lineHeightPx = el.lineHeight ?? (el.fontSize * 1.2);
          const lineSpacingHundredths = Math.round((lineHeightPx / Math.max(el.fontSize, 1)) * 10000);
          slideRequests.push({
            updateParagraphStyle: {
              objectId: objId,
              textRange: { type: 'ALL' },
              style: {
                alignment: alignMap[el.align] ?? 'START',
                lineSpacing: lineSpacingHundredths,
                spaceAbove: { magnitude: 0, unit: 'PT' },
                spaceBelow: { magnitude: 0, unit: 'PT' },
              },
              fields: 'alignment,lineSpacing,spaceAbove,spaceBelow',
            },
          });
          const valignMap: Record<string, string> = { TOP: 'TOP', CENTER: 'MIDDLE', BOTTOM: 'BOTTOM' };
          slideRequests.push({
            updateShapeProperties: {
              objectId: objId,
              shapeProperties: {
                contentAlignment: valignMap[el.textAlignVertical] ?? 'TOP',
                autofit: { autofitType: 'NONE' },
              },
              fields: 'contentAlignment,autofit',
            },
          });
        }

      } else if (el.type === 'rect' || el.type === 'ellipse') {
        const shapeType = el.type === 'ellipse' ? 'ELLIPSE' : el.cornerRadius > 0 ? 'ROUND_RECTANGLE' : 'RECTANGLE';
        slideRequests.push({ createShape: { objectId: objId, shapeType, elementProperties: pos } });
        const shapeProps: any = {};
        if (el.fill) {
          shapeProps.shapeBackgroundFill = {
            solidFill: {
              color: { rgbColor: { red: el.fill.r, green: el.fill.g, blue: el.fill.b } },
              alpha: el.fill.a * el.opacity,
            },
          };
        } else {
          shapeProps.shapeBackgroundFill = { propertyState: 'NOT_RENDERED' };
        }
        if (el.stroke) {
          shapeProps.outline = {
            outlineFill: {
              solidFill: {
                color: { rgbColor: { red: el.stroke.r, green: el.stroke.g, blue: el.stroke.b } },
                alpha: el.stroke.a * el.opacity,
              },
            },
            weight: { magnitude: emu(el.strokeWidth), unit: 'EMU' },
          };
        } else {
          shapeProps.outline = { propertyState: 'NOT_RENDERED' };
        }
        slideRequests.push({
          updateShapeProperties: {
            objectId: objId,
            shapeProperties: shapeProps,
            fields: 'shapeBackgroundFill,outline',
          },
        });

      } else if (el.type === 'image') {
        const cacheKey = `img_${i}_${elIdx}_${el.data.length}`;
        const fileId = await uploadImageToDrive(el.data, cacheKey, accessToken);
        slideRequests.push({
          createImage: {
            objectId: objId,
            url: driveUrl(fileId),
            elementProperties: pos,
          },
        });
        if (el.opacity < 1) {
          slideRequests.push({
            updateImageProperties: {
              objectId: objId,
              imageProperties: { transparency: 1 - el.opacity },
              fields: 'transparency',
            },
          });
        }

      } else if (el.type === 'line') {
        const lineEl = el as LineElement;
        const linePos = {
          pageObjectId: slideObjectId,
          size: {
            width: { magnitude: emu(Math.max(el.w, 1)), unit: 'EMU' },
            height: { magnitude: emu(Math.max(el.h, 1)), unit: 'EMU' },
          },
          transform: {
            scaleX: lineEl.flipH ? -1 : 1,
            scaleY: lineEl.flipV ? -1 : 1,
            translateX: emu(el.x) + (lineEl.flipH ? emu(el.w) : 0),
            translateY: emu(el.y) + (lineEl.flipV ? emu(el.h) : 0),
            unit: 'EMU',
          },
        };
        slideRequests.push({ createLine: { objectId: objId, lineCategory: 'STRAIGHT', elementProperties: linePos } });
        const dashMap: Record<string, string> = { sysDot: 'DOT', sysDash: 'DASH', lgDash: 'LONG_DASH' };
        const arrowMap: Record<string, string> = {
          none: 'NONE', arrow: 'OPEN_ARROW', triangle: 'FILL_ARROW',
          diamond: 'FILL_DIAMOND', oval: 'FILL_CIRCLE',
        };
        const lineProps: any = {
          dashStyle: lineEl.lineDash ? (dashMap[lineEl.lineDash] ?? 'SOLID') : 'SOLID',
          startArrow: arrowMap[lineEl.beginArrowType] ?? 'NONE',
          endArrow: arrowMap[lineEl.endArrowType] ?? 'NONE',
        };
        if (lineEl.stroke) {
          lineProps.lineFill = {
            solidFill: {
              color: { rgbColor: { red: lineEl.stroke.r, green: lineEl.stroke.g, blue: lineEl.stroke.b } },
              alpha: lineEl.stroke.a * lineEl.opacity,
            },
          };
          lineProps.weight = { magnitude: emu(Math.max(lineEl.strokeWidth, 1)), unit: 'EMU' };
        }
        slideRequests.push({
          updateLineProperties: {
            objectId: objId,
            lineProperties: lineProps,
            fields: lineEl.stroke ? 'lineFill,weight,dashStyle,startArrow,endArrow' : 'dashStyle,startArrow,endArrow',
          },
        });
      }
    }

    if (slideRequests.length > 0) {
      const slideRes = await fetch(`${SLIDES_BASE}/presentations/${presId}:batchUpdate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests: slideRequests }),
      });
      if (!slideRes.ok) throw new Error(`batchUpdate slide ${i} failed: ${await slideRes.text()}`);
    }
  }

  // 5. Display result URL
  const slidesUrl = `https://docs.google.com/presentation/d/${presId}/edit`;
  statusEl.innerHTML = `<a href="${slidesUrl}" target="_blank" style="color:#80ff80">Google Slidesで開く ↗</a>`;
}

// Streaming slide collection for incremental export
let pendingSlides: SlideData[] = [];

window.addEventListener('message', async (event: MessageEvent) => {
  // OAuth popup callback (no pluginMessage)
  if (!event.data.pluginMessage) {
    if (event.data.type === 'oauth-callback' && oauthResolve) {
      oauthResolve(event.data.code ?? null);
    }
    return;
  }

  const msg = event.data.pluginMessage;

  // Token data response from code.ts
  if (msg.type === 'token-data') {
    if (tokenResolve) {
      tokenResolve(msg.data ?? null);
      tokenResolve = null;
    }
    return;
  }

  switch (msg.type) {
    case 'selection': {
      const count = msg.count as number;
      const names = msg.names as string[];
      selectionInfoEl.textContent = count === 1 ? names[0] : `${count}個のフレームを選択中`;
      selectionInfoEl.style.color = '#ffffff';
      updateExportBtnState();
      break;
    }
    case 'no-selection':
      selectionInfoEl.textContent = 'フレームを選択してください';
      selectionInfoEl.style.color = '#888888';
      exportBtn.disabled = true;
      break;
    case 'progress':
      statusEl.textContent = msg.message;
      break;
    case 'export-start':
      pendingSlides = [];
      break;
    case 'export-slide': {
      const slide = msg.slide as SlideData;
      pendingSlides.push(slide);
      statusEl.textContent = `受信済み: ${pendingSlides.length}/${msg.totalSlides}`;
      break;
    }
    case 'export-done': {
      statusEl.textContent = 'Google Slides生成中...';
      try {
        await generateGSlides(pendingSlides);
        // statusEl updated inside generateGSlides with link
      } catch (e) {
        statusEl.textContent = e instanceof Error ? e.message : String(e);
        statusEl.style.color = '#ff8080';
      }
      pendingSlides = [];
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
    }
    case 'export-data': {
      // Legacy fallback
      const slides = msg.slides as SlideData[];
      statusEl.textContent = 'Google Slides生成中...';
      try {
        await generateGSlides(slides);
      } catch (e) {
        statusEl.textContent = e instanceof Error ? e.message : String(e);
        statusEl.style.color = '#ff8080';
      }
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
    }
    case 'error':
      statusEl.textContent = msg.message;
      statusEl.style.color = '#ff8080';
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
  }
});

// Auth state management
let isAuthenticated = false;

function updateExportBtnState(): void {
  // Enable export only if authenticated AND frame is selected
  const hasSelection = selectionInfoEl.style.color !== '#888888' && selectionInfoEl.textContent !== 'フレームを選択してください';
  exportBtn.disabled = !isAuthenticated || !hasSelection;
}

function setAuthStatus(authenticated: boolean): void {
  isAuthenticated = authenticated;
  if (authenticated) {
    authStatusEl.textContent = '認証済';
    authStatusEl.style.color = '#80ff80';
    authBtn.style.display = 'none';
    disconnectBtn.style.display = 'block';
  } else {
    authStatusEl.textContent = '未認証';
    authStatusEl.style.color = '#888888';
    authBtn.style.display = 'block';
    disconnectBtn.style.display = 'none';
  }
  updateExportBtnState();
}

authBtn.addEventListener('click', async () => {
  authBtn.disabled = true;
  statusEl.textContent = '認証中...';
  statusEl.style.color = '#aaaaaa';
  try {
    const token = await startOAuthFlow();
    if (token) {
      setAuthStatus(true);
      statusEl.textContent = '認証が完了しました';
      statusEl.style.color = '#80ff80';
    } else {
      statusEl.textContent = '認証がキャンセルされました';
      statusEl.style.color = '#ff8080';
    }
  } catch (e) {
    statusEl.textContent = e instanceof Error ? e.message : String(e);
    statusEl.style.color = '#ff8080';
  }
  authBtn.disabled = false;
});

disconnectBtn.addEventListener('click', () => {
  deleteTokenFromStorage();
  setAuthStatus(false);
  statusEl.textContent = '接続を解除しました';
  statusEl.style.color = '#aaaaaa';
});

exportBtn.addEventListener('click', () => {
  exportBtn.disabled = true;
  statusEl.textContent = '処理中...';
  statusEl.style.color = '#aaaaaa';
  progressBar.style.display = 'block';
  parent.postMessage({ pluginMessage: { type: 'start-export' } }, '*');
});

// Initialize: check for existing token on load
(async () => {
  const token = await loadTokenFromStorage();
  setAuthStatus(!!token);
})();
