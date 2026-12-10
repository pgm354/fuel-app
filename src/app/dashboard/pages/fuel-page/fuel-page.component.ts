import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnInit,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { FuelService } from '../../services/fuel.service';
import { PersonaComponent } from '../../components/persona/persona.component';
import { VehiculoComponent } from '../../components/vehiculo/vehiculo.component';
import { PersonaService } from '../../services/persona.service';
import { VehiculoService } from '../../services/vehiculo.service';
import { TableComponent } from '../../components/table/table.component';

import Swal from 'sweetalert2';
import { TableService } from '../../services/table.service';
import { MatPaginatorModule } from '@angular/material/paginator';
import { Router } from '@angular/router';
import { TankService } from '../../services/tank.service';
import { FechaComponent } from '../../components/fecha/fecha.component';
import { TankPageComponent } from '../tank-page/tank-page.component';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { ContService } from '../../services/cont.service';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'pages-fuel-page',
  imports: [
    MatFormFieldModule,
    FormsModule,
    MatInputModule,
    MatIconModule,
    MatCardModule,
    MatPaginatorModule,
    MatOptionModule,
    MatSelectModule,
    MatTooltipModule,
    ReactiveFormsModule,
    PersonaComponent,
    VehiculoComponent,
    TableComponent,
    FechaComponent,
  ],

  templateUrl: './fuel-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './fuel-page.component.css',
})
export class FuelPageComponent implements OnInit {
  public totalTanque1: number = 0; //Total Tanque 1
  public totalTanque2: number = 0; //Total Tanque 2
  public idTanque: number = 0; //idTanque (para el selector)
  public lastTankId: number = 0; //id del ultimo tanque usado

  //AVISOS TANQUES VACIOS O MENORES A 800L
  public tanque1Vacio: boolean = false;
  public tanque2Vacio: boolean = false;
  public tanque1Aviso: boolean = false;
  public tanque2Aviso: boolean = false;
  public avisoTanque: number = 0; //A cuanto si baja de esos Litros da el aviso => Se carga en loadTotalTank

  //TOTAL COMB. CALCULADO (Suma de repostajes) Y TOTAL COMB. REAL (Contador actual - Contador previo)
  public totalFuel: number = 0;
  public totalReal: number = 0;

  public mostrarContReal: boolean = false; //Muestra o No el totalReal (solo lo muestra si selecciona un idContador != 0)

  public precio: number = 0; //Precio por L del repostaje

  private fb = inject(FormBuilder);
  //COLUMNAS TABLA
  public columnas: string[] = [
    'id',
    'numTicket',
    'dni',
    'nombre',
    'matricula',
    'chasis',
    'km',
    'tipo',
    'cantidad',
    'tanque',
    'proveedor',
    'coste',
    'fecha',
    'idContador',
  ];

  //FORMULARIO FUEL
  public fuelForm: FormGroup = this.fb.group({
    id: [''],
    idP: [''],
    idV: [''],
    cantidad: ['', Validators.required],
    numTicket: ['', Validators.required],
    fecha: ['', Validators.required],
    tanque: ['', Validators.required],
  });

  //VARIABLES PARA EL SELECTOR DE CONTADOR
  public selectedContadorId: number = 0; //contador seleccionado
  public contadorIds: number[] = []; //posibilidades del selector

  @ViewChild(PersonaComponent) personaComponent!: PersonaComponent;
  @ViewChild(VehiculoComponent) vehiculoComponent!: VehiculoComponent;
  @ViewChild(FechaComponent) fechaComponent!: FechaComponent;
  @ViewChild(TankPageComponent) tankPageComponent!: TankPageComponent;

  //VARIABLES PARA RECIBIR LOS OUTPUTS
  public personaData: { id: number; dni: string; nombre: string } | null = null;
  public vehiculoData: {
    id: number;
    matricula: string;
    chasis: string;
    tipo: string;
    km: number;
  } | null = null;
  public fechaData: string | null = null;

  constructor(
    private fuelService: FuelService,
    private personaService: PersonaService,
    private vehiculosService: VehiculoService,
    private tableService: TableService,
    private tankService: TankService,
    private contService: ContService,
    private cd: ChangeDetectorRef,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadTabla(); //Carga la tabla, this.loadTotalFuel y this.loadTotalReal lo realiza en el loadTabla tambien.
    this.loadTotalTank(); //Carga comb actual de los tanques
    this.getPrecio(); //Obtiene el precio
    this.cd.detectChanges(); //Detecta cambios
    this.getIdTankFromLastComb(); //Id del ultimo tanque usado
    this.loadContadorIds(); //Carga los ids de todos los contadores para el selector
  }

  //CARGA LOS IDS DE CONTADORES EXISTENTES PARA EL SELECTOR
  loadContadorIds(): void {
    this.contService.getContadores().subscribe({
      next: (contadores) => {
        this.contadorIds = contadores.map((c) => c.id);
      },
      error: (err) => {
        console.error('Error al cargar los IDs de contador:', err);
      },
    });
  }

  //OBTIENE EL ULTIMO TANQUE UTILIZADO PARA REPOSTAR -> Para proponerlo como tanque a usar
  getIdTankFromLastComb(): void {
    this.fuelService.getLastComb().subscribe({
      next: (lastComb) => {
        this.fuelForm.patchValue({
          tanque: lastComb.tanque,
        });
        return;
      },
      error(err) {
        console.log('Error al obtener el ultimo registro de repostaje: ', err);
      },
    });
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

  //RECIBEN LOS OUTPUTS DE PERSONA VEHICULO Y FECHA:
  onPersonaDataChange(data: { id: number; dni: string; nombre: string }) {
    this.personaData = data;
    //console.log('Datos de persona recibidos:', this.personaData); //PARA MOSTRAR LA PERSONA RECIBIDA
  }

  //...
  onVehiculoDataChange(data: {
    id: number;
    matricula: string;
    chasis: string;
    tipo: string;
    km: number;
  }) {
    this.vehiculoData = data;
    //console.log('Datos de vehiculo recibidos:', this.vehiculoData); //PARA MOSTRAR EL VEHICULO RECIBIDO
  }

  //...
  onFechaDataChange(data: string) {
    this.fechaData = data;
    //console.log('Fecha recibida:', this.fechaData); //PARA MOSTRAR LA FECHA RECIBIDA
  }

  //RUTAS PARA LOS BOTONES
  verTanque() {
    this.router.navigate(['/tank']);
  }

  //...
  verContador() {
    this.router.navigate(['/contador']);
  }

  //OBTIENE EL PRECIO DEL COMBUSTIBLE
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

  //CARGA EL COMBUSTIBLE REAL (contador)
  loadTotalReal(contadorId?: number): void {
    if (contadorId === undefined || contadorId === 0) {
      this.mostrarContReal = false;
      return;
    } else {
      // Carga Consumo Real para el contador seleccionado
      this.mostrarContReal = true;
      this.contService.getContadores().subscribe({
        next: (contadores) => {
          const contador = contadores.find((c) => c.id === contadorId);
          if (contador) {
            this.totalReal = contador.consumoReal;
          } else {
            console.error('Contador no encontrado:', contadorId);
            this.mostrarContReal = false;
            this.totalReal = 0;
          }
        },
        error: (err) => {
          console.error('Error al cargar los contadores:', err);
        },
      });
    }
  }

  //CARGA EL COMBUSTIBLE TOTAL
  loadTotalFuel(contadorId?: number): void {
    if (contadorId === undefined || contadorId === 0) {
      // Carga Consumo Total actual
      this.fuelService.getTotalFuel().subscribe({
        next: (fuel) => {
          this.totalFuel = fuel.totalFuel;
        },
        error: (err) => {
          console.error('Error al cargar el fuel total general:', err);
        },
      });
    } else {
      // Carga Consumo Total para el contador seleccionado
      this.contService.getContadores().subscribe({
        next: (contadores) => {
          const contador = contadores.find((c) => c.id === contadorId);
          if (contador) {
            this.totalFuel = contador.consumoTotal;
          } else {
            console.error('Contador no encontrado:', contadorId);
            this.totalFuel = 0;
          }
        },
        error: (err) => {
          console.error('Error al cargar los contadores:', err);
        },
      });
    }
  }

  //CARGA LOS VALORES ACTUALES DE LOS TANQUES
  loadTotalTank(): void {
    this.tankService.getAvisoTanque().subscribe({
      next: (data) => {
        this.avisoTanque = data.avisoTanque;

        this.tankService.getTotalTank(1).subscribe({
          next: (tank) => {
            this.totalTanque1 = tank.totalTanque;
            //Aviso tanque vacio
            if (this.totalTanque1 <= 0) {
              this.tanque1Vacio = true;
              this.tanque1Aviso = true;
            } else if (this.totalTanque1 <= this.avisoTanque) {
              this.tanque1Aviso = true;
              this.tanque1Vacio = false;
            } else {
              this.tanque1Aviso = false;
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
            //Aviso tanque vacio
            if (this.totalTanque2 <= 0) {
              this.tanque2Vacio = true;
              this.tanque2Aviso = true;
            } else if (this.totalTanque2 <= this.avisoTanque) {
              this.tanque2Aviso = true;
              this.tanque2Vacio = false;
            } else {
              this.tanque2Aviso = false;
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
      },
      error(err) {
        console.log('Error obteniendo el aviso del tanque: ', err);
      },
    });
  }

  //LOGICA => Boton Guardar
  onSubmit(): void {
    //COMPROBACION ERRORES
    //Persona
    if (this.personaComponent) {
      const personaForm = this.personaComponent.personaForm;
      console.log('Comprobando errores persona... ');

      // Forzar validación del formulario
      personaForm.markAllAsTouched();
      personaForm.updateValueAndValidity();

      // Si personaForm inválido, mensaje error
      if (personaForm.invalid) {
        // Mostrar errores en la consola
        console.log('Errores Form:', personaForm.errors);
        console.log('Errores DNI:', personaForm.get('dni')?.errors);
        console.log('Errores Nombre:', personaForm.get('nombre')?.errors);

        Swal.fire({
          icon: 'error',
          title: 'Error en el formulario',
          text: 'Por favor, revisa los datos de la persona.',
        });
        return;
      }
    }

    //Vehiculo
    if (this.vehiculoComponent) {
      const vehiculoForm = this.vehiculoComponent.vehiculoForm;
      console.log('Comprobando errores vehiculo... ');

      // Forzar validación del formulario
      vehiculoForm.markAllAsTouched();
      vehiculoForm.updateValueAndValidity();

      // Si personaForm inválido, mensaje error
      if (vehiculoForm.invalid) {
        // Mostrar errores en la consola
        console.log('Errores Form:', vehiculoForm.errors);
        console.log('Errores Matricula:', vehiculoForm.get('dni')?.errors);
        console.log('Errores Chasis:', vehiculoForm.get('nombre')?.errors);
        console.log('Errores Tipo:', vehiculoForm.get('tipo')?.errors);
        console.log('Errores Km:', vehiculoForm.get('km')?.errors);

        Swal.fire({
          icon: 'error',
          title: 'Error en el formulario',
          text: 'Por favor, revisa los datos del vehiculo.',
        });
        return;
      }
    }

    //Combustible y Ticket
    console.log('Comprobando errores cantidad y numero de Ticket');
    if (
      this.fuelForm.get('cantidad')?.errors ||
      this.fuelForm.get('numTicket')?.errors
    ) {
      // Forzar validación del formulario
      this.fuelForm.markAllAsTouched();
      this.fuelForm.updateValueAndValidity();
      if (this.fuelForm.get('cantidad')?.errors) {
        console.log('Errores Cantidad:', this.fuelForm.get('cantidad')?.errors);
        Swal.fire({
          icon: 'error',
          title: 'Error en el formulario',
          text: 'Por favor, revisa el combustible',
        });
        return;
      } else if (this.fuelForm.get('numTicket')?.errors) {
        console.log(
          'Errores Numero de Ticket:',
          this.fuelForm.get('numTicket')?.errors,
        );
        Swal.fire({
          icon: 'error',
          title: 'Error en el formulario',
          text: 'Por favor, revisa el ticket',
        });
        return;
      }
      Swal.fire({
        icon: 'error',
        title: 'Error en el formulario',
        text: 'Por favor, revisa el combustible y ticket ',
      });
      return;
    }

    //Ticket existente?
    console.log('Comprobando si el ticket existe ya');
    this.fuelService
      .getByTicket(this.fuelForm.get('numTicket')?.value)
      .subscribe({
        next: (comb) => {
          if (comb) {
            console.log('Error: Número de Ticket existente');
            Swal.fire({
              icon: 'error',
              title: 'Error de ticket existente',
              text: 'Por favor, selecciona otro numero de ticket',
            });
            return;
          }
        },
        error(err) {
          console.log('Error al obtener los registros de repostaje: ', err);
        },
      });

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

    //Tanque
    console.log('Comprobando errores selector tanque... ');
    if (this.fuelForm.get('tanque')?.errors) {
      console.log('Errores Tanque:', this.fuelForm.get('tanque')?.errors);

      // Forzar validación del formulario
      this.fuelForm.markAllAsTouched();
      this.fuelForm.updateValueAndValidity();

      Swal.fire({
        icon: 'error',
        title: 'Error en el formulario',
        text: 'Por favor, selecciona un tanque.',
      });
      return;
    }

    //CARGAR PERSONAS VEHICULOS Y COMBUSTIBLE A LA DB (tambien recarga la tabla y el totalFuel)
    //Persona
    if (this.personaData) {
      this.personaService.addPersona(this.personaData).subscribe({
        next: (responseP) => {
          console.log('Persona cargada: ', responseP);

          //Vehiculo
          if (this.vehiculoData) {
            this.vehiculosService.addVehiculo(this.vehiculoData).subscribe({
              next: (responseV) => {
                console.log('Vehiculo cargado: ', responseV);

                //Carga de Combustible
                this.idTanque = this.fuelForm.get('tanque')!.value;
                const fuelData = {
                  id: this.fuelForm.get('id')!.value,
                  idP: responseP.id, //id ya cambiado en addPersona
                  idV: responseV.id, //id ya cambiado en addVehiculo
                  idContador: this.selectedContadorId, //por default se pone a 0 ya que hasta que no se guarde el contador no se actualiza al id de ese contador
                  cantidad: this.fuelForm.get('cantidad')!.value,
                  numTicket: this.fuelForm.get('numTicket')!.value,
                  fecha: this.fechaData || '',
                  coste: this.precio * this.fuelForm.get('cantidad')!.value,
                  kmV: responseV.km,
                  proveedor: 'FuelCorp',
                  tanque: this.fuelForm.get('tanque')!.value,
                };

                this.fuelService.addCombustible(fuelData).subscribe({
                  next: (response) => {
                    console.log('Carga de combustible registrada: ', response);
                    //Get TotalFuel
                    this.fuelService.getTotalFuel().subscribe({
                      next: (fuel) => {
                        const totalActual: number = fuel.totalFuel || 0;
                        console.log('totalActual', totalActual);
                        let totalNuevo: number =
                          Number(totalActual) + Number(fuelData.cantidad);
                        if (this.selectedContadorId !== 0) {
                          //Si elegimos un contador ya existente, el consumoTotal base que
                          // lleva el conteo para el nuevo contador debe quedarse igual que estaba sin aumentar
                          totalNuevo = Number(totalActual);
                        }
                        //Actualizar TotalFuel
                        this.fuelService.updateTotalFuel(totalNuevo).subscribe({
                          next: () => {
                            console.log(
                              'Total de combustible actualizado: ',
                              totalNuevo,
                            );
                            this.totalFuel = totalNuevo;

                            //Get TotalTanque
                            this.tankService
                              .getTotalTank(this.idTanque)
                              .subscribe({
                                next: (tanque) => {
                                  const totalActual: number =
                                    tanque.totalTanque || 0;
                                  console.log('totalActual', totalActual);
                                  const totalNuevo: number =
                                    Number(totalActual) -
                                    Number(fuelData.cantidad);

                                  //Actualizar TotalTanque
                                  this.tankService
                                    .updateTotalTank(this.idTanque, totalNuevo)
                                    .subscribe({
                                      next: () => {
                                        if (this.selectedContadorId !== 0) {
                                          //si selecciona un contador existente
                                          this.contService
                                            .getContadorById(
                                              this.selectedContadorId,
                                            )
                                            .subscribe({
                                              next: (contador) => {
                                                const nuevoConsTotal =
                                                  Number(
                                                    contador.consumoTotal,
                                                  ) + Number(fuelData.cantidad);
                                                const nuevaDif =
                                                  Number(nuevoConsTotal) -
                                                  Number(contador.consumoReal);
                                                this.contService
                                                  .updateContadorId(
                                                    this.selectedContadorId,
                                                    nuevoConsTotal,
                                                    nuevaDif,
                                                  )
                                                  .subscribe({
                                                    next: () => {
                                                      console.log(
                                                        'Contador actualizado',
                                                      );

                                                      this.ngOnInit();
                                                      Swal.fire({
                                                        icon: 'success',
                                                        title: 'Registrado',
                                                      });
                                                      this.personaComponent.resetForm();
                                                      this.vehiculoComponent.resetForm();
                                                      this.fechaComponent.ngOnInit();
                                                      this.fuelForm.reset();
                                                    },
                                                    error(err) {
                                                      console.log(
                                                        'Error al actualizar el contador',
                                                        err,
                                                      );
                                                    },
                                                  });
                                              },
                                              error(err) {
                                                console.log(
                                                  'Error al obtener el contador por Id: ',
                                                  err,
                                                );
                                              },
                                            });
                                        } else {
                                          this.ngOnInit();
                                          Swal.fire({
                                            icon: 'success',
                                            title: 'Registrado',
                                          });
                                          this.personaComponent.resetForm();
                                          this.vehiculoComponent.resetForm();
                                          this.fechaComponent.ngOnInit();
                                          this.fuelForm.reset();
                                        }
                                      },
                                      error(err) {
                                        console.log(
                                          'Error al actualizar el tanque total: ',
                                        );
                                      },
                                    }); //Fin Actualizar TotalTanque
                                },
                                error(err) {
                                  console.log(
                                    'Error al obtener el tanque total: ',
                                  );
                                },
                              }); //Fin Get TotalTanque
                          },
                          error: (err) => {
                            console.error(
                              'Error al actualizar el fuel total: ',
                              err,
                            );
                          },
                        }); //Fin Actualizar TotalFuel
                      },
                      error: (err) => {
                        console.error('Error al obtener el fuel total: ', err);
                      },
                    }); //Fin TotalFuel
                  },
                  error: (err) => {
                    console.error(
                      'Error al cargar el combustible a añadir: ',
                      err,
                    );
                  },
                }); //Fin Comb
              },
              error: (err) => {
                console.error('Error al cargar el vehiculo: ', err);
              },
            });
          } //Fin Veh
        },
        error: (err) => {
          console.error('Error al cargar la persona: ', err);
        },
      });
    } //Fin Persona
  } //FIN ONSUBMIT()

  //CARGA LA TABLA, JUNTO CON LA COMPROBACION DE EL SELECTOR DEL IDContador Y TAMBIEN RECARGA EL CONSUMO TOTAL Y EL CONSUMO REAL
  public fuelData: any[] = [];
  //Variable que se importa a tabla (mediante el input en el comp tabla), pero donde realmente se ve es en el [data]=fuelData del fuel-page html
  loadTabla(): void {
    this.tableService.getCombustible().subscribe({
      next: (combustible) => {
        this.tableService.getPersona().subscribe({
          next: (personas) => {
            this.tableService.getVehiculo().subscribe({
              next: (vehiculos) => {
                this.fuelData = combustible
                  .filter((c) => c.idContador === this.selectedContadorId) //idContador seleccionado en el selector
                  .map((c) => {
                    const persona = personas.find((p) => p.id === c.idP);
                    const vehiculo = vehiculos.find((v) => v.id === c.idV);
                    return {
                      id: c.id,
                      numTicket: c.numTicket,
                      dni: persona?.dni,
                      nombre: persona?.nombre,
                      matricula: vehiculo?.matricula,
                      chasis: vehiculo?.chasis,
                      km: c.kmV,
                      tipo: vehiculo?.tipo,
                      cantidad: c.cantidad,
                      tanque: c.tanque,
                      proveedor: c.proveedor,
                      coste: c.coste,
                      fecha: c.fecha,
                      idContador: c.idContador,
                    };
                  });
                this.loadTotalFuel(this.selectedContadorId); //Recalcula el Consumo Total
                this.loadTotalReal(this.selectedContadorId); //Recalcula y muestra (si no es id=0) el Consumo Real
              },
              error: (err) => {
                console.error(
                  'Error al cargar el vehiculo para la tabla: ',
                  err,
                );
              },
            });
          },
          error: (err) => {
            console.error('Error al cargar la persona para la tabla: ', err);
          },
        });
      },
      error: (err) => {
        console.error(
          'Error al cargar la cantidad de combustible para la tabla: ',
          err,
        );
      },
    });
  }
}
