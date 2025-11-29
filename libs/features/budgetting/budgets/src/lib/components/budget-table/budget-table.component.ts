import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  inject,
  effect,
  signal,
  computed,
  ChangeDetectionStrategy,
  AfterViewInit,
} from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { Router } from '@angular/router';

import { Budget, BudgetRecord } from '@app/model/finance/planning/budgets';

import { ShareBudgetModalComponent } from '../share-budget-modal/share-budget-modal.component';
import { CreateBudgetModalComponent } from '../create-budget-modal/create-budget-modal.component';

@Component({
  selector: 'app-budget-table',
  templateUrl: './budget-table.component.html',
  styleUrls: ['./budget-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BudgetTableComponent implements AfterViewInit {
  // Inject dependencies
  private _router$$ = inject(Router);
  private _dialog = inject(MatDialog);

  // Internal signals
  private _budgets = signal<{ overview: BudgetRecord[]; budgets: any[] }>({
    overview: [],
    budgets: [],
  });
  private _canPromote = signal<boolean>(false);

  // Signal-based inputs using setters
  @Input()
  set budgets(value: { overview: BudgetRecord[]; budgets: any[] }) {
    this._budgets.set(value);
  }
  get budgets() {
    return this._budgets();
  }

  @Input()
  set canPromote(value: boolean) {
    this._canPromote.set(value);
  }
  get canPromote() {
    return this._canPromote();
  }

  @Output() doPromote: EventEmitter<void> = new EventEmitter();

  dataSource = new MatTableDataSource();

  displayedColumns: string[] = [
    'name',
    'status',
    'startYear',
    'duration',
    'actions',
  ];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('sort', { static: true }) sort!: MatSort;

  // Computed signal for overview budgets
  overviewBudgets = computed(() => this._budgets().overview);
  dataSource = signal(new MatTableDataSource<any>([]));

  constructor() {
    effect(() => {
      const budgets = this.overviewBudgets();
      const ds = this.dataSource();

      ds.data = budgets;

      if (this.sort) {
        ds.sort = this.sort;
      }
      if (this.paginator) {
        ds.paginator = this.paginator;
      }
    });
  }

  access(requested: any) {
    switch (requested) {
      case 'view':
      case 'clone':
        return true;
      case 'edit':
        return true;
    }
    return false;
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  filterAccountRecords(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  promote() {
    if (this.canPromote) this.doPromote.emit();
  }

  openShareBudgetDialog(parent: Budget | false): void {
    this._dialog.open(ShareBudgetModalComponent, {
      panelClass: 'no-pad-dialog',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  openCloneBudgetDialog(parent: Budget | false): void {
    this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  openChildBudgetDialog(parent: Budget): void {
    console.log('Opening child budgets dialog for:', parent.name);
  }

  goToDetail(budgetId: string, action: string) {
    this._router$$
      .navigate(['budgets', budgetId, action])
      .then(() => this._dialog.closeAll());
  }

  deleteBudget(budget: Budget) {}

  translateStatus(status: number) {
    switch (status) {
      case 1:
        return 'BUDGET.STATUS.ACTIVE';
      case 0:
        return 'BUDGET.STATUS.DESIGN';
      case 9:
        return 'BUDGET.STATUS.NO-USE';
      case -1:
        return 'BUDGET.STATUS.DELETED';
      default:
        return '';
    }
  }
}
