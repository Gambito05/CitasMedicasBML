import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FrmPaciente } from './frm-paciente';

describe('FrmPaciente', () => {
  let component: FrmPaciente;
  let fixture: ComponentFixture<FrmPaciente>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FrmPaciente],
    }).compileComponents();

    fixture = TestBed.createComponent(FrmPaciente);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
