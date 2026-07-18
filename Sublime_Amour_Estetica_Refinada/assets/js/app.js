'use strict';

const qs = (selector, context = document) => context.querySelector(selector);
const qsa = (selector, context = document) => [...context.querySelectorAll(selector)];
const CART_KEY = 'sublimeAmourCartV1';
const schoolSlugs = ['mochila-grande', 'mochila-pequena', 'lancheira', 'estojo', 'garrafa-360ml'];
let currentSearchQuery = '';
const colorStyles = {
  preto: { bg: '#2f2928', text: '#ffffff', border: '#2f2928' },
  branco: { bg: '#ffffff', text: '#4c302e', border: '#d9b76e' },
  azul: { bg: '#2f65c7', text: '#ffffff', border: '#2f65c7' },
  'azul marinho': { bg: '#172f63', text: '#ffffff', border: '#172f63' },
  'azul royal': { bg: '#2146b8', text: '#ffffff', border: '#2146b8' },
  'azul claro': { bg: '#8ed2f4', text: '#244152', border: '#67b5df' },
  vermelho: { bg: '#c9404a', text: '#ffffff', border: '#c9404a' },
  verde: { bg: '#3e8f58', text: '#ffffff', border: '#3e8f58' },
  amarelo: { bg: '#f0c84b', text: '#4c302e', border: '#d4a62e' },
  laranja: { bg: '#d97735', text: '#ffffff', border: '#c35f23' },
  rosa: { bg: '#cf7690', text: '#ffffff', border: '#cf7690' },
  'rosa fucsia': { bg: '#d34f88', text: '#ffffff', border: '#d34f88' },
  dourado: { bg: '#d9b76e', text: '#4c302e', border: '#b98c4e' },
  bege: { bg: '#ead9c8', text: '#4c302e', border: '#c9ad8e' },
  castanho: { bg: '#7a4c35', text: '#ffffff', border: '#6a3f2a' },
  cinza: { bg: '#9a9491', text: '#ffffff', border: '#9a9491' },
  lilas: { bg: '#b59ad9', text: '#ffffff', border: '#b59ad9' },
  roxo: { bg: '#8660b8', text: '#ffffff', border: '#8660b8' }
};

const productImagePrefixes = Object.freeze({
  'mochila-grande': ['mochila-grande'],
  'mochila-pequena': ['mochila-pequena'],
  lancheira: ['lancheira'],
  estojo: ['estojo'],
  garrafa: ['garrafa'],
  'garrafa-360ml': ['garrafa-360ml'],
  'garrafa-termica-altifalante': ['garrafa-termica-altifalante'],
  avental: ['avental'],
  almofada: ['almofada'],
  'tote-bag-avo': ['tote-bag'],
  caneca: ['caneca'],
  'capa-telemovel': ['capas-telemovel'],
  sweatshirts: ['sweat-adulto', 'sweat-personalizada', 'tabela-medidas-sweatshirt'],
  tshirts: ['tshirt-crianca', 'tabela-medidas-tshirt', 'tabela-medidas-bebe'],
  'casaco-crianca': ['casaco-crianca'],
  'tshirt-empresas': ['tshirt-empresas']
});

const productImageFallbacks = Object.freeze({
  garrafa: 'garrafa-branca-roblox-ines.webp'
});

const money = value => value === null || Number.isNaN(Number(value))
  ? 'Consultar'
  : new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(value);

const safeText = value => String(value ?? '').replace(/[<>"'`]/g, '').trim();

function getCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  qsa('#cartCount').forEach(el => { el.textContent = String(count); });
}

function openDrawer(id) {
  const drawer = qs(id);
  if (!drawer) return;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeDrawers() {
  qsa('.drawer,.cart-drawer').forEach(drawer => {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  });
  document.body.style.overflow = '';
}

function initDrawers() {
  qsa('[data-open]').forEach(button => {
    button.addEventListener('click', () => openDrawer(button.dataset.open));
  });
  qsa('[data-close],.drawer-backdrop').forEach(button => {
    button.addEventListener('click', closeDrawers);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDrawers();
  });
}

function productImageKey(product) {
  if (productImagePrefixes[product.slug]) return product.slug;
  const text = `${product.slug || ''} ${product.name || ''} ${product.category || ''}`.toLowerCase();
  if (text.includes('garrafa')) return 'garrafa';
  return product.slug;
}

function productImages(product) {
  const images = Array.isArray(product.images) ? product.images : [];
  const imageKey = productImageKey(product);
  const prefixes = productImagePrefixes[imageKey];
  if (!prefixes) return images;
  const filtered = images.filter(file => prefixes.some(prefix => String(file).startsWith(prefix)));
  if (filtered.length) return filtered;
  return productImageFallbacks[imageKey] ? [productImageFallbacks[imageKey]] : images;
}

function productImage(product) {
  return `assets/images/products/${productImages(product)[0]}`;
}

async function loadProductsFromApi() {
  try {
    const response = await fetch('/api/products', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    if (Array.isArray(data.products) && data.products.length) {
      window.PRODUCTS = Object.freeze(data.products);
    }
  } catch {
    // O catalogo estatico continua disponivel se a API estiver offline.
  }
}

function createProductCard(product, options = {}) {
  const article = document.createElement('article');
  article.className = 'product-card';

  const media = document.createElement('a');
  media.className = 'product-media';
  media.href = `produto.html?produto=${encodeURIComponent(product.slug)}`;

  const img = document.createElement('img');
  img.loading = 'lazy';
  img.src = productImage(product);
  img.alt = product.name;

  media.append(img);

  const body = document.createElement('div');
  body.className = 'product-info-card';

  const title = document.createElement('h3');
  const titleLink = document.createElement('a');
  titleLink.href = media.href;
  titleLink.textContent = product.name.replace(' Personalizada', '').replace(' Personalizado', '');
  title.append(titleLink);

  const price = document.createElement('div');
  price.className = 'product-price-line';
  price.textContent = money(product.price);

  body.append(title, price);
  article.append(media, body);
  return article;
}

function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function expandSearchQuery(query) {
  const normalized = normalizeSearchText(query);
  const aliases = {
    squeeze: 'garrafa',
    garrafinha: 'garrafa',
    cantil: 'garrafa',
    altifalante: 'garrafa termica bluetooth som musica',
    bluetooth: 'garrafa termica altifalante som musica',
    musica: 'garrafa termica altifalante bluetooth',
    bolsa: 'lancheira',
    termica: 'lancheira garrafa altifalante bluetooth',
    marmita: 'lancheira',
    lapis: 'estojo',
    acessorio: 'estojo',
    roupa: 'tshirt sweatshirt sweatshirts sweat adulto capuz tshirt empresas casaco crianca',
    casaco: 'casaco crianca roupa ziper casaco infantil',
    casacos: 'casaco crianca roupa ziper casaco infantil',
    camiseta: 'tshirt tshirt empresas',
    camisa: 'tshirt tshirt empresas',
    camisola: 'sweatshirt sweat adulto capuz tshirt tshirt empresas',
    sweat: 'sweatshirt sweat adulto capuz',
    sweatshirt: 'sweat adulto capuz',
    empresa: 'tshirt empresas uniforme',
    empresas: 'tshirt empresas uniforme',
    uniforme: 'tshirt empresas',
    avental: 'avental cozinha avo avos presente',
    aventais: 'avental cozinha avo avos presente',
    avenatal: 'avental',
    avos: 'avental',
    almofada: 'almofada presente foto fotos amor',
    almofadas: 'almofada presente foto fotos amor',
    tote: 'tote bag sacola avo avos',
    bag: 'tote bag sacola avo avos',
    sacola: 'tote bag avo avos',
    totebag: 'tote bag avo avos',
    caneca: 'copo mug cafe personalizada',
    canecas: 'caneca copo mug cafe personalizada',
    copo: 'caneca mug cafe',
    cafe: 'caneca',
    capa: 'telemovel capinha telefone',
    capas: 'telemovel capinha telefone',
    capinha: 'capa telemovel telefone',
    telemovel: 'capa capinha telefone',
    celular: 'capa telemovel telefone',
    escola: 'mochila lancheira estojo garrafa',
    escolar: 'mochila lancheira estojo garrafa',
    roblox: 'roblox',
    futebol: 'futebol'
  };
  const words = normalized.split(/\s+/).filter(Boolean);
  return words.map(word => normalizeSearchText(`${word} ${aliases[word] || ''}`).split(/\s+/).filter(Boolean));
}

function productSearchText(product) {
  return normalizeSearchText([
    product.slug,
    product.name,
    product.category,
    product.size,
    ...(product.colors || []),
    ...(product.images || [])
  ].join(' '));
}

function productsForSearch(products, query) {
  const groups = expandSearchQuery(query);
  if (!groups.length) return null;
  return products.filter(product => {
    const text = productSearchText(product);
    return groups.every(group => group.some(token => text.includes(token)));
  });
}

function styleColorButton(button, color) {
  const normalized = normalizeSearchText(color);
  const style = colorStyles[normalized] || colorStyles[normalized.replace(/-/g, ' ')] || colorStyles[normalized.split(/\s+/)[0]];
  if (!style) return;
  button.style.setProperty('--swatch-bg', style.bg);
  button.style.setProperty('--swatch-text', style.text);
  button.style.setProperty('--swatch-border', style.border);
}

function renderProducts(query = currentSearchQuery) {
  const grid = qs('#productsGrid');
  if (!grid || !window.PRODUCTS) return;
  grid.textContent = '';
  const activeProducts = PRODUCTS.filter(product => product.active !== false);
  const matchedProducts = productsForSearch(activeProducts, query);
  const featured = schoolSlugs
    .map(slug => activeProducts.find(product => product.slug === slug))
    .filter(Boolean);
  const products = matchedProducts || featured;

  if (!products.length) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = 'Nao encontrámos esse produto. Experimente mochila, garrafa, caneca, lancheira, estojo, roupa ou Roblox.';
    grid.append(empty);
    return;
  }

  products.forEach(product => grid.append(createProductCard(product)));
}

function initProductSearch() {
  const form = qs('#productSearchForm');
  const input = qs('#siteSearch');
  const section = qs('#colecao');
  if (!form || !input) return;

  const runSearch = () => {
    currentSearchQuery = input.value;
    renderProducts(currentSearchQuery);
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    runSearch();
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  input.addEventListener('input', runSearch);
  input.addEventListener('search', runSearch);
}

function initProductCarousel() {
  const grid = qs('#productsGrid');
  if (!grid) return;
  const scrollByCard = direction => {
    const card = qs('.product-card', grid);
    const step = card ? card.getBoundingClientRect().width + 18 : 320;
    grid.scrollBy({ left: direction * step, behavior: 'smooth' });
  };
  qs('[data-carousel-prev]')?.addEventListener('click', () => scrollByCard(-1));
  qs('[data-carousel-next]')?.addEventListener('click', () => scrollByCard(1));
}

function initCategoryCarousel() {
  const grid = qs('#categoryCarousel');
  if (!grid) return;
  const scrollByCard = direction => {
    const card = grid.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(grid).columnGap || getComputedStyle(grid).gap) || 24;
    const step = card ? card.getBoundingClientRect().width + gap : grid.clientWidth * 0.84;
    grid.scrollBy({ left: direction * step, behavior: 'smooth' });
  };
  qs('[data-category-prev]')?.addEventListener('click', () => scrollByCard(-1));
  qs('[data-category-next]')?.addEventListener('click', () => scrollByCard(1));
}

function initMobileScrollSignals() {
  qsa('.category-grid,.collection-wall,.inspiration-grid').forEach(scroller => {
    if (scroller.closest('.category-carousel-shell')) return;
    if (scroller.closest('.mobile-scroll-shell')) return;

    const shell = document.createElement('div');
    shell.className = 'mobile-scroll-shell';
    scroller.parentNode.insertBefore(shell, scroller);
    shell.append(scroller);

    ['prev', 'next'].forEach(kind => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `mobile-scroll-btn ${kind}`;
      button.setAttribute('aria-label', kind === 'prev' ? 'Ver itens anteriores' : 'Ver mais itens');
      button.innerHTML = `<i class="fa-solid fa-chevron-${kind === 'prev' ? 'left' : 'right'}" aria-hidden="true"></i>`;
      button.addEventListener('click', () => {
        const direction = kind === 'prev' ? -1 : 1;
        const item = scroller.firstElementChild;
        const step = item ? item.getBoundingClientRect().width + 16 : scroller.clientWidth * 0.82;
        scroller.scrollBy({ left: direction * step, behavior: 'smooth' });
      });
      shell.append(button);
    });
  });
}

function itemTotal(item) {
  return (Number(item.price) || 0) * (Number(item.qty) || 1);
}

function cartItemImage(item) {
  const product = window.PRODUCTS?.find(entry => entry.slug === item.slug);
  if (!product) return item.image || '';
  const prefixes = productImagePrefixes[product.slug];
  const filename = String(item.image || '').split('/').pop();
  if (prefixes?.some(prefix => filename.startsWith(prefix))) return item.image;
  return productImage(product);
}

function renderCart() {
  const root = qs('#cartItems');
  if (!root) return;
  const cart = getCart();
  root.textContent = '';

  if (!cart.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'O seu carrinho está vazio.';
    root.append(empty);
  }

  cart.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'cart-item';

    const img = document.createElement('img');
    img.src = cartItemImage(item);
    img.alt = '';

    const details = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = safeText(item.name);

    const customization = document.createElement('small');
    customization.textContent = [
      `Cor: ${safeText(item.color)}`,
      `Nome: ${safeText(item.childName)}`,
      `Tema: ${safeText(item.theme)}`,
      item.size ? `Tamanho: ${safeText(item.size)}` : '',
      item.fileName ? `Imagem: ${safeText(item.fileName)}` : ''
    ].filter(Boolean).join(' · ');

    const qty = document.createElement('small');
    qty.textContent = `Quantidade: ${Number(item.qty) || 1}`;

    const price = document.createElement('div');
    price.className = 'item-price';
    price.textContent = money(itemTotal(item));

    details.append(name, customization, qty, price);

    const remove = document.createElement('button');
    remove.className = 'remove-btn';
    remove.type = 'button';
    remove.textContent = 'Remover';
    remove.addEventListener('click', () => {
      cart.splice(index, 1);
      saveCart(cart);
      renderCart();
    });

    row.append(img, details, remove);
    root.append(row);
  });

  const total = cart.reduce((sum, item) => sum + itemTotal(item), 0);
  qsa('#cartTotal').forEach(el => { el.textContent = money(total); });
}

function initCart() {
  qsa('[data-open="#cartDrawer"]').forEach(button => button.addEventListener('click', renderCart));
  qs('#checkoutBtn')?.addEventListener('click', () => {
    if (getCart().length) location.href = 'checkout.html';
  });
}

function initCookie() {
  const box = qs('#cookieBanner');
  if (!box) return;
  const saved = localStorage.getItem('saCookieChoice');
  if (!saved) setTimeout(() => box.classList.add('show'), 500);
  qsa('[data-cookie]').forEach(button => {
    button.addEventListener('click', () => {
      localStorage.setItem('saCookieChoice', button.dataset.cookie);
      box.classList.remove('show');
    });
  });
}

function renderRelatedProducts(currentProduct) {
  const grid = qs('#relatedProducts');
  if (!grid || !window.PRODUCTS) return;
  grid.textContent = '';
  PRODUCTS
    .filter(product => product.slug !== currentProduct.slug && schoolSlugs.includes(product.slug))
    .slice(0, 4)
    .forEach(product => grid.append(createProductCard(product)));
}

function initProduct() {
  const root = qs('#productRoot');
  if (!root || !window.PRODUCTS) return;

  const slug = new URLSearchParams(location.search).get('produto') || 'mochila-grande';
  const product = PRODUCTS.find(item => item.slug === slug) || PRODUCTS[0];
  const main = qs('#mainImage');
  const thumbs = qs('#thumbs');
  const swatches = qs('#colorSwatches');

  qs('#productName').textContent = product.name;
  qs('#breadcrumbProduct').textContent = product.name;
  qs('#productPrice').textContent = money(product.price);
  qs('#productPriceMeta')?.setAttribute('content', product.price === null ? '' : String(product.price));
  qs('#productSize').textContent = product.size;
  qs('#productDetails').textContent = `${product.category}. Pode indicar nome, tema, cores e enviar apenas a figura, personagem, fotografia ou referência que quer aplicar. As fotografias apresentadas servem apenas como exemplos de produto e acabamento.`;
  document.title = `${product.name} | Sublime Amour by Ana`;

  const galleryImages = productImages(product);
  main.src = productImage(product);
  main.alt = product.name;
  thumbs.textContent = '';
  galleryImages.forEach((file, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    if (index === 0) button.classList.add('active');

    const image = document.createElement('img');
    image.src = `assets/images/products/${file}`;
    image.alt = `Exemplo de personalização ${index + 1}`;

    button.append(image);
    button.addEventListener('click', () => {
      main.src = image.src;
      qsa('button', thumbs).forEach(item => item.classList.remove('active'));
      button.classList.add('active');
    });
    thumbs.append(button);
  });

  swatches.textContent = '';
  product.colors.forEach((color, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `swatch${index === 0 ? ' active' : ''}`;
    button.textContent = color;
    button.dataset.value = color;
    styleColorButton(button, color);
    button.addEventListener('click', () => {
      qsa('.swatch', swatches).forEach(item => item.classList.remove('active'));
      button.classList.add('active');
    });
    swatches.append(button);
  });

  const file = qs('#artFile');
  const preview = qs('#artPreview');
  const fileError = qs('#fileError');
  const fileName = qs('#fileName');
  const removeFile = qs('#removeFile');
  let validFile = false;
  let previewUrl = '';

  function clearFileState(clearInput = true) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = '';
    validFile = false;
    if (clearInput) file.value = '';
    fileError.textContent = '';
    fileName.textContent = '';
    preview.hidden = true;
    preview.removeAttribute('src');
    removeFile.hidden = true;
  }

  file.addEventListener('change', () => {
    const selected = file.files?.[0];
    clearFileState(false);
    if (!selected) return;

    const allowed = window.SUBLIME_CONFIG?.allowedMimeTypes || ['image/jpeg', 'image/png', 'image/webp'];
    const limit = window.SUBLIME_CONFIG?.maxUploadBytes || 10 * 1024 * 1024;

    if (!allowed.includes(selected.type)) {
      fileError.textContent = 'Formato inválido. Utilize JPEG, PNG ou WebP.';
      return;
    }
    if (selected.size > limit) {
      fileError.textContent = 'A imagem excede o limite de 10 MB.';
      return;
    }

    previewUrl = URL.createObjectURL(selected);
    const test = new Image();
    test.onload = () => {
      validFile = true;
      fileName.textContent = safeText(selected.name);
      preview.src = previewUrl;
      preview.hidden = false;
      removeFile.hidden = false;
    };
    test.onerror = () => {
      fileError.textContent = 'Não foi possível verificar esta imagem.';
      clearFileState();
    };
    test.src = previewUrl;
  });

  removeFile.addEventListener('click', () => clearFileState());

  qs('#productForm').addEventListener('submit', event => {
    event.preventDefault();
    const childName = safeText(qs('#childName').value);
    const theme = safeText(qs('#theme').value);
    const notes = safeText(qs('#customNotes').value);
    const quantity = Math.max(1, Math.min(20, Number(qs('#quantity').value) || 1));
    const hasConsent = qs('#rights').checked;

    qs('#nameError').textContent = childName.length < 2 ? 'Indique o nome a personalizar.' : '';
    qs('#themeError').textContent = theme.length < 2 ? 'Descreva o tema ou personagem.' : '';
    qs('#quantityError').textContent = quantity < 1 ? 'Indique uma quantidade válida.' : '';
    qs('#rightsError').textContent = !hasConsent ? 'Confirme que tem autorização para utilizar a imagem.' : '';
    if (childName.length < 2 || theme.length < 2 || !hasConsent || !validFile) {
      if (!validFile) fileError.textContent = 'Selecione uma imagem válida antes de adicionar ao carrinho.';
      return;
    }

    const color = qs('.swatch.active', swatches)?.dataset.value || product.colors[0];
    const cart = getCart();
    cart.push({
      id: crypto.randomUUID?.() || Date.now().toString(),
      slug: product.slug,
      name: product.name,
      price: product.price,
      qty: quantity,
      color,
      size: product.size,
      childName,
      theme,
      notes,
      image: productImage(product),
      fileName: safeText(file.files[0].name)
    });
    saveCart(cart);
    openDrawer('#cartDrawer');
    renderCart();
  });

  renderRelatedProducts(product);
}

function renderCheckout() {
  const root = qs('#checkoutItems');
  if (!root) return;
  const cart = getCart();
  root.textContent = '';

  if (!cart.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'O carrinho está vazio.';
    root.append(empty);
  }

  cart.forEach(item => {
    const row = document.createElement('div');
    row.className = 'cart-item';

    const img = document.createElement('img');
    img.src = cartItemImage(item);
    img.alt = '';

    const details = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = safeText(item.name);

    const customization = document.createElement('small');
    customization.textContent = [
      `Nome: ${safeText(item.childName)}`,
      `Tema: ${safeText(item.theme)}`,
      `Cor: ${safeText(item.color)}`,
      `Quantidade: ${Number(item.qty) || 1}`
    ].join(' · ');

    const price = document.createElement('div');
    price.className = 'item-price';
    price.textContent = money(itemTotal(item));

    details.append(name, customization, price);
    row.append(img, details);
    root.append(row);
  });

  const total = cart.reduce((sum, item) => sum + itemTotal(item), 0);
  qs('#checkoutTotal').textContent = money(total);
}

function buildCheckoutWhatsAppUrl(result, payload, cart) {
  const lines = cart.map(item => [
    safeText(item.name),
    `Cor: ${safeText(item.color) || 'a confirmar'}`,
    `Qtd: ${Number(item.qty) || 1}`,
    `Nome: ${safeText(item.childName) || '-'}`,
    `Tema: ${safeText(item.theme) || '-'}`,
    item.fileName ? `Imagem/ref.: ${safeText(item.fileName)}` : ''
  ].filter(Boolean).join(' | '));
  const total = money(cart.reduce((sum, item) => sum + itemTotal(item), 0));
  const message = [
    `Olá! Quero finalizar a encomenda ${safeText(result?.orderId) || ''}.`.trim(),
    '',
    ...lines.map(line => `• ${line}`),
    '',
    `Total do carrinho: ${total}`,
    `Pagamento: ${safeText(payload.paymentMethod)}`,
    `Entrega: ${safeText(payload.shipping.method)}`,
    '',
    `Nome: ${safeText(payload.customer.name)}`,
    `Telemóvel: ${safeText(payload.customer.phone)}`,
    `Email: ${safeText(payload.customer.email)}`,
    `Morada: ${safeText(payload.customer.address)}, ${safeText(payload.customer.postalCode)} ${safeText(payload.customer.locality)}`,
    `Distrito: ${safeText(payload.customer.district)}`,
    '',
    'Envio as imagens/referências nesta conversa para confirmar a arte.'
  ].join('\n');
  return `https://wa.me/${SUBLIME_CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
}

function initCheckoutForm() {
  const form = qs('#checkoutForm');
  if (!form) return;
  renderCheckout();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const error = qs('#checkoutError');
    error.textContent = '';
    if (!form.reportValidity()) return;

    const cart = getCart();
    if (!cart.length) {
      error.textContent = 'O carrinho está vazio.';
      return;
    }

    const payload = {
      customer: {
        name: safeText(qs('#customerName').value),
        email: safeText(qs('#customerEmail').value),
        phone: safeText(qs('#customerPhone').value),
        address: safeText(qs('#customerAddress').value),
        postalCode: safeText(qs('#postalCode').value),
        locality: safeText(qs('#customerLocality').value),
        district: safeText(qs('#customerDistrict').value),
        country: 'PT',
        billingNif: safeText(qs('#billingNif').value)
      },
      notes: safeText(qs('#orderNotes').value),
      items: cart.map(({ fileName, ...item }) => ({ ...item, image: cartItemImage(item), artFileName: safeText(fileName) })),
      currency: 'EUR',
      paymentMethod: qs('input[name="payment"]:checked')?.value || 'MBWAY',
      shipping: {
        method: qs('input[name="shippingMethod"]:checked')?.value || 'ctt',
        country: 'PT',
        postalCode: safeText(qs('#postalCode').value),
        locality: safeText(qs('#customerLocality').value),
        district: safeText(qs('#customerDistrict').value)
      },
      consents: { privacy: true, customization: true },
      clientRequestId: crypto.randomUUID?.() || String(Date.now())
    };

    try {
      const result = await window.SublimeCheckoutAPI.createOrder(payload);
      location.href = result.contact?.whatsappUrl || result.whatsappUrl || buildCheckoutWhatsAppUrl(result, payload, cart);
      return;
      if (result.mode === 'demo') {
        const lines = cart.map(item => `• ${item.name} | ${item.color} | Qtd: ${item.qty || 1} | Nome: ${item.childName} | Tema: ${item.theme}`).join('\n');
        const message = `Olá! Gostaria de concluir a encomenda ${result.orderId}:\n\n${lines}\n\nNome: ${payload.customer.name}\nTelemóvel: ${payload.customer.phone}\nMorada: ${payload.customer.address}, ${payload.customer.postalCode}\n\nEnviarei as imagens nesta conversa.`;
        location.href = `https://wa.me/${SUBLIME_CONFIG.whatsapp}?text=${encodeURIComponent(message)}`;
      } else if (result.contact?.whatsappUrl || result.whatsappUrl) {
        location.href = result.contact?.whatsappUrl || result.whatsappUrl;
      } else if (result.checkoutUrl) {
        location.assign(result.checkoutUrl);
      } else {
        alert(`Encomenda ${result.orderId} criada com sucesso. A Ana confirma os detalhes consigo.`);
      }
    } catch (ex) {
      error.textContent = ex.message || 'Ocorreu um erro ao criar a encomenda.';
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadProductsFromApi();
  updateCartCount();
  initDrawers();
  initCart();
  initCookie();
  renderProducts();
  initProductSearch();
  initProductCarousel();
  initCategoryCarousel();
  initMobileScrollSignals();
  initProduct();
  initCheckoutForm();
});
