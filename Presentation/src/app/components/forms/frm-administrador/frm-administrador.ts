import { Component, inject, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required, RootFieldContext, SchemaPath, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AdministradorCreateInput, AdministradorModel } from '../../../shared/models/administrador-model';

function matchesPattern(
  field: SchemaPath<string>,
  pattern: RegExp,
  message: string,
) {
  return validate(field, (context: RootFieldContext<string>): { kind: string; message: string } | null => {
    const value = context.value();
    return pattern.test(value) ? null : { kind: 'pattern', message };
  });
}

interface AdminDialogData {
  title: string;
  data?: AdministradorModel;
}

@Component({
  imports: [
    MatDialogModule, MatDividerModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, FormRoot, FormField
  ],
  selector: 'app-frm-administrador',
  styleUrl: './frm-administrador.css',
  templateUrl: './frm-administrador.html',
})
export class FrmAdministrador implements OnInit {
  titulo: string = '';
  private readonly dialogRef = inject(MatDialogRef<FrmAdministrador, AdministradorCreateInput | false | undefined>);
  private readonly data = inject<AdminDialogData>(MAT_DIALOG_DATA);
  readonly isEditing = this.data.data !== undefined;

  objAdmin = signal<AdministradorCreateInput>({
    nombre_completo: '',
    username: '',
    password: ''
  });

  frmAdmin = form(this.objAdmin, (s) => {
    required(s.nombre_completo, { message: 'El nombre completo es requerido' });
    minLength(s.nombre_completo, 5, { message: 'El nombre debe tener al menos 5 caracteres' });
    maxLength(s.nombre_completo, 150, { message: 'El nombre no puede tener más de 150 caracteres' });

    if (!this.isEditing) {
      required(s.username!, { message: 'Nombre de usuario es requerido' });
      minLength(s.username!, 8, { message: 'El usuario debe tener al menos 8 caracteres' });
      maxLength(s.username!, 16, { message: 'El usuario no puede tener más de 16 caracteres' });
      matchesPattern(s.username!, /^[a-z0-9]{8,16}$/, 'Solo minúsculas y números (8 a 16 caracteres)');

      required(s.password!, { message: 'Contraseña es requerida' });
      minLength(s.password!, 8, { message: 'La contraseña debe tener al menos 8 caracteres' });
      maxLength(s.password!, 64, { message: 'La contraseña no puede tener más de 64 caracteres' });
      matchesPattern(s.password!, /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[#$@*])[\s\S]{8,64}$/, 'Debe incluir mayúscula, minúscula, número y símbolo (#$@*)');
    }
  }, {
    submission: {
      action: async () => {
        this.dialogRef.close(this.objAdmin());
      }
    }
  });

  ngOnInit(): void {
    this.titulo = this.data.title;
    if (this.data.data) {
      this.objAdmin.set({
        nombre_completo: this.data.data.nombre_completo,
        username: '',
        password: '',
      });
    }
  }
}
