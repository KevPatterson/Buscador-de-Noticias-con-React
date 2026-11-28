// Generación de boletines en Word. Se conserva el formato original de la app y
// se añade una plantilla inspirada en el boletín diario facilitado por el usuario.
import {
  AlignmentType,
  BookmarkEnd,
  BookmarkStart,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  HorizontalPositionAlign,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  TableOfContents,
  TextRun,
  TextWrappingType,
  VerticalPositionAlign,
  VerticalPositionRelativeFrom,
} from 'docx';
import cleanArticle from './cleanArticle.js';

export const PLANTILLA_CLASICA = 'clasica';
export const PLANTILLA_DIARIO = 'diario';

const CLASICA_FUENTE = 'Arial';
const CLASICA_CUERPO = 24;
const CLASICA_TITULO = 32;

const DIARIO_FUENTE = 'Arial';
const DIARIO_AZUL = '1F4E79';
const DIARIO_AZUL_CLARO = '2E74B5';
const DIARIO_ENLACE = '0563C1';
const DIARIO_BLANCO = 'FFFFFF';
const DIARIO_TAMANO_TITULO = 24;
const DIARIO_TAMANO_CUERPO = 22;
const DIARIO_TAMANO_SUMARIO = 20;
const DIARIO_TAMANO_PIE = 28;

const ARCHIVOS_PLANTILLA = {
  cabeceraPrimera: 'cabecera-primera.jpg',
  cabeceraRestante: 'cabecera-restante.jpg',
  piePrimera: 'pie-primera.jpg',
  pieRestante: 'pie-restante.jpg',
};

// Ancla compartida por el sumario y los titulos para que Word regenere los enlaces.
const anclaNoticia = (indice) => `noticia_${indice + 1}`;

const crearRunClasica = (text, { bold = false, italic = false, size = CLASICA_CUERPO, font = CLASICA_FUENTE } = {}) =>
  new TextRun({ text, bold, italic, size, font });

const crearRun = (
  text,
  { bold = false, italics = false, color = undefined, size = DIARIO_TAMANO_CUERPO, underline = false } = {}
) =>
  new TextRun({
    text,
    font: DIARIO_FUENTE,
    bold,
    italics,
    color,
    size,
    ...(underline ? { underline: {} } : {}),
  });

const obtenerTextoArticulo = (noticia) => cleanArticle(noticia?.reportText || 'Sin contenido disponible.');

const urlImagenPlantilla = (archivo) => `${import.meta.env?.BASE_URL || '/'}plantilla-boletin/${archivo}`;

const convertirBlobADataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(new Error('No se pudo leer una imagen de la plantilla.'));
    lector.readAsDataURL(blob);
  });

const cargarImagen = async (archivo) => {
  try {
    const respuesta = await fetch(urlImagenPlantilla(archivo));
    if (!respuesta.ok) return null;
    return await convertirBlobADataUrl(await respuesta.blob());
  } catch {
    // Si falta algún recurso, el documento se genera igual con el resto de la plantilla.
    return null;
  }
};

export const cargarImagenesPlantilla = async () => {
  const entradas = await Promise.all(
    Object.entries(ARCHIVOS_PLANTILLA).map(async ([clave, archivo]) => [clave, await cargarImagen(archivo)])
  );
  return Object.fromEntries(entradas);
};

const imagenFlotante = (dataUrl, width, height, { horizontalAlign, verticalAlign, verticalOffset }) => {
  if (!dataUrl) return null;

  return new ImageRun({
    type: 'jpg',
    data: dataUrl,
    transformation: { width, height },
    altText: { title: 'Plantilla del boletín', description: 'Imagen decorativa de la plantilla', name: 'plantilla' },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, align: horizontalAlign },
      verticalPosition: verticalOffset
        ? { relative: VerticalPositionRelativeFrom.PAGE, offset: verticalOffset }
        : { relative: VerticalPositionRelativeFrom.PAGE, align: verticalAlign },
      wrap: { type: TextWrappingType.NONE },
      behindDocument: true,
      allowOverlap: true,
      layoutInCell: true,
    },
  });
};

export const construirDocumentoClasico = (noticias = []) => {
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.TITLE,
      spacing: { after: 420 },
      children: [crearRunClasica('Boletin de Noticias', { bold: true, size: 34 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [crearRunClasica('SUMARIO', { bold: true, size: CLASICA_TITULO })],
    }),
    crearSumario(noticias),
  ];

  noticias.forEach((news, index) => {
    const title = news.title || `Noticia ${index + 1}`;
    const content = obtenerTextoArticulo(news);
    const sourceUrl = news.link || 'Sin URL de fuente';

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 140 },
        children: [
          new BookmarkStart(anclaNoticia(index), index + 1),
          crearRunClasica(title, { bold: true, size: CLASICA_TITULO }),
          new BookmarkEnd(index + 1),
        ],
      })
    );

    if (news.resumen) {
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 140 },
          children: [crearRunClasica(news.resumen, { italic: true, size: CLASICA_CUERPO })],
        })
      );
    }

    content.split(/\n{2,}/).forEach((block) => {
      if (!block.trim()) return;
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 120 },
          children: [crearRunClasica(block.trim(), { size: CLASICA_CUERPO })],
        })
      );
    });

    children.push(
      new Paragraph({
        spacing: { before: 80, after: 280 },
        children: [
          crearRunClasica('Fuente: ', { bold: true, size: CLASICA_CUERPO }),
          new TextRun({
            text: sourceUrl,
            style: 'Hyperlink',
            font: CLASICA_FUENTE,
            size: CLASICA_CUERPO,
          }),
        ],
      })
    );
  });

  return new Document({
    features: { updateFields: true },
    sections: [{ properties: {}, children }],
  });
};

const crearCabeceraConRotulo = (imagenes = {}) =>
  new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 200, after: 0 },
        children: [
          ...(imagenes.cabeceraPrimera
            ? [
                imagenFlotante(imagenes.cabeceraPrimera, 624, 74, {
                  horizontalAlign: HorizontalPositionAlign.LEFT,
                  verticalAlign: VerticalPositionAlign.TOP,
                }),
              ]
            : []),
          crearRun('Boletín diario', { bold: true, color: DIARIO_AZUL_CLARO, size: DIARIO_TAMANO_SUMARIO }),
        ],
      }),
    ],
  });

const crearCabeceraFondo = (imagenes = {}) =>
  new Header({
    children: [
      new Paragraph({
        children: imagenes.cabeceraRestante
          ? [
              imagenFlotante(imagenes.cabeceraRestante, 801, 617, {
                horizontalAlign: HorizontalPositionAlign.LEFT,
                verticalAlign: VerticalPositionAlign.TOP,
              }),
            ]
          : [],
      }),
    ],
  });

const crearPieConSumario = (imagenes = {}) =>
  new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 220, after: 40 },
        children: [
          ...(imagenes.piePrimera
            ? [
                imagenFlotante(imagenes.piePrimera, 792, 214, {
                  horizontalAlign: HorizontalPositionAlign.RIGHT,
                  verticalAlign: VerticalPositionAlign.BOTTOM,
                }),
              ]
            : []),
          crearRun('SUMARIO', { bold: true, color: DIARIO_BLANCO, size: DIARIO_TAMANO_PIE }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 0 },
        children: [
          new TextRun({
            children: [PageNumber.CURRENT],
            font: DIARIO_FUENTE,
            bold: true,
            color: DIARIO_BLANCO,
            size: DIARIO_TAMANO_PIE,
          }),
        ],
      }),
    ],
  });

const crearPieSimple = (imagenes = {}) =>
  new Footer({
    children: [
      new Paragraph({
        children: imagenes.pieRestante
          ? [
              imagenFlotante(imagenes.pieRestante, 822, 123, {
                horizontalAlign: HorizontalPositionAlign.RIGHT,
                verticalAlign: VerticalPositionAlign.BOTTOM,
              }),
            ]
          : [],
      }),
    ],
  });

// Campo TOC real: las entradas en caché hacen visible el sumario de inmediato y
// el marcador dirty obliga a Word a recalcularlo al abrir el documento.
const crearSumario = (noticias = []) =>
  new TableOfContents('Sumario', {
    headingStyleRange: '1-3',
    hyperlink: true,
    beginDirty: true,
    cachedEntries: noticias.map((noticia, indice) => ({
      title: noticia.title || `Noticia ${indice + 1}`,
      level: 1,
      page: indice + 2,
      href: anclaNoticia(indice),
    })),
  });

const crearBloqueInstitucional = () => {
  const parrafoCentrado = (texto, opciones = {}) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 40 },
      children: [crearRun(texto, { size: DIARIO_TAMANO_SUMARIO, ...opciones })],
    });

  return [
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 280, after: 160, line: 320, lineRule: LineRuleType.EXACT },
      children: [
        crearRun(
          'NOTA: Los criterios que se exponen en los materiales seleccionados se respetan en función de que el lector pueda apreciar el punto de vista del autor original y arribe a sus propias conclusiones.'
        ),
      ],
    }),
    parrafoCentrado('________________________________________________________________________________'),
    parrafoCentrado('BANCO CENTRAL DE CUBA', { bold: true }),
    parrafoCentrado('Dirección de Información y Comunicación Institucional (DICI)'),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 40 },
      children: [
        crearRun('Correo electrónico: ', { size: DIARIO_TAMANO_SUMARIO }),
        new ExternalHyperlink({
          link: 'mailto:yadira@bc.gob.cu',
          children: [crearRun('yadira@bc.gob.cu', { color: DIARIO_ENLACE, size: DIARIO_TAMANO_SUMARIO, underline: true })],
        }),
        crearRun(' y ', { size: DIARIO_TAMANO_SUMARIO }),
        new ExternalHyperlink({
          link: 'mailto:niusha@bc.gob.cu',
          children: [crearRun('niusha@bc.gob.cu', { color: DIARIO_ENLACE, size: DIARIO_TAMANO_SUMARIO, underline: true })],
        }),
      ],
    }),
    parrafoCentrado('Elaborado por:  Lic. Yadira Forján Pérez y Lic. Niusha Hernández Martín'),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 40 },
      children: [
        crearRun('Para esta y más información Ud. puede acceder al Portal Interbancario: ', {
          size: DIARIO_TAMANO_SUMARIO,
        }),
        new ExternalHyperlink({
          link: 'http://www.interbancario.cu',
          children: [crearRun('http://www.interbancario.cu', { color: DIARIO_ENLACE, size: DIARIO_TAMANO_SUMARIO, underline: true })],
        }),
      ],
    }),
  ];
};

export const construirDocumentoDiario = (noticias = [], imagenes = {}) => {
  const children = [
    crearSumario(noticias),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  noticias.forEach((noticia, index) => {
    const title = noticia.title || `Noticia ${index + 1}`;
    const content = obtenerTextoArticulo(noticia);
    const anchor = anclaNoticia(index);

    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 80, after: 80, line: 276, lineRule: LineRuleType.AUTO },
        children: [
          new BookmarkStart(anchor, index + 1),
          crearRun(title, { bold: true, color: DIARIO_AZUL, size: DIARIO_TAMANO_TITULO }),
          new BookmarkEnd(index + 1),
        ],
      })
    );

    if (noticia.resumen) {
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 120, line: 320, lineRule: LineRuleType.EXACT },
          alignment: AlignmentType.JUSTIFIED,
          children: [crearRun(noticia.resumen, { italics: true, size: DIARIO_TAMANO_CUERPO })],
        })
      );
    }

    content.split(/\n{2,}/).forEach((block) => {
      if (!block.trim()) return;
      children.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 160, line: 320, lineRule: LineRuleType.EXACT },
          children: [crearRun(block.trim(), { size: DIARIO_TAMANO_CUERPO })],
        })
      );
    });

    if (noticia.link) {
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 240 },
          children: [
            new ExternalHyperlink({
              link: noticia.link,
              children: [crearRun(noticia.link, { color: DIARIO_ENLACE, size: DIARIO_TAMANO_SUMARIO, underline: true })],
            }),
          ],
        })
      );
    }
  });

  children.push(...crearBloqueInstitucional());

  return new Document({
    features: { updateFields: true },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1701, right: 1134, bottom: 1985, left: 1418, header: 709, footer: 387, gutter: 0 },
          },
          grid: { linePitch: 360 },
          titlePage: true,
        },
        headers: {
          default: crearCabeceraConRotulo(imagenes),
          first: crearCabeceraFondo(imagenes),
        },
        footers: {
          default: crearPieConSumario(imagenes),
          first: crearPieSimple(imagenes),
        },
        children,
      },
    ],
  });
};

export const construirDocumentoBoletin = (noticias = [], { plantilla = PLANTILLA_CLASICA, imagenes = {} } = {}) => {
  if (plantilla === PLANTILLA_DIARIO) return construirDocumentoDiario(noticias, imagenes);
  return construirDocumentoClasico(noticias);
};

export const generarBoletinDocx = async (noticias = [], { plantilla = PLANTILLA_CLASICA } = {}) => {
  const imagenes = plantilla === PLANTILLA_DIARIO ? await cargarImagenesPlantilla() : {};
  const documento = construirDocumentoBoletin(noticias, { plantilla, imagenes });
  const blob = await Packer.toBlob(documento);

  return {
    blob,
    nombreArchivo: plantilla === PLANTILLA_DIARIO ? 'Boletin_diario.docx' : 'Boletin_Noticias.docx',
  };
};
