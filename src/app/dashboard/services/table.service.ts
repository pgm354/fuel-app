import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs'
import { environments } from '../../../environments/environments';

@Injectable({
  providedIn: 'root'
})
export class TableService {

  private baseUrl: string = environments.baseUrl;

  constructor(private http: HttpClient) { }

  getCombustible(): Observable<any[]>{
    return this.http.get<any[]>(`${ this.baseUrl }/combustible`)
  }

  getPersona(): Observable<any[]>{
    return this.http.get<any[]>(`${ this.baseUrl }/persona`)
  }

  getVehiculo(): Observable<any[]>{
    return this.http.get<any[]>(`${ this.baseUrl }/vehiculo`)
  }

  getTanque(): Observable<any[]>{
    return this.http.get<any[]>(`${ this.baseUrl }/tanque`)
  }

  getCont(): Observable<any[]>{
    return this.http.get<any[]>(`${ this.baseUrl }/contador`)
  }

}
