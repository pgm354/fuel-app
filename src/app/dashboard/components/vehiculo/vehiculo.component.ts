import {
  Component,
  EventEmitter,
  inject,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { CommonModule } from '@angular/common';
import { VehiculoService } from '../../services/vehiculo.service';
import { Vehiculo } from '../../interfaces/vehiculo';
import { catchError, debounceTime, distinctUntilChanged, of } from 'rxjs';
import { TipoVehiculoPipe } from '../../pipes/tipoVehiculo.pipe';

@Component({
  selector: 'component-vehiculo',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatCardModule,
    MatSelectModule,
    MatChipsModule,
    ReactiveFormsModule,
    TipoVehiculoPipe,
  ],
  templateUrl: './vehiculo.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './vehiculo.component.css',
})
export class VehiculoComponent implements OnInit {
  private fb = inject(FormBuilder);
  idNext!: number;
  vehEmit: Vehiculo = { id: 0, matricula: '', chasis: '', tipo: '', km: 0 };
  @Output() vehiculoData = new EventEmitter<{
    id: number;
    matricula: string;
    chasis: string;
    tipo: string;
    km: number;
  }>();

  chasisExist: string = '';
  matExist: string = '';

  public vehiculoForm: FormGroup = this.fb.group(
    {
      id: [''],
      matricula: [''],
      chasis: [''],
      tipo: ['', Validators.required],
      km: ['', Validators.required],
    },
    {
      validators: matriculaOChasisRequired(), //required para matricula o chasis (uno de los dos debe estar relleno)
    },
  );

  typesList: string[] = [
    'CT',
    'RE',
    'GO',
    'GR',
    'MO',
    'FU',
    'BU',
    'RI',
    'TU',
    'OV',
  ];

  constructor(private vehiculoService: VehiculoService) {}

  ngOnInit(): void {
    //Si hay cambio en matricula o chasis, buscamos vehiculo
    this.vehiculoForm
      .get('matricula')
      ?.valueChanges.pipe(
        debounceTime(500), // Espera 500ms después de dejar de escribir
        distinctUntilChanged(), // Solo ejecuta si el valor cambia
        catchError((error) => {
          console.log('Error al detectar cambios en la matricula', error);
          return of();
        }),
      )
      .subscribe({
        next: (matricula) => {
          this.buscarVehiculo(
            matricula,
            this.vehiculoForm.get('chasis')?.value,
          );

          if (!matricula) {
            this.chasisExist = '';
          }
        },
        error(err) {
          console.log('Error al obtener matricula en ngOnInit', err);
        },
      });

    this.vehiculoForm
      .get('chasis')
      ?.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged(),
        catchError((error) => {
          console.log('Error al detectar cambios en el chasis', error);
          return of();
        }),
      )
      .subscribe({
        next: (chasis) => {
          this.buscarVehiculo(
            this.vehiculoForm.get('matricula')?.value,
            chasis,
          );

          if (!chasis) {
            this.matExist = '';
          }
        },
        error(err) {
          console.log('Error al obtener chasis en ngOnInit', err);
        },
      });

    this.vehiculoForm
      .get('tipo')
      ?.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged(),
        catchError((error) => {
          console.log('Error al detectar cambios en el tipo', error);
          return of();
        }),
      )
      .subscribe({
        next: (type) => {
          this.actualizarTipo();
        },
        error(err) {
          console.log('Error al actualizar tipo en ngOnInit', err);
        },
      });

    this.vehiculoForm
      .get('km')
      ?.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged(),
        catchError((error) => {
          console.log('Error al detectar cambios en los kms', error);
          return of();
        }),
      )
      .subscribe({
        next: (kms) => {
          this.actualizarKm();
        },
        error(err) {
          console.log('Error al actualizaar km en ngOnInit', err);
        },
      });

    //Último ID para añadir vehiculo nuevo
    this.vehiculoService.getLastId().subscribe((lastId) => {
      this.idNext = lastId + 1;
    });
  }

  buscarVehiculo(matricula?: string, chasis?: string) {
    //Cuando no hay ni matricula ni chasis, form vacío
    if (!matricula && !chasis) {
      this.vehiculoForm.patchValue({
        tipo: '',
        id: '',
        km: '',
      });
      this.vehEmit.matricula = '';
      this.vehEmit.chasis = '';
      this.vehEmit.id = 0;
      this.vehEmit.km = 0;
      // Habilitamos ambos campos si están vacíos
      this.vehiculoForm.get('matricula')?.enable();
      this.vehiculoForm.get('chasis')?.enable();
      this.vehiculoForm.get('tipo')?.enable();
      this.emitVehiculoData();
      return;
    }

    //Si tenemos matricula con algo escrito
    if (matricula) {
      this.vehiculoService.getTipoByMat(matricula).subscribe({
        next: (vehiculo) => {
          //Busqueda por matricula
          if (vehiculo) {
            //Si existe vehiculo, lo actualizamos
            this.actualizarVehiculo(vehiculo, matricula, chasis);
          } else {
            //Si no existe, buscamos por chasis si lo tiene
            if (chasis) {
              this.vehiculoService.getTipoByChasis(chasis).subscribe({
                next: (vehiculoPorChasis) => {
                  //Busqueda por chasis
                  if (vehiculoPorChasis) {
                    //Si por chasis hay vehiculo, lo actualizamos sin borrar tipo ni ID
                    this.actualizarVehiculo(
                      vehiculoPorChasis,
                      matricula,
                      chasis,
                    );
                  } else {
                    //Si no existe, asignamos como nuevo
                    this.actualizarVehiculo(null, matricula, chasis);
                  }
                },
                error(err) {
                  console.log(
                    'Error al obtener el vehiculo por chasis en buscarVehiculo',
                    err,
                  );
                },
              });
            } else {
              //Si no hay chasis, asignamos como nuevo
              this.actualizarVehiculo(null, matricula, chasis);
            }
          }
        },
        error(err) {
          console.log(
            'Error al obtener el vehiculo por matricula en buscarVehiculo',
            err,
          );
        },
      });
    } else if (chasis) {
      //Si no hay matrícula, buscamos por chasis
      this.vehiculoService.getTipoByChasis(chasis).subscribe({
        next: (vehiculo) => {
          //Busqueda por chasis
          if (vehiculo) {
            //Si existe vehículo, lo actualizamos
            this.actualizarVehiculo(vehiculo, matricula, chasis);
          } else {
            //Si no existe, asignamos como nuevo
            this.actualizarVehiculo(null, matricula, chasis);
          }
        },
        error(err) {
          console.log(
            'Error al obtener el vehiculo por chasis en buscarVehiculo',
            err,
          );
        },
      });
    }
  }

  actualizarVehiculo(
    vehiculo: Vehiculo | null,
    matricula?: string,
    chasis?: string,
  ) {
    if (vehiculo) {
      const tipo = vehiculo.tipo || this.vehEmit.tipo;

      this.vehEmit = {
        id: vehiculo.id,
        matricula: matricula || vehiculo.matricula,
        chasis: chasis || vehiculo.chasis,
        tipo: tipo || '',
        km: this.vehiculoForm.get('km')?.value,
      };

      this.vehiculoForm.patchValue({
        id: vehiculo.id,
        tipo: tipo || vehiculo.tipo,
      });

      // Para deshabilitar el campo correspondiente (matricula o chasis) si el otro ya tiene valor
      //No entra en ninguno si el vehiculo no tiene chasis o no tiene matricula (para poder escribir en el que este vacío)
      //Si existe un vehiculo con matricula y chasis, y lo escrito en el chasis es vacío o no concuerda con el chasis del vehículo
      if (vehiculo.matricula && vehiculo.chasis && chasis !== vehiculo.chasis) {
        this.chasisExist = vehiculo.chasis; //Mensaje de Chasis existente
        this.vehEmit.chasis = vehiculo.chasis;
        this.vehiculoForm.get('matricula')?.enable();
        this.vehiculoForm.get('chasis')?.disable();
        this.vehiculoForm.get('tipo')?.disable();
      } else if (
        vehiculo.chasis &&
        vehiculo.matricula &&
        matricula !== vehiculo.matricula
      ) {
        this.matExist = vehiculo.matricula; //Mensaje de Matricula existente
        this.vehEmit.matricula = vehiculo.matricula;
        this.vehiculoForm.get('chasis')?.enable();
        this.vehiculoForm.get('matricula')?.disable();
        this.vehiculoForm.get('tipo')?.disable();
      }
    } else {
      //Si el vehículo no existe, asignamos un nuevo id y dejamos los campos vacíos
      this.chasisExist = '';
      this.matExist = '';

      this.vehEmit = {
        id: 0, //o idNext
        matricula: matricula || '',
        chasis: chasis || '',
        tipo: '',
        km: this.vehiculoForm.get('km')?.value,
      };
      this.vehiculoForm.patchValue({
        id: 0, //o idNext
        tipo: '',
      });

      // Habilitamos los campos para nuevos vehículos
      this.vehiculoForm.get('matricula')?.enable();
      this.vehiculoForm.get('chasis')?.enable();
      this.vehiculoForm.get('tipo')?.enable();
    }
    this.emitVehiculoData();
  }

  actualizarTipo() {
    this.vehEmit.tipo = this.vehiculoForm.get('tipo')?.value;
    this.emitVehiculoData();
  }

  actualizarKm() {
    this.vehEmit.km = this.vehiculoForm.get('km')?.value;
    this.emitVehiculoData();
  }

  //Emitir al Padre (funcion)
  emitVehiculoData() {
    this.vehiculoForm.updateValueAndValidity(); //Recarga el formulario en vehiculoForm
    if (this.vehiculoForm.valid) {
      const { id, matricula, chasis, tipo, km } = this.vehEmit;
      this.vehiculoData.emit({ id, matricula, chasis, tipo, km });
      console.log('Vehiculo Válido');
    } else {
      this.vehiculoData.emit(undefined);
      //this.vehiculoForm.errors porque la condicion de que Mat o Chasis required esta en el form no en los campos
      //console.log('Vehiculo Invalido: ',this.vehEmit, '| Errores vehiculoForm: ', this.vehiculoForm.errors,'| Errores matricula: ', this.vehiculoForm.get('matricula')?.errors, '| Errores chasis: ', this.vehiculoForm.get('chasis')?.errors, '| Errores tipo: ', this.vehiculoForm.get('tipo')?.errors)
    }
  }

  resetForm() {
    this.vehiculoForm.reset();
  }
}

export function matriculaOChasisRequired(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const matricula = control.get('matricula')?.value;
    const chasis = control.get('chasis')?.value;

    // Si matricula y chasis están vacíos, retornamos un error
    return matricula || chasis ? null : { matriculaOChasisRequired: true };
  };
}
