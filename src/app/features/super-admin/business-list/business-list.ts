import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanStatus } from '../../../core/models/business.model';
import { dueText, isDue, PLAN_NAMES } from '../../../core/plan';
import { BusinessAdminService } from '../../../core/services/business-admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { slugify } from '../business-form/slugify';

type Filter = 'all' | 'due' | PlanStatus;

const FILTERS: { id: Filter; name: string }[] = [
  { id: 'all', name: 'Todos' },
  { id: 'due', name: 'Por vencer' },
  { id: 'active', name: 'Activos' },
  { id: 'trial', name: 'En prueba' },
  { id: 'suspended', name: 'Suspendidos' },
];

/** Negocios registrados (RF-20): su plan, su dueño y el acceso a su QR. */
@Component({
  imports: [RouterLink],
  selector: 'app-business-list',
  templateUrl: './business-list.html',
})
export class BusinessList {
  private readonly admin = inject(BusinessAdminService);

  protected readonly planNames = PLAN_NAMES;
  protected readonly due = dueText;
  protected readonly businesses = resource({ loader: () => this.admin.listAll() });
  private readonly all = computed(() =>
    this.businesses.hasValue() ? this.businesses.value() : [],
  );

  protected readonly query = signal('');
  protected readonly filter = signal<Filter>('all');
  protected readonly filters = computed(() =>
    FILTERS.map((option) => ({ ...option, count: this.matching(option.id).length })),
  );
  protected readonly visible = computed(() => {
    const query = slugify(this.query());
    return this.matching(this.filter()).filter(
      (b) => slugify(b.name).includes(query) || b.slug.includes(query),
    );
  });

  constructor() {
    inject(ThemeService).reset();
  }

  private matching(filter: Filter) {
    if (filter === 'all') return this.all();
    if (filter !== 'due') return this.all().filter((b) => b.planStatus === filter);
    // Primero el más urgente.
    return this.all()
      .filter(isDue)
      .sort((a, b) => a.planExpiresAt!.getTime() - b.planExpiresAt!.getTime());
  }
}
