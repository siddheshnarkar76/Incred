import { Routes } from '@angular/router';
import { CatalogueComponent } from './pages/catalogue/catalogue.component';
import { MyLoansComponent } from './pages/my-loans/my-loans.component';
import { LibrarianDashboardComponent } from './pages/librarian-dashboard/librarian-dashboard.component';

export const routes: Routes = [
  { path: '', redirectTo: 'catalogue', pathMatch: 'full' },
  { path: 'catalogue', component: CatalogueComponent },
  { path: 'my-loans', component: MyLoansComponent },
  { path: 'librarian', component: LibrarianDashboardComponent },
  { path: '**', redirectTo: 'catalogue' },
];
