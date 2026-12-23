import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TenantService } from '../../../core/services/tenant.service';
import { authErrorMessage } from './auth-error-message';

/** Entrada con correo o Google. Al terminar regresa a returnUrl. */
@Component({
  selector: 'app-login',
  templateUrl: './login.html',
})
export class Login {
  protected readonly auth = inject(AuthService);
  private readonly tenant = inject(TenantService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();
  private readonly destination = computed(() => {
    const url = this.returnUrl();
    return url?.startsWith('/') ? url : '/';
  });

  protected readonly sentTo = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly leaving = signal(false);

  protected readonly placeName = computed(() => {
    const business = this.tenant.current();
    const slug = this.destination().split(/[/?#]/)[1];
    return business && business.slug === slug ? business.name : 'Lealtad';
  });

  protected readonly google = () => this.auth.signInWithGoogle(this.destination());
  protected readonly signOut = () => this.auth.signOut();

  constructor() {
    this.showErrorFromLink();
    effect(() => {
      if (this.auth.profile.hasValue() && this.auth.profile.value().name) {
        this.leaving.set(true);
        void this.router.navigateByUrl(this.destination(), { replaceUrl: true });
      }
    });
  }

  protected sendEmail(event: Event, value: string): void {
    event.preventDefault();
    const email = value.trim();
    void this.run(async () => {
      await this.auth.sendEmail(email, this.destination());
      this.sentTo.set(email);
    });
  }

  protected verify(event: Event, email: string, code: string): void {
    event.preventDefault();
    void this.run(() => this.auth.verifyCode(email, code.trim()));
  }

  protected saveName(event: Event, value: string): void {
    event.preventDefault();
    const name = value.trim();
    if (!name) {
      this.error.set('Escribe tu nombre para continuar.');
      return;
    }
    void this.run(() => this.auth.saveName(name));
  }

  protected useAnotherEmail(): void {
    this.sentTo.set(null);
    this.error.set('');
  }

  protected async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      console.error('Error al entrar', error);
      this.error.set(authErrorMessage((error as { code?: unknown }).code));
    } finally {
      this.busy.set(false);
    }
  }

  /** Un enlace vencido o cancelado regresa con el error en la propia dirección. */
  private showErrorFromLink(): void {
    const { fragment, queryParamMap } = inject(ActivatedRoute).snapshot;
    const hash = new URLSearchParams(fragment ?? '');
    const read = (key: string) => hash.get(key) ?? queryParamMap.get(key);
    const code = read('error_code') ?? read('error');
    if (code) this.error.set(authErrorMessage(code));
  }
}
