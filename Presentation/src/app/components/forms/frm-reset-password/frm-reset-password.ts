import { Component, inject, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required, RootFieldContext, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface ResetPasswordDialogData {
  nombre: string;
}

@Component({
  imports: [
    MatDialogModule, MatDividerModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, FormRoot, FormField
  ],
  selector: 'app-frm-reset-password',
  styleUrl: './frm-reset-password.css',
  templateUrl: './frm-reset-password.html',
})
export class FrmResetPassword implements OnInit{
  private readonly dialogRef = inject(MatDialogRef<FrmResetPassword, string | false | undefined>);
  readonly data = inject<ResetPasswordDialogData>(MAT_DIALOG_DATA);
  nombreUsuario = '';

  objReset = signal({ password_nueva: '' });

  frmReset = form(this.objReset, (s) => {
    required(s.password_nueva, { message: 'La contraseña temporal es obligatoria' });
    minLength(s.password_nueva, 8, { message: 'Debe tener al menos 8 caracteres' });
    maxLength(s.password_nueva, 64, { message: 'Debe tener máximo 64 caracteres' });
    validate(s.password_nueva, (ctx: RootFieldContext<string>) => {
      const regex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[#$@*])[\s\S]{8,64}$/;
      return regex.test(ctx.value())
        ? null
        : { kind: 'pattern', message: 'Debe incluir mayúscula, minúscula, número y símbolo (#$@*)' };
    });
  }, {
    submission: {
      action: async () => {
        this.dialogRef.close(this.objReset().password_nueva);
      }
    }
  });

  ngOnInit(): void {
    this.nombreUsuario = this.data?.nombre ?? '';
  }
}
