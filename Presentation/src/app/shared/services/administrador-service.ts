import { inject, Service, signal } from '@angular/core';
import { AdministradorCreateInput, AdministradorModel } from '../models/administrador-model';
import { environment } from '../../../environments/environment';
import { HttpClient, httpResource } from '@angular/common/http';

type ParametrosAdmin = Record<string, string | number | boolean>;
const _SERVIDOR = environment.servidor;

interface RespuestaAdmins {
  data: AdministradorModel[];
  pagination: {
    offset: number;
    limit: number;
    total: number;
  };
}

interface RespuestaAdmin {
  data: AdministradorModel | null;
}

@Service()
export class AdministradorService {
    private readonly parametros = signal<ParametrosAdmin | null>(null);
    private readonly adminId = signal<number | null>(null);
    private readonly pagina = signal({ offset: 0, limit: 5 });
    private readonly http = inject(HttpClient);
    
    readonly administradores = httpResource<RespuestaAdmins>(() => {const parametros = this.parametros();
        const { offset, limit } = this.pagina();
        if (parametros === null) {
        return undefined;
        }

        return {
        url: `${_SERVIDOR}/administradores/filter/${offset}/${limit}`,
        params: parametros,
        };
    });

    readonly adminPorId = httpResource<RespuestaAdmin>(() => {
        const id = this.adminId();
        return id === null ? undefined : `${_SERVIDOR}/administradores/${id}`;
    });

    filtrar(parametros: ParametrosAdmin): void {
        this.pagina.update((p) => ({ ...p, offset: 0 }));
        this.parametros.set({ ...parametros });
    }

    paginar(offset: number, limit: number): void {
        this.pagina.set({ offset, limit });
    }

    buscarPorId(id: number): void {
        this.adminId.set(id);
    }

    guardar(datos: AdministradorCreateInput, id?: number) {
        if (id !== undefined) {
        return this.http.put<any>(`${_SERVIDOR}/administradores/${id}`, { nombre_completo: datos.nombre_completo });
        } else {
        return this.http.post<any>(`${_SERVIDOR}/administradores`, datos);
        }
    }

    eliminar(id: number) {
        return this.http.delete<any>(`${_SERVIDOR}/administradores/${id}`);
    }
}
