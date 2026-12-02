// Objetos reutilizables (spec 16): se crean `size` al montar y se muestran u
// ocultan; nada se crea por cuadro.
import type { Object3D } from "three";

export interface Pool<T extends Object3D> {
  readonly items: readonly T[];
  /** Empieza un cuadro: todos pasan a "libres". */
  begin(): void;
  /** Siguiente objeto libre (visible), o null si se acabaron. */
  next(): T | null;
  /** Termina el cuadro: oculta los que no se usaron. */
  end(): void;
}

export function createPool<T extends Object3D>(
  size: number,
  make: (index: number) => T,
): Pool<T> {
  const items: T[] = [];
  for (let i = 0; i < size; i++) {
    const item = make(i);
    item.visible = false;
    items.push(item);
  }
  let used = 0;
  return {
    items,
    begin() {
      used = 0;
    },
    next() {
      if (used >= items.length) return null;
      const item = items[used++];
      item.visible = true;
      return item;
    },
    end() {
      for (let i = used; i < items.length; i++) items[i].visible = false;
    },
  };
}
