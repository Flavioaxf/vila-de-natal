// CONFIGURAÇÃO — o único arquivo que você precisa editar para ligar o Supabase.
//
// Painel do Supabase > botão "Connect" (ou Settings > API Keys):
//   url:   https://xxxxxxxx.supabase.co
//   chave: a "publishable key" (sb_publishable_...)
// Essa chave foi feita para ficar pública. A "secret" (sb_secret_...) NUNCA
// pode vir para cá: ela ignora todas as proteções do banco.
//
// Vazio = MODO DEMONSTRAÇÃO: funciona sem internet, só entre abas do mesmo navegador.
export const SUPABASE = {
  url: 'https://tjfqtqkpjpcykehcverf.supabase.co',
  chave: 'sb_publishable_L6WGvuUVGEZ4BiXk1gF4pA_G6RRWzxj',
};

// Usados só na demonstração. O código de todos é 0000.
export const DEMO = ['Flávio', 'Ian', 'Visitante 1', 'Visitante 2', 'Visitante 3', 'Visitante 4', 'Visitante 5', 'Visitante 6'];
