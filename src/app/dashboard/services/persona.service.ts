import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environments } from '../../../environments/environments';
import { catchError, map, Observable, of } from 'rxjs';
import { Persona } from '../interfaces/persona';
import { PersonaComponent } from '../components/persona/persona.component';

@Injectable({
  providedIn: 'root'
})
export class PersonaService {

  private baseUrl: string = environments.baseUrl;
  private nuevoId : number = 0;
  private idInicio : number = 999; //valor por que sí

  constructor(private http: HttpClient) { }

  getPersonas(): Observable<Persona[]>{
    return this.http.get<Persona[]>(`${this.baseUrl}/persona`)
    .pipe(
      map( (persona) => persona),
      catchError(error => {
            console.log('Error al obtener las personas', error)
            return of();
      })
    );
  }

  getPersonaByDni(dni: string): Observable<Persona | null> {
    return this.http.get<Persona[]>(`${this.baseUrl}/persona?dni=${dni}`)
    .pipe(
      map(personas => {
        // Si la respuesta es un array y con al menos una persona, devolvemos la primera persona (solo deberia existir una aun asi)
        if (personas.length > 0) {
          return personas[0];
        }
        return null;
      }),
      catchError(error => {
            console.log('Error al obtener la persona por dni', error)
            return of();
      })
    );
  }

  getPersonaByNombre(nombre: string): Observable<Persona | null> {
    return this.http.get<Persona[]>(`${this.baseUrl}/persona?nombre=${nombre}`)
    .pipe(
      map(personas => {
        // Si la respuesta es un array y con al menos una persona, devolvemos la primera persona (solo deberia existir una aun asi)
        if (personas.length > 0) {
          return personas[0];
        }
        return null;
      }),
      catchError(error => {
            console.log('Error al obtener la persona por nombre', error)
            return of();
      })
    );
  }

  getLastId(): Observable<number> {
    return this.http.get<Persona[]>(`${this.baseUrl}/persona`)
    .pipe(
      map(personas => {
        if(personas.length === 0) return 0;
        return Math.max(...personas.map(p=>p.id))
      }),
      catchError(error => {
        console.log('Error al obtener la persona para tener el lastId', error)
        return of()
      })
  )}


  addPersona(persona : Persona): Observable<Persona> {
    this.idInicio = persona.id
    this.getLastId().subscribe({
      next: (lastId) => {
      console.log('lastId', lastId)
      this.nuevoId = lastId + 1;
      console.log('nuevoId', this.nuevoId)
    },
    error(err) {
    console.log('Error al obtener lastId en addPersona', err)
    }
    })
    if(this.idInicio === 0 ){ //NO HAY CONDICION DE QUE SI EL DNI NO ES VALIDO NO LO AÑADA
      console.log('Entra')
      persona.id = this.nuevoId;
      console.log('personaId', persona.id)
      return this.http.post<Persona>(`${this.baseUrl}/persona`, persona);
    };


   return of(persona);
  }


}
