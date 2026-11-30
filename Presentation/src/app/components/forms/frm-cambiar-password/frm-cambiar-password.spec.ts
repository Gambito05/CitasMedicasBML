import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FrmCambiarPassword } from './frm-cambiar-password';

describe('FrmCambiarPassword', () => {
  let component: FrmCambiarPassword;
  let fixture: ComponentFixture<FrmCambiarPassword>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FrmCambiarPassword],
    }).compileComponents();

    fixture = TestBed.createComponent(FrmCambiarPassword);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
