import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environments } from '../../../environments/environments';
import { Contador } from '../interfaces/contador';
import { catchError, map, Observable, of, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ContService {

  private baseUrl: string = environments.baseUrl;

  constructor(private http: HttpClient) { }

  //OBTIENE LOS CONTADORES EXISTENTES
  getContadores(): Observable<Contador[]> {
    return this.http.get<Contador[]>(`${this.baseUrl}/contador`);
  }

  //ADD CONTADOR
  addContador(cont : Contador): Observable<Contador> {
      return this.http.post<Contador>(`${ this.baseUrl }/contador`, cont );
    }

  //OBTIENE EL ID DEL ULTIMO CONTADOR
  getLastContadorId(): Observable<number> {
    return this.http.get<Contador[]>(`${this.baseUrl}/contador`).pipe(
      map(contadores => {
        if (contadores.length === 0) {
        }
        return Math.max(...contadores.map(contador => contador.id));
      }),
      catchError(error => {
        console.error('Error al obtener los contadores:', error);
        return of(0);
      })
    );
  }

  //OBTIENE EL ULTIMO CONTADOR
  getLastContador():Observable<any>{
      return this.getLastContadorId().pipe(
        switchMap(lastId => {
          return this.http.get<Contador[]>(`${this.baseUrl}/contador?id=${lastId}`).pipe(
            map(conts => {
              if (conts.length > 0) {
                return conts[0];
              }
              return null;
            }),
            catchError(error => {
              console.log('Error al obtener el último contador:', error);
              return of(null);
            })
          );
        })
      );
    }

  getContadorById(id: number): Observable<any>{
    return this.http.get<Contador[]>(`${this.baseUrl}/contador?id=${id}`)
        .pipe(
          map(contadores => {

            if (contadores.length > 0) {
              return contadores[0];
            }
            return null;
          }),
          catchError(error => {
                console.log('Error al obtener el contador por id', error)
                return of();
          })
        );
  }


  updateContadorId(id: number, totalFuel : number, diferencia : number):Observable<any>{
    const nuevos = {
      consumoTotal: totalFuel,
      diferencia: diferencia
    };
    return this.http.patch(`${this.baseUrl}/contador/${id}`, nuevos);
  }

}





