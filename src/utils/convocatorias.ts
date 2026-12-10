import data from '../data/convocatorias.json';

export interface Taller {
  nombre: string;
  descripcion: string;
  publico: string;
  horario: string;
  salon: string;
  fechas: string;
  requisitos: string;
  cartel: string;
}

interface Edicion {
  periodo: string;
  slug: string;
  modalidad: string;
  duracion: string;
  talleres: Taller[];
}

interface Inscripcion {
  estado: 'proxima' | 'abierta' | 'cerrada';
  fechas: string;
  formulario?: string;
  responsivaMenor?: string;
  responsivaMayor?: string;
}

type EdicionActual = Edicion & { inscripcion: Inscripcion };
interface Catalogo {
  actual: EdicionActual | null;
  archivo: Edicion[];
}

const catalogo = data as Catalogo;
export const { actual, archivo } = catalogo;

function esHttps(value?: string): boolean {
  return /^https:\/\/[^/\s]+(?:[/?#][^\s]*)?$/i.test(value || '');
}

const slugs = new Set<string>();
for (const edicion of [...archivo, ...(actual ? [actual] : [])]) {
  if (!edicion.periodo.trim() || !/^[a-z0-9-]+$/.test(edicion.slug) || slugs.has(edicion.slug)) {
    throw new Error(`Periodo o identificador inválido o duplicado: ${edicion.slug}`);
  }
  slugs.add(edicion.slug);
  const nombres = new Set<string>();
  for (const taller of edicion.talleres) {
    const nombre = taller.nombre.trim().toLocaleLowerCase('es');
    if (!nombre || nombres.has(nombre) || taller.nombre.includes('[') || /^nombre d[e]?l? taller$/i.test(nombre)) {
      throw new Error(`Nombre de taller provisional o duplicado en ${edicion.periodo}: ${taller.nombre}`);
    }
    nombres.add(nombre);
    if (taller.cartel && !/^\/documentos\/[\w.\/-]+\.pdf$/i.test(taller.cartel)) {
      throw new Error(`Ruta de cartel inválida para ${taller.nombre}`);
    }
  }
}
if (actual) {
  const { estado, fechas, formulario, responsivaMenor, responsivaMayor } = actual.inscripcion;
  if (!['proxima', 'abierta', 'cerrada'].includes(estado) || (estado !== 'cerrada' && !fechas.trim())) {
    throw new Error('Confirma el estado y las fechas de inscripción de la edición actual.');
  }
  if (estado === 'abierta' && (!esHttps(formulario) || /\/closedform(?:[/?#]|$)/i.test(formulario || '') || !actual.talleres.length)) {
    throw new Error('Para abrir inscripciones se requiere un formulario vigente y al menos un taller.');
  }
  for (const enlace of [responsivaMenor, responsivaMayor]) {
    if (enlace && !esHttps(enlace)) throw new Error('La responsiva debe usar un enlace HTTPS válido.');
  }
}

const estado = actual?.inscripcion.estado;
export const inscripcionAbierta = estado === 'abierta';
export const estadoInscripcion = inscripcionAbierta
  ? 'Inscripciones abiertas'
  : estado === 'proxima'
    ? 'Inscripciones próximamente'
    : 'Inscripciones cerradas';
export const detalleInscripcion = actual
  ? actual.inscripcion.fechas || 'El registro para este periodo ya no está abierto.'
  : 'Próxima convocatoria por anunciar.';
