import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { MatDatepickerModule} from '@angular/material/datepicker';
import { MatNativeDateModule, MAT_DATE_LOCALE, DateAdapter } from '@angular/material/core';
import 'moment/locale/es'; // Importa la localización en español de Moment.js
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatInputModule } from '@angular/material/input';
import { NgxMaterialTimepickerModule } from 'ngx-material-timepicker';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'components-fecha',
  imports: [
      MatDatepickerModule,
      MatNativeDateModule,
      MatFormFieldModule,
      MatIconModule,
      ReactiveFormsModule,
      CommonModule,
      MatInputModule,
      NgxMaterialTimepickerModule
    ],
    providers: [
      {provide: MAT_DATE_LOCALE, useValue: 'es'}
    ],
  templateUrl: './fecha.component.html',
  styleUrl: './fecha.component.css'
})
export class FechaComponent implements OnInit{

  private readonly _adapter = inject<DateAdapter<unknown, unknown>>(DateAdapter);
  private readonly _locale = signal(inject<unknown>(MAT_DATE_LOCALE));

  private fb = inject(FormBuilder);

  public fechaForm : FormGroup = this.fb.group({
    fecha: ['', Validators.required],
    hora: ['', Validators.required]
  })

  @Output()
  fechaData = new EventEmitter<string>();

  constructor(

  ){}

  spanish() {
    this._locale.set('es');
    this._adapter.setLocale(this._locale());
  }

  ngOnInit(): void {
    this.spanish();

    const fechaActual = new Date();
    const horaActual = this.convertTo12HourFormat(fechaActual);

    this.fechaForm.patchValue({
      fecha: fechaActual,
      hora: horaActual
    })

    this.emitFechaData();

    this.fechaForm.get('fecha')?.valueChanges.subscribe(() => {
      this.emitFechaData();
    });
    this.fechaForm.get('hora')?.valueChanges.subscribe(() => {
      this.emitFechaData();
    });
  }

  emitFechaData() {
    this.fechaForm.updateValueAndValidity();

    if (this.fechaForm.valid) {
      let fechaSeleccionada = this.fechaForm.get('fecha')?.value;
      const horaSeleccionada = this.fechaForm.get('hora')?.value;
      // Convertir fecha a objeto Date si no lo es
      if (!(fechaSeleccionada instanceof Date)) {
        fechaSeleccionada = new Date(fechaSeleccionada);
      }

      // Verificar que la fecha es válida
      if (isNaN(fechaSeleccionada.getTime())) {
        console.error('Error: Fecha inválida después de conversión:', fechaSeleccionada);
        return;
      }

      // Verificar que la hora ha sido seleccionada
      if (!horaSeleccionada) {
        console.error('Error: Hora no seleccionada.');
        return;
      }

      // Manejar formato de hora en 12h con AM/PM
      let horas: number, minutos: number;
      const match = horaSeleccionada.match(/(\d+):(\d+) (\w{2})/);

      if (match) {
        horas = parseInt(match[1], 10);
        minutos = parseInt(match[2], 10);
        const ampm = match[3];

        // Convertir a formato 24 horas
        if (ampm === 'PM' && horas !== 12) {
          horas += 12;
        } else if (ampm === 'AM' && horas === 12) {
          horas = 0;
        }
      } else {
        console.error('Error al procesar la hora:', horaSeleccionada);
        return;
      }

      // Crear nueva fecha con la hora ajustada
      const nuevaFecha = new Date(fechaSeleccionada);
      nuevaFecha.setHours(horas, minutos, 0, 0);

      // Formatear fecha correctamente
      const fechaFormateada = this.formatFecha(nuevaFecha);
      this.fechaData.emit(fechaFormateada);

    }else{
      this.fechaData.emit( undefined );
      console.log('Fecha Invalido: ',this.fechaForm.get('fecha')?.value, '| Errores fecha: ', this.fechaForm.get('fecha')?.errors, this.fechaForm.get('hora')?.value, '| Errores hora: ', this.fechaForm.get('hora')?.errors);
    }
  }

  formatFecha(fecha : Date): string{
    return fecha.toLocaleString('es-ES',{
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false //para que use 24h format
    }).replace(',', '');
  }

  convertTo12HourFormat(fecha: Date): string { //Para cuando selecciona la fecha actual al iniciarse
    let horas = fecha.getHours();
    let minutos = fecha.getMinutes().toString().padStart(2, '0');
    // Determinar si es AM o PM
    let ampm = 'AM';
    if (horas >= 12) {
      ampm = 'PM';
      if (horas > 12) {
        horas -= 12;
      }
    } else if (horas === 0) {
      horas = 12; // Para las 12 AM
    }
    // Devolver la hora en formato de 12 horas
    return `${horas}:${minutos} ${ampm}`;
  }

  resetForm(){
    this.fechaForm.reset();
  }
}
