import { Component, inject, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required, RootFieldContext, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CitaCreateInput, CitaModel } from '../../../shared/models/cita-model';
import { PacienteModel } from '../../../shared/models/paciente-model';
import { MedicoModel } from '../../../shared/models/medico-model';
import { PacienteService } from '../../../shared/services/paciente-service';
import { MedicoService } from '../../../shared/services/medico-service';

interface CitaDialogData {
  title: string;
  data?: CitaModel;
}

type CitaFormState = {
  paciente_id: number;
  medico_id: number;
  fecha: string;
  hora: string;
  motivo: string;
};

@Component({
  imports: [
    MatDialogModule, MatDividerModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, FormRoot, FormField
  ],
  selector: 'app-frm-cita',
  styleUrl: './frm-cita.css',
  templateUrl: './frm-cita.html',
})
export class FrmCita implements OnInit {
  titulo = '';
  private readonly dialogRef = inject(MatDialogRef<FrmCita, CitaCreateInput | false | undefined>);
  private readonly data = inject<CitaDialogData>(MAT_DIALOG_DATA);
  private readonly srvPaciente = inject(PacienteService);
  private readonly srvMedico = inject(MedicoService);

  pacientes = signal<PacienteModel[]>([]);
  medicos = signal<MedicoModel[]>([]);

  objCita = signal<CitaFormState>({
    paciente_id: 0,
    medico_id: 0,
    fecha: '',
    hora: '',
    motivo: '',
  });

  frmCita = form(this.objCita, (s) => {
    validate(s.paciente_id, (ctx: RootFieldContext<number>) => {
      return Number(ctx.value()) > 0 ? null : { kind: 'required', message: 'Debe seleccionar un paciente' };
    });

    validate(s.medico_id, (ctx: RootFieldContext<number>) => {
      return Number(ctx.value()) > 0 ? null : { kind: 'required', message: 'Debe seleccionar un médico' };
    });

    required(s.fecha, { message: 'La fecha es obligatoria' });
    required(s.hora, { message: 'La hora es obligatoria' });

    validate(s.hora, (ctx: RootFieldContext<string>) => {
      const fecha = this.objCita().fecha;
      const hora = ctx.value();
      if (!fecha || !hora) return null;

      const seleccionada = new Date(`${fecha}T${hora}`);
      const ahora = new Date();
      return seleccionada <= ahora
        ? { kind: 'pastDate', message: 'La fecha y hora de la cita deben ser futuras' }
        : null;
    });
    
    maxLength(s.motivo, 500, { message: 'El motivo debe tener máximo 500 caracteres' });
  }, {
    submission: {
      action: async () => {
        const val = this.objCita();
        const horaFormateada = val.hora.length === 5 ? `${val.hora}:00` : val.hora;
        const payload: CitaCreateInput = {
          paciente_id: Number(val.paciente_id),
          medico_id: Number(val.medico_id),
          fecha_hora: `${val.fecha} ${horaFormateada}`,
          motivo: val.motivo.trim() === '' ? null : val.motivo.trim(),
        };
        this.dialogRef.close(payload);
      }
    }
  });

  ngOnInit(): void {
    this.titulo = this.data.title;

    this.srvPaciente.listarTodos().subscribe({
      next: (res: any) => this.pacientes.set(Array.isArray(res) ? res : (res?.data ?? [])),
    });

    this.srvMedico.listarTodos().subscribe({
      next: (res: any) => this.medicos.set(Array.isArray(res) ? res : (res?.data ?? [])),
    });

    if (this.data.data) {
      const partes = (this.data.data.fecha_hora || '').split(' ');
      const fecha = partes[0] ?? '';
      const hora = (partes[1] ?? '').slice(0, 5);

      this.objCita.set({
        paciente_id: Number(this.data.data.paciente_id),
        medico_id: Number(this.data.data.medico_id),
        fecha,
        hora,
        motivo: this.data.data.motivo ?? '',
      });
    }
  }
}
