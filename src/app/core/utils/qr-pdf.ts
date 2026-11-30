import { create } from 'qrcode';

/** Datos que se imprimen en el PDF del QR de cobro del conductor. */
export interface QrPdfData {
  /** Texto que va dentro del código QR. */
  qrContent: string;
  routeCode: string;
  unitNumber: string;
  driverName: string;
  fare: number;
  /** Id único del QR (va al pie de la hoja). */
  qrId: string;
}

/** Hoja carta en puntos PDF. */
const PAGE_W = 612;
const PAGE_H = 792;
const QR_SIZE = 380;
const MARGIN = 56;

/** Caracteres fuera de Latin-1 que sí existen en WinAnsiEncoding. */
const WIN_ANSI_EXTRA: Record<string, number> = {
  '€': 0x80,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
};

/**
 * Arma un PDF de una página (tamaño carta) con el QR de cobro del conductor,
 * listo para imprimir y pegar en la unidad. El QR se dibuja como vectores,
 * así se imprime nítido a cualquier tamaño.
 */
export function buildQrPdf(data: QrPdfData): Uint8Array {
  const content = pageContent(data);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];

  // Todo el texto es de 1 byte por carácter, así que la posición en el texto es la del byte.
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i);
  return bytes;
}

function pageContent(data: QrPdfData): string {
  const ops: string[] = [];

  // Franja superior azul de RouteSV
  ops.push('0.055 0.133 0.271 rg', `0 ${PAGE_H - 120} ${PAGE_W} 120 re f`);
  ops.push(...text('F2', 36, MARGIN, PAGE_H - 70, 'RouteSV', '0.961 0.816 0.125'));
  ops.push(...text('F1', 14, MARGIN, PAGE_H - 96, 'Paga tu pasaje con la app', '1 1 1'));

  // Datos de la unidad
  const navy = '0.055 0.133 0.271';
  const route = `Ruta ${data.routeCode} · Unidad ${data.unitNumber}`;
  ops.push(...text('F2', 22, MARGIN, PAGE_H - 172, route, navy));
  ops.push(...text('F1', 14, MARGIN, PAGE_H - 198, `Conductor: ${data.driverName}`, navy));
  ops.push(...text('F1', 14, MARGIN, PAGE_H - 218, `Tarifa: $${data.fare.toFixed(2)}`, navy));

  // Código QR, centrado
  const x0 = (PAGE_W - QR_SIZE) / 2;
  const top = PAGE_H - 250;
  ops.push('0 0 0 rg', ...qrRects(data.qrContent, x0, top, QR_SIZE), 'f');

  // Pie
  const footer = 'Escanea este código con la app RouteSV para pagar tu pasaje.';
  ops.push(...text('F1', 13, MARGIN, top - QR_SIZE - 40, footer, navy));
  ops.push(...text('F1', 10, MARGIN, top - QR_SIZE - 60, `ID del QR: ${data.qrId}`, '0.4 0.4 0.4'));

  return ops.join('\n');
}

/** Un rectángulo por cada tramo seguido de módulos oscuros de una fila. */
function qrRects(content: string, x0: number, top: number, size: number): string[] {
  const { modules } = create(content, { errorCorrectionLevel: 'M' });
  const n = modules.size;
  const cell = size / n;
  const rects: string[] = [];
  for (let row = 0; row < n; row++) {
    let col = 0;
    while (col < n) {
      if (!modules.data[row * n + col]) {
        col++;
        continue;
      }
      const start = col;
      while (col < n && modules.data[row * n + col]) col++;
      const x = x0 + start * cell;
      const y = top - (row + 1) * cell;
      rects.push(`${num(x)} ${num(y)} ${num((col - start) * cell)} ${num(cell)} re`);
    }
  }
  return rects;
}

function text(font: 'F1' | 'F2', size: number, x: number, y: number, value: string, rgb: string) {
  return [`${rgb} rg`, `BT /${font} ${size} Tf ${num(x)} ${num(y)} Td (${pdfText(value)}) Tj ET`];
}

/** Texto para un string PDF en WinAnsiEncoding (acentos y ñ incluidos). */
export function pdfText(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 63;
    let byte =
      WIN_ANSI_EXTRA[ch] ?? (code >= 32 && code <= 255 && (code < 127 || code > 159) ? code : 63);
    if (byte === 127) byte = 63;
    const c = String.fromCharCode(byte);
    out += c === '(' || c === ')' || c === '\\' ? `\\${c}` : c;
  }
  return out;
}

function num(value: number): string {
  return Number(value.toFixed(2)).toString();
}
