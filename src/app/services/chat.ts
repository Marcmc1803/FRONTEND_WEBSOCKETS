import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';

export interface Mensaje {
  usuario: any;
  organizacion: string; 
  contenido: string;
  _id?: string;
  leido?: boolean;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root',
})
export class Chat {
  private socket: Socket;
  private readonly SERVER_URL = 'http://localhost:1337';

  constructor(private http: HttpClient) {
    this.socket = io(this.SERVER_URL);

    this.socket.on('connect', () => {
      console.log('✅ Socket conectado:', this.socket.id);
    });

    this.socket.on('disconnect', () => {
    });

    this.socket.on('user-typing', (data) => {
    });
  }

  getHistory(): Observable<Mensaje[]> {
    return this.http.get<Mensaje[]>(`${this.SERVER_URL}/mensajes`);
  }

  // Ens unim al xat tal com diu el backend
  joinChat(usuarioId: string, nombre: string): void {
    console.log(`[Socket] Entrant al xat com a: ${nombre}`);
    this.socket.emit('join-chat', { usuarioId, nombre });
  }

  // Per pillar qui hi ha online
  getActiveUsers(): Observable<any[]> {
    return new Observable((observer) => {
      this.socket.on('active-users', (users: any[]) => {
        console.log('[Socket] Gent connectada:', users);
        observer.next(users);
      });
    });
  }

  // Per enviar un missatge
  sendMessage(mensaje: Mensaje): void {
    console.log('[Socket] Enviant missatge:', mensaje);
    this.socket.emit('message', mensaje);
  }

  sendTyping(usuarioId: string, nombre: string): void {
    this.socket.emit('typing', { usuarioId, nombre });
  }

  stopTyping(usuarioId: string, nombre: string): void {
    this.socket.emit('stop-typing', { usuarioId, nombre });
  }
  onUserTyping(): Observable<any> {
    return new Observable((observer) => {
      this.socket.on('user-typing', (data) => {
        observer.next(data);
      });
    });
  }

  onUserStopTyping(): Observable<any> {
    return new Observable((observer) => {
      this.socket.on('user-stop-typing', (data) => {
        observer.next(data);
      });
    });
  }

  // Per rebre els missatges nous
  getMessages(): Observable<Mensaje> {
    return new Observable((observer) => {
      this.socket.on('message', (data: Mensaje) => {
        console.log('[Socket] Nou missatge rebut:', data);
        observer.next(data);
      });
    });
  }

  // Per tancar el xinguito
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}
