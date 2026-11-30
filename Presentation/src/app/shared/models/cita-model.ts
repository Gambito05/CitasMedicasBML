export type EstadoCita = 'Programada' | 'Completada' | 'Cancelada';

export interface CitaModel {
    id?: number;
    paciente_id: number;
    medico_id: number;
    paciente_nombre?: string;
    paciente_cedula?: string;
    medico_nombre?: string;
    especialidad_nombre?: string;
    fecha_hora: string;
    motivo?: string | null;
    estado?: EstadoCita;
}

export type CitaCreateInput = {
    paciente_id: number;
    medico_id: number;
    fecha_hora: string;
    motivo?: string | null;
};

export type CitaUpdateInput = Partial<CitaCreateInput>;