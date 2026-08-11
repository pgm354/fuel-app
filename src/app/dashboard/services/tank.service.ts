import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environments } from '../../../environments/environments';
import { catchError, map, Observable, of } from 'rxjs';
import { Tanque } from '../interfaces/tanque';
import { TankComb } from '../interfaces/tank-comb';
@Injectable({
  providedIn: 'root'
})
export class TankService {

  private baseUrl: string = environments.baseUrl;
  constructor(private http: HttpClient) { }

  getAvisoTanque(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/avisoTanque/1`);
  }

  updateAvisoTanque(avisoTanqueNuevo: number): Observable<any> {
    return this.http.put<any>(`${this.baseUrl}/avisoTanque/1`, { avisoTanque:  avisoTanqueNuevo });
  }


  addTanque(tanque : Tanque): Observable<Tanque> {
      return this.http.post<Tanque>(`${ this.baseUrl }/tanque`, tanque );
    }

  getTotalTank(id:number):Observable<any>{
      return this.http.get<TankComb[]>(`${ this.baseUrl }/totalTanque?id=${id}`)
      .pipe(
            map(tanques => {
              if (tanques.length > 0) {
                return tanques[0];
              }
              return null;
            }),
            catchError(error => {
                  console.log('Error al obtener el tanque por id', error)
                  return of();
            })
          );
    }

  updateTotalTank(id:number, totalTanqueNuevo : number):Observable<any>{
    const tankNuevo : TankComb = {id : id, totalTanque : totalTanqueNuevo};
    return this.http.patch<TankComb>(`${ this.baseUrl }/totalTanque/${id}`, tankNuevo)
  }

  getPrecio():Observable<any>{
    return this.http.get(`${ this.baseUrl }/precioTank/1`);
  }

  updatePrecio(precioNuevo : number): Observable<any>{
    return this.http.patch(`${ this.baseUrl }/precioTank/1`, { precio: precioNuevo });
  }

}
