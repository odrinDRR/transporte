import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Vehiculo } from '../core/models/fleet.models';

@Injectable({
  providedIn: 'root'
})
export class VehiculoService {
  
  // Apunta al endpoint de Spring Boot configurado en tus environments
  private apiUrl = `${environment.apiUrl}/vehiculos`;

  constructor(private http: HttpClient) { }

  // GET: Obtener todos los vehículos con filtros
  obtenerVehiculos(page: number = 0, size: number = 10, placa: string = '', conductorNombre: string = '', vin: string = ''): Observable<any> {
    let url = `${this.apiUrl}?page=${page}&size=${size}`;
    if (placa) url += `&placa=${encodeURIComponent(placa)}`;
    if (conductorNombre) url += `&conductorNombre=${encodeURIComponent(conductorNombre)}`;
    if (vin) url += `&vin=${encodeURIComponent(vin)}`;
    return this.http.get<any>(url);
  }

  // GET: Obtener todos los vehículos operativos y sin asignar (sin paginación)
  obtenerVehiculosDisponibles(): Observable<Vehiculo[]> {
    return this.http.get<Vehiculo[]>(`${this.apiUrl}/disponibles`);
  }

  // GET: Obtener un vehículo por su ID (Opcional, pero muy útil para editar)
  obtenerVehiculoPorId(id: number): Observable<Vehiculo> {
    return this.http.get<Vehiculo>(`${this.apiUrl}/${id}`);
  }

  // POST: Crear un nuevo vehículo
  crearVehiculo(vehiculo: Vehiculo): Observable<Vehiculo> {
    return this.http.post<Vehiculo>(this.apiUrl, vehiculo);
  }

  // PUT: Actualizar un vehículo existente
  actualizarVehiculo(id: number, vehiculo: Vehiculo): Observable<Vehiculo> {
    return this.http.put<Vehiculo>(`${this.apiUrl}/${id}`, vehiculo);
  }

  // DELETE: Eliminar un vehículo
  eliminarVehiculo(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}