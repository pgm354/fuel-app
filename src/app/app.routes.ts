import { Routes } from '@angular/router';
import { FuelPageComponent } from './dashboard/pages/fuel-page/fuel-page.component';
import { TankPageComponent } from './dashboard/pages/tank-page/tank-page.component';
import { ContPageComponent } from './dashboard/pages/cont-page/cont-page.component';

export const routes: Routes = [
  {
  path: '',
  component: FuelPageComponent,
  title: 'Fuel Page'
  },
  {
    path: 'tank',
    component: TankPageComponent,
    title: 'Tank Page'
  },
  {
    path: 'contador',
    component: ContPageComponent,
    title: 'Contador Page'
  }
];

