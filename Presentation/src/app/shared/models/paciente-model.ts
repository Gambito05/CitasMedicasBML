export interface PacienteModel {
    id?: number;
    usuario_id?: number;
    cedula: string;
    nombre_completo: string;
    telefono?: string;
    fecha_nacimiento: string;
    username?: string;
    password?: string;
}

export type PacienteCreateInput = Omit<PacienteModel, 'id' | 'usuario_id'>;
export type PacienteUpdateInput = Omit<PacienteModel, 'usuario_id' | 'username' | 'password'> & { id: number };
