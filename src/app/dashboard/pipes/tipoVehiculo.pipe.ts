import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'tipoVehiculo'
})
export class TipoVehiculoPipe implements PipeTransform {

  transform(tipo : string): string {
    switch(tipo) {
      case 'CT':
        return 'Cabeza Tractora';
      case 'RE':
        return 'Remolque';
      case 'GO':
        return 'Gondola';
      case 'GR':
        return 'Grua';
      case 'OV':
        return 'Otro Vehiculo';
      case 'MO':
        return 'Motocicleta';
      case 'FU':
        return 'Furgoneta';
      case 'BU':
        return 'Autobus';
      case 'RI':
        return 'Rigido';
      case 'TU':
        return 'Turismo';
      default:
        return tipo;
    }
  }

}
