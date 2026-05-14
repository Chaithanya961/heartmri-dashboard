import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { RouterModule, Routes } from '@angular/router';
import { AppComponent } from './app.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { DatasetComponent } from './dataset/dataset.component';
import { ModelsComponent } from './models/models.component';
import { ReportsComponent } from './reports/reports.component';

const routes: Routes = [
  { path: '', component: DashboardComponent },
  { path: 'dataset', component: DatasetComponent },
  { path: 'models', component: ModelsComponent },
  { path: 'reports', component: ReportsComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  declarations: [AppComponent, DashboardComponent, DatasetComponent, ModelsComponent, ReportsComponent],
  imports: [BrowserModule, HttpClientModule, RouterModule.forRoot(routes)],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule {}
