'use strict';

window.SublimeCheckoutAPI = Object.freeze({
  async createOrder(payload) {
    const base = window.SUBLIME_CONFIG.apiBaseUrl;
    if (!base && window.SUBLIME_CONFIG.allowDemoCheckout) {
      return { mode: 'demo', orderId: `LOCAL-${Date.now()}`, payload };
    }
    if (!base) throw new Error('A integracao de encomendas nao esta configurada.');

    const response = await fetch(`${base.replace(/\/$/, '')}/orders`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Nao foi possivel criar a encomenda.');
    if (!data || !data.orderId) throw new Error('A resposta da encomenda veio incompleta.');
    return data;
  }
});
