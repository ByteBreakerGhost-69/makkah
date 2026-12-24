# PRD-01: Fondasi monorepo, tooling, dan CI

| | |
|---|---|
| Fase | 0, Fondasi |
| Jalur MVP | Ya |
| Bergantung pada | [PRD-00](../../prd/0-fondasi/PRD-00-piagam-produk.md) |
| Dibutuhkan oleh | [PRD-02](../../prd/0-fondasi/PRD-02-spike-teknologi.md), [PRD-03](../../prd/0-fondasi/PRD-03-sistem-koordinat.md), [PRD-04](../../prd/0-fondasi/PRD-04-registri-data-lisensi.md), [PRD-06](../../prd/0-fondasi/PRD-06-pedoman-adab.md), [PRD-38](../../prd/5-pengalaman/PRD-38-desain-ui.md), [PRD-46](../../prd/6-bisnis-travel/PRD-46-api-tenant.md), [PRD-52](../../prd/7-rilis/PRD-52-cdn-deploy.md) |
| Mode Claude Code | effort high |

## Tujuan

Menyiapkan repo yang bisa dibangun, diuji, dan diperiksa dengan satu perintah, supaya setiap sesi Claude Code berikutnya punya umpan balik cepat.

## Spesifikasi

- Monorepo pnpm: `apps/web` (Vite, React 19), `apps/api` (Hono), `packages/engine` (three.js murni, tanpa React), `packages/geo`, `packages/content`, `packages/shared`, dan `pipeline/` (Python, dikelola `uv`).
- **Engine tidak boleh mengimpor React.** UI berbicara dengan engine lewat `EngineBridge`: perintah masuk, event keluar. Tegakkan dengan aturan lint `no-restricted-imports`.
- TypeScript `strict`, `noUncheckedIndexedAccess` aktif. Hindari `any`; jika terpaksa, beri alasan satu baris.
- Kunci versi persis (`save-exact=true`). Versi yang tersedia saat PRD ditulis (24 Desember 2026): three 0.188.0, 3d-tiles-renderer 0.5.5, vite 8.4.5, typescript 7.1.2, vitest 5.1.2, @playwright/test 1.66.1, hono 5.0.5, zustand 5.1.1.
- Git LFS untuk `*.glb`, `*.ktx2`, dan `*.tif` di bawah 100 MB. Data mentah besar tidak masuk git sama sekali (lihat PRD-04).
- GitHub Actions: lint, typecheck, unit test, build, dan pemeriksaan ukuran bundle pada setiap PR.

## Keluaran

- `package.json` dengan skrip `dev`, `build`, `check`, `test`, `test:e2e`, `data`
- `.github/workflows/ci.yml`, `.nvmrc`, `pipeline/pyproject.toml`
- `apps/web` menampilkan satu kubus lewat engine sebagai bukti alur hidup

## Kriteria selesai

- [ ] **AC-01.1** `pnpm install && pnpm check` lulus dari clone bersih.
- [ ] **AC-01.2** `import React` di `packages/engine` membuat lint gagal.
- [ ] **AC-01.3** CI selesai di bawah 6 menit.
- [ ] **AC-01.4** `pnpm check` lokal selesai di bawah 60 detik setelah cache terisi.

## Verifikasi

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
```

## Di luar lingkup

- Deploy (PRD-52) dan autentikasi (PRD-46).
