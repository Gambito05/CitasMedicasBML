import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

const _SERVIDOR = environment.servidor;

export interface CambioPasswordInput {
    password_actual: string;
    password_nueva: string;
}

export interface ResetPasswordInput {
    password_nueva: string;
}

@Service()
export class UsuarioService {
    private readonly http = inject(HttpClient);

    cambiarPassword(datos: CambioPasswordInput) {
        return this.http.patch<any>(`${_SERVIDOR}/usuarios/password`, datos);
    }

    reiniciarPassword(usuarioId: number, datos: ResetPasswordInput) {
        return this.http.patch<any>(`${_SERVIDOR}/usuarios/reset-password/${usuarioId}`, datos);
    }
}
