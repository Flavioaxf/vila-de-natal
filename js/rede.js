// REDE — tempo real entre os navegadores.
//
// Dois recursos do Supabase Realtime:
//   PRESENCE  = a lista de quem está na sala (avisa sozinha quando alguém cai)
//   BROADCAST = recados rápidos para todos, que não passam pelo banco
//
// As duas classes abaixo oferecem o mesmo:
//   entrar(eu)            conecta e anuncia { id, nome, avatar, s }
//   enviar(tipo, dados)   manda para todos os OUTROS
//   presentes()           Map de id -> { nome, avatar }
//   sair()
// e avisam por: aoReceber(tipo, dados), aoMudarPresenca(), aoConectar(), aoCair()

import { supabase } from './api.js';

class RedeBase {
  aoReceber() {} aoMudarPresenca() {} aoConectar() {} aoCair() {}
}

export class RedeSupabase extends RedeBase {
  constructor(canal) { super(); this.nome = canal; this.encerrada = false; }

  entrar(eu) {
    this.eu = eu;
    this.canal = supabase.channel(this.nome, {
      config: { broadcast: { self: false }, presence: { key: String(eu.id) } },
    });
    this.canal
      .on('broadcast', { event: '*' }, ({ event, payload }) => this.aoReceber(event, payload))
      .on('presence', { event: 'sync' }, () => this.aoMudarPresenca())
      .subscribe(async (estado) => {
        if (this.encerrada) return;
        // Também passa por aqui a cada reconexão automática, por isso nos
        // anunciamos de novo sempre que o canal volta.
        if (estado === 'SUBSCRIBED') { await this.canal.track(this.eu); this.aoConectar(); }
        else this.aoCair(); // CHANNEL_ERROR, TIMED_OUT ou CLOSED
      });
  }
  atualizar(eu) { this.eu = eu; return this.canal.track(eu); }
  enviar(tipo, dados) { this.canal.send({ type: 'broadcast', event: tipo, payload: dados }); }
  presentes() {
    const lista = new Map();
    for (const [id, conexoes] of Object.entries(this.canal.presenceState())) lista.set(Number(id), conexoes.at(-1));
    return lista;
  }
  async sair() { this.encerrada = true; await supabase.removeChannel(this.canal); }
}

// Demonstração: BroadcastChannel liga abas do mesmo navegador. Como ele não
// tem presence, cada aba avisa "estou aqui" de tempos em tempos.
export class RedeDemo extends RedeBase {
  #vistos = new Map();
  constructor(canal) { super(); this.nome = canal; }

  entrar(eu) {
    this.eu = eu;
    this.canal = new BroadcastChannel(this.nome);
    this.canal.onmessage = ({ data: { tipo, dados } }) => {
      if (tipo === '_tchau') { this.#vistos.delete(dados.id); this.aoMudarPresenca(); return; }
      if (tipo === '_aqui') { this.#vistos.set(dados.id, { ...dados, quando: Date.now() }); this.aoMudarPresenca(); return; }
      this.aoReceber(tipo, dados);
    };
    this.pulso = setInterval(() => {
      this.enviar('_aqui', this.eu);
      // navegadores freiam abas escondidas para 1 aviso por minuto: folga de 75 s
      for (const [id, v] of this.#vistos) if (Date.now() - v.quando > 75000) { this.#vistos.delete(id); this.aoMudarPresenca(); }
    }, 3000);
    addEventListener('pagehide', this.adeus = () => this.enviar('_tchau', { id: eu.id }));
    this.enviar('_aqui', eu);
    setTimeout(() => this.aoConectar());
  }
  atualizar(eu) { this.eu = eu; this.enviar('_aqui', eu); }
  enviar(tipo, dados) { this.canal?.postMessage({ tipo, dados }); }
  presentes() { return new Map([[this.eu.id, this.eu], ...this.#vistos]); }
  async sair() {
    clearInterval(this.pulso); removeEventListener('pagehide', this.adeus);
    this.adeus(); this.canal.close(); this.canal = null;
  }
}

// ---------- orçamento de mensagens ----------
// O plano grátis aceita em média 100 eventos por segundo (medidos ao longo de
// um minuto) e fecha os canais de quem passa disso. Uma mensagem para N pessoas
// gasta N eventos: 1 envio + N-1 entregas. Se todos os N mandam v mensagens por
// segundo, o gasto é v * N * N. Com v = 80 / N² o grupo inteiro clicando sem
// parar gasta 80, e sobra folga para quem está chegando. Na prática, com 20
// pessoas: rajadas de 4 cliques na hora e depois um envio a cada 5 segundos.
//
// Funciona como um pote de fichas: enche devagar, cada envio gasta uma. Com
// ficha, envia na hora; sem ficha, espera e manda só o destino MAIS RECENTE.
export class Orcamento {
  #fichas = 4; #quando = performance.now();
  constructor(quantos) { this.quantos = quantos; }
  static porSegundo(n) { return Math.min(5, 80 / (n * n)); }
  #encher() {
    const agora = performance.now();
    this.#fichas = Math.min(4, this.#fichas + ((agora - this.#quando) / 1000) * Orcamento.porSegundo(Math.max(1, this.quantos())));
    this.#quando = agora;
  }
  gastar(minimo = 1) { // o chat pode "ficar devendo" um pouco: conversa tem prioridade
    this.#encher();
    if (this.#fichas < minimo) return false;
    this.#fichas -= 1; return true;
  }
}
