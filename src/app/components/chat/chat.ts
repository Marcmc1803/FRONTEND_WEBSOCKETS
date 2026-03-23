import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chat, Mensaje } from '../../services/chat';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.html',
  styleUrl: './chat.css',
})
export class ChatComponent implements OnInit, OnDestroy {
  public usuarioActivo: string = '';
  public usuarioActivoName: string = '';
  public organizacionActiva: string = '';
  public organizacionActivaName: string = '';

  public nuevoMensaje: string = '';
  public mensajes: Mensaje[] = [];
  public usuariosConectados: any[] = [];

  public typingUser: string | null = null;

  private messageSub!: Subscription;
  private typingSub!: Subscription;
  private stopTypingSub!: Subscription;
  private activeUsersSub!: Subscription;
  private typingTimeout: any;

  constructor(
    private chatService: Chat,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      this.usuarioActivo = sessionStorage.getItem('chat_user_id') || '';
      this.usuarioActivoName = sessionStorage.getItem('chat_user_name') || '';
      this.organizacionActiva = sessionStorage.getItem('chat_org_id') || '';
      this.organizacionActivaName = sessionStorage.getItem('chat_org_name') || '';
    }

    if (!this.usuarioActivo || !this.organizacionActiva) {
      this.router.navigate(['/login']);
      return;
    }

    this.chatService.getHistory().subscribe((history: Mensaje[]) => {
      this.mensajes = history;
      this.scrollToBottom();
    });

    // Ens unim al xat global tal com vulgui el backend 
    this.chatService.joinChat(this.usuarioActivo, this.usuarioActivoName);

    this.messageSub = this.chatService.getMessages().subscribe((mensaje: Mensaje) => {
      this.mensajes.push(mensaje);
      this.scrollToBottom();
    });

    this.typingSub = this.chatService.onUserTyping().subscribe((data: any) => {
      this.typingUser = `${data.nombre} està escrivint...`;
      this.cdr.detectChanges();
    });

    this.stopTypingSub = this.chatService.onUserStopTyping().subscribe((data: any) => {
      // Quan ens diuen que paren, traiem el text
      this.typingUser = null;
      this.cdr.detectChanges();
    });

    // Escolitem qui està online
    this.activeUsersSub = this.chatService.getActiveUsers().subscribe((users: any[]) => {
      this.usuariosConectados = users;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    if (this.messageSub) this.messageSub.unsubscribe();
    if (this.typingSub) this.typingSub.unsubscribe();
    if (this.stopTypingSub) this.stopTypingSub.unsubscribe();
    if (this.activeUsersSub) this.activeUsersSub.unsubscribe();
    this.chatService.disconnect();
  }

  enviarMensaje(): void {
    if (!this.nuevoMensaje.trim()) return;

    const mensaje: Mensaje = {
      usuario: this.usuarioActivo,
      organizacion: this.organizacionActiva,
      contenido: this.nuevoMensaje
    };

    this.chatService.sendMessage(mensaje);
    this.chatService.stopTyping(this.usuarioActivo, this.usuarioActivoName);
    this.nuevoMensaje = '';
  }

  onTyping(): void {
    // Avisem que estem teclejant
    this.chatService.sendTyping(this.usuarioActivo, this.usuarioActivoName);
    clearTimeout(this.typingTimeout);
    this.typingTimeout = setTimeout(() => {
      this.chatService.stopTyping(this.usuarioActivo, this.usuarioActivoName);
    }, 1500);
  }

  getUsuarioName(usuario: any): string {
    if (typeof usuario === 'object' && usuario !== null) {
      return usuario.name || usuario._id;
    }
    return usuario;
  }

  esMensajeMio(mensaje: Mensaje): boolean {
    const id = typeof mensaje.usuario === 'object' ? mensaje.usuario._id : mensaje.usuario;
    return id === this.usuarioActivo;
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const chatContainer = document.getElementById('chat-messages');
      if (chatContainer) {
        chatContainer.scrollTop = chatContainer.scrollHeight;
      }
    }, 100);
  }
}