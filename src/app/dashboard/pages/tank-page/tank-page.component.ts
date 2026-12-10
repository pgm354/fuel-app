import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';

import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { TableComponent } from '../../components/table/table.component';
import { TableService } from '../../services/table.service';
import { TankService } from '../../services/tank.service';
import Swal from 'sweetalert2';
import { Router } from '@angular/router';
import { FechaComponent } from '../../components/fecha/fecha.component';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';

@Component({
  selector: 'pages-tank-page',
  imports: [
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    ReactiveFormsModule,
    TableComponent,
    FechaComponent,
    MatOptionModule,
    MatSelectModule,
  ],
  templateUrl: './tank-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tank-page.component.css',
})
export class TankPageComponent implements OnInit {
  //VARIABLES TANQUES
  public maxTank: number = 40000; //Capacidad Máx.
  public porcentajeLlenado1: number = 0; //% llenado tanque 1
  public porcentajeLlenado2: number = 0; //% llenado tanque 2
  public totalTanque1: number = 0; //Total actual tanque 1
  public totalTanque2: number = 0; //Total actual tanque 2
  //AVISOS TANQUES VACIOS
  public tanque1Vacio: boolean = false;
  public tanque2Vacio: boolean = false;
  //IDTANQUE SELECCIONADO
  public idTanque: number = 0;

  //MOSTRAR MODAL DE FORM EDIT O NO
  public formEditActivo: boolean = false;

  public precio: number = 0; //Precio actual

  //COLUMNAS TABLA
  public columnas: string[] = ['id', 'cantidad', 'tanque', 'fecha'];

  //VARIABLE PARA RECIBIR OUTPUT FECHA
  public fechaData: string | null = null;

  //FORMS
  private fb = inject(FormBuilder);
  public tankForm: FormGroup = this.fb.group({
    id: [''],
    cantidad: ['', Validators.required],
    fecha: ['', Validators.required],
    tanque: ['', Validators.required],
  });
  public precioForm: FormGroup = this.fb.group({
    precio: ['', Validators.required],
  });
  public avisoTanqueForm: FormGroup = this.fb.group({
    avisoTanque: ['', Validators.required],
  });
  public avisoTanque: number = 0;

  @ViewChild(FechaComponent) fechaComponent!: FechaComponent;

  constructor(
    private tableService: TableService,
    private tankService: TankService,
    private router: Router,
    private cd: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadTotalTank(); //Carga el total actual de los tanques
    this.loadTabla(); //Carga la tabla
    this.getPrecio(); //Obtiene el precio actual
    this.getAvisoTanque(); //Carga la variable del aviso del tanque
    this.cd.detectChanges(); //Detecta cambios
  }

  //RECIBE LOS OUTPUTS DE FECHA
  onFechaDataChange(data: string) {
    this.fechaData = data;
    //console.log('Fecha recibida:', this.fechaData); //PARA MOSTRAR LA FECHA RECIBIDA
  }

  //ENLACE A LA PÁGINA DE REPOSTAJE
  verRepostaje() {
    this.router.navigate(['/']);
  }

  //ACTIVA EL FORM DE EDITAR EL PRECIO
  editTank() {
    this.formEditActivo = true;
  }

  //BOTON DE GUARDAR DE EL FORM EDIT
  onGuardarEdit() {
    if (this.precioForm.valid) {
      const nuevoPrecio = this.precioForm.get('precio')?.value;
      this.tankService.updatePrecio(nuevoPrecio).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Precio actualizado',
            text: `El precio de la gasolina se ha actualizado a ${nuevoPrecio}.`,
          });
          this.formEditActivo = false;
          this.getPrecio();
        },
        error(err) {
          console.log('Error al actualizar el precio: ', err);
        },
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo actualizar el precio.',
      });
    }
  }

  //OBTIENE EL PRECIO
  getPrecio() {
    this.tankService.getPrecio().subscribe({
      next: (tank) => {
        this.precio = tank.precio;
      },
      error(err) {
        console.log('Error obteniendo el tanque para editarlo: ', err);
      },
    });
  }

  //BOTON DE GUARDAR DE EL FORM EDIT DEL AVISO DEL TANQUE
  onGuardarAvisoTanque() {
    if (this.avisoTanqueForm.valid) {
      const nuevoAvisoTanque = this.avisoTanqueForm.get('avisoTanque')?.value;
      this.tankService.updateAvisoTanque(nuevoAvisoTanque).subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: 'Aviso Tanque actualizado',
            text: `El aviso del tanque se ha actualizado a ${nuevoAvisoTanque} litros.`,
          });
          this.formEditActivo = false;
          this.getAvisoTanque();
        },
        error(err) {
          console.log('Error al actualizar el aviso del tanque: ', err);
        },
      });
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo actualizar el aviso del tanque.',
      });
    }
  }

  // OBTIENE EL AVISO TANQUE
  getAvisoTanque() {
    this.tankService.getAvisoTanque().subscribe({
      next: (data) => {
        this.avisoTanque = data.avisoTanque;
      },
      error(err) {
        console.log('Error obteniendo el aviso del tanque: ', err);
      },
    });
  }

  //BOTON DE AÑADIR DEL FORMULARIO PRINCIPAL
  onSubmit() {
    //COMPROBACION ERRORES
    //Fecha/Hora
    console.log('Comprobando errores Fecha/Hora');
    if (this.fechaComponent) {
      const fechaForm = this.fechaComponent.fechaForm;
      console.log('Comprobando errores fecha/hora... ');
      // Forzar validación del formulario
      fechaForm.markAllAsTouched();
      fechaForm.updateValueAndValidity();
      if (fechaForm.invalid) {
        console.log('Errores Fecha/Hora:', fechaForm.get('fecha')?.errors);
        Swal.fire({
          icon: 'error',
          title: 'Error en el formulario',
          text: 'Por favor, selecciona una fecha/hora ',
        });
        return;
      }
    }

    //Cantidad
    console.log('Comprobando errores cantidad... ');
    if (this.tankForm.get('cantidad')?.errors) {
      console.log('Errores Cantidad:', this.tankForm.get('cantidad')?.errors);

      // Forzar validación del formulario
      this.tankForm.markAllAsTouched();
      this.tankForm.updateValueAndValidity();

      Swal.fire({
        icon: 'error',
        title: 'Error en el formulario',
        text: 'Por favor, revisa la cantidad de combustible.',
      });
      return;
    }

    //Tanque No Nulo
    console.log('Comprobando errores selector tanque... ');
    if (this.tankForm.get('tanque')?.errors) {
      console.log('Errores Tanque:', this.tankForm.get('tanque')?.errors);

      // Forzar validación del formulario
      this.tankForm.markAllAsTouched();
      this.tankForm.updateValueAndValidity();

      Swal.fire({
        icon: 'error',
        title: 'Error en el formulario',
        text: 'Por favor, selecciona un tanque.',
      });
      return;
    }

    this.idTanque = this.tankForm.get('tanque')!.value;

    console.log('Comprobando si cantidad mayor que la que cabe en el tanque');
    let tanqueSelectedTotal: number = 0;
    if (this.idTanque === 1) tanqueSelectedTotal = this.totalTanque1;
    else if (this.idTanque === 2) tanqueSelectedTotal = this.totalTanque2;
    if (
      this.tankForm.get('cantidad')?.value > this.maxTank ||
      this.tankForm.get('cantidad')?.value + tanqueSelectedTotal > this.maxTank
    ) {
      console.log('Cantidad mayor que la que cabe en el tanque');
      Swal.fire({
        icon: 'error',
        title: 'Cantidad supera a la capacidad del Tanque ' + this.idTanque,
        text: 'Por favor, seleccione menos cantidad',
      });
      return;
    }

    //CARGAR COMBUSTIBLE A LA DB (tambien recarga la tabla y el totalTank)
    //Carga de Combustible
    const tanqueData = {
      id: this.tankForm.get('id')!.value,
      cantidad: this.tankForm.get('cantidad')!.value,
      fecha: this.fechaData || '',
      tanque: this.tankForm.get('tanque')!.value,
    };

    this.tankService.addTanque(tanqueData).subscribe({
      next: (response) => {
        console.log('Carga de tanque registrada: ', response);

        //Get TotalTanque (idTanque)
        this.tankService.getTotalTank(this.idTanque).subscribe({
          next: (tanque) => {
            const totalActual: number = tanque.totalTanque || 0;
            console.log('totalActual', totalActual);
            const totalNuevo: number =
              Number(totalActual) + Number(tanqueData.cantidad);
            console.log('totalTanqueNuevo', totalNuevo);

            //Actualizar TotalTanque
            this.tankService
              .updateTotalTank(this.idTanque, totalNuevo)
              .subscribe({
                next: () => {
                  console.log('Total de tanque actualizado: ', totalNuevo);
                  this.loadTotalTank();
                  this.loadTabla();
                  this.cd.detectChanges();
                  Swal.fire({
                    icon: 'success',
                    title: 'Añadido',
                  });
                  this.fechaComponent.ngOnInit();
                  this.tankForm.reset();
                },
                error(err) {
                  console.log('Error al actualizar el tanque total: ');
                },
              });
          },
          error(err) {
            console.log('Error al obtener el tanque total: ');
          },
        });
      },
      error(err) {
        console.log('Error al cargar el combustible a añadir en el tanque:');
      },
    });
  }

  //CARGA EL TOTAL ACTUAL DE CADA TANQUE
  loadTotalTank(): void {
    this.tankService.getTotalTank(1).subscribe({
      next: (tank) => {
        this.totalTanque1 = tank.totalTanque;
        this.porcentajeLlenado1 =
          (this.totalTanque1 / (this.maxTank / 2)) * 100; //? Cambiar el this.maxTank/X para el porcentaje que se note mas o no
        //Aviso tanque vacio
        if (this.totalTanque1 <= 0) {
          this.tanque1Vacio = true;
        } else {
          this.tanque1Vacio = false;
        }
      },
      error(err) {
        console.log(
          'Error al cargar el tanque 1 total mediante loadTotalFuel',
          err,
        );
      },
    });
    this.tankService.getTotalTank(2).subscribe({
      next: (tank) => {
        this.totalTanque2 = tank.totalTanque;
        this.porcentajeLlenado2 =
          (this.totalTanque2 / (this.maxTank / 2)) * 100; //? Cambiar el this.maxTank/X para el porcentaje que se note mas o no
        //Aviso tanque vacio
        if (this.totalTanque2 <= 0) {
          this.tanque2Vacio = true;
        } else {
          this.tanque2Vacio = false;
        }
      },
      error(err) {
        console.log(
          'Error al cargar el tanque 2 total mediante loadTotalFuel',
          err,
        );
      },
    });
  }

  //CARGA LA TABLA
  public fuelData: any[] = [];
  //Variable que se importa a tabla (mediante el input en el comp tabla), pero donde realmente se ve es en el [data]=fuelData del fuel-page html
  loadTabla(): void {
    this.tableService.getTanque().subscribe({
      next: (tanque) => {
        this.fuelData = tanque.map((t) => {
          return {
            id: t.id,
            cantidad: t.cantidad,
            tanque: t.tanque,
            fecha: t.fecha,
          };
        });
      },
      error: (err) => {
        console.error('Error al cargar el tanque para la tabla: ', err);
      },
    });
  }
}
