import { CommonModule, AsyncPipe } from '@angular/common';
import {
  Component,
  EventEmitter,
  inject,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { PersonaService } from '../../services/persona.service';
import { Persona } from '../../interfaces/persona';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  startWith,
} from 'rxjs';

@Component({
  selector: 'component-persona',
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatCardModule,
    MatAutocompleteModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatTooltipModule,
    AsyncPipe,
  ],
  templateUrl: './persona.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './persona.component.css',
})
export class PersonaComponent implements OnInit {
  private fb = inject(FormBuilder);

  dniExist: string = '';
  nombreExist: string = '';

  personaEmit: Persona = { id: 0, dni: '', nombre: '' };
  idNext!: number;

  //Variables para Autocomplete
  dniEscrito = false;
  filteredOptions: Observable<Persona[]> | undefined;
  options!: Persona[];

  public personaForm: FormGroup = this.fb.group({
    id: [''],
    dni: ['', [Validators.required, Validators.minLength(6)]],
    nombre: ['', Validators.required],
  });

  @Output()
  personaData = new EventEmitter<{ id: number; dni: string; nombre: string }>(); //Output

  constructor(private personaService: PersonaService) {}

  //Para Autocomplete:
  private _filter(name: string): Persona[] {
    const filterValue = name.toLowerCase();
    return this.options.filter((option) =>
      option.nombre.toLowerCase().includes(filterValue),
    );
  }

  getPersonas(): void {
    this.personaService.getPersonas().subscribe({
      next: (personas) => {
        this.options = personas;
        this.filteredOptions = this.personaForm
          .get('nombre')!
          .valueChanges.pipe(
            startWith(''),
            map((value) => {
              const name = typeof value === 'string' ? value : ''; //Lee lo que escribimos en el form nombre
              return name ? this._filter(name as string) : this.options.slice(); //Filtra y busca las opciones con el nombre
            }),
          );
      },
      error(err) {
        console.log('Error al obtener el array de todas las personas: ', err);
      },
    });
  }

  optionSelected(event: MatAutocompleteSelectedEvent) {
    const personaSeleccionada = event.option.value;
    if (personaSeleccionada) {
      this.personaEmit = { ...personaSeleccionada };

      this.personaForm.patchValue({
        id: personaSeleccionada.id,
        nombre: personaSeleccionada.nombre,
        dni: personaSeleccionada.dni,
      });

      this.options = this.options.filter(
        (pers) => pers.nombre !== personaSeleccionada.nombre,
      );
      this.emitPersonaData();
    }
  }

  buscarPersona(nombre?: string, dni?: string) {
    // Si no hay ni nombre ni dni, vaciamos el formulario
    if (!nombre && !dni) {
      this.personaForm.patchValue({
        id: '',
        nombre: '',
      });
      this.personaEmit.id = 0;
      this.personaEmit.nombre = '';
      this.personaEmit.dni = '';

      // Habilitamos los campos
      this.personaForm.get('nombre')?.enable();
      this.personaForm.get('dni')?.enable();
      this.emitPersonaData();
      return;
    }

    // Si tenemos nombre escrito
    if (nombre) {
      this.personaService.getPersonaByNombre(nombre).subscribe({
        next: (persona) => {
          if (persona) {
            // Si existe la persona, la actualizamos
            this.actualizarPersona(persona, nombre, dni);
          } else {
            // Si no existe, buscamos por DNI si está escrito
            if (dni) {
              this.personaService.getPersonaByDni(dni).subscribe({
                next: (personaPorDni) => {
                  if (personaPorDni) {
                    // Si existe por DNI, lo actualizamos sin borrar nombre ni ID
                    this.actualizarPersona(personaPorDni, nombre, dni);
                  } else {
                    // Si no existe, asignamos como nueva
                    this.actualizarPersona(null, nombre, dni);
                  }
                },
                error(err) {
                  console.log(
                    'Error al obtener la persona por DNI en buscarPersona',
                    err,
                  );
                },
              });
            } else {
              // Si no hay DNI, asignamos como nueva
              this.actualizarPersona(null, nombre, dni);
            }
          }
        },
        error(err) {
          console.log(
            'Error al obtener la persona por nombre en buscarPersona',
            err,
          );
        },
      });
    } else if (dni) {
      // Si no hay nombre, buscamos por DNI
      this.personaService.getPersonaByDni(dni).subscribe({
        next: (persona) => {
          if (persona) {
            // Si existe, lo actualizamos
            this.actualizarPersona(persona, nombre, dni);
          } else {
            // Si no existe, asignamos como nueva
            this.actualizarPersona(null, nombre, dni);
          }
        },
        error(err) {
          console.log(
            'Error al obtener la persona por DNI en buscarPersona',
            err,
          );
        },
      });
    }
  }

  actualizarPersona(persona: Persona | null, nombre?: string, dni?: string) {
    if (persona) {
      const id = persona.id || this.personaEmit.id;

      this.personaEmit = {
        id: id,
        nombre: nombre ?? persona.nombre,
        dni: dni ?? persona.dni,
      };

      this.personaForm.patchValue({
        id: id,
      });

      // Para deshabilitar el campo correspondiente (dni o nombre) si el otro ya tiene valor
      //No entra en ninguno si la persona no tiene dni o no tiene nombre (para poder escribir en el que este vacío)

      // Si la persona tiene DNI y nombre, pero lo escrito en el formulario no concuerda
      if (persona.dni && persona.nombre) {
        if (dni !== persona.dni) {
          // Si el DNI es diferente, habilitamos nombre y deshabilitamos DNI
          this.dniExist = persona.dni;
          this.personaEmit.dni = persona.dni;
          this.personaForm.get('nombre')?.enable();
          this.personaForm.get('dni')?.disable();
        } else if (nombre !== persona.nombre) {
          // Si el nombre es diferente, habilitamos DNI y deshabilitamos nombre
          this.nombreExist = persona.nombre;
          this.personaEmit.nombre = persona.nombre;
          this.personaForm.get('dni')?.enable();
          this.personaForm.get('nombre')?.disable();
        }
      }
    } else {
      // Si la persona no existe, asignamos un nuevo ID y dejamos los campos vacíos
      this.dniExist = '';
      this.nombreExist = '';

      this.personaEmit = {
        id: 0, // Nuevo registro
        nombre: nombre ?? '',
        dni: dni ?? '',
      };

      this.personaForm.patchValue({
        id: 0,
        nombre: nombre ?? '',
        dni: dni ?? '',
      });

      // Habilitamos los campos para nuevos registros
      this.personaForm.get('nombre')?.enable();
      this.personaForm.get('dni')?.enable();
    }

    this.emitPersonaData();
  }

  //Emitir al Padre (funcion)
  emitPersonaData() {
    this.personaForm.updateValueAndValidity(); //Recarga el formulario en personaForm
    if (this.personaForm.valid) {
      const { id, dni, nombre } = this.personaEmit;
      this.personaData.emit({ id, dni, nombre });
      console.log('Persona Válido');
    } else {
      this.personaData.emit(undefined);
      //console.log('Persona Invalido: ',this.personaEmit, '| Errores dni: ', this.personaForm.get('dni')?.errors, '| Errores nombre: ', this.personaForm.get('nombre')?.errors)
    }
  }

  ngOnInit(): void {
    this.getPersonas(); //Para Autocomplete

    this.personaForm
      .get('nombre')
      ?.valueChanges.pipe(
        debounceTime(500), // Espera 500ms después de dejar de escribir
        distinctUntilChanged(), // Solo ejecuta si el valor cambia
        catchError((error) => {
          console.log('Error al detectar cambios en el nombre', error);
          return of();
        }),
      )
      .subscribe({
        next: (nombre) => {
          this.buscarPersona(nombre, this.personaForm.get('dni')?.value);

          if (!nombre) {
            this.dniExist = '';
          }
        },
        error(err) {
          console.log('Error al obtener nombre en ngOnInit', err);
        },
      });

    this.personaForm
      .get('dni')
      ?.valueChanges.pipe(
        debounceTime(500),
        distinctUntilChanged(),
        catchError((error) => {
          console.log('Error al detectar cambios en el DNI', error);
          return of();
        }),
      )
      .subscribe({
        next: (dni) => {
          this.buscarPersona(this.personaForm.get('nombre')?.value, dni);

          this.dniEscrito = true;

          if (!dni) {
            this.nombreExist = '';
            this.dniEscrito = false;
          }
        },
        error(err) {
          console.log('Error al obtener DNI en ngOnInit', err);
        },
      });

    this.personaService.getLastId().subscribe({
      next: (lastId) => {
        this.idNext = lastId + 1; //Obtenemos el ultimo id (para asignarselo en caso de crear una Persona)
      },
      error(err) {
        console.log('Error al obtener el last Id en ngOnInit', err);
      },
    });
  }

  resetForm() {
    this.personaForm.reset();
  }
}
