import { Component, computed, inject, resource } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { ThemeService } from '../../core/services/theme.service';
import { BusinessLogo } from '../../shared/components/business-logo';

/** "Mis tarjetas" (RF-02) y, para dueños y cajeros, la entrada a su negocio. */
@Component({
  imports: [BusinessLogo, RouterLink],
  selector: 'app-wallet',
  templateUrl: './wallet.html',
})
export class Wallet {
  protected readonly auth = inject(AuthService);
  private readonly loyalty = inject(LoyaltyService);
  private readonly router = inject(Router);

  protected readonly memberships = resource({
    params: () => this.auth.userId() ?? undefined,
    loader: ({ params: userId }) => this.loyalty.listMemberships(userId),
  });
  private readonly all = computed(() =>
    this.memberships.hasValue() ? this.memberships.value() : [],
  );
  protected readonly cards = computed(() => this.all().filter((m) => m.isCustomer));
  protected readonly operated = computed(() => this.all().filter((m) => m.role !== 'customer'));

  constructor() {
    inject(ThemeService).reset();
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/');
  }
}
