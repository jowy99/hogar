import type { ReactElement, ReactNode } from 'react'
import './Product.css'

/** Dibujo de un producto conocido. Sin dibujo propio devuelve `fallback`. */
const ART: [RegExp, ReactElement][] = [
  [/\b(pan|barra|hogaza|baguette)\b/i, <><path d="M6 26c0-9 7-14 18-14s18 5 18 14c0 5-3 7-6 7H12c-3 0-6-2-6-7z" fill="#E7A552" /><path d="m15 20 4 6m4-8 4 6m4-5 4 5" stroke="#A9651F" strokeWidth="2.6" /></>],
  [/\b(leche|yogur|kéfir|nata)/i, <><path d="M15 16 19 7h10l4 9v25H15z" fill="#EAF2FA" stroke="#B9CFE4" strokeWidth="1.5" /><path d="M15 23h18v10H15z" fill="#5AA7E8" /><path d="M19 7h10v4H19z" fill="#3E86C6" /></>],
  [/huevo/i, <><path d="M17 40c-7 0-11-5-11-12S11 12 17 12s11 9 11 16-4 12-11 12z" fill="#F7DDB9" stroke="#D9B98A" /><path d="M33 41c-6 0-10-4-10-10s4-14 10-14 10 8 10 14-4 10-10 10z" fill="#EBC493" /></>],
  [/patata|boniato/i, <><path d="M8 28c-1-9 8-16 18-15s17 8 15 16-11 12-19 11S9 35 8 28z" fill="#C99A55" /><g fill="#93682C"><circle cx="18" cy="24" r="1.8" /><circle cx="29" cy="20" r="1.6" /><circle cx="26" cy="32" r="1.8" /></g></>],
  [/tomate/i, <><circle cx="24" cy="28" r="15" fill="#E2452F" /><path d="m24 16-7-4 5 1 2-6 2 6 5-1z" fill="#4E9A45" /><circle cx="18" cy="23" r="3" fill="#fff" opacity=".35" /></>],
  [/cebolla|ajo/i, <><path d="M24 6c2 8 16 12 16 23a13 12 0 0 1-32 0C8 18 22 14 24 6z" fill="#E9C9A6" /><path d="M24 10c-2 10-8 18 0 31M24 10c2 10 8 18 0 31" stroke="#B98A58" fill="none" strokeWidth="1.8" /></>],
  [/manzana|pera|fruta/i, <><path d="M24 16c-6-5-16-1-16 10s8 16 16 13c8 3 16-2 16-13s-10-15-16-10z" fill="#D9433B" /><path d="M24 16c0-4 2-7 5-9" stroke="#6B4423" strokeWidth="2.4" fill="none" /><path d="M27 11c4-3 8-2 9 0-3 3-7 3-9 0z" fill="#4E9A45" /></>],
  [/plátano|banana/i, <path d="M10 12c2 18 14 26 30 22 1 4-4 7-12 7C15 41 5 29 7 13z" fill="#F4CE3D" stroke="#C99A1E" strokeWidth="1.5" />],
  [/queso/i, <><path d="M6 30 36 12c5 2 7 8 6 18z" fill="#F7D24E" /><path d="M6 30h36v8H6z" fill="#EDB92E" /><circle cx="28" cy="24" r="3" fill="#EDB92E" /><circle cx="19" cy="28" r="2" fill="#EDB92E" /></>],
  [/aceite/i, <><path d="M20 6h8v8l5 8v19H15V22l5-8z" fill="#B9C24A" /><path d="M20 6h8v5h-8z" fill="#4E5A1E" /><path d="M15 26h18v9H15z" fill="#FBF6DC" /></>],
  [/detergente|lavavajillas|jabón|suavizante|lejía/i, <><path d="M17 8h10v6l8 6v21H13V18z" fill="#3E9AD9" /><path d="M17 8h10v5H17z" fill="#1F6FA8" /><circle cx="24" cy="30" r="6" fill="#EAF6FF" /></>],
  [/arroz|harina|azúcar|pasta|macarr|espagueti/i, <><path d="M13 10h22l3 31H10z" fill="#F2E4C9" stroke="#CDB78B" strokeWidth="1.5" /><path d="M14 22h20l1 10H13z" fill="#D97B3A" /></>],
  [/pollo|carne|ternera|cerdo|jamón/i, <><path d="M30 9c8 2 11 12 5 18s-14 8-18 4 0-12 4-16 5-7 9-6z" fill="#D88A63" /><path d="m17 31-8 8" stroke="#F3E6D6" strokeWidth="5" /></>],
  [/pescado|atún|salmón|merluza/i, <><path d="M4 24c8-11 22-12 30 0-8 12-22 11-30 0z" fill="#7FA7C4" /><path d="m33 24 10-8v16z" fill="#5F89A8" /><circle cx="13" cy="22" r="2" fill="#16232C" /></>],
  [/lechuga|ensalada|espinaca|acelga|pimiento|calabacín|pepino|zanahoria|verdura/i, <><path d="M24 42C10 38 6 24 10 12c8 0 14 4 14 10 0-6 6-10 14-10 4 12 0 26-14 30z" fill="#5FAF55" /><path d="M24 40V24" stroke="#EAF6DF" strokeWidth="2" /></>],
]

export function Product({ name, fallback = null }: { name: string; fallback?: ReactNode }) {
  const art = ART.find(([re]) => re.test(name))?.[1]
  return art ? <svg className="product" viewBox="0 0 48 48" aria-hidden="true">{art}</svg> : fallback
}
