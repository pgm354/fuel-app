import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environments } from '../../../environments/environments';
import { catchError, map, Observable, of } from 'rxjs';
import { Vehiculo } from '../interfaces/vehiculo';

@Injectable({
  providedIn: 'root'
})
export class VehiculoService {

  private baseUrl: string = environments.baseUrl;
  private nuevoId : number = 0;
  private idInicio : number = 999;

  constructor(private http: HttpClient) { }

    getTipoByMat(matricula : string) : Observable<Vehiculo|null>{
      return this.http.get<Vehiculo[]>(`${this.baseUrl}/vehiculo?matricula=${matricula}`)
      .pipe(
            map(vehiculos => {
              if (vehiculos.length > 0) {
                return vehiculos[0];
              }
              return null;
      }),
            catchError(error => {
                  console.log('Error al obtener el vehiculo por matricula', error)
                  return of();
            })
    );

    }

    getTipoByChasis(chasis : string) : Observable<Vehiculo|null>{
      return this.http.get<Vehiculo[]>(`${this.baseUrl}/vehiculo?chasis=${chasis}`)
      .pipe(
        map(vehiculos => {
          if (vehiculos.length > 0) {
            return vehiculos[0];
          }
          return null;
  }),
  catchError(error => {
        console.log('Error al obtener el vehiculo por el chasis', error)
        return of();
  })
);
    }

    getLastId(): Observable<number> {
        return this.http.get<Vehiculo[]>(`${this.baseUrl}/vehiculo`)
        .pipe(
          map(vehiculos => {
            if(vehiculos.length === 0) return 0;
            return Math.max(...vehiculos.map(v=>v.id))
          }),
          catchError(error => {
                console.log('Error al obtener el lastId', error)
                return of();
          })
      )}

      addVehiculo(vehiculo : Vehiculo): Observable<Vehiculo> {
        this.idInicio = vehiculo.id
        this.getLastId().subscribe({
          next: (lastId) => {
          console.log('VlastId', lastId)
          this.nuevoId = lastId + 1;
          console.log('VnuevoId', this.nuevoId)
        },
        error(err) {
          console.log('Error al obtener el lastId en addVehiculo' , err)
        },
        })
        if(this.idInicio === 0){
          console.log('EntraV')
          vehiculo.id = this.nuevoId;
          console.log('vehiculoId', vehiculo.id)
          return this.http.post<Vehiculo>(`${ this.baseUrl }/vehiculo`, vehiculo );
        }else if (this.idInicio && this.idInicio !== 0 ){
          return this.http.patch<Vehiculo>(`${ this.baseUrl }/vehiculo/${this.idInicio}`, vehiculo );
        }
        return of(vehiculo);
      }

}
