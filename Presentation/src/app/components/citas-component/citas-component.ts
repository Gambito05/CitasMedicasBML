import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { CitaService } from '../../shared/services/cita-service';
import { AuthService } from '../../shared/services/auth.service';
import { PacienteService } from '../../shared/services/paciente-service';
import { MedicoService } from '../../shared/services/medico-service';
import { PrintService } from '../../shared/services/print.service';
import { Roles } from '../../shared/models/roles';
import { PacienteModel } from '../../shared/models/paciente-model';
import { MedicoModel } from '../../shared/models/medico-model';
import { CitaCreateInput, CitaModel } from '../../shared/models/cita-model';
import { DialogoGeneral } from '../forms/dialogo-general/dialogo-general';
import { FrmCita } from '../forms/frm-cita/frm-cita';

type FilterCitaForm = {
  estado: string;
  medico_id: string;
  paciente_id: string;
  fecha_inicio: string;
  fecha_fin: string;
};

@Component({
  imports: [
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule, MatDialogModule, MatInputModule,
    MatExpansionModule, MatFormFieldModule, MatSelectModule, FormField, MatPaginatorModule
  ],
  selector: 'app-citas-component',
  styleUrl: './citas-component.css',
  templateUrl: './citas-component.html',
})
export class CitasComponent implements OnInit{
  readonly srvCita = inject(CitaService);
  readonly srvAuth = inject(AuthService);
  private readonly srvPaciente = inject(PacienteService);
  private readonly srvMedico = inject(MedicoService);
  private readonly srvPrint = inject(PrintService);
  dialog = inject(MatDialog);

  readonly Roles = Roles;
  readonly rolActual = computed(() => this.srvAuth.userActualS().rol_id);
  readonly esAdmin = computed(() => this.rolActual() === Roles.Admin);
  readonly esMedico = computed(() => this.rolActual() === Roles.Medico);
  readonly esPaciente = computed(() => this.rolActual() === Roles.Paciente);

  buscarID = signal<number | null>(null);
  panelFilterState = signal(false);
  pacientes = signal<PacienteModel[]>([]);
  medicos = signal<MedicoModel[]>([]);

  displayedColumns: string[] = [
    'id',
    'paciente_nombre',
    'medico_nombre',
    'fecha_hora',
    'motivo',
    'estado',
    'botonera'
  ];

  dataSource = signal<CitaModel[]>([]);

  readonly opcionesPagina = [5, 10, 20];
  pageIndex = signal(0);
  pageSize = signal(5);
  totalCitas = computed(() => {
    if (this.esAdmin()) {
      return this.srvCita.citas.value()?.pagination?.total ?? 0;
    }
    return this.dataSource().length;
  });

  objFilter = signal<FilterCitaForm>({
    estado: '',
    medico_id: '',
    paciente_id: '',
    fecha_inicio: '',
    fecha_fin: '',
  });

  frmFilter = form(this.objFilter, (s) => {
    s.estado;
    s.medico_id;
    s.paciente_id;
    s.fecha_inicio;
    s.fecha_fin;
  });

  constructor() {
    effect(() => {
      if (!this.esAdmin()) return;
      const respuesta = this.srvCita.citas.value();
      if (respuesta !== undefined) {
        this.dataSource.set(respuesta.data ?? []);
      }
    });

    effect(() => {
      if (this.esAdmin()) return;
      const respuesta = this.srvCita.misCitas.value();
      if (respuesta !== undefined) {
        const lista = Array.isArray(respuesta) ? respuesta : (respuesta.data ?? []);
        this.dataSource.set(lista);
      }
    });

    effect(() => {
      const id = this.buscarID();
      const respuesta = this.srvCita.citaPorId;
      if (id === null) return;

      if (respuesta.status() === 'resolved') {
        const raw = respuesta.value() as any;
        const cita: CitaModel | null = raw?.data !== undefined ? raw.data : raw;
        if (cita) {
          this.buscarID.set(null);
          this.mostrarDialogo('Editar Cita', cita, id);
        }
      } else if (respuesta.status() === 'error') {
        this.buscarID.set(null);
        this.alertar('error', 'No se pudo cargar la cita', 'Aceptar');
      }
    });
  }

  private extraerError(err: any, fallback: string): string {
    if (err?.error?.error) return err.error.error;
    if (err?.error?.errors) return Object.values(err.error.errors).join(' ');
    return fallback;
  }

  private alertar(icono: string, mensaje: string, textoAceptar: string) {
    this.dialog.open(DialogoGeneral, {
      width: '32vw',
      maxWidth: '24rem',
      data: { icono, texto: mensaje, textoAceptar }
    });
  }

  recargarDatos(): void {
    if (this.esAdmin()) {
      this.aplicarFiltrosAdmin();
    } else {
      this.srvCita.cargarMisCitas();
    }
  }

  private aplicarFiltrosAdmin(): void {
    const f = this.objFilter();
    const params: Record<string, string> = {};
    if (f.estado) params['estado'] = f.estado;
    if (f.medico_id) params['medico_id'] = f.medico_id;
    if (f.paciente_id) params['paciente_id'] = f.paciente_id;
    if (f.fecha_inicio) params['fecha_inicio'] = f.fecha_inicio;
    if (f.fecha_fin) params['fecha_fin'] = f.fecha_fin;

    this.pageIndex.set(0);
    this.srvCita.filtrar(params);
  }

  onFilterChange(): void {
    this.aplicarFiltrosAdmin();
  }

  onFilterClose(): void {
    this.objFilter.set({
      estado: '',
      medico_id: '',
      paciente_id: '',
      fecha_inicio: '',
      fecha_fin: '',
    });
    this.aplicarFiltrosAdmin();
    this.panelFilterState.set(false);
  }

  toggleFilterPanel(): void {
    this.panelFilterState.update((v) => !v);
  }

  onPage(evento: PageEvent): void {
    this.pageIndex.set(evento.pageIndex);
    this.pageSize.set(evento.pageSize);
    this.srvCita.paginar(evento.pageIndex * evento.pageSize, evento.pageSize);
  }

  mostrarDialogo(titulo: string, datos?: CitaModel, id?: number): void {
    const ref = this.dialog.open<FrmCita, unknown, CitaCreateInput | false | undefined>(FrmCita, {
      width: '50vw',
      maxWidth: '35rem',
      data: { title: titulo, data: datos },
      disableClose: true
    });

    ref.afterClosed().subscribe((citaGuardada) => {
      if (!citaGuardada) return;
      this.srvCita.guardar(citaGuardada, id).subscribe({
        next: () => {
          this.recargarDatos();
          this.alertar('check', id === undefined ? 'Cita creada correctamente' : 'Cita actualizada correctamente', 'Aceptar');
        },
        error: (err) => this.alertar('error', this.extraerError(err, 'No se pudo guardar la cita'), 'Aceptar')
      });
    });
  }

  onCreate(): void {
    this.buscarID.set(null);
    this.mostrarDialogo('Nueva Cita');
  }

  onEdit(id: number): void {
    if (this.buscarID() === id) {
      this.srvCita.citaPorId.reload();
    }
    this.buscarID.set(id);
    this.srvCita.buscarPorId(id);
  }

  onMarcarAtendida(id: number): void {
    const ref = this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono: 'check_circle',
        texto: '¿Marcar esta cita como Atendida (Completada)?',
        textoAceptar: 'Confirmar',
        textoCancelar: 'Cancelar'
      }
    });

    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.srvCita.cambiarEstado(id, 'Completada').subscribe({
        next: () => {
          this.recargarDatos();
          this.alertar('check', 'Cita marcada como Completada', 'Aceptar');
        },
        error: (err) => this.alertar('error', this.extraerError(err, 'No se pudo actualizar el estado'), 'Aceptar')
      });
    });
  }

  onCancelar(id: number): void {
    const ref = this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono: 'warning',
        texto: '¿Está seguro de cancelar esta cita?',
        textoAceptar: 'Sí, cancelar',
        textoCancelar: 'Volver'
      }
    });

    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.srvCita.cancelar(id).subscribe({
        next: () => {
          this.recargarDatos();
          this.alertar('check', 'Cita cancelada correctamente', 'Aceptar');
        },
        error: (err) => this.alertar('error', this.extraerError(err, 'No se pudo cancelar la cita'), 'Aceptar')
      });
    });
  }

  onDelete(id: number): void {
    const ref = this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono: 'warning',
        texto: '¿Eliminar permanentemente esta cita cancelada?',
        textoAceptar: 'Eliminar',
        textoCancelar: 'Cancelar'
      }
    });

    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.srvCita.eliminar(id).subscribe({
        next: () => {
          this.recargarDatos();
          this.alertar('check', 'Cita eliminada correctamente', 'Aceptar');
        },
        error: (err) => this.alertar('error', this.extraerError(err, 'No se pudo eliminar la cita'), 'Aceptar')
      });
    });
  }

  etiquetaEstado(estado?: string): string {
    return estado === 'Completada' ? 'Atendido' : (estado ?? '');
  }

  onPrint(): void {
    const columnas = ['Id', 'Paciente', 'Médico', 'Fecha y Hora', 'Motivo', 'Estado'];
    const filas = this.dataSource().map((c) => [
      c.id?.toString() ?? '',
      c.paciente_nombre ?? c.paciente_id?.toString() ?? '',
      c.medico_nombre ?? c.medico_id?.toString() ?? '',
      c.fecha_hora,
      c.motivo ?? '',
      this.etiquetaEstado(c.estado)
    ]);
    this.srvPrint.print(columnas, filas, 'Listado de Citas Médicas');
  }

  ngOnInit(): void {
    if (this.esAdmin()) {
      this.srvPaciente.listarTodos().subscribe({
        next: (res: any) => this.pacientes.set(Array.isArray(res) ? res : (res?.data ?? [])),
      });
      this.srvMedico.listarTodos().subscribe({
        next: (res: any) => this.medicos.set(Array.isArray(res) ? res : (res?.data ?? [])),
      });
    }
    this.recargarDatos();
  }
}
