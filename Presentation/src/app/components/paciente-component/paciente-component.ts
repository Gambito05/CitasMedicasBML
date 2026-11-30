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
import { MatTableModule } from '@angular/material/table';
import { PacienteCreateInput, PacienteModel } from '../../shared/models/paciente-model';
import { PacienteService } from '../../shared/services/paciente-service';
import { UsuarioService } from '../../shared/services/usuario-service';
import { PrintService } from '../../shared/services/print.service';
import { DialogoGeneral } from '../forms/dialogo-general/dialogo-general';
import { FrmPaciente } from '../forms/frm-paciente/frm-paciente';
import { FrmResetPassword } from '../forms/frm-reset-password/frm-reset-password';

type FilterPacienteForm = {
  nombre: string;
  cedula: string;
};

@Component({
  imports: [
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    MatDialogModule, MatExpansionModule, MatFormFieldModule,
    MatInputModule, FormField, MatPaginatorModule
  ],
  selector: 'app-paciente-component',
  styleUrl: './paciente-component.css',
  templateUrl: './paciente-component.html',
})
export class PacienteComponent implements OnInit {
  buscarID = signal<number | null>(null);
  modoDetalle = signal<boolean>(false);
  filtro: { nombre: string; cedula: string } = { nombre: '', cedula: '' };

  displayedColumns: string[] = [
    'id',
    'cedula',
    'nombre_completo',
    'telefono',
    'fecha_nacimiento',
    'botonera'
  ];

  dataSource = signal<PacienteModel[]>([]);
  srvPaciente = inject(PacienteService);
  private readonly srvUsuario = inject(UsuarioService);
  private readonly srvPrint = inject(PrintService);
  dialog = inject(MatDialog);
  panelFilterState = signal(false);

  readonly opcionesPagina = [5, 10, 20];
  pageIndex = signal(0);
  pageSize = signal(5);
  totalPacientes = computed(() => this.srvPaciente.pacientes.value()?.pagination?.total ?? 0);

  objFilter = signal<FilterPacienteForm>({
    nombre: '',
    cedula: ''
  });

  frmFilter = form(this.objFilter, (s) => {
    s.nombre;
    s.cedula;
  });

  constructor() {
    effect(() => {
      const respuesta = this.srvPaciente.pacientes.value();
      if (respuesta !== undefined) {
        this.dataSource.set(respuesta.data);
      }
    });

    effect(() => {
      const id = this.buscarID();
      const respuesta = this.srvPaciente.pacientePorId;

      if (id === null) {
        return;
      }

      if (respuesta.status() === 'resolved') {
        const paciente = respuesta.value()?.data;
        if (paciente) {
          const esInfo = this.modoDetalle();
          this.buscarID.set(null);
          this.mostrarDialogo(
            esInfo ? 'Detalle del Paciente' : 'Editar Paciente',
            paciente,
            esInfo,
            esInfo ? undefined : id
          );
        }
      } else if (respuesta.status() === 'error') {
        this.buscarID.set(null);
        this.alertar('error', 'No se pudo cargar el paciente', 'Aceptar');
      }
    });
  }

  private resetearFiltro() {
    this.objFilter.set({ nombre: '', cedula: '' });
    this.filtro = { nombre: '', cedula: '' };
    this.filtrarPacientes();
  }

  private filtrarPacientes() {
    this.pageIndex.set(0);
    this.srvPaciente.filtrar(this.filtro);
  }

  onPage(evento: PageEvent) {
    this.pageIndex.set(evento.pageIndex);
    this.pageSize.set(evento.pageSize);
    this.srvPaciente.paginar(evento.pageIndex * evento.pageSize, evento.pageSize);
  }

  private alertar(icono: string, mensaje: string, textoAceptar: string) {
    this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono,
        texto: mensaje,
        textoAceptar
      }
    });
  }

  public mostrarDialogo(titulo: string, datos?: PacienteModel, info?: boolean, id?: number) {
    const dialogRef = this.dialog.open<FrmPaciente, unknown, PacienteCreateInput | false | undefined>(FrmPaciente, {
      width: '50vw',
      maxWidth: '35rem',
      data: {
        title: titulo,
        data: datos,
        info
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe((pacienteGuardado) => {
      if (!pacienteGuardado || info) {
        return;
      }

      this.srvPaciente.guardar(pacienteGuardado, id).subscribe({
        complete: () => {
          this.resetearFiltro();
          this.alertar('check', id === undefined ? 'Paciente creado' : 'Paciente actualizado', 'Aceptar');
        },
        error: (err) => {
          const msg = err?.error?.error
            || (err?.error?.errors ? Object.values(err.error.errors).join(' ') : null)
            || 'No se pudo guardar el paciente';
          this.alertar('error', msg, 'Aceptar');
        }
      });
    });
  }

  onCreate() {
    this.buscarID.set(null);
    this.modoDetalle.set(false);
    this.mostrarDialogo('Nuevo Paciente');
  }

  onEdit(id: number) {
    this.modoDetalle.set(false);
    if (this.buscarID() === id) {
      this.srvPaciente.pacientePorId.reload();
    }
    this.buscarID.set(id);
    this.srvPaciente.buscarPorId(id);
  }

  onInfo(id: number) {
    this.modoDetalle.set(true);
    if (this.buscarID() === id) {
      this.srvPaciente.pacientePorId.reload();
    }
    this.buscarID.set(id);
    this.srvPaciente.buscarPorId(id);
  }

  onDelete(id: number) {
    const ref = this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono: 'warning',
        texto: '¿Está seguro de eliminar este paciente?',
        textoAceptar: 'Eliminar',
        textoCancelar: 'Cancelar'
      }
    });

    ref.afterClosed().subscribe((confirmado) => {
      if (!confirmado) return;
      this.srvPaciente.eliminar(id).subscribe({
        next: () => {
          this.resetearFiltro();
          this.alertar('check', 'Paciente eliminado correctamente', 'Aceptar');
        },
        error: (err) => {
          const msg = err?.error?.error || 'No se pudo eliminar el paciente';
          this.alertar('error', msg, 'Aceptar');
        }
      });
    });
  }

  onResetPassw(paciente: PacienteModel) {
    if (!paciente.usuario_id) {
      this.alertar('error', 'No se encontró el usuario asociado al paciente', 'Aceptar');
      return;
    }

    const ref = this.dialog.open(FrmResetPassword, {
      width: '35vw',
      maxWidth: '25rem',
      data: { nombre: paciente.nombre_completo },
      disableClose: true
    });

    ref.afterClosed().subscribe((passwordNueva) => {
      if (!passwordNueva) return;
      this.srvUsuario.reiniciarPassword(paciente.usuario_id!, { password_nueva: passwordNueva }).subscribe({
        next: () => this.alertar('check', 'Contraseña reiniciada correctamente', 'Aceptar'),
        error: (err) => this.alertar('error', err?.error?.error || 'No se pudo reiniciar la contraseña', 'Aceptar')
      });
    });
  }

  onPrint(): void {
    const columnas = ['Id', 'Cédula', 'Nombre', 'Teléfono', 'Fecha Nacimiento'];
    const filas = this.dataSource().map((fila) => [
      fila.id?.toString() ?? '',
      fila.cedula,
      fila.nombre_completo,
      fila.telefono ?? '',
      fila.fecha_nacimiento
    ]);
    this.srvPrint.print(columnas, filas, 'Catálogo de pacientes');
  }

  onFilterClose() {
    this.resetearFiltro();
    this.panelFilterState.set(false);
  }

  toggleFilterPanel(): void {
    this.panelFilterState.update((isOpen) => !isOpen);
  }

  onFilterChange() {
    this.filtro.nombre = this.objFilter().nombre;
    this.filtro.cedula = this.objFilter().cedula;
    this.filtrarPacientes();
  }

  ngOnInit(): void {
    this.resetearFiltro();
  }
}
