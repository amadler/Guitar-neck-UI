import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { ChangePasswordComponent } from './change-password.component';
import { AuthService } from '../auth.service';

describe('ChangePasswordComponent', () => {
  let component: ChangePasswordComponent;
  let fixture: ComponentFixture<ChangePasswordComponent>;
  let mockAuth: { changePassword: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    mockAuth = { changePassword: vi.fn().mockReturnValue(of(undefined)) };

    await TestBed.configureTestingModule({
      imports: [ChangePasswordComponent],
      providers: [
        { provide: AuthService, useValue: mockAuth },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call changePassword with current and new password and show success', () => {
    component.currentPassword.set('old-pass');
    component.newPassword.set('new-pass');
    component.confirmPassword.set('new-pass');

    component.onSubmit();

    expect(mockAuth.changePassword).toHaveBeenCalledWith('old-pass', 'new-pass');
    expect(component.success()).toBe(true);
  });

  it('should reject mismatched passwords', () => {
    component.newPassword.set('aaaaaa1');
    component.confirmPassword.set('bbbbbb2');

    component.onSubmit();

    expect(mockAuth.changePassword).not.toHaveBeenCalled();
    expect(component.error()).toBe('Hasła nie są zgodne');
  });

  it('should surface backend error message on 401 (wrong current password)', () => {
    mockAuth.changePassword.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { error: 'Current password is incorrect' } })),
    );
    component.currentPassword.set('wrong');
    component.newPassword.set('new-pass');
    component.confirmPassword.set('new-pass');

    component.onSubmit();

    expect(component.error()).toBe('Current password is incorrect');
  });
});