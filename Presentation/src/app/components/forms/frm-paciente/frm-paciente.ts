import { Component, inject, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required, RootFieldContext, SchemaPath, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PacienteCreateInput, PacienteModel } from '../../../shared/models/paciente-model';

function matchesPattern(
  field: SchemaPath<string>,
  pattern: RegExp,
  message: string,
  optional = false,
) {
  return validate(field, (context: RootFieldContext<string>): { kind: string; message: string } | null => {
    const value = context.value();
    return (optional && !value) || pattern.test(value)
      ? null
      : { kind: 'pattern', message };
  });
}

interface PacienteDialogData {
  title: string;
  data?: PacienteModel;
  info?: boolean;
}

@Component({
  imports: [
    MatDialogModule, MatDividerModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, FormRoot, FormField
  ],
  selector: 'app-frm-paciente',
  styleUrl: './frm-paciente.css',
  templateUrl: './frm-paciente.html',
})
export class FrmPaciente implements OnInit {
  titulo: string = '';
  private readonly dialogRef = inject(MatDialogRef<FrmPaciente, PacienteCreateInput | false | undefined>);
  private readonly data = inject<PacienteDialogData>(MAT_DIALOG_DATA);
  readonly isEditing = this.data.data !== undefined;
  readonly isInfo = this.data.info === true;

  objPaciente = signal<PacienteCreateInput>({
    cedula: '',
    nombre_completo: '',
    telefono: '',
    fecha_nacimiento: '',
    username: '',
    password: ''
  });

  frmPaciente = form(this.objPaciente, (s) => {
    required(s.cedula, { message: 'La cédula es requerida' });
    minLength(s.cedula, 9, { message: 'La cédula debe tener al menos 9 caracteres' });
    maxLength(s.cedula, 20, { message: 'La cédula no puede tener más de 20 caracteres' });

    required(s.nombre_completo, { message: 'El nombre es requerido' });
    minLength(s.nombre_completo, 5, { message: 'El nombre debe tener al menos 5 caracteres' });
    maxLength(s.nombre_completo, 150, { message: 'El nombre no puede tener más de 150 caracteres' });

    required(s.fecha_nacimiento, { message: 'La fecha de nacimiento es requerida' });
    matchesPattern(s.fecha_nacimiento, /^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha inválido (YYYY-MM-DD)');

    matchesPattern(s.telefono!, /^[2-9][0-9]{3}-[0-9]{4}$/, 'Formato de teléfono inválido (Ej: 8888-8888)', true);

    if (!this.isEditing && !this.isInfo) {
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
        if (this.isInfo) {
          this.dialogRef.close(false);
          return;
        }
        this.dialogRef.close(this.objPaciente());
      }
    }
  });

  ngOnInit(): void {
    this.titulo = this.data.title;
    if (this.data.data) {
      this.objPaciente.set({
        cedula: this.data.data.cedula,
        nombre_completo: this.data.data.nombre_completo,
        telefono: this.data.data.telefono ?? '',
        fecha_nacimiento: this.data.data.fecha_nacimiento,
        username: this.data.data.username ?? '',
        password: '',
      });
    }
  }
}
