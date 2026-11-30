import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { AdministradorCreateInput, AdministradorModel } from '../../shared/models/administrador-model';
import { AdministradorService } from '../../shared/services/administrador-service';
import { UsuarioService } from '../../shared/services/usuario-service';
import { PrintService } from '../../shared/services/print.service';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { form, FormField } from '@angular/forms/signals';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { DialogoGeneral } from '../forms/dialogo-general/dialogo-general';
import { FrmAdministrador } from '../forms/frm-administrador/frm-administrador';
import { FrmResetPassword } from '../forms/frm-reset-password/frm-reset-password';

type FilterAdminForm = {
  nombre: string;
};

@Component({
  imports: [
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule, MatDialogModule,
    MatExpansionModule, MatFormFieldModule, MatInputModule, FormField, MatPaginatorModule
  ],
  selector: 'app-admin-component',
  styleUrl: './admin-component.css',
  templateUrl: './admin-component.html',
})
export class AdminComponent implements OnInit {
  buscarID = signal<number | null>(null);
  filtro: { nombre: string } = { nombre: '' };

  displayedColumns: string[] = [
    'id',
    'nombre_completo',
    'username',
    'botonera'
  ];

  dataSource = signal<AdministradorModel[]>([]);
  srvAdmin = inject(AdministradorService);
  private readonly srvUsuario = inject(UsuarioService);
  private readonly srvPrint = inject(PrintService);
  dialog = inject(MatDialog);
  panelFilterState = signal(false);

  readonly opcionesPagina = [5, 10, 20];
  pageIndex = signal(0);
  pageSize = signal(5);
  totalAdmins = computed(() => this.srvAdmin.administradores.value()?.pagination?.total ?? 0);

  objFilter = signal<FilterAdminForm>({
    nombre: ''
  });

  frmFilter = form(this.objFilter, (s) => {
    s.nombre;
  });

  constructor() {
    effect(() => {
      const respuesta = this.srvAdmin.administradores.value();
      if (respuesta !== undefined) {
        this.dataSource.set(respuesta.data);
      }
    });

    effect(() => {
      const id = this.buscarID();
      const respuesta = this.srvAdmin.adminPorId;

      if (id === null) {
        return;
      }

      if (respuesta.status() === 'resolved') {
        const admin = respuesta.value()?.data;
        if (admin) {
          this.buscarID.set(null);
          this.mostrarDialogo('Editar Administrativo', admin, id);
        }
      } else if (respuesta.status() === 'error') {
        this.buscarID.set(null);
        this.alertar('error', 'No se pudo cargar el administrativo', 'Aceptar');
      }
    });
  }

  private resetearFiltro() {
    this.objFilter.set({ nombre: '' });
    this.filtro = { nombre: '' };
    this.filtrarAdmins();
  }

  private filtrarAdmins() {
    this.pageIndex.set(0);
    this.srvAdmin.filtrar(this.filtro);
  }

  onPage(evento: PageEvent) {
    this.pageIndex.set(evento.pageIndex);
    this.pageSize.set(evento.pageSize);
    this.srvAdmin.paginar(evento.pageIndex * evento.pageSize, evento.pageSize);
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

  public mostrarDialogo(titulo: string, datos?: AdministradorModel, id?: number) {
    const dialogRef = this.dialog.open<FrmAdministrador, unknown, AdministradorCreateInput | false | undefined>(FrmAdministrador, {
      width: '50vw',
      maxWidth: '35rem',
      data: {
        title: titulo,
        data: datos
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe((adminGuardado) => {
      if (!adminGuardado) {
        return;
      }

      this.srvAdmin.guardar(adminGuardado, id).subscribe({
        complete: () => {
          this.resetearFiltro();
          this.alertar('check', id === undefined ? 'Administrativo creado' : 'Administrativo actualizado', 'Aceptar');
        },
        error: (err) => {
          const msg = err?.error?.error
            || (err?.error?.errors ? Object.values(err.error.errors).join(' ') : null)
            || 'No se pudo guardar el administrativo';
          this.alertar('error', msg, 'Aceptar');
        }
      });
    });
  }

  onCreate() {
    this.buscarID.set(null);
    this.mostrarDialogo('Nuevo Administrativo');
  }

  onEdit(id: number) {
    if (this.buscarID() === id) {
      this.srvAdmin.adminPorId.reload();
    }
    this.buscarID.set(id);
    this.srvAdmin.buscarPorId(id);
  }

  onDelete(id: number) {
    const ref = this.dialog.open(DialogoGeneral, {
      width: '30vw',
      maxWidth: '22rem',
      data: {
        icono: 'warning',
        texto: '¿Está seguro de eliminar este administrativo?',
        textoAceptar: 'Eliminar',
        textoCancelar: 'Cancelar'
      }
    });

    ref.afterClosed().subscribe((confirmado) => {
      if (!confirmado) return;
      this.srvAdmin.eliminar(id).subscribe({
        next: () => {
          this.resetearFiltro();
          this.alertar('check', 'Administrativo eliminado correctamente', 'Aceptar');
        },
        error: (err) => {
          const msg = err?.error?.error || 'No se pudo eliminar el administrativo';
          this.alertar('error', msg, 'Aceptar');
        }
      });
    });
  }

  onResetPassw(admin: AdministradorModel) {
    if (!admin.usuario_id) {
      this.alertar('error', 'No se encontró el usuario asociado al administrativo', 'Aceptar');
      return;
    }

    const ref = this.dialog.open(FrmResetPassword, {
      width: '35vw',
      maxWidth: '25rem',
      data: { nombre: admin.nombre_completo },
      disableClose: true
    });

    ref.afterClosed().subscribe((passwordNueva) => {
      if (!passwordNueva) return;
      this.srvUsuario.reiniciarPassword(admin.usuario_id!, { password_nueva: passwordNueva }).subscribe({
        next: () => this.alertar('check', 'Contraseña reiniciada correctamente', 'Aceptar'),
        error: (err) => this.alertar('error', err?.error?.error || 'No se pudo reiniciar la contraseña', 'Aceptar')
      });
    });
  }

  onPrint(): void {
    const columnas = ['Id', 'Nombre Completo', 'Usuario'];
    const filas = this.dataSource().map((fila) => [
      fila.id?.toString() ?? '',
      fila.nombre_completo,
      fila.username ?? ''
    ]);
    this.srvPrint.print(columnas, filas, 'Catálogo de administrativos');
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
    this.filtrarAdmins();
  }

  ngOnInit(): void {
    this.resetearFiltro();
  }
}
