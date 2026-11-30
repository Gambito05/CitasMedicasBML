import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { CitaCreateInput, CitaModel, CitaUpdateInput, EstadoCita } from '../models/cita-model';
import { environment } from '../../../environments/environment';


type ParametrosCita = Record<string, string | number | boolean>;
const _SERVIDOR = environment.servidor;

interface RespuestaCitas {
  data: CitaModel[];
  pagination?: {
    offset: number;
    limit: number;
    total: number;
  };
}

interface RespuestaCita {
  data: CitaModel | null;
}

@Service()
export class CitaService {
    private readonly parametros = signal<ParametrosCita | null>(null);
    private readonly citaId = signal<number | null>(null);
    private readonly pagina = signal({ offset: 0, limit: 5 });
    private readonly modoMisCitas = signal<boolean>(false);
    private readonly triggerMisCitas = signal<number>(0);
    private readonly http = inject(HttpClient);
    
      // Listado paginado con filtros (para Admin)
    readonly citas = httpResource<RespuestaCitas>(() => {
        const parametros = this.parametros();
        const { offset, limit } = this.pagina();
        if (parametros === null) {
            return undefined;
        }
    
        return {
            url: `${_SERVIDOR}/citas/filter/${offset}/${limit}`,
            params: parametros,
        };
    });
    
      // Listado propio (para Médico y Paciente via /citas/mis-citas)
    readonly misCitas = httpResource<RespuestaCitas | CitaModel[]>(() => {
        const activo = this.modoMisCitas();
        this.triggerMisCitas(); // dependencia reactiva para recargar
        if (!activo) {
            return undefined;
        }
        return `${_SERVIDOR}/citas/mis-citas`;
    });
    
    readonly citaPorId = httpResource<RespuestaCita>(() => {
        const id = this.citaId();
        return id === null ? undefined : `${_SERVIDOR}/citas/${id}`;
    });
    
    filtrar(parametros: ParametrosCita): void {
        this.pagina.update((p) => ({ ...p, offset: 0 }));
        this.parametros.set({ ...parametros });
    }
    
    paginar(offset: number, limit: number): void {
        this.pagina.set({ offset, limit });
    }
    
    cargarMisCitas(): void {
        this.modoMisCitas.set(true);
        this.triggerMisCitas.update((n) => n + 1);
    }
    
    buscarPorId(id: number): void {
        this.citaId.set(id);
    }
    
    guardar(datos: CitaCreateInput | CitaUpdateInput, id?: number) {
        if (id !== undefined) {
            return this.http.put<any>(`${_SERVIDOR}/citas/${id}`, datos);
        } else {
            return this.http.post<any>(`${_SERVIDOR}/citas`, datos);
        }
    }
    
    cancelar(id: number) {
        return this.http.patch<any>(`${_SERVIDOR}/citas/cancel/${id}`, {});
    }
    
    cambiarEstado(id: number, estado: EstadoCita) {
        return this.http.patch<any>(`${_SERVIDOR}/citas/estado/${id}`, { estado });
    }
    
    eliminar(id: number) {
        return this.http.delete<any>(`${_SERVIDOR}/citas/${id}`);
    }
}
