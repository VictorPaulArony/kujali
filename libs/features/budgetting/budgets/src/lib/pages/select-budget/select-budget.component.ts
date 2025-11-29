import {
  Component,
  inject,
  OnInit,
  effect,
  signal,
  computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';
import { Logger } from '@iote/bricks-angular';
import { toSignal } from '@angular/core/rxjs-interop';

import {
  Budget,
  BudgetRecord,
  BudgetStatus,
  OrgBudgetsOverview,
} from '@app/model/finance/planning/budgets';

import {
  BudgetsStore,
  OrgBudgetsStore,
} from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';

@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: [
    './select-budget.component.scss',
    '../../components/budget-view-styles.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
/** List of all active budgets on the system. */
export class SelectBudgetPageComponent implements OnInit {
  private _orgBudgetsStore = inject(OrgBudgetsStore);
  private _budgetsStore = inject(BudgetsStore);
  private _dialog = inject(MatDialog);
  private _logger = inject(Logger);
  private _budgets = inject(BudgetsStore);

  filterValue = signal('');

  showFilter = signal(false);

  /** Overview which contains all budgets of an organisation */
  overview = toSignal(this._orgBudgetsStore.get(), {
    initialValue: {} as OrgBudgetsOverview,
  });
  sharedBudgets = toSignal(this._budgetsStore.get(), {
    initialValue: [],
  });

  allBudgets = computed(() => {
    const overview = this.overview();
    const budgets = this.sharedBudgets();

    const flatOverview = __flatMap(overview);
    const flatBudgets = __flatMap(budgets);

    const transformedBudgets = flatBudgets.map((budget: any) => {
      budget['endYear'] = budget.startYear + budget.duration - 1;
      return budget;
    });

    return {
      overview: flatOverview,
      budgets: transformedBudgets,
    };
  });

  // Filtered budgets based on search
  filteredBudgets = computed(() => {
    const budgets = this.allBudgets();
    const filter = this.filterValue().toLowerCase();

    if (!filter) return budgets;

    return {
      overview: budgets.overview.filter((b: any) =>
        b.name?.toLowerCase().includes(filter)
      ),
      budgets: budgets.budgets.filter((b: any) =>
        b.name?.toLowerCase().includes(filter)
      ),
    };
  });

  constructor() {
    // Effect automatically runs when dependencies change
    effect(() => {
      const _budgets = this.allBudgets();
      this._logger.log(() => `Loaded ${_budgets.budgets.length} budgets`);
    });
  }

  toogleFilter(value: boolean) {
    this.showFilter.set(value);
  }

  ngOnInit() {} // No longer needed - signals are initialized inline

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.filterValue.set(filterValue.trim().toLowerCase());
  }

  fieldsFilter(value: (Invoice: any) => boolean) {
    // this.filter$$.next(value);
  }

  openDialog(parent: Budget | false): void {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });

    dialog.afterClosed().subscribe(() => {});
  }

  /**
   * @TODO - Review and fix
   * Returns true if the budget can be activated */
  canPromote(record: BudgetRecord) {
    // Get's set on Budget Read from user privileges and budget status.
    return (record.budget as any).canBeActivated;
  }

  /** Activate budget -> Promote to be used in  */
  setActive(record: BudgetRecord) {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values.
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active
    toSave.status = BudgetStatus.InUse;

    (<any>record).updating = true;
    // Fire update
    this._budgets.update(toSave).subscribe(() => {
      (<any>record).updating = false;
      this._logger.log(
        () =>
          `Updated Budget with id ${toSave.id}. Set as an active budget for this org.`
      );
    });
  }
}
