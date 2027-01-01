// Supabase 프로젝트의 주소와 공개용(Publishable) 키. 비어 있으면 DB 없이 기기에만 저장합니다.
// sb_secret_ 로 시작하는 키는 절대로 여기에 넣지 마세요.
export const DB_URL = import.meta.env?.VITE_DB_URL || 'https://xpnthioyvdpykvkfikjt.supabase.co'
export const DB_KEY = import.meta.env?.VITE_DB_KEY || 'sb_publishable_YRJ7tcf-ZS_GeAfM4XlXKg_3xy80j0l'
