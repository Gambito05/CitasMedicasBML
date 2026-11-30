import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FrmResetPassword } from './frm-reset-password';

describe('FrmResetPassword', () => {
  let component: FrmResetPassword;
  let fixture: ComponentFixture<FrmResetPassword>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FrmResetPassword],
    }).compileComponents();

    fixture = TestBed.createComponent(FrmResetPassword);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
