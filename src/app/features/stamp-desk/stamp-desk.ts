import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatCustomerCode, parseCustomerCode, readCustomerQr } from '../../core/customer-code';
import { Business } from '../../core/models/business.model';
import { Customer, StampResult } from '../../core/models/loyalty.model';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { QrScanner } from '../../shared/components/qr-scanner';
import { StampGrid } from '../../shared/components/stamp-grid';
import { stampErrorMessage } from './stamp-error-message';

type SelectedCustomer = Customer & { isNew: boolean };

/** Mostrador del dueño o cajero: elegir cliente, confirmar sellos y ver el resultado (RF-11). */
@Component({
  imports: [QrScanner, RouterLink, StampGrid],
  selector: 'app-stamp-desk',
  templateUrl: './stamp-desk.html',
})
export class StampDesk {
  private readonly loyalty = inject(LoyaltyService);
  readonly business = input.required<Business>();

  /** El mismo límite que aplica grant_stamps(). */
  protected readonly maxStamps = 20;
  protected readonly shortCode = formatCustomerCode;

  protected readonly scanning = signal(false);
  protected readonly query = signal('');
  protected readonly selected = signal<SelectedCustomer | null>(null);
  protected readonly stamps = signal(1);
  protected readonly result = signal<(StampResult & { given: number }) | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly typedCode = computed(() => parseCustomerCode(this.query()));
  protected readonly completesCard = computed(() => {
    const customer = this.selected();
    return (
      customer !== null && customer.currentStamps + this.stamps() >= this.business().stampsRequired
    );
  });

  protected readonly customers = resource({
    params: () => ({ businessId: this.business().id, query: this.query() }),
    loader: async ({ params, abortSignal }) => {
      // Espera a que termine de teclear.
      if (params.query) await new Promise((resolve) => setTimeout(resolve, 250));
      if (abortSignal.aborted) return [];
      return this.loyalty.searchCustomers(params.businessId, params.query);
    },
  });

  protected startScan(): void {
    this.error.set('');
    this.scanning.set(true);
  }

  protected onScanned(text: string): void {
    const code = readCustomerQr(text);
    if (code) {
      void this.openByCode(code);
    } else {
      this.error.set('Ese QR no es de un cliente. Pídele que abra su tarjeta y te muestre su QR.');
    }
  }

  protected useTypedCode(event: Event): void {
    event.preventDefault();
    const code = this.typedCode();
    if (code) void this.openByCode(code);
  }

  protected select(customer: Customer, isNew = false): void {
    this.error.set('');
    this.scanning.set(false);
    this.stamps.set(1);
    this.selected.set({ ...customer, isNew });
  }

  protected async grant(customer: Customer): Promise<void> {
    if (this.busy()) return;
    const given = this.stamps();
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await this.loyalty.grantStamps(this.business().id, customer.code, given);
      this.result.set({ ...result, given });
    } catch (error) {
      console.error('No se dieron los sellos', error);
      this.error.set(stampErrorMessage(error as { code?: string; message?: string }));
    } finally {
      this.busy.set(false);
    }
  }

  protected restart(): void {
    this.result.set(null);
    this.selected.set(null);
    this.query.set('');
    this.error.set('');
    this.customers.reload();
  }

  protected stampsText(count: number): string {
    return count === 1 ? '1 sello' : `${count} sellos`;
  }

  /** Un código válido que no está en la lista se trata como cliente nuevo. */
  private async openByCode(code: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const customer = await this.loyalty.findCustomer(this.business().id, code);
      this.select(customer ?? { name: '', code, currentStamps: 0 }, !customer);
    } catch (error) {
      console.error('No se pudo buscar al cliente', error);
      this.scanning.set(false);
      this.error.set('No pudimos buscar a ese cliente. Revisa tu conexión e intenta otra vez.');
    } finally {
      this.busy.set(false);
    }
  }
}
