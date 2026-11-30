import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FrmCita } from './frm-cita';

describe('FrmCita', () => {
  let component: FrmCita;
  let fixture: ComponentFixture<FrmCita>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FrmCita],
    }).compileComponents();

    fixture = TestBed.createComponent(FrmCita);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
