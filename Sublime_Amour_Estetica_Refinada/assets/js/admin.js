'use strict';

const state = {
  products: [],
  editingSlug: ''
};

const $ = selector => document.querySelector(selector);

function setMessage(node, message, ok = false) {
  node.textContent = message || '';
  node.classList.toggle('ok', Boolean(ok));
}

async function api(path, options = {}) {
  const method = options.method || 'GET';
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      Accept: 'application/json',
      ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Admin-Action': '1' }),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Nao foi possivel concluir a acao.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function money(value) {
  return typeof value === 'number'
    ? value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })
    : 'sob consulta';
}

function firstImage(product) {
  const file = product.images?.[0] || '';
  return file ? `assets/images/products/${file}` : 'assets/images/brand/logo-sublime-amour-fundo-rosa.png';
}

function splitList(value) {
  return String(value || '').split(/[,\n]/).map(item => item.trim()).filter(Boolean);
}

function productPayload() {
  return {
    slug: $('#productSlug').value.trim(),
    name: $('#productNameInput').value.trim(),
    category: $('#productCategory').value.trim(),
    price: $('#productPriceInput').value === '' ? null : Number($('#productPriceInput').value),
    size: $('#productSize').value.trim(),
    colors: splitList($('#productColors').value),
    images: splitList($('#productImages').value),
    direct: $('#productDirect').checked,
    active: $('#productActive').checked
  };
}

function resetForm() {
  state.editingSlug = '';
  $('#formTitle').textContent = 'Adicionar produto';
  $('#productForm').reset();
  $('#productSlug').readOnly = false;
  $('#productActive').checked = true;
  setMessage($('#productMessage'), '');
}

function fillForm(product) {
  state.editingSlug = product.slug;
  $('#formTitle').textContent = 'Editar produto';
  $('#productSlug').value = product.slug;
  $('#productSlug').readOnly = true;
  $('#productNameInput').value = product.name || '';
  $('#productCategory').value = product.category || '';
  $('#productPriceInput').value = typeof product.price === 'number' ? product.price : '';
  $('#productSize').value = product.size || '';
  $('#productColors').value = (product.colors || []).join('\n');
  $('#productImages').value = (product.images || []).join('\n');
  $('#productDirect').checked = Boolean(product.direct);
  $('#productActive').checked = product.active !== false;
  setMessage($('#productMessage'), '');
}

function renderProducts() {
  const root = $('#adminProducts');
  root.textContent = '';
  $('#productCount').textContent = String(state.products.length);

  state.products.forEach(product => {
    const article = document.createElement('article');
    article.className = 'admin-product';

    const img = document.createElement('img');
    img.src = firstImage(product);
    img.alt = product.name;

    const body = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = product.name;
    const meta = document.createElement('p');
    meta.textContent = `${product.category} / ${money(product.price)} / ${product.active === false ? 'oculto' : 'visivel'}`;
    body.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'admin-product-actions';
    const edit = document.createElement('button');
    edit.className = 'admin-icon-btn';
    edit.type = 'button';
    edit.textContent = 'Editar';
    edit.addEventListener('click', () => fillForm(product));

    const remove = document.createElement('button');
    remove.className = 'admin-icon-btn danger';
    remove.type = 'button';
    remove.textContent = 'Remover';
    remove.addEventListener('click', async () => {
      if (!confirm(`Remover "${product.name}" do site?`)) return;
      await api(`/api/admin/products/${encodeURIComponent(product.slug)}`, { method: 'DELETE' });
      await loadProducts();
      if (state.editingSlug === product.slug) resetForm();
    });
    actions.append(edit, remove);

    article.append(img, body, actions);
    root.append(article);
  });
}

async function loadProducts() {
  const data = await api('/api/admin/products');
  state.products = data.products || [];
  renderProducts();
}

async function showPanel() {
  $('#adminLogin').hidden = true;
  $('#adminPanel').hidden = false;
  await loadProducts();
}

function showLogin() {
  $('#adminLogin').hidden = false;
  $('#adminPanel').hidden = true;
}

document.addEventListener('DOMContentLoaded', async () => {
  $('#loginForm').addEventListener('submit', async event => {
    event.preventDefault();
    setMessage($('#loginMessage'), '');
    try {
      await api('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password: $('#adminPassword').value })
      });
      $('#adminPassword').value = '';
      await showPanel();
    } catch (error) {
      setMessage($('#loginMessage'), error.message);
    }
  });

  $('#logoutBtn').addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => {});
    showLogin();
  });

  $('#refreshProducts').addEventListener('click', () => loadProducts());
  $('#newProductBtn').addEventListener('click', resetForm);
  $('#resetProductForm').addEventListener('click', resetForm);
  $('#uploadImagesBtn').addEventListener('click', async () => {
    const input = $('#productImageFiles');
    const message = $('#productMessage');
    setMessage(message, '');
    if (!input.files.length) {
      setMessage(message, 'Escolha uma ou mais imagens.');
      return;
    }
    try {
      const form = new FormData();
      Array.from(input.files).forEach(file => form.append('images', file));
      const response = await fetch('/api/admin/images', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Admin-Action': '1' },
        body: form
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Nao foi possivel enviar as imagens.');
      const current = splitList($('#productImages').value);
      $('#productImages').value = [...current, ...(data.images || [])].join('\n');
      input.value = '';
      setMessage(message, 'Imagens anexadas ao produto.', true);
    } catch (error) {
      setMessage(message, error.message);
    }
  });

  $('#productForm').addEventListener('submit', async event => {
    event.preventDefault();
    const message = $('#productMessage');
    setMessage(message, '');
    try {
      const payload = productPayload();
      if (state.editingSlug) {
        await api(`/api/admin/products/${encodeURIComponent(state.editingSlug)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await api('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      await loadProducts();
      resetForm();
      setMessage(message, 'Produto guardado com sucesso.', true);
    } catch (error) {
      setMessage(message, error.message);
    }
  });

  try {
    await showPanel();
  } catch (error) {
    showLogin();
    if (error.status === 503) setMessage($('#loginMessage'), error.message);
  }
});
