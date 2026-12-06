import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import type { BorradorDocumento } from "../types/lexia";

export async function exportarDocumentoDocx(docData: BorradorDocumento): Promise<void> {
  const lines = docData.contenido.split(/\r?\n/);

  const paragraphs: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: docData.titulo.toUpperCase(),
          bold: true,
          size: 24,
          font: "Times New Roman",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 260 },
      children: [
        new TextRun({
          text: `${docData.tipo} · Fuero: ${docData.fuero} · Ref.: ${docData.expedienteRef || "Sin referencia"}`,
          italics: true,
          size: 20,
          font: "Times New Roman",
        }),
      ],
    }),
  ];

  if (docData.estado !== "Aprobado para Exportación") {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: "BORRADOR INTERNO — PENDIENTE DE APROBACIÓN HUMANA — NO APTO PARA PRESENTACIÓN",
            bold: true,
            size: 20,
            color: "991B1B",
            font: "Times New Roman",
          }),
        ],
      })
    );
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: "", spacing: { after: 100 } }));
      continue;
    }

    const isHeading =
      trimmed.startsWith("OBJETO:") ||
      trimmed.startsWith("SEÑOR") ||
      trimmed.startsWith("EXCMA.") ||
      /^(I|II|III|IV|V|VI|VII|VIII|PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA|SEXTA)\b/.test(trimmed) ||
      trimmed === "PROVEER DE CONFORMIDAD Y SERÁ JUSTICIA." ||
      trimmed === "SERÁ JUSTICIA.";

    paragraphs.push(
      new Paragraph({
        alignment: isHeading ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
        spacing: { after: 140, line: 320 },
        children: [
          new TextRun({
            text: rawLine,
            bold: isHeading,
            size: 24,
            font: "Times New Roman",
          }),
        ],
      })
    );
  }

  paragraphs.push(
    new Paragraph({
      spacing: { before: 320, after: 80 },
      children: [
        new TextRun({
          text: `Control de Auditoría LexIA Paraguay | Estado: ${docData.estado}${
            docData.aprobadoPor ? ` | Aprobado por: ${docData.aprobadoPor} (Mat. CSJ ${docData.matriculaCsj || "S/D"})` : ""
          }`,
          size: 18,
          italics: true,
          font: "Times New Roman",
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1700,
            },
          },
        },
        children: paragraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeName = docData.titulo
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "_")
    .replace(/^_|_$/g, "");
  a.download = `${safeName || "escrito_lexia_paraguay"}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function calcularFechaVencimientoParaguay(
  fechaNotificacion: string,
  plazoDias: number,
  tipoDias: "Hábiles" | "Corridos",
  feriadosFijos: string[]
): string {
  if (!fechaNotificacion || plazoDias <= 0) return "";
  const [y, m, d] = fechaNotificacion.split("-").map(Number);
  if (!y || !m || !d) return "";

  const cursor = new Date(y, m - 1, d);
  // El plazo comienza a correr al día siguiente de la notificación (Art. 146 CPC)
  if (tipoDias === "Corridos") {
    cursor.setDate(cursor.getDate() + plazoDias);
    return cursor.toISOString().slice(0, 10);
  }

  let contados = 0;
  let guard = 0;
  while (contados < plazoDias && guard < 1000) {
    guard += 1;
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    const mm = String(cursor.getMonth() + 1).padStart(2, "0");
    const dd = String(cursor.getDate()).padStart(2, "0");
    const mmdd = `${mm}-${dd}`;
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = feriadosFijos.includes(mmdd);
    if (!isWeekend && !isHoliday) {
      contados += 1;
    }
  }

  const yy = cursor.getFullYear();
  const mmOut = String(cursor.getMonth() + 1).padStart(2, "0");
  const ddOut = String(cursor.getDate()).padStart(2, "0");
  return `${yy}-${mmOut}-${ddOut}`;
}
