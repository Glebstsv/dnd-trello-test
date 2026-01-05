import './main.css';

class BoardModel {
  constructor() {
    this.columns = this.loadFromStorage() || [
      {
        id: 'todo',
        title: 'To Do',
        cards: [
          { id: '1', text: 'Поесть' },
          { id: '2', text: 'Поспать' },
          { id: '3', text: 'Поработать' },
        ],
      },
      {
        id: 'inprogress',
        title: 'In Progress',
        cards: [
          { id: '4', text: 'Учеба' },
          { id: '5', text: 'Зарядка' },
        ],
      },
      {
        id: 'done',
        title: 'Done',
        cards: [
          { id: '6', text: 'Отдохнуть' },
          { id: '7', text: 'Отметить новый год' },
        ],
      },
    ];
  }

  loadFromStorage() {
    const data = localStorage.getItem('trello-board');
    return data ? JSON.parse(data) : null;
  }

  saveToStorage() {
    localStorage.setItem('trello-board', JSON.stringify(this.columns));
  }

  addCard(columnId, text) {
    const column = this.columns.find((col) => col.id === columnId);
    if (column) {
      const newCard = {
        id: Date.now().toString(),
        text: text.trim(),
      };
      column.cards.push(newCard);
      this.saveToStorage();
      return newCard;
    }
    return null;
  }

  removeCard(cardId) {
    for (const column of this.columns) {
      const index = column.cards.findIndex((card) => card.id === cardId);
      if (index !== -1) {
        column.cards.splice(index, 1);
        this.saveToStorage();
        return true;
      }
    }
    return false;
  }

  moveCard(cardId, fromColumnId, toColumnId, newIndex) {
    let card = null;
    const fromColumn = this.columns.find((col) => col.id === fromColumnId);

    // Находим и удаляем карточку из исходной колонки
    if (fromColumn) {
      const cardIndex = fromColumn.cards.findIndex((c) => c.id === cardId);
      if (cardIndex !== -1) {
        card = fromColumn.cards.splice(cardIndex, 1)[0];
      }
    }

    // Добавляем карточку в новую колонку
    if (card) {
      const toColumn = this.columns.find((col) => col.id === toColumnId);
      if (toColumn) {
        toColumn.cards.splice(newIndex, 0, card);
        this.saveToStorage();
        return true;
      }
    }
    return false;
  }
}

class BoardView {
  constructor(model) {
    this.model = model;
    this.board = document.getElementById('board');
    this.draggedCard = null;
    this.draggedFromColumn = null;
    this.init();
  }

  init() {
    this.render();
    this.setupEventListeners();
  }

  render() {
    this.board.innerHTML = '';

    this.model.columns.forEach((column) => {
      const columnElement = this.createColumnElement(column);
      this.board.append(columnElement);
    });
  }

  createColumnElement(column) {
    const columnDiv = document.createElement('div');
    columnDiv.className = 'column';
    columnDiv.dataset.columnId = column.id;

    const header = document.createElement('div');
    header.className = 'column-header';
    header.textContent = column.title;

    const cardList = document.createElement('div');
    cardList.className = 'card-list';
    cardList.dataset.columnId = column.id;

    // Добавляем карточки
    column.cards.forEach((card) => {
      const cardElement = this.createCardElement(card);
      cardList.append(cardElement);
    });

    // Кнопка добавления карточки
    const addButton = document.createElement('button');
    addButton.className = 'add-card-btn';
    addButton.type = 'button';
    addButton.innerHTML = '<i class="fas fa-plus"></i> Add another card';

    const form = document.createElement('div');
    form.className = 'add-card-form';

    const textarea = document.createElement('textarea');
    textarea.placeholder = 'Enter a title for this card...';
    textarea.maxLength = 500;

    const formActions = document.createElement('div');
    formActions.className = 'form-actions';

    const submitBtn = document.createElement('button');
    submitBtn.className = 'submit-btn';
    submitBtn.type = 'button';
    submitBtn.textContent = 'Add Card';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'cancel-btn';
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';

    formActions.append(submitBtn, cancelBtn);
    form.append(textarea, formActions);

    addButton.addEventListener('click', () => {
      form.classList.add('active');
      textarea.focus();
      addButton.style.display = 'none';
    });

    cancelBtn.addEventListener('click', (e) => {
      e.preventDefault();
      form.classList.remove('active');
      textarea.value = '';
      addButton.style.display = 'block';
    });

    submitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = textarea.value.trim();
      if (text) {
        const newCard = this.model.addCard(column.id, text);
        if (newCard) {
          const cardElement = this.createCardElement(newCard);
          cardList.append(cardElement);
          form.classList.remove('active');
          textarea.value = '';
          addButton.style.display = 'block';
        }
      }
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.ctrlKey) {
        submitBtn.click();
      } else if (e.key === 'Escape') {
        cancelBtn.click();
      }
    });

    columnDiv.append(header, cardList, addButton, form);
    return columnDiv;
  }

  createCardElement(card) {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'card';
    cardDiv.dataset.cardId = card.id;
    cardDiv.draggable = true;
    cardDiv.textContent = card.text;

    const closeBtn = document.createElement('div');
    closeBtn.className = 'close-btn';
    closeBtn.innerHTML = '✕';
    closeBtn.title = 'Delete card';

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.model.removeCard(card.id)) {
        cardDiv.remove();
      }
    });

    cardDiv.append(closeBtn);
    return cardDiv;
  }

  setupEventListeners() {
    // Drag and Drop события
    this.board.addEventListener('dragstart', this.handleDragStart.bind(this));
    this.board.addEventListener('dragover', this.handleDragOver.bind(this));
    this.board.addEventListener('drop', this.handleDrop.bind(this));
    this.board.addEventListener('dragend', this.handleDragEnd.bind(this));
  }

  handleDragStart(e) {
    if (!e.target.classList.contains('card')) return;

    this.draggedCard = e.target;
    const cardList = e.target.closest('.card-list');
    if (cardList) {
      this.draggedFromColumn = cardList.dataset.columnId;
    }

    e.dataTransfer.setData('text/plain', e.target.dataset.cardId);
    e.target.classList.add('dragging');

    // Устанавливаем эффект перемещения
    e.dataTransfer.effectAllowed = 'move';
  }

  handleDragOver(e) {
    e.preventDefault();

    const cardList = e.target.closest('.card-list');
    if (!cardList) return;

    const afterElement = this.getDragAfterElement(cardList, e.clientY);
    const draggingCard = document.querySelector('.card.dragging');

    if (!draggingCard) return;

    if (afterElement == null) {
      cardList.append(draggingCard);
    } else {
      cardList.insertBefore(draggingCard, afterElement);
    }
  }

  getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;

      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    }, { offset: Number.NEGATIVE_INFINITY }).element;
  }

  handleDrop(e) {
    e.preventDefault();

    const cardList = e.target.closest('.card-list');
    if (!cardList || !this.draggedCard) return;

    const toColumnId = cardList.dataset.columnId;
    const cardId = this.draggedCard.dataset.cardId;

    const cards = [...cardList.querySelectorAll('.card')];
    const newIndex = cards.findIndex((card) => card === this.draggedCard);

    if (this.model.moveCard(cardId, this.draggedFromColumn, toColumnId, newIndex)) {
      this.draggedCard.classList.remove('dragging');
    }
  }

  handleDragEnd() {
    if (this.draggedCard) {
      this.draggedCard.classList.remove('dragging');
      this.draggedCard = null;
      this.draggedFromColumn = null;
    }
  }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
  const model = new BoardModel();
  const _view = new BoardView(model);

  // Сохраняем состояние при закрытии/обновлении страницы
  window.addEventListener('beforeunload', () => {
    model.saveToStorage();
  });
});