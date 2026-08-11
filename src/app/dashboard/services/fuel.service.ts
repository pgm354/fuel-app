import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environments } from '../../../environments/environments';
import { Combustible } from '../interfaces/combustible';
import { catchError, forkJoin, map, Observable, of, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FuelService {

  private baseUrl: string = environments.baseUrl;

  constructor(private http: HttpClient) { }

  addCombustible(combustible : Combustible): Observable<Combustible> {
    return this.http.post<Combustible>(`${ this.baseUrl }/combustible`, combustible );
  }

  getTotalFuel():Observable<any>{
    return this.http.get<Combustible>(`${ this.baseUrl }/fuel/1`);
  }

  updateTotalFuel(totalFuelNuevo : number):Observable<any>{
    return this.http.put<Combustible>(`${ this.baseUrl }/fuel/1`, { totalFuel: totalFuelNuevo });
  }

  resetTotalFuel(): Observable<any>{
    return this.http.patch<Combustible>(`${ this.baseUrl }/fuel/1`, { totalFuel: 0 })
  }

  getByTicket(numTicket : number):Observable<any>{
    return this.http.get<Combustible[]>(`${ this.baseUrl }/combustible?numTicket=${numTicket}`)
    .pipe(
      map(combs => {
        if (combs.length > 0) {
          return combs[0];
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
    return this.http.get<Combustible[]>(`${this.baseUrl}/combustible`)
    .pipe(
      map(combustibles => {
        if(combustibles.length === 0) return 0;
        return Math.max(...combustibles.map(c=>c.id))
      }),
      catchError(error => {
        console.log('Error al obtener el comb para tener el lastId', error)
        return of(0)
      })
  )}


  getLastComb():Observable<any>{
    return this.getLastId().pipe(
      switchMap(lastId => {
        return this.http.get<Combustible[]>(`${this.baseUrl}/combustible?id=${lastId}`).pipe(
          map(combs => {
            if (combs.length > 0) {
              return combs[0];
            }
            return null;
          }),
          catchError(error => {
            console.log('Error al obtener el último combustible:', error);
            return of(null);
          })
        );
      })
    );
  }

  updateCombsConContadorCero(nuevoIdCont : number): Observable<any>{
    return this.http.get<Combustible[]>(`${this.baseUrl}/combustible`).pipe(
      switchMap(combustibles => {
        const combustiblesParaActualizar = combustibles.filter(combustible => combustible.idContador === 0);
        if (combustiblesParaActualizar.length === 0) {
          return of([]); // No hay combustibles para actualizar
        }
        const observablesActualizacion = combustiblesParaActualizar.map(combustible => {
          const combustibleActualizado = { ...combustible, idContador: nuevoIdCont };
          return this.http.put(`${this.baseUrl}/combustible/${combustible.id}`, combustibleActualizado);
        });
        return forkJoin(observablesActualizacion);
      }),
      catchError(error => {
        console.error('Error al actualizar combustibles:', error);
        return of(null);
      })
    );
  }

}


