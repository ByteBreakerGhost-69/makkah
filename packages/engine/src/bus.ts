type Pendengar<T> = (event: T) => void

/** Saluran event satu arah dari engine ke UI. */
export class Bus<T> {
  readonly #pendengar = new Set<Pendengar<T>>()

  pada(pendengar: Pendengar<T>): () => void {
    this.#pendengar.add(pendengar)
    return () => {
      this.#pendengar.delete(pendengar)
    }
  }

  kirim(event: T): void {
    for (const pendengar of this.#pendengar) pendengar(event)
  }

  kosongkan(): void {
    this.#pendengar.clear()
  }
}
