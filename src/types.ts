export interface Pregunta {
  id: string;
  estado_edicion: string;
  ediciones: string[];
  numero_2025: number | null;
  numero_anterior: number | null;
  categoria: string;
  pregunta: string;
  respuesta: string;
  elementos_respuesta: string[];
  es_himno: boolean;
  es_oracion_bandera: boolean;
}

export interface MetadataExamen {
  duracion_minutos: number;
  nota_minima_aprobacion: number;
  fase_1_entrevista_verbal: {
    total_preguntas: number;
    preguntas_generales: number;
    valor_pregunta_general: number;
    pregunta_himno_nacional: number;
    valor_himno_nacional: number;
    puntaje_maximo: number;
    puntaje_minimo_aprobacion: number;
  };
  fase_2_cuestionario_escrito: {
    total_preguntas: number;
    valor_por_pregunta: number;
    puntaje_maximo: number;
  };
}

export interface BancoMetadata {
  titulo: string;
  resumen_comparativo: {
    total_preguntas_unicas: number;
    compartidas_ambas_ediciones: number;
    nuevas_en_septiembre_2025: number;
    exclusivas_edicion_anterior: number;
  };
  reglas_examen: MetadataExamen;
}

export interface BancoMaestro {
  metadata: BancoMetadata;
  preguntas: Pregunta[];
}

export type FiltroEdicion = 'todas' | 'ambas' | 'septiembre2025' | 'anterior';

export const ETIQUETAS_EDICION: Record<FiltroEdicion, string> = {
  todas: 'Todas las preguntas',
  ambas: 'Ambas ediciones',
  septiembre2025: 'Septiembre 2025',
  anterior: 'Edición Anterior',
};

export interface CardState {
  box: number;
  last: string;
}

export type CardMap = Record<string, CardState>;

export interface RespuestaFase2 {
  id: string;
  elegida: string;
  correcta: string;
  acierta: boolean;
}

export interface Intento {
  id: string;
  fecha: string;
  edicion: string;
  fase1_generales: { id: string; correcta: boolean }[];
  himno_valor: number;
  nota_fase1: number;
  respuestas_fase2: RespuestaFase2[];
  aciertos_fase2: number;
  nota_fase2: number;
  nota_final: number;
  aprobado: boolean;
  tiempo_usado_seg: number;
}
