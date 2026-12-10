import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import Swal from 'sweetalert2';
import { ContService } from '../../services/cont.service';
import { TableService } from '../../services/table.service';
import { TableComponent } from '../../components/table/table.component';
import { Router } from '@angular/router';
import { FuelService } from '../../services/fuel.service';

@Component({
  selector: 'app-cont-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatCardModule,
    MatIconModule,
    TableComponent,
  ],
  templateUrl: './cont-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './cont-page.component.css',
})
export class ContPageComponent implements OnInit {
  public totalFuel: number = 0; //Combustible total (de la aplicación, calculado sumando los repostajes)
  public realFuel: number = 0; //Combustible real (Contador actual - Contador previo)
  public dif: number = 0; //Diferencia entre totalFuel - totalReal
  public nuevoId: number = 0; //Nuevo Id para el nuevo contador

  //COLUMNAS
  public columnas: string[] = [
    'id',
    'fecha',
    'contador',
    'consumoTotal',
    'consumoReal',
    'diferencia',
  ];

  //FORM
  private fb = inject(FormBuilder);
  public contForm: FormGroup = this.fb.group({
    id: [''],
    contador: ['', Validators.required],
    fecha: [''],
  });

  constructor(
    private contService: ContService,
    private tableService: TableService,
    private router: Router,
    private fuelService: FuelService,
  ) {}

  ngOnInit(): void {
    this.loadTabla(); //Carga la tabla
    this.loadTotalFuel(); //Carga el fuel total
    this.contService.getLastContadorId().subscribe((id) => {
      //Calcula el ultimo id de Contador y le suma uno para el nuevo contador a crear
      this.nuevoId = id + 1;
    });
  }

  //ENLACE A LA PÁGINA REPOSTAJE
  verRepostaje() {
    this.router.navigate(['/']);
  }

  //CARGA EL FUEL TOTAL
  loadTotalFuel(): void {
    this.fuelService.getTotalFuel().subscribe({
      next: (fuel) => {
        return (this.totalFuel = fuel.totalFuel);
      },
      error(err) {
        console.log(
          'Error al cargar al fuel total mediante loadTotalFuel',
          err,
        );
      },
    });
  }

  //LOGICA => BOTON GUARDAR
  onSubmit(): void {
    //COMPROBACION ERRORES
    //Cantidad Contador
    console.log('Comprobando errores contador...');
    if (this.contForm.invalid) {
      this.contForm.markAllAsTouched();
      this.contForm.updateValueAndValidity();

      console.log('Errores Form:', this.contForm.errors);
      console.log('Errores Matricula:', this.contForm.get('contador')?.errors);

      Swal.fire({
        icon: 'error',
        title: 'Error en el formulario',
        text: 'Por favor, rellena la cantidad del contador.',
      });
      return;
    }
    this.contService.getLastContador().subscribe({
      next: (cont) => {
        if (
          this.contForm.get('contador')?.value !== null &&
          this.contForm.get('contador')?.value !== undefined
        ) {
          if (cont) {
            this.realFuel =
              this.contForm.get('contador')!.value - cont.contador;
          } else {
            this.realFuel = this.contForm.get('contador')!.value;
          }
        }

        this.dif = Number(this.totalFuel) - Number(this.realFuel);
        const now = new Date();
        const contData = {
          id: this.nuevoId,
          contador: this.contForm.get('contador')!.value,
          fecha: `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
          consumoTotal: this.totalFuel,
          consumoReal: this.realFuel,
          diferencia: this.dif,
        };

        this.contService.addContador(contData).subscribe({
          next: (response) => {
            this.loadTabla();
            Swal.fire({
              icon: 'success',
              title: 'Registrado',
            });

            this.fuelService
              .updateCombsConContadorCero(this.nuevoId)
              .subscribe({
                next: () => {
                  this.fuelService.resetTotalFuel().subscribe({
                    //resetea el Consumo Total
                    next: () => {
                      this.totalFuel = 0;
                    },
                    error(err) {
                      console.log('Error al resetear el Consumo Total: ', err);
                    },
                  });
                },
                error(err) {
                  console.log(
                    'Error al actualizar los idContador de los Combustibles con id = 0: ',
                    err,
                  );
                },
              });
          },
          error(err) {
            console.log('Error al añadir el Contador: ', err);
          },
        });
      },
      error(err) {
        console.log('Error al obtener el ultimo contador: ', err);
      },
    });
  }

  //CARGA LA TABLA
  public contData: any[] = [];
  loadTabla(): void {
    this.tableService.getCont().subscribe({
      next: (contadores) => {
        this.contData = contadores.map((c) => {
          return {
            id: c.id,
            contador: c.contador,
            fecha: c.fecha,
            consumoTotal: c.consumoTotal,
            consumoReal: c.consumoReal,
            diferencia: c.diferencia,
          };
        });
      },
      error(err) {
        console.log('Error al obtener los registros de contadores: ', err);
      },
    });
  }
}
