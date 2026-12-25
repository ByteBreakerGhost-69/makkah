interface ImportMeta {
  readonly env: Record<string, string | undefined>
  glob<T>(pola: string, opsi: { eager: true; import: 'default' }): Record<string, T>
}
