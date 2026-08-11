import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'columnaNombre'
})
export class ColumnaNombrePipe implements PipeTransform {

  transform(columna : string): string {
    switch(columna) {
      case 'id':
        return 'ID';
      case 'numTicket':
        return 'Ticket';
      case 'dni':
        return 'DNI';
      case 'nombre':
        return 'Nombre';
      case 'matricula':
        return 'Matricula';
      case 'chasis':
        return 'Chasis';
      case 'km':
        return 'Km.';
      case 'tipo':
        return 'Tipo';
      case 'cantidad':
        return 'Cantidad';
      case 'proveedor':
        return 'Proveedor';
      case 'coste':
        return 'Coste';
      case 'fecha':
        return 'Fecha';
      case 'tanque':
        return 'Tanque';
      case 'contador':
        return 'Contador';
      case 'consumoTotal':
        return 'ConsumoTotal';
      case 'consumoReal':
        return 'ConsumoReal';
      case 'diferencia':
        return 'Diferencia';
      case 'idContador':
        return 'IDContador';
      default:
        return columna;
    }
  }

}
