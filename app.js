'use strict';

const STORAGE_KEY = 'whf-shoot-data-v1';
const EXPENSE_CATEGORIES = ['Pheasants', 'Duck', 'Grain', 'Pellets', 'Tools', 'Fencing', 'Wood', 'Poles', 'Hardware', 'Medicine'];
let data = loadData();
let toastTimer;

function newSeason(year) {
  return {
    year,
    budget: 0,
    expenses: [],
    shootDays: Array.from({ length: 8 }, (_, index) => ({
      id: index + 1,
      date: `${year}-10-01`,
      pheasants: 0,
      ducks: 0,
    })),
  };
}

function defaultData() {
  return { currentSeason: newSeason(new Date().getFullYear()), history: [] };
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !saved.currentSeason || !Array.isArray(saved.history)) return defaultData();
    const season = saved.currentSeason;
    season.expenses = Array.isArray(season.expenses) ? season.expenses : [];
    season.shootDays = Array.isArray(season.shootDays) && season.shootDays.length === 8 ? season.shootDays : newSeason(season.year).shootDays;
    return saved;
  } catch (error) {
    return defaultData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function currency(value) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(value) || 0);
}

function expenseTotal() {
  return data.currentSeason.expenses.reduce((total, expense) => total + Number(expense.amount), 0);
}

function shotTotal(type) {
  return data.currentSeason.shootDays.reduce((total, day) => total + Number(day[type] || 0), 0);
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}

function render() {
  renderHeaderAndSummary();
  renderBudget();
  renderShootDays();
  renderHistory();
}

function renderHeaderAndSummary() {
  const { year, budget, shootDays } = data.currentSeason;
  const expenses = expenseTotal();
  const pheasants = shotTotal('pheasants');
  const ducks = shotTotal('ducks');
  const completedDays = shootDays.filter((day) => Number(day.pheasants) || Number(day.ducks)).length;
  setText('season-label', `${year} Season`);
  setText('summary-season', `${year} Season`);
  document.querySelector('#page-budget .eyebrow').textContent = `${year} SEASON`;
  document.querySelector('#page-shoot-days .eyebrow').textContent = `${year} SEASON`;
  setText('header-total-shot', `${pheasants + ducks} birds`);
  setText('summary-budget', currency(budget));
  setText('summary-expenses', currency(expenses));
  setText('summary-remaining', currency(Number(budget) - expenses));
  setText('summary-pheasants', pheasants);
  setText('summary-ducks', ducks);
  setText('summary-progress', `${completedDays} of 8 shoot days have recorded results.`);
  document.getElementById('progress-bar').style.width = `${completedDays / 8 * 100}%`;
}

function renderBudget() {
  const total = expenseTotal();
  const list = document.getElementById('expense-list');
  document.getElementById('budget-input').value = data.currentSeason.budget || '';
  setText('expenses-total', currency(total));
  setText('expense-count', `${data.currentSeason.expenses.length} ${data.currentSeason.expenses.length === 1 ? 'entry' : 'entries'}`);
  if (!data.currentSeason.expenses.length) {
    list.innerHTML = '<div class="empty">No expenses have been added yet.</div>';
    return;
  }
  list.innerHTML = data.currentSeason.expenses.slice().reverse().map((expense) => `
    <div class="expense-item">
      <div><div class="expense-name">${escapeHtml(expense.category)}</div>${expense.note ? `<div class="expense-note">${escapeHtml(expense.note)}</div>` : ''}</div>
      <div class="expense-right"><span class="expense-amount">${currency(expense.amount)}</span><button class="delete-expense" data-expense-id="${expense.id}">Remove</button></div>
    </div>`).join('');
}

function selectOptions(selected) {
  return Array.from({ length: 26 }, (_, number) => `<option value="${number}" ${Number(selected) === number ? 'selected' : ''}>${number}</option>`).join('');
}

function renderShootDays() {
  document.getElementById('shoot-day-list').innerHTML = data.currentSeason.shootDays.map((day, index) => `
    <article class="shoot-card">
      <h3>Shoot Day ${index + 1}</h3>
      <div class="shoot-fields">
        <div class="field"><label for="date-${day.id}">Date</label><input id="date-${day.id}" data-day-id="${day.id}" data-field="date" type="date" value="${escapeHtml(day.date || '')}" /></div>
        <div class="field"><label for="pheasants-${day.id}">Pheasants shot</label><select id="pheasants-${day.id}" data-day-id="${day.id}" data-field="pheasants">${selectOptions(day.pheasants)}</select></div>
        <div class="field"><label for="ducks-${day.id}">Ducks shot</label><select id="ducks-${day.id}" data-day-id="${day.id}" data-field="ducks">${selectOptions(day.ducks)}</select></div>
      </div>
    </article>`).join('');
}

function renderHistory() {
  const list = document.getElementById('history-list');
  setText('history-count', `${data.history.length} ${data.history.length === 1 ? 'season' : 'seasons'}`);
  if (!data.history.length) {
    list.innerHTML = '<div class="empty">Completed seasons will appear here.</div>';
    return;
  }
  list.innerHTML = data.history.slice().reverse().map((season) => `
    <article class="history-item"><div><strong>${escapeHtml(String(season.year))} Season</strong><div class="history-stats">Pheasants: ${season.pheasants} · Ducks: ${season.ducks}</div></div><div class="history-money">Budget: ${currency(season.budget)}<br />Expenses: ${currency(season.expenses)}</div></article>`).join('');
}

function saveAndRender(message) {
  saveData();
  render();
  if (message) showToast(message);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2400);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function showPage(page) {
  document.querySelectorAll('.page').forEach((element) => element.classList.toggle('active', element.id === `page-${page}`));
  document.querySelectorAll('.tab').forEach((element) => element.classList.toggle('active', element.dataset.page === page));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openNewSeasonModal() {
  const nextYear = Number(data.currentSeason.year) + 1;
  document.getElementById('new-season-year').value = nextYear;
  document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
}

function completeSeason() {
  const nextYear = Number(document.getElementById('new-season-year').value);
  if (!Number.isInteger(nextYear) || nextYear < 2020 || nextYear > 2100) {
    showToast('Please enter a valid four-digit season year.');
    return;
  }
  const season = data.currentSeason;
  data.history.push({ year: season.year, budget: Number(season.budget) || 0, expenses: expenseTotal(), pheasants: shotTotal('pheasants'), ducks: shotTotal('ducks'), completedAt: new Date().toISOString() });
  data.currentSeason = newSeason(nextYear);
  closeModal();
  saveAndRender(`${nextYear} season started. Previous season saved to history.`);
  showPage('summary');
}

function initialise() {
  document.getElementById('expense-category').innerHTML = EXPENSE_CATEGORIES.map((category) => `<option value="${category}">${category}</option>`).join('');
  document.querySelectorAll('.tab').forEach((button) => button.addEventListener('click', () => showPage(button.dataset.page)));
  document.getElementById('budget-input').addEventListener('change', (event) => {
    data.currentSeason.budget = Math.max(0, Number(event.target.value) || 0);
    saveAndRender('Budget updated.');
  });
  document.getElementById('expense-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = Number(document.getElementById('expense-amount').value);
    if (!amount || amount <= 0) return;
    data.currentSeason.expenses.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, category: document.getElementById('expense-category').value, amount, note: document.getElementById('expense-note').value.trim() });
    event.target.reset();
    saveAndRender('Expense added.');
  });
  document.getElementById('expense-list').addEventListener('click', (event) => {
    const id = event.target.dataset.expenseId;
    if (!id) return;
    data.currentSeason.expenses = data.currentSeason.expenses.filter((expense) => expense.id !== id);
    saveAndRender('Expense removed.');
  });
  document.getElementById('shoot-day-list').addEventListener('change', (event) => {
    const { dayId, field } = event.target.dataset;
    if (!dayId || !field) return;
    const day = data.currentSeason.shootDays.find((item) => item.id === Number(dayId));
    day[field] = field === 'date' ? event.target.value : Number(event.target.value);
    saveAndRender('Shoot day updated.');
  });
  document.getElementById('new-season-button').addEventListener('click', openNewSeasonModal);
  document.getElementById('modal-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-confirm').addEventListener('click', completeSeason);
  document.getElementById('modal').addEventListener('click', (event) => { if (event.target.id === 'modal') closeModal(); });
  render();
}

document.addEventListener('DOMContentLoaded', initialise);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch((error) => console.error('Service worker registration failed:', error));
}
