import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required, RootFieldContext, SchemaPath, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterModule } from '@angular/router';
import { DialogoGeneral } from '../dialogo-general/dialogo-general';
import { UsuarioService } from '../../../shared/services/usuario-service';

type CambioPasswordForm = {
  password_actual: string;
  password_nueva: string;
  confirmar_password: string;
};

function matchesPattern(field: SchemaPath<string>, pattern: RegExp, message: string) {
  return validate(field, (context: RootFieldContext<string>) => {
    const value = context.value();
    return pattern.test(value) ? null : { kind: 'pattern', message };
  });
}

@Component({
  imports: [
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatDialogModule,
    RouterModule, FormRoot, FormField
  ],
  selector: 'app-frm-cambiar-password',
  styleUrl: './frm-cambiar-password.css',
  templateUrl: './frm-cambiar-password.html',
})
export class FrmCambiarPassword {
  private readonly srvUsuario = inject(UsuarioService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  errorMensaje = signal<string>('');

  objPassw = signal<CambioPasswordForm>({
    password_actual: '',
    password_nueva: '',
    confirmar_password: '',
  });

  frmPassw = form(this.objPassw, (s) => {
    required(s.password_actual, { message: 'La contraseña actual es obligatoria' });

    required(s.password_nueva, { message: 'La nueva contraseña es obligatoria' });
    minLength(s.password_nueva, 8, { message: 'Debe tener al menos 8 caracteres' });
    maxLength(s.password_nueva, 64, { message: 'Debe tener máximo 64 caracteres' });
    matchesPattern(
      s.password_nueva,
      /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[#$@*])[\s\S]{8,64}$/,
      'Debe incluir mayúscula, minúscula, número y símbolo (#$@*)'
    );
    validate(s.password_nueva, (ctx: RootFieldContext<string>) => {
      const actual = this.objPassw().password_actual;
      return actual !== '' && ctx.value() === actual
        ? { kind: 'samePassword', message: 'La nueva contraseña debe ser diferente a la actual' }
        : null;
    });

    required(s.confirmar_password, { message: 'Debe confirmar la nueva contraseña' });
    validate(s.confirmar_password, (ctx: RootFieldContext<string>) => {
      return ctx.value() !== this.objPassw().password_nueva
        ? { kind: 'mismatch', message: 'Las contraseñas no coinciden' }
        : null;
    });
  }, {
    submission: {
      action: async () => {
        this.guardar();
      }
    }
  });

  guardar(): void {
    this.errorMensaje.set('');
    const { password_actual, password_nueva } = this.objPassw();

    this.srvUsuario.cambiarPassword({ password_actual, password_nueva }).subscribe({
      next: () => {
        const ref = this.dialog.open(DialogoGeneral, {
          width: '30vw',
          maxWidth: '20rem',
          data: {
            icono: 'check',
            texto: 'Contraseña actualizada correctamente',
            textoAceptar: 'Aceptar'
          }
        });
        ref.afterClosed().subscribe(() => this.router.navigate(['/home']));
      },
      error: (err) => {
        const msg = err?.error?.error
          || (err?.error?.errors ? Object.values(err.error.errors).join(' ') : null)
          || 'No se pudo cambiar la contraseña';
        this.errorMensaje.set(msg);
      }
    });
  }
}
