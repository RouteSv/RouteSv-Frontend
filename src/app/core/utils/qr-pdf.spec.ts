import { buildQrPdf, pdfText } from './qr-pdf';

const data = {
  qrContent: JSON.stringify({
    busId: 'bus-88-a-u01',
    routeCode: '88-A',
    fare: 0.25,
    rideId: 'r-1',
  }),
  routeCode: '88-A',
  unitNumber: 'B-88A-01',
  driverName: 'José Peña',
  fare: 0.25,
  qrId: 'r-1',
};

function asText(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => String.fromCharCode(b)).join('');
}

describe('buildQrPdf', () => {
  it('arma un PDF válido con la tabla xref apuntando a cada objeto', () => {
    const pdf = asText(buildQrPdf(data));
    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);

    const startxref = Number(/startxref\n(\d+)\n/.exec(pdf)?.[1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const entries = [...pdf.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) =>
      Number(m[1]),
    );
    expect(entries).toHaveLength(6);
    entries.forEach((offset, i) =>
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true),
    );
  });

  it('el largo del stream coincide con su contenido', () => {
    const pdf = asText(buildQrPdf(data));
    const match = /<< \/Length (\d+) >>\nstream\n/.exec(pdf)!;
    const start = match.index + match[0].length;
    const end = pdf.indexOf('\nendstream', start);
    expect(end - start).toBe(Number(match[1]));
  });

  it('incluye la ruta, la unidad, el conductor y la tarifa', () => {
    const pdf = asText(buildQrPdf(data));
    expect(pdf).toContain(`(${pdfText('Ruta 88-A · Unidad B-88A-01')})`);
    expect(pdf).toContain(`(${pdfText('Conductor: José Peña')})`);
    expect(pdf).toContain('(Tarifa: $0.25)');
    expect(pdf).toContain('(ID del QR: r-1)');
  });
});

describe('pdfText', () => {
  it('escapa paréntesis y barras, y pasa los acentos a WinAnsi', () => {
    expect(pdfText('a(b)c\\')).toBe('a\\(b\\)c\\\\');
    expect(pdfText('ñ')).toBe(String.fromCharCode(0xf1));
    expect(pdfText('—')).toBe(String.fromCharCode(0x97));
    expect(pdfText('😀')).toBe('?');
  });
});
