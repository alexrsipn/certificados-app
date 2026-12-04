import { Injectable, signal } from '@angular/core';
import { Params } from '@angular/router';

/**
 * Recuerda en memoria los `queryParams` de las listas para volver a ellas sin perder la búsqueda
 * (miga de pan y enlaces "Volver"). Se borra al cerrar sesión y no sobrevive a una recarga.
 */
@Injectable({ providedIn: 'root' })
export class QueryMemory {
  private readonly entries = signal<ReadonlyMap<string, Params>>(new Map());

  remember(path: string, params: Params): void {
    this.entries.update((entries) => new Map(entries).set(path, params));
  }

  get(path: string): Params | undefined {
    return this.entries().get(path);
  }

  clear(): void {
    this.entries.set(new Map());
  }
}
