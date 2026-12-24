import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanStatus } from '../../../core/models/business.model';
import { BusinessAdminService } from '../../../core/services/business-admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { slugify } from '../business-form/slugify';

const PLAN_NAMES: Record<PlanStatus, string> = {
  trial: 'En prueba',
  active: 'Activo',
  suspended: 'Suspendido',
};

/** Negocios registrados, con su dueño y el acceso a su QR. */
@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-business-list',
  templateUrl: './business-list.html',
})
export class BusinessList {
  private readonly admin = inject(BusinessAdminService);

  protected readonly planNames = PLAN_NAMES;
  protected readonly businesses = resource({ loader: () => this.admin.listAll() });
  protected readonly query = signal('');
  protected readonly visible = computed(() => {
    const query = slugify(this.query());
    const all = this.businesses.hasValue() ? this.businesses.value() : [];
    return all.filter((b) => slugify(b.name).includes(query) || b.slug.includes(query));
  });

  constructor() {
    inject(ThemeService).reset();
  }
}
