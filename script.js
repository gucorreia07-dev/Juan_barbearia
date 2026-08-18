const fallbackCatalog = {
  services: [
    { id: 'corte', name: 'Somente corte', description: 'Corte completo', price: 35 },
    { id: 'barba', name: 'Somente barba', description: 'Barba alinhada', price: 20 },
    { id: 'hidratacao', name: 'Somente hidratação', description: 'Hidratação completa', price: 25 },
    { id: 'corte-barba', name: 'Corte + barba', description: 'Corte completo e barba alinhada', price: 50 },
    { id: 'corte-hidratacao', name: 'Corte + hidratação', description: 'Corte completo e hidratação', price: 60 },
    { id: 'barba-hidratacao', name: 'Barba + hidratação', description: 'Barba alinhada e hidratação', price: 40 },
    { id: 'completo', name: 'Corte + barba + hidratação', description: 'Experiência Kings completa', price: 80 }
  ],
  initialClients: [
    { name: 'Lucas Ferreira', service: 'corte-barba', time: '09:15' },
    { name: 'Matheus Rocha', service: 'corte', time: '10:00' },
    { name: 'André Nascimento', service: 'barba', time: '11:30' }
  ]
};

const storeKey = 'kings-atendimentos-v1';
const form = document.querySelector('#client-form');
const clientName = document.querySelector('#client-name');
const serviceOptions = document.querySelector('#service-options');
const selectedPrice = document.querySelector('#selected-price');
const recordsList = document.querySelector('#records-list');
const emptyState = document.querySelector('#empty-state');
const formMessage = document.querySelector('#form-message');
let catalog = fallbackCatalog;
let records = [];

const currency = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
const todayKey = () => new Date().toISOString().slice(0, 10);
const serviceById = id => catalog.services.find(service => service.id === id);

function saveRecords() { localStorage.setItem(storeKey, JSON.stringify(records)); }
function getSelectedService() { return serviceById(document.querySelector('input[name="service"]:checked')?.value || catalog.services[0].id); }
function renderServiceOptions() {
  serviceOptions.innerHTML = catalog.services.map((service, index) => `<label class="service-option"><input type="radio" name="service" value="${service.id}" ${index === 0 ? 'checked' : ''}><span><b>${service.name}</b><small>${service.description}</small></span><strong>${currency(service.price)}</strong></label>`).join('');
  serviceOptions.addEventListener('change', () => { selectedPrice.textContent = currency(getSelectedService().price); });
  selectedPrice.textContent = currency(catalog.services[0].price);
}
function dailyRecords() { return records.filter(record => record.date === todayKey()); }
function renderDashboard() {
  const daily = dailyRecords();
  const total = daily.reduce((sum, record) => sum + record.price, 0);
  document.querySelector('#revenue').textContent = currency(total);
  document.querySelector('#clients-count').textContent = daily.length;
  document.querySelector('#average-ticket').textContent = currency(daily.length ? total / daily.length : 0);
  document.querySelector('#revenue-note').textContent = `${daily.length} atendimento${daily.length === 1 ? '' : 's'} concluído${daily.length === 1 ? '' : 's'}`;
}
function renderRecords() {
  const daily = dailyRecords().sort((a, b) => b.createdAt - a.createdAt);
  recordsList.innerHTML = daily.map(record => `<tr><td>${escapeHtml(record.name)}</td><td><span class="service-tag">${escapeHtml(record.serviceName)}</span></td><td class="price">${currency(record.price)}</td><td><button class="remove-button" type="button" data-id="${record.id}" aria-label="Excluir ${escapeHtml(record.name)}">×</button></td></tr>`).join('');
  emptyState.hidden = daily.length > 0;
  recordsList.querySelectorAll('.remove-button').forEach(button => button.addEventListener('click', () => removeRecord(button.dataset.id)));
}
function escapeHtml(text) { const node = document.createElement('div'); node.textContent = text; return node.innerHTML; }
function renderAll() { renderDashboard(); renderRecords(); }
function removeRecord(id) { records = records.filter(record => record.id !== id); saveRecords(); renderAll(); }
function seedRecords() {
  const stored = localStorage.getItem(storeKey);
  if (stored) { records = JSON.parse(stored); return; }
  records = catalog.initialClients.map((client, index) => {
    const service = serviceById(client.service);
    return { id: `demo-${index}`, name: client.name, service: service.id, serviceName: service.name, price: service.price, time: client.time, date: todayKey(), createdAt: Date.now() - (index + 1) * 3600000 };
  });
  saveRecords();
}
function setTodayLabel() { document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toUpperCase(); }
async function loadCatalog() {
  try {
    const response = await fetch('catalogo.json');
    if (!response.ok) throw new Error();
    catalog = await response.json();
  } catch { catalog = fallbackCatalog; }
  renderServiceOptions();
  seedRecords();
  renderAll();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = clientName.value.trim();
  if (!name) { formMessage.textContent = 'Digite o nome do cliente para salvar o atendimento.'; clientName.focus(); return; }
  const service = getSelectedService();
  records.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name, service: service.id, serviceName: service.name, price: service.price, time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), date: todayKey(), createdAt: Date.now() });
  saveRecords();
  form.reset();
  selectedPrice.textContent = currency(catalog.services[0].price);
  formMessage.textContent = `${name} foi registrado com sucesso.`;
  formMessage.style.color = '#3f7961';
  renderAll();
  clientName.focus();
});
document.querySelector('#clear-day').addEventListener('click', () => {
  if (confirm('Remover todos os atendimentos de hoje?')) {
    records = records.filter(record => record.date !== todayKey());
    saveRecords();
    renderAll();
  }
});
setTodayLabel();
loadCatalog();
