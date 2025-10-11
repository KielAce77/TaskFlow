// TaskFlow - Modern Todo App
// Consolidated JavaScript file with all functionality

// ===== APP INITIALIZATION =====
// Removed unused initializeApp function

// ===== STORAGE CLASS =====
class Storage {
    constructor() {
        this.storageKeys = {
            tasks: 'taskflow_tasks',
            categories: 'taskflow_categories',
            settings: 'taskflow_settings',
            theme: 'taskflow_theme'
        };
    }

    // Generate a stable unique ID for default/demo items
    generateId() {
        return 'id_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Per-user storage keys based on email
    getUserTasksKey(userEmail) {
        return `tasks_${userEmail}`;
    }

    getUserCategoriesKey(userEmail) {
        return `categories_${userEmail}`;
    }

    async saveTasks(tasks, userEmail = null) {
        try {
            if (userEmail) {
                localStorage.setItem(this.getUserTasksKey(userEmail), JSON.stringify(tasks));
            } else {
            localStorage.setItem(this.storageKeys.tasks, JSON.stringify(tasks));
            }
            return true;
        } catch (error) {
            console.error('Error saving tasks:', error);
            return false;
        }
    }

    async getTasks(userEmail = null) {
        try {
            let tasks;
            if (userEmail) {
                tasks = localStorage.getItem(this.getUserTasksKey(userEmail));
            } else {
                tasks = localStorage.getItem(this.storageKeys.tasks);
            }
            return tasks ? JSON.parse(tasks) : this.getDefaultTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            return this.getDefaultTasks();
        }
    }

    getDefaultTasks() {
        return [
            {
                id: this.generateId(),
                title: 'Welcome to TaskFlow!',
                description: 'This is your first task. Click to edit or mark as complete.',
                priority: 'medium',
                category: 'personal',
                dueDate: null,
                completed: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                subtasks: [],
                notes: '',
                recurring: null
            }
        ];
    }

    async saveCategories(categories, userEmail = null) {
        try {
            const key = userEmail ? this.getUserCategoriesKey(userEmail) : this.storageKeys.categories;
            localStorage.setItem(key, JSON.stringify(categories));
            return true;
        } catch (error) {
            console.error('Error saving categories:', error);
            return false;
        }
    }

    async getCategories(userEmail = null) {
        try {
            const key = userEmail ? this.getUserCategoriesKey(userEmail) : this.storageKeys.categories;
            const categories = localStorage.getItem(key);
            return categories ? JSON.parse(categories) : this.getDefaultCategories();
        } catch (error) {
            console.error('Error loading categories:', error);
            return this.getDefaultCategories();
        }
    }

    getDefaultCategories() {
        return [
            { id: 'personal', name: 'Personal', color: '#6366f1' },
            { id: 'work', name: 'Work', color: '#10b981' },
            { id: 'shopping', name: 'Shopping', color: '#f59e0b' },
            { id: 'health', name: 'Health', color: '#ef4444' },
            { id: 'learning', name: 'Learning', color: '#8b5cf6' }
        ];
    }

}

// ===== TASK MANAGER =====
class TaskManager {
    constructor() {
        this.tasks = [];
    }

    // Ensure TaskManager can create unique task IDs
    generateId() {
        return 'task_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    async addTask(taskData) {
        const task = {
            id: this.generateId(),
            title: taskData.title || '',
            description: taskData.description || '',
            priority: taskData.priority || 'medium',
            category: taskData.category || 'personal',
            dueDate: taskData.dueDate || null,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            subtasks: taskData.subtasks || [],
            notes: taskData.notes || '',
            recurring: taskData.recurring || null
        };

        this.tasks.push(task);
        return task;
    }

    async updateTask(taskId, updates) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        
        if (taskIndex === -1) {
            return null;
        }

        const updatedTask = {
            ...this.tasks[taskIndex],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        
        this.tasks[taskIndex] = updatedTask;
        return updatedTask;
    }

    async deleteTask(taskId) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return false;

        this.tasks.splice(taskIndex, 1);
        return true;
    }

    async toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return null;

        task.completed = !task.completed;
        task.updatedAt = new Date().toISOString();
        return task;
    }

    async toggleSubtask(subtaskId) {
        for (const task of this.tasks) {
            const subtask = task.subtasks.find(st => st.id === subtaskId);
            if (subtask) {
                subtask.completed = !subtask.completed;
                task.updatedAt = new Date().toISOString();
                return { task, subtask };
            }
        }
        return null;
    }

    async duplicateTask(taskId) {
        const originalTask = this.tasks.find(t => t.id === taskId);
        if (!originalTask) return null;

        const duplicatedTask = {
            ...originalTask,
            id: this.generateId(),
            title: `${originalTask.title} (Copy)`,
            completed: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.tasks.push(duplicatedTask);
        return duplicatedTask;
    }

    getTaskStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const overdue = this.tasks.filter(t => 
            !t.completed && 
            t.dueDate && 
            new Date(t.dueDate) < new Date()
        ).length;

        return {
            total,
            completed,
            pending,
            overdue,
            completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
        };
    }

    searchTasks(query) {
        if (!query.trim()) return this.tasks;
        
        const searchTerm = query.toLowerCase();
        return this.tasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) ||
            task.description.toLowerCase().includes(searchTerm) ||
            task.notes.toLowerCase().includes(searchTerm)
        );
    }

    sortTasks(tasks, sortBy = 'createdAt', sortOrder = 'desc') {
        return [...tasks].sort((a, b) => {
            let aValue, bValue;

            switch (sortBy) {
                case 'title':
                    aValue = a.title.toLowerCase();
                    bValue = b.title.toLowerCase();
                    break;
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    aValue = priorityOrder[a.priority] || 0;
                    bValue = priorityOrder[b.priority] || 0;
                    break;
                case 'dueDate':
                    aValue = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                    bValue = b.dueDate ? new Date(b.dueDate).getTime() : 0;
                    break;
                default:
                    aValue = new Date(a.createdAt).getTime();
                    bValue = new Date(b.createdAt).getTime();
            }

            if (sortOrder === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });
    }

}

// ===== UI CLASS =====
class UI {
    constructor() {
        this.activeModal = null;
    }

    openTaskModal(taskId = null, taskData = null) {
        const modal = document.getElementById('task-modal');
        const form = document.getElementById('task-form');
        const modalTitle = document.getElementById('modal-title');
        
        if (taskData) {
            this.populateTaskForm(taskData);
            modalTitle.textContent = 'Edit Task';
            // Set a flag to indicate we're editing
            form.dataset.editMode = 'true';
        } else {
            this.resetTaskForm();
            modalTitle.textContent = 'Add New Task';
            // Clear the edit flag
            form.dataset.editMode = 'false';
        }

        this.showModal(modal);
        this.activeModal = modal;
        
        // Set up form change tracking
        this.setupFormChangeTracking();
        
        setTimeout(() => {
            document.getElementById('task-title').focus();
        }, 100);
    }

    setupFormChangeTracking() {
        const form = document.getElementById('task-form');
        const inputs = form.querySelectorAll('input, textarea, select');
        
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updateModalTitle();
            });
        });
    }

    updateModalTitle() {
        const modalTitle = document.getElementById('modal-title');
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        
        if (title || description) {
            const originalText = modalTitle.textContent;
            if (!originalText.includes('*')) {
                modalTitle.textContent = originalText + ' *';
            }
        } else {
            const originalText = modalTitle.textContent.replace(' *', '');
            modalTitle.textContent = originalText;
        }
    }

    closeTaskModal() {
        const modal = document.getElementById('task-modal');
        this.hideModal(modal);
        this.activeModal = null;
        // Reset the form when closing to clear any entered data
        this.resetTaskForm();
    }

    async closeTaskModalWithConfirmation() {
        const form = document.getElementById('task-form');
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        
        // Check if there are unsaved changes
        if (title || description) {
            const confirmed = await this.showConfirmation(
                'You have unsaved changes. Are you sure you want to close without saving?',
                'Unsaved Changes',
                'warning'
            );
            
            if (confirmed) {
                this.closeTaskModal();
            }
        } else {
            this.closeTaskModal();
        }
    }

    openCategoryModal() {
        const modal = document.getElementById('category-modal');
        this.resetCategoryForm();
        this.showModal(modal);
        this.activeModal = modal;
        
        setTimeout(() => {
            document.getElementById('category-name').focus();
        }, 100);
    }

    closeCategoryModal() {
        const modal = document.getElementById('category-modal');
        this.hideModal(modal);
        this.activeModal = null;
    }

    resetCategoryForm() {
        document.getElementById('category-form').reset();
        document.getElementById('category-color').value = '#6366f1';
        // Remove active class from all color presets
        document.querySelectorAll('.color-preset').forEach(preset => {
            preset.classList.remove('active');
        });
    }

    showModal(modal) {
        modal.setAttribute('aria-hidden', 'false');
        modal.classList.add('show');
        document.body.classList.add('modal-open');
    }

    hideModal(modal) {
        modal.setAttribute('aria-hidden', 'true');
        modal.classList.remove('show');
        document.body.classList.remove('modal-open');
    }

    populateTaskForm(taskData) {
        // Set the task ID first
        const taskIdField = document.getElementById('task-id');
        taskIdField.value = taskData.id || '';
        
        // Set other form fields
        document.getElementById('task-title').value = taskData.title || '';
        document.getElementById('task-description').value = taskData.description || '';
        document.getElementById('task-priority').value = taskData.priority || 'medium';
        document.getElementById('task-category').value = taskData.category || 'personal';
        document.getElementById('task-due-date').value = taskData.dueDate ? taskData.dueDate.slice(0, 16) : '';
        document.getElementById('task-notes').value = taskData.notes || '';

        const subtasksContainer = document.getElementById('subtasks-container');
        subtasksContainer.innerHTML = '';
        if (taskData.subtasks && taskData.subtasks.length > 0) {
            taskData.subtasks.forEach(subtask => {
                this.addSubtask(subtask.title, subtask.completed, subtask.id);
            });
        }
    }

    resetTaskForm() {
        // Manually clear form fields instead of using form.reset() to avoid clearing hidden fields
        document.getElementById('task-title').value = '';
        document.getElementById('task-description').value = '';
        document.getElementById('task-priority').value = 'medium';
        document.getElementById('task-category').value = 'personal';
        document.getElementById('task-due-date').value = '';
        document.getElementById('task-notes').value = '';
        document.getElementById('subtasks-container').innerHTML = '';
        
        // Clear the task ID
        const taskIdField = document.getElementById('task-id');
        taskIdField.value = '';
    }

    addSubtask(title = '', completed = false, id = null) {
        const subtasksContainer = document.getElementById('subtasks-container');
        const subtaskId = id || this.generateId();
        
        const subtaskItem = document.createElement('div');
        subtaskItem.className = 'subtask-item';
        subtaskItem.innerHTML = `
            <input type="checkbox" id="subtask-${subtaskId}" ${completed ? 'checked' : ''}>
            <input type="text" class="subtask-input" value="${title}" placeholder="Subtask description">
            <button type="button" class="btn-remove-subtask" onclick="ui.removeSubtask(this.parentElement)">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        subtasksContainer.appendChild(subtaskItem);
        return subtaskId;
    }

    removeSubtask(subtaskItem) {
        subtaskItem.remove();
    }

    showToast(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toast-container');
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);
    }

    showConfirmation(message, title = 'Confirm Action', type = 'warning') {
        
        return new Promise((resolve) => {
            const modal = document.getElementById('confirmation-modal');
            const modalContent = modal.querySelector('.confirmation-modal-content');
            const messageElement = document.getElementById('confirmation-message');
            const confirmBtn = document.getElementById('confirmation-confirm');
            const cancelBtn = document.getElementById('confirmation-cancel');
            

            // Set content
            messageElement.textContent = message;

            // Set modal type and update icon
            modalContent.className = `confirmation-modal-content ${type}`;
            const iconElement = modal.querySelector('.confirmation-icon i');
            if (iconElement) {
                if (type === 'danger') {
                    iconElement.className = 'fas fa-exclamation-triangle';
                } else if (type === 'warning') {
                    iconElement.className = 'fas fa-exclamation-circle';
                } else {
                    iconElement.className = 'fas fa-question-circle';
                }
            }

            // Show modal
            this.showModal(modal);
            this.activeModal = modal;

            // Handle confirm
            const handleConfirm = () => {
                this.hideModal(modal);
                cleanup();
                resolve(true);
            };

            // Handle cancel
            const handleCancel = () => {
                this.hideModal(modal);
                cleanup();
                resolve(false);
            };

            // Cleanup function
            const cleanup = () => {
                confirmBtn.removeEventListener('click', handleConfirm);
                cancelBtn.removeEventListener('click', handleCancel);
            };

            // Add event listeners
            confirmBtn.addEventListener('click', handleConfirm);
            cancelBtn.addEventListener('click', handleCancel);

            // Focus on cancel button for accessibility (reduced delay)
            setTimeout(() => {
                cancelBtn.focus();
            }, 50);
        });
    }

    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    setupEventListeners() {
        // Close modal when clicking on modal background
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target);
                this.activeModal = null;
            }
        });

        // Close modal when clicking on modal close button (X)
        document.addEventListener('click', (e) => {
            if (e.target.closest('.modal-close')) {
                e.preventDefault();
                e.stopPropagation();
                if (this.activeModal) {
                    // Check if it's the task modal and handle confirmation
                    if (this.activeModal.id === 'task-modal') {
                        this.closeTaskModalWithConfirmation();
                    } else {
                        this.hideModal(this.activeModal);
                        this.activeModal = null;
                    }
                }
            }
        });

        // Close modal when pressing Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.activeModal) {
                // Check if it's the task modal and handle confirmation
                if (this.activeModal.id === 'task-modal') {
                    this.closeTaskModalWithConfirmation();
                } else {
                    this.hideModal(this.activeModal);
                    this.activeModal = null;
                }
            }
        });
    }
}

// ===== REMINDER MANAGER =====
class ReminderManager {
    constructor() {
        this.reminders = [];
        this.checkInterval = null;
        this.notificationPermission = null;
        this.init();
    }

    init() {
        // Request notification permission only for first-time users
        this.checkNotificationPermission();
        
        // Start checking for reminders every minute
        this.startReminderCheck();
        
        // Load existing reminders from localStorage
        this.loadReminders();
    }

    checkNotificationPermission() {
        // Check if we've already asked for permission
        const hasAskedForPermission = localStorage.getItem('taskflow_notification_asked');
        
        if (!hasAskedForPermission) {
            // First time - request permission
            this.requestNotificationPermission();
            localStorage.setItem('taskflow_notification_asked', 'true');
        } else {
            // Not first time - just check current permission status
            this.checkCurrentPermission();
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in window) {
            try {
                this.notificationPermission = await Notification.requestPermission();
            } catch (error) {
                console.error('Error requesting notification permission:', error);
                this.notificationPermission = 'denied';
            }
        }
    }

    checkCurrentPermission() {
        if ('Notification' in window) {
            this.notificationPermission = Notification.permission;
        }
    }

    startReminderCheck() {
        // Check every minute for upcoming reminders
        this.checkInterval = setInterval(() => {
            this.checkUpcomingReminders();
        }, 60000); // 1 minute
        
        // Also check immediately
        this.checkUpcomingReminders();
    }

    loadReminders() {
        try {
            const stored = localStorage.getItem('taskflow_reminders');
            if (stored) {
                this.reminders = JSON.parse(stored);
            }
        } catch (error) {
            console.error('Error loading reminders:', error);
            this.reminders = [];
        }
    }

    saveReminders() {
        try {
            localStorage.setItem('taskflow_reminders', JSON.stringify(this.reminders));
        } catch (error) {
            console.error('Error saving reminders:', error);
        }
    }

    scheduleRemindersForTask(task) {
        if (!task.dueDate) return;

        const dueDate = new Date(task.dueDate);
        const now = new Date();
        const taskDate = new Date(task.createdAt);
        
        // Remove existing reminders for this task
        this.reminders = this.reminders.filter(r => r.taskId !== task.id);
        
        // Calculate reminder times based on due date
        const reminders = [];
        
        // For tasks due today or in the future
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDateOnly = new Date(dueDate);
        dueDateOnly.setHours(0, 0, 0, 0);
        
        if (dueDateOnly.getTime() === today.getTime()) {
            // 1 hour before
            const oneHourBefore = new Date(dueDate.getTime() - (60 * 60 * 1000));
            if (oneHourBefore > now) {
                reminders.push({
                    id: this.generateId(),
                    taskId: task.id,
                    taskTitle: task.title,
                    dueDate: task.dueDate,
                    reminderTime: oneHourBefore.toISOString(),
                    type: '1hour',
                    shown: false
                });
            }
            
            // 30 minutes before
            const thirtyMinBefore = new Date(dueDate.getTime() - (30 * 60 * 1000));
            if (thirtyMinBefore > now) {
                reminders.push({
                    id: this.generateId(),
                    taskId: task.id,
                    taskTitle: task.title,
                    dueDate: task.dueDate,
                    reminderTime: thirtyMinBefore.toISOString(),
                    type: '30min',
                    shown: false
                });
            }
            
            // 1 minute before
            const oneMinBefore = new Date(dueDate.getTime() - (60 * 1000));
            if (oneMinBefore > now) {
                reminders.push({
                    id: this.generateId(),
                    taskId: task.id,
                    taskTitle: task.title,
                    dueDate: task.dueDate,
                    reminderTime: oneMinBefore.toISOString(),
                    type: '1min',
                    shown: false
                });
            }
        } else {
            // For tasks due on future days - 1 day before
            const oneDayBefore = new Date(dueDate.getTime() - (24 * 60 * 60 * 1000));
            if (oneDayBefore > now) {
                reminders.push({
                    id: this.generateId(),
                    taskId: task.id,
                    taskTitle: task.title,
                    dueDate: task.dueDate,
                    reminderTime: oneDayBefore.toISOString(),
                    type: '1day',
                    shown: false
                });
            }
        }
        
        // Add new reminders
        this.reminders.push(...reminders);
        this.saveReminders();
    }

    isSameDay(date1, date2) {
        return date1.getFullYear() === date2.getFullYear() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getDate() === date2.getDate();
    }

    checkUpcomingReminders() {
        const now = new Date();
        
        this.reminders.forEach(reminder => {
            if (!reminder.shown && new Date(reminder.reminderTime) <= now) {
                this.showReminder(reminder);
                reminder.shown = true;
            }
        });
        
        // Save updated reminders
        this.saveReminders();
    }

    showReminder(reminder) {
        // Show browser notification if permission granted
        if (this.notificationPermission === 'granted') {
            new Notification(`TaskFlow Reminder`, {
                body: this.getReminderMessage(reminder),
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📋</text></svg>',
                tag: reminder.id
            });
        }
        
        // Show in-app reminder card
        this.showReminderCard(reminder);
    }

    getReminderMessage(reminder) {
        const dueTime = new Date(reminder.dueDate);
        const timeStr = dueTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        switch (reminder.type) {
            case '1day':
                return `"${reminder.taskTitle}" is due tomorrow at ${timeStr}`;
            case '1hour':
                return `"${reminder.taskTitle}" is due in 1 hour (${timeStr})`;
            case '30min':
                return `"${reminder.taskTitle}" is due in 30 minutes (${timeStr})`;
            case '1min':
                return `"${reminder.taskTitle}" is due in 1 minute (${timeStr})`;
            default:
                return `"${reminder.taskTitle}" reminder`;
        }
    }

    showReminderCard(reminder) {
        const reminderCard = document.createElement('div');
        reminderCard.className = 'reminder-card';
        reminderCard.innerHTML = `
            <div class="reminder-content">
                <div class="reminder-icon">
                    <i class="fas fa-bell"></i>
                </div>
                <div class="reminder-details">
                    <h4 class="reminder-title">Task Reminder</h4>
                    <p class="reminder-message">${this.getReminderMessage(reminder)}</p>
                    <div class="reminder-time">
                        <i class="fas fa-clock"></i>
                        ${new Date(reminder.dueDate).toLocaleString()}
                    </div>
                </div>
                <button class="reminder-close" onclick="app.reminderManager.closeReminderCard('${reminder.id}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        // Add to reminder container
        let container = document.getElementById('reminder-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'reminder-container';
            container.className = 'reminder-container';
            document.body.appendChild(container);
        }
        
        container.appendChild(reminderCard);
        
        // Auto-remove after 10 seconds if not manually closed
        setTimeout(() => {
            if (reminderCard.parentElement) {
                this.closeReminderCard(reminder.id);
            }
        }, 10000);
    }

    closeReminderCard(reminderId) {
        const card = document.querySelector(`[onclick*="${reminderId}"]`)?.closest('.reminder-card');
        if (card) {
            card.remove();
        }
    }

    removeTaskReminders(taskId) {
        this.reminders = this.reminders.filter(r => r.taskId !== taskId);
        this.saveReminders();
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

}

// ===== QUOTE MANAGER =====
class QuoteManager {
    constructor() {
        this.quotes = [
            { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
            { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
            { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
            { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
            { text: "The only limit to our realization of tomorrow is our doubts of today.", author: "Franklin D. Roosevelt" },
            { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
            { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
            { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
            { text: "What you get by achieving your goals is not as important as what you become by achieving your goals.", author: "Zig Ziglar" },
            { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
            { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
            { text: "The journey of a thousand miles begins with one step.", author: "Lao Tzu" },
            { text: "Success is walking from failure to failure with no loss of enthusiasm.", author: "Winston Churchill" },
            { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" },
            { text: "Dream big and dare to fail.", author: "Norman Vaughan" },
            { text: "Don't limit your challenges. Challenge your limits.", author: "Unknown" },
            { text: "Every expert was once a beginner.", author: "Robert T. Kiyosaki" },
            { text: "The only person you are destined to become is the person you decide to be.", author: "Ralph Waldo Emerson" },
            { text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.", author: "Ralph Waldo Emerson" },
            { text: "The best revenge is massive success.", author: "Frank Sinatra" },
            { text: "I find that the harder I work, the more luck I seem to have.", author: "Thomas Jefferson" },
            { text: "Success is not the key to happiness. Happiness is the key to success.", author: "Albert Schweitzer" },
            { text: "The only way to achieve the impossible is to believe it is possible.", author: "Charles Kingsleigh" },
            { text: "Don't be pushed around by the fears in your mind. Be led by the dreams in your heart.", author: "Roy T. Bennett" },
            { text: "The difference between ordinary and extraordinary is that little extra.", author: "Jimmy Johnson" },
            { text: "The only place where success comes before work is in the dictionary.", author: "Vidal Sassoon" },
            { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky" },
            { text: "The greatest glory in living lies not in never falling, but in rising every time we fall.", author: "Nelson Mandela" },
            { text: "Life is 10% what happens to you and 90% how you react to it.", author: "Charles R. Swindoll" },
            { text: "The mind is everything. What you think you become.", author: "Buddha" },
            { text: "The best way to predict the future is to create it.", author: "Peter Drucker" },
            { text: "Don't let yesterday take up too much of today.", author: "Will Rogers" },
            { text: "You are never too old to set another goal or to dream a new dream.", author: "C.S. Lewis" },
            { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
            { text: "It's not whether you get knocked down, it's whether you get up.", author: "Vince Lombardi" },
            { text: "The only person you should try to be better than is the person you were yesterday.", author: "Unknown" },
            { text: "Success is not about the destination, it's about the journey.", author: "Zig Ziglar" },
            { text: "The more you praise and celebrate your life, the more there is in life to celebrate.", author: "Oprah Winfrey" },
            { text: "Your attitude determines your direction.", author: "Unknown" },
            { text: "The only limit to your impact is your imagination and commitment.", author: "Tony Robbins" },
            { text: "Every day is a new beginning. Take a deep breath and start again.", author: "Unknown" },
            { text: "The best preparation for tomorrow is doing your best today.", author: "H. Jackson Brown Jr." },
            { text: "Don't wait for opportunity. Create it.", author: "George Bernard Shaw" },
            { text: "The only way to have a good day is to start it with a good attitude.", author: "Unknown" },
            { text: "Success is not just about making money. It's about making a difference.", author: "Unknown" },
            { text: "The greatest wealth is to live content with little.", author: "Plato" },
            { text: "What you do today can improve all your tomorrows.", author: "Ralph Marston" },
            { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins" },
            { text: "Don't count the days, make the days count.", author: "Muhammad Ali" },
            { text: "The best way to find yourself is to lose yourself in the service of others.", author: "Mahatma Gandhi" },
            { text: "Your life does not get better by chance, it gets better by change.", author: "Jim Rohn" }
        ];
        this.currentQuoteIndex = 0;
        this.quoteElement = null;
        this.authorElement = null;
        this.interval = null;
        this.init();
    }

    init() {
        this.quoteElement = document.getElementById('motivational-quote');
        this.authorElement = document.getElementById('quote-author');
        
        if (this.quoteElement && this.authorElement) {
            this.showCurrentQuote();
            this.startQuoteRotation();
            this.setupSwipeNavigation();
            // Wire previous/next buttons (ensure always attached)
            const prevBtn = document.getElementById('prev-quote-btn');
            const nextBtn = document.getElementById('next-quote-btn');
            if (prevBtn) prevBtn.onclick = () => { this.stopQuoteRotation(); this.showPreviousQuote(); this.startQuoteRotation(); };
            if (nextBtn) nextBtn.onclick = () => { this.stopQuoteRotation(); this.showNextQuote(); this.startQuoteRotation(); };
        }
    }

    showCurrentQuote() {
        const quote = this.quotes[this.currentQuoteIndex];
        
        // Fade out current quote
        this.quoteElement.classList.add('fade-out');
        this.authorElement.classList.add('fade-out');
        
        // Wait for fade out, then change content and fade in
        setTimeout(() => {
            this.quoteElement.textContent = quote.text;
            this.authorElement.textContent = `— ${quote.author}`;
            
            this.quoteElement.classList.remove('fade-out');
            this.authorElement.classList.remove('fade-out');
            this.quoteElement.classList.add('fade-in');
            this.authorElement.classList.add('fade-in');
            
            // Remove fade-in class after animation
            setTimeout(() => {
                this.quoteElement.classList.remove('fade-in');
                this.authorElement.classList.remove('fade-in');
            }, 300);
            
            this.updateNavigationButtons();
        }, 300);
    }

    startQuoteRotation() {
        this.interval = setInterval(() => {
            this.currentQuoteIndex = (this.currentQuoteIndex + 1) % this.quotes.length;
            this.showCurrentQuote();
        }, 7000); // Change every 7 seconds
    }

    stopQuoteRotation() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    showQuote(index) {
        if (index < 0 || index >= this.quotes.length) {
            return false;
        }
        
        this.currentQuoteIndex = index;
        const quote = this.quotes[this.currentQuoteIndex];
        
        // Fade out current quote
        this.quoteElement.classList.add('fade-out');
        this.authorElement.classList.add('fade-out');
        
        // Wait for fade out, then change content and fade in
        setTimeout(() => {
            this.quoteElement.textContent = quote.text;
            this.authorElement.textContent = `— ${quote.author}`;
            
            this.quoteElement.classList.remove('fade-out');
            this.authorElement.classList.remove('fade-out');
            this.quoteElement.classList.add('fade-in');
            this.authorElement.classList.add('fade-in');
            
            // Remove fade-in class after animation
            setTimeout(() => {
                this.quoteElement.classList.remove('fade-in');
                this.authorElement.classList.remove('fade-in');
            }, 300);
            
            this.updateNavigationButtons();
        }, 300);
        
        return true;
    }

    showNextQuote() {
        const nextIndex = (this.currentQuoteIndex + 1) % this.quotes.length;
        return this.showQuote(nextIndex);
    }

    showPreviousQuote() {
        const prevIndex = this.currentQuoteIndex === 0 ? this.quotes.length - 1 : this.currentQuoteIndex - 1;
        return this.showQuote(prevIndex);
    }



    updateNavigationButtons() {
        const prevBtn = document.getElementById('prev-quote-btn');
        const nextBtn = document.getElementById('next-quote-btn');
        
        if (prevBtn && nextBtn) {
            // Both buttons are always enabled since we can navigate in a loop
            prevBtn.disabled = false;
            nextBtn.disabled = false;
        }
    }

    setupSwipeNavigation() {
        const quoteContainer = document.querySelector('.quote-container');
        if (!quoteContainer) return;

        let startX = 0;
        let startY = 0;
        let endX = 0;
        let endY = 0;
        let isSwiping = false;

        // Touch events for mobile and touchscreen devices
        quoteContainer.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isSwiping = true;
        }, { passive: true });

        quoteContainer.addEventListener('touchmove', (e) => {
            if (!isSwiping) return;
            
            endX = e.touches[0].clientX;
            endY = e.touches[0].clientY;
        }, { passive: true });

        quoteContainer.addEventListener('touchend', (e) => {
            if (!isSwiping) return;
            
            const deltaX = startX - endX;
            const deltaY = startY - endY;
            const minSwipeDistance = 50; // Minimum distance for a swipe
            
            // Check if it's a horizontal swipe (not vertical)
            if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
                if (deltaX > 0) {
                    // Swipe left - go to next quote
                    this.showNextQuote();
                } else {
                    // Swipe right - go to previous quote
                    this.showPreviousQuote();
                }
            }
            
            isSwiping = false;
        }, { passive: true });

        // Mouse events for desktop touchscreen devices
        quoteContainer.addEventListener('mousedown', (e) => {
            startX = e.clientX;
            startY = e.clientY;
            isSwiping = true;
        });

        quoteContainer.addEventListener('mousemove', (e) => {
            if (!isSwiping) return;
            
            endX = e.clientX;
            endY = e.clientY;
        });

        quoteContainer.addEventListener('mouseup', (e) => {
            if (!isSwiping) return;
            
            const deltaX = startX - endX;
            const deltaY = startY - endY;
            const minSwipeDistance = 50; // Minimum distance for a swipe
            
            // Check if it's a horizontal swipe (not vertical)
            if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
                if (deltaX > 0) {
                    // Swipe left - go to next quote
                    this.showNextQuote();
                } else {
                    // Swipe right - go to previous quote
                    this.showPreviousQuote();
                }
            }
            
            isSwiping = false;
        });

        // Prevent text selection during swipe
        quoteContainer.addEventListener('selectstart', (e) => {
            if (isSwiping) {
                e.preventDefault();
            }
        });

        // Add visual feedback for swipe
        quoteContainer.style.cursor = 'grab';
        quoteContainer.addEventListener('mousedown', () => {
            quoteContainer.style.cursor = 'grabbing';
        });
        quoteContainer.addEventListener('mouseup', () => {
            quoteContainer.style.cursor = 'grab';
        });
    }
}

// ===== MAIN APP CLASS =====
class App {
    constructor() {
        this.categories = [];
        this.currentFilter = 'all';
        this.currentPriority = 'all';
        this.currentStatus = 'all';
        this.searchQuery = '';
        this.isSubmitting = false;
        this.authManager = new AuthManager();
        this.init();
    }

    async init() {
        // Check authentication first
        if (!this.checkAuthentication()) {
            return;
        }

        // Initialize theme
        this.initializeTheme();

        // Initialize app components
        this.ui = new UI();
        this.taskManager = new TaskManager();
        this.storage = new Storage();
        this.quoteManager = new QuoteManager();
        this.reminderManager = new ReminderManager();
        this.expiryInterval = null;
        
        // Load data and setup UI in parallel for faster initialization
        await this.loadData();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();

        // Start expired task cleanup loop
        this.startExpiredCleanup();
        
        // Initialize quote manager after UI is ready (non-blocking)
        setTimeout(() => {
            this.quoteManager.init();
        }, 0);
        
        // Show welcome toast only for first-time users
        this.checkFirstTimeUser();
        
        // Update user info display
        this.updateUserInfoDisplay();
    }

    checkAuthentication() {
        // Force reload user data from localStorage
        this.authManager.loadCurrentUser();
        const currentUser = this.authManager.currentUser;
        
        if (!currentUser) {
            
            // Clear any remaining data
            localStorage.removeItem('taskflow_current_user');
            sessionStorage.clear();
            window.location.href = 'login.html';
            return false;
        }
        
        // Verify user data is valid
        if (!currentUser.id || !currentUser.email) {
            localStorage.removeItem('taskflow_current_user');
            sessionStorage.clear();
            window.location.href = 'login.html';
            return false;
        }
        
        return true;
    }

    updateUserInfoDisplay() {
        const currentUser = this.authManager.currentUser;
        if (!currentUser) return;

        // Show user info section
        const userInfo = document.getElementById('userInfo');
        if (userInfo) {
            userInfo.style.display = 'flex';
        }

        // Update user name
        const userName = document.getElementById('userName');
        if (userName) {
            userName.textContent = currentUser.fullName || 'User';
        }

        // Update user email
        const userEmail = document.getElementById('userEmail');
        if (userEmail) {
            // Check if email should be hidden
            if (currentUser.hideEmail) {
                userEmail.style.display = 'none';
            } else {
                userEmail.style.display = 'block';
                userEmail.textContent = currentUser.email || 'user@example.com';
            }
        }

        // Update profile picture
        const headerProfileImg = document.getElementById('headerProfilePicture');
        const headerProfilePlaceholder = document.getElementById('headerProfilePlaceholder');
        
        if (currentUser.profilePicture) {
            if (headerProfileImg) {
                headerProfileImg.src = currentUser.profilePicture;
                headerProfileImg.style.display = 'block';
            }
            if (headerProfilePlaceholder) {
                headerProfilePlaceholder.style.display = 'none';
            }
        } else {
            if (headerProfileImg) {
                headerProfileImg.style.display = 'none';
            }
            if (headerProfilePlaceholder) {
                headerProfilePlaceholder.style.display = 'flex';
            }
        }
    }

    async loadData() {
        // Determine current user email for per-user data
        const currentUser = JSON.parse(localStorage.getItem('taskflow_current_user') || '{}');
        const userEmail = (currentUser && currentUser.email) ? currentUser.email : null;

        // Load user-specific tasks; migrate from global if needed
        this.taskManager.tasks = await this.storage.getTasks(userEmail);
        if ((this.taskManager.tasks || []).length === 0 && userEmail) {
            const globalTasks = await this.storage.getTasks();
            if ((globalTasks || []).length > 0) {
                this.taskManager.tasks = globalTasks;
                await this.storage.saveTasks(this.taskManager.tasks, userEmail);
                localStorage.removeItem('taskflow_tasks');
            }
        }
        
        // Load user-specific categories, fallback to default if none exist
        this.categories = await this.storage.getCategories(userEmail);
        
        // Schedule reminders for existing tasks
        this.taskManager.tasks.forEach(task => {
            this.reminderManager.scheduleRemindersForTask(task);
        });
        
        this.renderTasks();
        this.updateStats();
        this.updateCategoryList();
        this.updateCategoryDropdown();
    }

    // ===== EXPIRED TASK CLEANUP =====
    startExpiredCleanup() {
        // Run every minute
        if (this.expiryInterval) clearInterval(this.expiryInterval);
        this.expiryInterval = setInterval(() => this.cleanupExpiredTasks(), 60000);
        this.cleanupExpiredTasks();
        // Wire settings control
        const expiryInput = document.getElementById('settingsExpiryMinutes');
        if (expiryInput) {
            const saved = parseInt(localStorage.getItem('taskflow_expiry_minutes') || '0', 10);
            if (saved > 0) expiryInput.value = saved;
            expiryInput.addEventListener('change', () => {
                const val = Math.max(1, parseInt(expiryInput.value || '0', 10));
                if (!isFinite(val)) return;
                localStorage.setItem('taskflow_expiry_minutes', String(val));
                this.cleanupExpiredTasks();
            });
        }
    }

    isTaskExpired(task) {
        const minutes = parseInt(localStorage.getItem('taskflow_expiry_minutes') || '0', 10);
        if (!minutes || minutes <= 0) return false; // not expired if cleanup is disabled
        if (!task.dueDate || task.completed === true) return false; // not expired if no due date or completed
        
        const now = Date.now();
        const due = new Date(task.dueDate).getTime();
        const cutoffMs = minutes * 60 * 1000;
        
        return (now - due) > cutoffMs; // expired if older than threshold
    }

    cleanupExpiredTasks() {
        const minutes = parseInt(localStorage.getItem('taskflow_expiry_minutes') || '0', 10);
        if (!minutes || minutes <= 0) return; // disabled unless set
        const now = Date.now();
        const cutoffMs = minutes * 60 * 1000;
        const before = this.taskManager.tasks.length;
        this.taskManager.tasks = this.taskManager.tasks.filter(t => {
            if (!t.dueDate || t.completed === true) return true;
            const due = new Date(t.dueDate).getTime();
            return (now - due) <= cutoffMs; // keep if not older than threshold
        });
        const after = this.taskManager.tasks.length;
        if (after !== before) {
        const currentUser = JSON.parse(localStorage.getItem('taskflow_current_user') || '{}');
            const userEmail = (currentUser && currentUser.email) ? currentUser.email : null;
            if (userEmail) {
                this.storage.saveTasks(this.taskManager.tasks, userEmail);
            } else {
                this.storage.saveTasks(this.taskManager.tasks);
            }
            this.renderTasks();
            this.updateStats();
        }
    }

    async saveData() {
        const currentUser = JSON.parse(localStorage.getItem('taskflow_current_user') || '{}');
        const userEmail = (currentUser && currentUser.email) ? currentUser.email : null;
        await this.storage.saveTasks(this.taskManager.tasks, userEmail);
        await this.storage.saveCategories(this.categories, userEmail);
    }

    setupEventListeners() {
        document.getElementById('theme-toggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        document.getElementById('add-task-btn').addEventListener('click', () => {
            this.ui.openTaskModal();
        });

        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.handleTaskSubmit();
        });

        // Also prevent multiple clicks on submit button
        const submitButton = document.querySelector('#task-form button[type="submit"]');
        if (submitButton) {
            submitButton.addEventListener('click', (e) => {
                if (this.isSubmitting) {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                }
            });
        }

        // Cancel button
        document.getElementById('cancel-task-btn').addEventListener('click', () => {
            this.ui.closeTaskModalWithConfirmation();
        });

        document.getElementById('search-input').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.renderTasks();
        });

        document.getElementById('filter-status').addEventListener('change', (e) => {
            this.currentStatus = e.target.value;
            this.renderTasks();
        });

        document.getElementById('filter-priority').addEventListener('change', (e) => {
            this.currentPriority = e.target.value;
            this.renderTasks();
        });

        document.getElementById('add-subtask-btn').addEventListener('click', () => {
            this.ui.addSubtask();
        });


        // Category-related event listeners
        document.getElementById('add-category-btn').addEventListener('click', () => {
            this.ui.openCategoryModal();
        });

        document.getElementById('task-category').addEventListener('change', (e) => {
            if (e.target.value === 'custom') {
                this.ui.openCategoryModal();
                e.target.value = 'personal'; // Reset to default
            }
        });

        document.getElementById('category-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCategorySubmit();
        });

        // Color preset event listeners
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('color-preset')) {
                const color = e.target.dataset.color;
                document.getElementById('category-color').value = color;
                
                // Update active state
                document.querySelectorAll('.color-preset').forEach(preset => {
                    preset.classList.remove('active');
                });
                e.target.classList.add('active');
            }
        });

        this.ui.setupEventListeners();
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.ui.openTaskModal();
            }

            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('search-input').focus();
            }

            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.toggleTheme();
            }

            // Undo shortcut (Ctrl+Z)
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                this.triggerUndo();
            }
        });
    }

    triggerUndo() {
        // Find the most recent undo toast and trigger it
        const undoToast = document.querySelector('.undo-toast');
        if (undoToast) {
            const undoButton = undoToast.querySelector('.btn-undo');
            if (undoButton) {
                undoButton.click();
            }
        }
    }


    formatDueDateTime(dueDate) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const dueDateOnly = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
        
        // Format time
        const timeString = dueDate.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        });
        
        // Format date with smart labels
        let dateString;
        if (dueDateOnly.getTime() === today.getTime()) {
            dateString = 'Today';
        } else if (dueDateOnly.getTime() === tomorrow.getTime()) {
            dateString = 'Tomorrow';
        } else {
            // Check if it's within the next 7 days
            const daysDiff = Math.ceil((dueDateOnly - today) / (1000 * 60 * 60 * 24));
            if (daysDiff > 0 && daysDiff <= 7) {
                dateString = dueDate.toLocaleDateString([], { weekday: 'long' });
            } else {
                dateString = dueDate.toLocaleDateString([], { 
                    month: 'short', 
                    day: 'numeric',
                    year: dueDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
                });
            }
        }
        
        // Add time remaining for non-overdue tasks
        const timeRemaining = this.getTimeRemaining(dueDate);
        const timeRemainingText = timeRemaining ? ` (${timeRemaining})` : '';
        
        return `${dateString} at ${timeString}${timeRemainingText}`;
    }

    getTimeRemaining(dueDate) {
        const now = new Date();
        const diff = dueDate - now;
        
        if (diff <= 0) return null; // Overdue or due now
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hours > 24) {
            const days = Math.floor(hours / 24);
            return `${days} day${days !== 1 ? 's' : ''} left`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m left`;
        } else if (minutes > 0) {
            return `${minutes}m left`;
        } else {
            return 'Due now';
        }
    }

    formatCreatedTime(createdAt) {
        const createdDate = new Date(createdAt);
        const now = new Date();
        const diffInHours = Math.floor((now - createdDate) / (1000 * 60 * 60));
        const diffInDays = Math.floor(diffInHours / 24);
        
        if (diffInHours < 1) {
            const diffInMinutes = Math.floor((now - createdDate) / (1000 * 60));
            return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
        } else if (diffInHours < 24) {
            return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
        } else if (diffInDays < 7) {
            return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
        } else {
            return createdDate.toLocaleDateString([], { 
                month: 'short', 
                day: 'numeric',
                year: createdDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
            });
        }
    }

    initializeTheme() {
        const savedTheme = localStorage.getItem('taskflow_theme');
        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
        } else {
            // Default to dark theme if no preference is saved
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('taskflow_theme', 'dark');
        }
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('taskflow_theme', newTheme);
    }

    async handleTaskSubmit() {
        if (this.isSubmitting) {
            return;
        }
        
        this.isSubmitting = true;
        
        try {
            const form = document.getElementById('task-form');
            const formData = new FormData(form);
            
            const taskData = {
                title: formData.get('title'),
                description: formData.get('description'),
                priority: formData.get('priority'),
                category: formData.get('category'),
                dueDate: formData.get('dueDate') || null,
                notes: formData.get('notes'),
                subtasks: this.getSubtasksFromForm()
            };

            const taskId = formData.get('taskId');
            
            // If we have a task ID, we're editing an existing task
            if (taskId && taskId.trim() !== '') {
                // Find and update the existing task
                const taskIndex = this.taskManager.tasks.findIndex(t => t.id === taskId);
                
                if (taskIndex !== -1) {
                    // Update the existing task
                    const updatedTask = {
                        ...this.taskManager.tasks[taskIndex],
                        ...taskData,
                        updatedAt: new Date().toISOString()
                    };
                    this.taskManager.tasks[taskIndex] = updatedTask;
                    
                    // Reschedule reminders for the updated task
                    this.reminderManager.scheduleRemindersForTask(updatedTask);
                    
                    this.showToast('Task updated successfully!', 'success');
                } else {
                    this.showToast('Task not found', 'error');
                    return;
                }
            } else {
                // Create a new task
                const newTask = await this.taskManager.addTask(taskData);
                if (newTask) {
                    this.showToast('Task created successfully!', 'success');
                    // Schedule reminders for the new task
                    this.reminderManager.scheduleRemindersForTask(newTask);
                } else {
                    this.showToast('Failed to create task', 'error');
                    return;
                }
            }

            // Save data first, then update UI
            await this.saveData();
            
            // Update UI components
            this.renderTasks();
            this.updateStats();
            this.updateCategoryList(); // Update category counts
            
            // Close modal and reset form
            this.ui.closeTaskModal();
            this.ui.resetTaskForm();
            
        } catch (error) {
            console.error('Error in handleTaskSubmit:', error);
            this.showToast('An error occurred while saving the task', 'error');
        } finally {
            this.isSubmitting = false;
        }
    }

    getSubtasksFromForm() {
        const subtaskInputs = document.querySelectorAll('.subtask-input');
        const subtasks = [];
        
        subtaskInputs.forEach(input => {
            if (input.value.trim()) {
                subtasks.push({
                    id: this.ui.generateId(),
                    title: input.value.trim(),
                    completed: input.previousElementSibling.checked
                });
            }
        });
        
        return subtasks;
    }

    renderTasks() {
        const taskContainer = document.getElementById('task-container');
        let filteredTasks = this.taskManager.tasks;
        
        // Apply search filter
        if (this.searchQuery.trim()) {
            filteredTasks = this.taskManager.searchTasks(this.searchQuery);
        }

        // Apply category filter
        if (this.currentFilter !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.category === this.currentFilter);
        }

        if (this.currentStatus !== 'all') {
            filteredTasks = filteredTasks.filter(task => {
                if (this.currentStatus === 'completed') return task.completed;
                if (this.currentStatus === 'pending') return !task.completed;
                return true;
            });
        }

        if (this.currentPriority !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.priority === this.currentPriority);
        }

        filteredTasks = this.taskManager.sortTasks(filteredTasks, 'createdAt', 'desc');

        if (filteredTasks.length === 0) {
            taskContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No tasks found</h3>
                    <p>${this.searchQuery ? 'Try adjusting your search or filters' : 'Create your first task to get started!'}</p>
                    ${!this.searchQuery ? '<button class="btn btn-primary" onclick="app.ui.openTaskModal()">Add Task</button>' : ''}
                </div>
            `;
            return;
        }

        taskContainer.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');
    }

    createTaskHTML(task) {
        const category = this.categories.find(c => c.id === task.category);
        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
        const isOverdue = dueDate && dueDate < new Date() && !task.completed;
        const isExpired = this.isTaskExpired(task);
        
        const subtasksHTML = task.subtasks.length > 0 ? `
            <div class="task-subtasks">
                ${task.subtasks.map(subtask => `
                    <div class="subtask ${subtask.completed ? 'completed' : ''}">
                        <input type="checkbox" ${subtask.completed ? 'checked' : ''} ${isExpired ? 'disabled' : ''}
                               onchange="app.toggleSubtask('${task.id}', '${subtask.id}')">
                        <span>${subtask.title}</span>
                    </div>
                `).join('')}
            </div>
        ` : '';

        return `
            <div class="task-item ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''} ${isExpired ? 'expired' : ''}" 
                 data-task-id="${task.id}">
                <div class="task-content">
                    <div class="task-header">
                        <label class="task-checkbox">
                            <input type="checkbox" ${task.completed ? 'checked' : ''} ${(isOverdue || isExpired) ? 'disabled' : ''}
                                   onchange="app.toggleTask('${task.id}')">
                            <span class="checkmark"></span>
                        </label>
                        <div class="task-info">
                            <h3 class="task-title">${task.title}</h3>
                            ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
                        </div>
                        <div class="task-meta">
                            <span class="priority-badge priority-${task.priority}">${task.priority}</span>
                            ${category ? `<span class="category-badge" style="background-color: ${category.color}">${category.name}</span>` : ''}
                            ${isOverdue ? `<span class="category-badge" style="background-color: rgba(239,68,68,0.15); color: var(--danger-color)">Past Due</span>` : ''}
                        </div>
                    </div>
                    ${subtasksHTML}
                    ${task.notes ? `<div class="task-notes"><i class="fas fa-sticky-note"></i> ${task.notes}</div>` : ''}
                    <div class="task-timestamps">
                        <div class="task-created">
                            <i class="fas fa-clock"></i> Created: ${this.formatCreatedTime(task.createdAt)}
                        </div>
                        ${dueDate ? `<div class="task-due-date ${isOverdue ? 'overdue' : ''}">
                            <i class="fas fa-calendar"></i> Due: ${this.formatDueDateTime(dueDate)}
                        </div>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-icon" onclick="app.editTask('${task.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="app.duplicateTask('${task.id}')" title="Duplicate">
                        <i class="fas fa-copy"></i>
                    </button>
                    <button class="btn-icon" onclick="app.deleteTask('${task.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    async toggleTask(taskId) {
        // Prevent toggling overdue, incomplete tasks
        const current = this.taskManager.tasks.find(t => t.id === taskId);
        if (current) {
            const due = current.dueDate ? new Date(current.dueDate) : null;
            const overdue = due && due < new Date() && !current.completed;
            if (overdue) {
                this.showToast('Cannot complete a past due task.', 'error');
                return;
            }
        }

        const updatedTask = await this.taskManager.toggleTask(taskId);
        if (updatedTask) {
            await this.saveData();
            this.renderTasks();
            this.updateStats();
            
            // Show undo option if task was completed
            if (updatedTask.completed) {
                this.showUndoOption(taskId, updatedTask);
            } else {
                this.showToast('Task marked as pending', 'success');
            }
        }
    }

    showUndoOption(taskId, task) {
        // Remove any existing undo toasts
        const existingUndoToasts = document.querySelectorAll('.undo-toast');
        existingUndoToasts.forEach(toast => toast.remove());

        // Create undo toast
        const undoToast = document.createElement('div');
        undoToast.className = 'toast toast-success undo-toast';
        undoToast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-check-circle"></i>
                <span>Task completed!</span>
            </div>
            <button class="btn-undo" onclick="app.undoTaskCompletion('${taskId}')">
                <i class="fas fa-undo"></i>
                Undo
            </button>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toast-container');
        container.appendChild(undoToast);

        // Add countdown animation
        this.startUndoCountdown(undoToast, 8);

        // Auto-remove after 8 seconds
        setTimeout(() => {
            if (undoToast.parentElement) {
                undoToast.remove();
            }
        }, 8000);
    }

    startUndoCountdown(toastElement, duration) {
        const undoButton = toastElement.querySelector('.btn-undo');
        const originalText = undoButton.innerHTML;
        let timeLeft = duration;

        const countdown = setInterval(() => {
            timeLeft--;
            
            if (timeLeft <= 0) {
                clearInterval(countdown);
                return;
            }

            // Update button text with countdown
            undoButton.innerHTML = `
                <i class="fas fa-undo"></i>
                Undo (${timeLeft}s)
            `;
        }, 1000);

        // Clear countdown if toast is removed manually
        const observer = new MutationObserver(() => {
            if (!toastElement.parentElement) {
                clearInterval(countdown);
                observer.disconnect();
            }
        });
        observer.observe(toastElement.parentElement, { childList: true });
    }

    async undoTaskCompletion(taskId) {
        const task = this.taskManager.tasks.find(t => t.id === taskId);
        if (task && task.completed) {
            // Toggle the task back to incomplete
            const updatedTask = await this.taskManager.toggleTask(taskId);
            if (updatedTask) {
                await this.saveData();
                this.renderTasks();
                this.updateStats();
                this.showToast('Task undone!', 'info');
                
                // Remove the undo toast
                const undoToast = document.querySelector('.undo-toast');
                if (undoToast) {
                    undoToast.remove();
                }
            }
        }
    }

    async toggleSubtask(taskId, subtaskId) {
        const result = await this.taskManager.toggleSubtask(subtaskId);
        if (result) {
            await this.saveData();
            this.renderTasks();
            this.updateStats();
        }
    }

    async editTask(taskId) {
        const task = this.taskManager.tasks.find(t => t.id === taskId);
        if (task) {
            this.ui.openTaskModal(taskId, task);
        }
    }

    async duplicateTask(taskId) {
        const duplicatedTask = await this.taskManager.duplicateTask(taskId);
        if (duplicatedTask) {
            await this.saveData();
            this.renderTasks();
            this.showToast('Task duplicated successfully!', 'success');
        }
    }

    async deleteTask(taskId) {
        try {
            // Find the task to check its status
            const taskToDelete = this.taskManager.tasks.find(t => t.id === taskId);
            
            if (!taskToDelete) {
                this.showToast('Task not found', 'error');
                return;
            }

            // Check if task is overdue and incomplete
            const now = new Date();
            const dueDate = taskToDelete.dueDate ? new Date(taskToDelete.dueDate) : null;
            const isOverdue = dueDate && dueDate < now && !taskToDelete.completed;
            
            let confirmationMessage = 'Are you sure you want to delete this task?';
            let confirmationType = 'danger';
            
            if (isOverdue) {
                confirmationMessage = 'This task is overdue and incomplete. Are you sure you want to delete it?';
                confirmationType = 'warning';
            } else if (taskToDelete.completed) {
                confirmationMessage = 'This task is already completed. Are you sure you want to delete it?';
                confirmationType = 'info';
            }

            // Use custom confirmation modal
            const confirmed = await this.ui.showConfirmation(
                confirmationMessage,
                'Delete Task',
                confirmationType
            );
            
            if (confirmed) {
                const success = await this.taskManager.deleteTask(taskId);
                
                if (success) {
                    // Remove reminders for the deleted task
                    this.reminderManager.removeTaskReminders(taskId);
                    
                    await this.saveData();
                    this.renderTasks();
                    this.updateStats();
                    this.updateCategoryList(); // Update category counts
                    
                    // Show undo option for deletion
                    this.showDeleteUndoOption(taskToDelete);
                }
            }
        } catch (error) {
            console.error('Error in deleteTask:', error);
            this.showToast('Error deleting task', 'error');
        }
    }

    showDeleteUndoOption(deletedTask) {
        // Remove any existing undo toasts
        const existingUndoToasts = document.querySelectorAll('.undo-toast');
        existingUndoToasts.forEach(toast => toast.remove());

        // Create undo toast for deletion
        const undoToast = document.createElement('div');
        undoToast.className = 'toast toast-error undo-toast';
        undoToast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-trash"></i>
                <span>Task deleted</span>
            </div>
            <button class="btn-undo" onclick="app.undoTaskDeletion('${deletedTask.id}', '${encodeURIComponent(JSON.stringify(deletedTask))}')">
                <i class="fas fa-undo"></i>
                Undo
            </button>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toast-container');
        container.appendChild(undoToast);

        // Add countdown animation
        this.startUndoCountdown(undoToast, 10);

        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (undoToast.parentElement) {
                undoToast.remove();
            }
        }, 10000);
    }

    async undoTaskDeletion(taskId, taskDataString) {
        try {
            const taskData = JSON.parse(decodeURIComponent(taskDataString));
            
            // Restore the task
            const restoredTask = await this.taskManager.addTask(taskData);
            if (restoredTask) {
                // Restore the original ID
                restoredTask.id = taskId;
                
                await this.saveData();
                this.renderTasks();
                this.updateStats();
                this.updateCategoryList();
                this.showToast('Task restored!', 'success');
                
                // Remove the undo toast
                const undoToast = document.querySelector('.undo-toast');
                if (undoToast) {
                    undoToast.remove();
                }
            }
        } catch (error) {
            console.error('Error restoring task:', error);
            this.showToast('Error restoring task', 'error');
        }
    }

    updateStats() {
        const stats = this.taskManager.getTaskStats();
        
        document.getElementById('total-tasks').textContent = stats.total;
        document.getElementById('completed-tasks').textContent = stats.completed;
        document.getElementById('pending-tasks').textContent = stats.pending;
        document.getElementById('completion-rate').textContent = `${stats.completionRate}%`;
        
        // Update progress circle
        const progressCircle = document.querySelector('.progress-circle .progress');
        const progressText = document.querySelector('.progress-text');
        if (progressCircle) {
            const circumference = 2 * Math.PI * 35; // r=35
            const progress = (stats.completionRate / 100) * circumference;
            progressCircle.style.strokeDasharray = `${progress} ${circumference}`;
        }
        if (progressText) {
            progressText.textContent = `${stats.completionRate}%`;
        }
    }

    updateCategoryList() {
        const categoryList = document.getElementById('category-list');
        
        // Add "All Tasks" option at the beginning
        const allTasksHTML = `
            <li class="category-item all-tasks ${this.currentFilter === 'all' ? 'active' : ''}" onclick="app.filterByCategory('all')">
                <span class="category-color" style="background: linear-gradient(135deg, var(--primary-color), var(--secondary-color))"></span>
                <span class="category-name">All Tasks</span>
                <span class="category-count">${this.taskManager.tasks.length}</span>
            </li>
        `;
        
        // Add individual categories
        const categoriesHTML = this.categories.map(category => `
            <li class="category-item ${this.currentFilter === category.id ? 'active' : ''}" onclick="app.filterByCategory('${category.id}')">
                <span class="category-color" style="background-color: ${category.color}"></span>
                <span class="category-name">${category.name}</span>
                <span class="category-count">${this.taskManager.tasks.filter(t => t.category === category.id).length}</span>
            </li>
        `).join('');
        
        categoryList.innerHTML = allTasksHTML + categoriesHTML;
    }

    filterByCategory(categoryId) {
        this.currentFilter = categoryId;
        this.renderTasks();
        this.updateCategoryList(); // Update to show active state
    }


    async addCustomCategory(categoryData) {
        const newCategory = {
            id: this.generateCategoryId(),
            name: categoryData.name,
            color: categoryData.color,
            isCustom: true
        };

        this.categories.push(newCategory);
        await this.saveData();
        this.updateCategoryDropdown();
        this.updateCategoryList();
        this.showToast(`Category "${newCategory.name}" created successfully!`, 'success');
        return newCategory;
    }


    updateCategoryDropdown() {
        const categorySelect = document.getElementById('task-category');
        const currentValue = categorySelect.value;
        
        // Keep default categories and custom option
        const defaultOptions = [
            '<option value="personal">Personal</option>',
            '<option value="work">Work</option>',
            '<option value="shopping">Shopping</option>',
            '<option value="health">Health</option>',
            '<option value="learning">Learning</option>',
            '<option value="custom">+ Add Custom Category</option>'
        ];

        // Add custom categories
        const customCategories = this.categories
            .filter(cat => cat.isCustom)
            .map(cat => `<option value="${cat.id}">${cat.name}</option>`);

        categorySelect.innerHTML = defaultOptions.join('') + customCategories.join('');
        
        // Restore previous selection if it still exists
        if (currentValue && categorySelect.querySelector(`option[value="${currentValue}"]`)) {
            categorySelect.value = currentValue;
        }
    }

    generateCategoryId() {
        return 'custom_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    updateUserInfo() {
        const currentUser = this.storage.getCurrentUser();
        if (currentUser) {
            const userName = document.getElementById('user-name');
            const userAvatar = document.getElementById('user-avatar');
            
            if (userName) {
                userName.textContent = `${currentUser.firstName} ${currentUser.lastName}`;
            }
            
            if (userAvatar) {
                // Clear existing content
                userAvatar.innerHTML = '';
                
                // Check if user has a profile picture
                if (currentUser.profilePicture) {
                    const img = document.createElement('img');
                    img.src = currentUser.profilePicture;
                    img.alt = 'Profile Picture';
                    userAvatar.appendChild(img);
                } else {
                    // Show initials as fallback
                    const initials = `${currentUser.firstName.charAt(0)}${currentUser.lastName.charAt(0)}`.toUpperCase();
                    const span = document.createElement('span');
                    span.textContent = initials;
                    userAvatar.appendChild(span);
                }
            }
        }
    }

    async logout() {
        console.log('Logout method called');
        const confirmed = await this.ui.showConfirmation(
            'Are you sure you want to logout?',
            'Logout',
            'warning'
        );
        
        if (confirmed) {
            console.log('User confirmed logout');
            
            // Set logout flag to prevent authentication check interference
            sessionStorage.setItem('logging_out', 'true');
            
            // Clear user data immediately
            localStorage.removeItem('taskflow_current_user');
            document.cookie = 'taskflow_remember=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
            
            // Show success message
            this.showToast('Logged out successfully', 'success');
            
            // Redirect immediately without waiting for service worker unregistration
            console.log('Redirecting to login page...');
            window.location.href = 'login.html';
            
            // Unregister service worker in background (non-blocking)
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistration()
                    .then(registration => {
                        if (registration) {
                            return registration.unregister();
                        }
                    })
                    .then(() => console.log('Service worker unregistered'))
                    .catch(error => console.log('Service worker unregister failed:', error));
            }
        } else {
            console.log('User cancelled logout');
        }
    }

    // ===== QUOTE NAVIGATION METHODS =====
    showNextQuote() {
        if (this.quoteManager) {
            this.quoteManager.showNextQuote();
        }
    }

    showPreviousQuote() {
        if (this.quoteManager) {
            this.quoteManager.showPreviousQuote();
        }
    }

    async handleCategorySubmit() {
        const form = document.getElementById('category-form');
        const formData = new FormData(form);
        
        const categoryData = {
            name: formData.get('name').trim(),
            color: formData.get('color')
        };

        if (!categoryData.name) {
            this.showToast('Please enter a category name', 'error');
            return;
        }

        // Check if category name already exists
        const existingCategory = this.categories.find(cat => 
            cat.name.toLowerCase() === categoryData.name.toLowerCase()
        );
        
        if (existingCategory) {
            this.showToast('A category with this name already exists', 'error');
            return;
        }

        const newCategory = await this.addCustomCategory(categoryData);
        if (newCategory) {
            // Set the new category as selected in the task form
            const categorySelect = document.getElementById('task-category');
            categorySelect.value = newCategory.id;
        }

        this.ui.closeCategoryModal();
    }



    showToast(message, type = 'info') {
        this.ui.showToast(message, type);
    }

    checkFirstTimeUser() {
        const hasVisitedBefore = localStorage.getItem('taskflow_has_visited');
        
        if (!hasVisitedBefore) {
            // First time user - show welcome message
            setTimeout(() => {
                this.showToast('Welcome to TaskFlow! Start organizing your tasks!', 'success');
            }, 1000);
            
            // Mark as visited
            localStorage.setItem('taskflow_has_visited', 'true');
        }
    }

}


// ===== INITIALIZE APP =====
let app;
let ui;

document.addEventListener('DOMContentLoaded', () => {
    // Only initialize main app if we're not on auth pages
    if (!window.location.pathname.includes('login.html') && 
        !window.location.pathname.includes('signup.html') && 
        !window.location.pathname.includes('landing.html')) {
        
        app = new App();
        ui = app.ui;
        
        // Make app and ui globally available
        window.app = app;
        window.ui = ui;
    } else {
        // For auth pages, just make AuthManager available
        window.AuthManager = AuthManager;
        // Show logout success toast if flagged (non-blocking)
        try {
            const justLoggedOut = sessionStorage.getItem('taskflow_logged_out');
            if (justLoggedOut) {
                const mgr = window.authManager || new AuthManager();
                (mgr.ui || mgr).showToast?.('Logged out successfully', 'success');
                sessionStorage.removeItem('taskflow_logged_out');
            }
        } catch (_) {}
    }
    
});

// Cleanup when page is unloaded
window.addEventListener('beforeunload', () => {
    if (app) {
        if (app.quoteManager) {
        app.quoteManager.stopQuoteRotation();
        }
        if (app.reminderManager && app.reminderManager.checkInterval) {
            clearInterval(app.reminderManager.checkInterval);
        }
    }
});

// ===== AUTHENTICATION MANAGER =====
class AuthManager {
    constructor() {
        this.currentUser = null;
        // Don't auto-initialize, let pages control when to init
    }

    init() {
        this.loadCurrentUser();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Sign up form
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => this.handleSignup(e));
        } else {
        }

        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        } else {
        }

        // Profile modal
        this.setupProfileModalListeners();

        // Settings sheet open/close
        document.addEventListener('click', (e) => {
            if (e.target.closest('#openSettingsModal')) {
                e.preventDefault();
                this.openSettingsSheet();
            }
            if (e.target.closest('#closeSettingsModal')) {
                e.preventDefault();
                this.closeSettingsSheet();
            }
        });

        // Outside click to close
        document.addEventListener('click', (e) => {
            const sheet = document.getElementById('settingsSheet');
            if (!sheet) return;
            if (sheet.classList.contains('show')) {
                if (!e.target.closest('.settings-modal-content') && !e.target.closest('#openSettingsModal')) {
                    this.closeSettingsSheet();
                }
            }
        });

        // ESC to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeSettingsSheet();
        });
    }

    // ===== USER REGISTRATION =====
    async handleSignup(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const userData = {
            fullName: formData.get('fullName').trim(),
            email: formData.get('email').trim().toLowerCase(),
            password: formData.get('password'),
            confirmPassword: formData.get('confirmPassword')
        };


        // Clear previous errors
        this.clearErrors();

        // Validate inputs
        const validation = this.validateSignupData(userData);
        if (!validation.isValid) {
            this.showErrors(validation.errors);
            return;
        }

        // Check if email already exists
        if (this.emailExists(userData.email)) {
            this.showError('emailError', 'This email is already registered. Please use a different email or try signing in instead.');
            return;
        }

        try {
            // Create user account
            const user = await this.createUser(userData);
            
            // Show success message
            this.showToast('Account created successfully! Welcome to TaskFlow!', 'success');
            
            // Clear form
            e.target.reset();
            
            // Redirect to main app
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
            
        } catch (error) {
            console.error('Signup error:', error);
            if (error.message.includes('already exists')) {
                this.showError('emailError', error.message);
            } else {
                this.showToast(error.message || 'Signup failed. Please try again.', 'error');
            }
            // Don't clear form on error - keep user data
        }
    }

    validateSignupData(data) {
        const errors = {};

        // Full name validation - more lenient
        if (!data.fullName || data.fullName.trim().length < 1) {
            errors.fullNameError = 'Please enter your name';
        }

        // Email validation - more lenient
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!data.email || !emailRegex.test(data.email)) {
            errors.emailError = 'Please enter a valid email address';
        }

        // Password validation - more lenient
        if (!data.password || data.password.length < 4) {
            errors.passwordError = 'Password must be at least 4 characters';
        }

        // Confirm password validation
        if (data.password !== data.confirmPassword) {
            errors.confirmPasswordError = 'Passwords do not match';
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }

    // ===== USER LOGIN =====
    async handleLogin(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const loginData = {
            email: formData.get('email').trim().toLowerCase(),
            password: formData.get('password'),
            rememberMe: formData.get('rememberMe') === 'on'
        };


        // Clear previous errors
        this.clearErrors();

        // Validate inputs
        if (!loginData.email && !loginData.password) {
            this.showError('emailError', 'Please enter your email');
            this.showError('passwordError', 'Please enter your password');
            return;
        } else if (!loginData.email) {
            this.showError('emailError', 'Please enter your email');
            return;
        } else if (!loginData.password) {
            this.showError('passwordError', 'Please enter your password');
            return;
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(loginData.email)) {
            this.showError('emailError', 'Please enter a valid email address');
            return;
        }

        try {
            // Authenticate user
            const user = await this.authenticateUser(loginData);
            
            // Set remember me if checked
            if (loginData.rememberMe) {
                this.setRememberMeCookie();
            }
            
            // Show success message
            this.showToast(`Welcome back, ${user.fullName}!`, 'success');
            
            // Clear form
            e.target.reset();
            
            // Redirect to main app
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
            
        } catch (error) {
            console.error('Login error:', error);
            
            // Show specific error messages
            if (error.message.includes('User not found')) {
                this.showError('emailError', 'No account found with this email. Please check your email or sign up for a new account.');
            } else if (error.message.includes('Incorrect password')) {
                this.showError('passwordError', 'Incorrect password. Please try again.');
            } else {
                this.showError('emailError', 'Login failed. Please try again.');
            }
        }
    }

    // ===== USER MANAGEMENT =====
    createUser(userData) {
        return new Promise((resolve, reject) => {
            try {
                console.log('🔧 Creating user with data:', userData);
                
                // Normalize email
                const normalizedEmail = (userData.email || '').toLowerCase().trim();
                
                // Check if email already exists
                const users = this.getAllUsers();
                const existingUser = Object.values(users).find(u => u.email === normalizedEmail);
                
                if (existingUser) {
                    console.log('❌ Email already exists:', normalizedEmail);
                    reject(new Error('An account with this email already exists. Please use a different email or try signing in.'));
                    return;
                }
                
                // Ensure we have valid data
                const userId = this.generateUserId();
                const hashedPassword = this.hashPassword(userData.password || 'default123');
                
                const user = {
                    id: userId,
                    fullName: (userData.fullName || 'User').trim(),
                    email: normalizedEmail,
                    password: hashedPassword,
                    profilePicture: null,
                    createdAt: new Date().toISOString(),
                    lastLogin: new Date().toISOString()
                };

                console.log('👤 New user object:', user);

                // Save user to localStorage
                users[userId] = user;
                localStorage.setItem('taskflow_users', JSON.stringify(users));
                
                console.log('💾 Users saved to localStorage:', users);

                // Set as current user
                this.setCurrentUser(user);
                
                // Simple verification - just check if localStorage was set
                try {
                    const storedData = localStorage.getItem('taskflow_users');
                    if (!storedData) {
                        throw new Error('localStorage write failed');
                    }
                    
                    const parsedData = JSON.parse(storedData);
                    if (!parsedData[userId]) {
                        throw new Error('User not found in stored data');
                    }
                    
                    console.log('✅ User created and saved successfully');
                    resolve(user);
                } catch (verifyError) {
                    console.error('❌ Verification failed:', verifyError);
                    reject(new Error('Failed to save user data. Please try again.'));
                }
            } catch (error) {
                console.error('❌ Create user error:', error);
                reject(error);
            }
        });
    }

    authenticateUser(loginData) {
        return new Promise((resolve, reject) => {
            try {
                console.log('🔐 Authenticating user:', loginData.email);
                
                const users = this.getAllUsers();
                console.log('👥 All users:', users);
                
                // Normalize email for comparison
                const normalizedEmail = loginData.email.toLowerCase().trim();
                const user = Object.values(users).find(u => u.email === normalizedEmail);
                
                if (!user) {
                    console.log('❌ User not found:', normalizedEmail);
                    reject(new Error('User not found. Please check your email or sign up for a new account.'));
                    return;
                }
                
                console.log('👤 Found user:', user);
                
                if (!this.verifyPassword(loginData.password, user.password)) {
                    console.log('❌ Password verification failed');
                    reject(new Error('Incorrect password. Please try again.'));
                    return;
                }
                
                console.log('✅ Password verified');
                
                // Update last login
                user.lastLogin = new Date().toISOString();
                users[user.id] = user;
                localStorage.setItem('taskflow_users', JSON.stringify(users));
                
                // Set as current user
                this.setCurrentUser(user);
                console.log('✅ User authenticated and set as current user');
                resolve(user);
                
            } catch (error) {
                console.error('❌ Authentication error:', error);
                reject(new Error('Login failed. Please try again.'));
            }
        });
    }

    // ===== SESSION MANAGEMENT =====
    setCurrentUser(user) {
        this.currentUser = user;
        localStorage.setItem('taskflow_current_user', JSON.stringify(user));
        
    }

    loadCurrentUser() {
        try {
            const userData = localStorage.getItem('taskflow_current_user');
            if (userData) {
                this.currentUser = JSON.parse(userData);
                
                // Ensure we have valid user data
                if (!this.currentUser.fullName || this.currentUser.fullName === 'undefined') {
                    console.warn('Invalid user data, attempting to fix...');
                    // Try to get user from the users database
                    const users = this.getAllUsers();
                    const userFromDb = Object.values(users).find(u => u.email === this.currentUser.email);
                    if (userFromDb && userFromDb.fullName) {
                        this.currentUser.fullName = userFromDb.fullName;
                        this.setCurrentUser(this.currentUser);
                    }
                }
            }
        } catch (error) {
            console.error('Error loading current user:', error);
            this.currentUser = null;
        }
    }

    logout() {
        // Clear all user data
        this.currentUser = null;
        localStorage.removeItem('taskflow_current_user');
        localStorage.removeItem('taskflow_remember_me');
        this.removeRememberMeCookie();
        
        // Clear any cached data
        sessionStorage.clear();
        
        // Mark logout to show feedback on the next page without delaying redirect
        sessionStorage.setItem('taskflow_logged_out', '1');

        // Immediate redirect to prevent any race conditions
        window.location.href = 'login.html';
    }

    showLogoutConfirmation() {
        const modal = document.getElementById('logout-confirmation-modal');
        if (modal) {
            // Show modal
            modal.setAttribute('aria-hidden', 'false');
            modal.classList.add('show');
            document.body.classList.add('modal-open');
            
            // Set up event listeners
            const cancelBtn = document.getElementById('logout-cancel');
            const confirmBtn = document.getElementById('logout-confirm');
            
            const handleCancel = () => {
                this.hideLogoutModal();
            };
            
            const handleConfirm = () => {
                this.hideLogoutModal();
                this.logout();
            };
            
            // Remove existing listeners
            cancelBtn.removeEventListener('click', handleCancel);
            confirmBtn.removeEventListener('click', handleConfirm);
            
            // Add new listeners
            cancelBtn.addEventListener('click', handleCancel);
            confirmBtn.addEventListener('click', handleConfirm);
            
            // Focus on cancel button for accessibility
        setTimeout(() => {
                cancelBtn.focus();
            }, 100);
        }
    }

    hideLogoutModal() {
        const modal = document.getElementById('logout-confirmation-modal');
        if (modal) {
            modal.setAttribute('aria-hidden', 'true');
            modal.classList.remove('show');
            document.body.classList.remove('modal-open');
        }
    }

    // ===== USER DATA MANAGEMENT =====
    getAllUsers() {
        try {
            const raw = localStorage.getItem('taskflow_users');
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            // Migrate legacy array format (e.g., []) to object keyed by user.id
            if (Array.isArray(parsed)) {
                const normalized = {};
                parsed.forEach((u) => {
                    if (u && typeof u === 'object' && u.id) {
                        normalized[u.id] = u;
                    }
                });
                localStorage.setItem('taskflow_users', JSON.stringify(normalized));
                return normalized;
            }
            if (parsed && typeof parsed === 'object') {
                return parsed;
            }
            return {};
        } catch (error) {
            console.error('Error loading users:', error);
            return {};
        }
    }

    emailExists(email) {
        const users = this.getAllUsers();
        return Object.values(users).some(user => user.email === email);
    }

    updateUserProfile(updates) {
        if (!this.currentUser) return false;

        try {
            const users = this.getAllUsers();
            const updatedUser = { ...this.currentUser, ...updates };
            
            users[this.currentUser.id] = updatedUser;
            localStorage.setItem('taskflow_users', JSON.stringify(users));
            
            this.setCurrentUser(updatedUser);
            return true;
        } catch (error) {
            console.error('Error updating user profile:', error);
            return false;
        }
    }

    // ===== PROFILE PICTURE MANAGEMENT =====
    async handleProfilePictureUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            this.showToast('Please select a valid image file', 'error');
            return;
        }

        // Validate file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            this.showToast('Image size must be less than 2MB', 'error');
            return;
        }

        try {
            const base64 = await this.fileToBase64(file);
            const success = this.updateUserProfile({ profilePicture: base64 });
            
            if (success) {
                this.showToast('Profile picture updated successfully', 'success');
                this.updateProfilePictureDisplay();
            } else {
                this.showToast('Failed to update profile picture', 'error');
            }
        } catch (error) {
            console.error('Error uploading profile picture:', error);
            this.showToast('Failed to upload profile picture', 'error');
        }
    }

    removeProfilePicture() {
        const success = this.updateUserProfile({ profilePicture: null });
        
        if (success) {
            this.showToast('Profile picture removed successfully', 'success');
            this.updateProfilePictureDisplay();
        } else {
            this.showToast('Failed to remove profile picture', 'error');
        }
    }

    fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    }

    updateProfilePictureDisplay() {
        const profileImg = document.getElementById('profilePicture');
        const placeholder = document.getElementById('profilePicturePlaceholder');
        
        if (this.currentUser && this.currentUser.profilePicture) {
            if (profileImg) {
                profileImg.src = this.currentUser.profilePicture;
                profileImg.style.display = 'block';
            }
            if (placeholder) {
                placeholder.style.display = 'none';
            }
        } else {
            if (profileImg) {
                profileImg.style.display = 'none';
            }
            if (placeholder) {
                placeholder.style.display = 'flex';
            }
        }
        
        // Also update the header profile picture
        this.updateUserInfoDisplay();
    }

    // ===== EMAIL VALIDATION =====
    validateEmailExists(event) {
        const email = event.target.value.toLowerCase().trim();
        if (!email) {
            this.clearFieldError(event.target);
            return;
        }

        // Basic email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showFieldError(event.target, 'Please enter a valid email address');
            return;
        }

        const users = this.getAllUsers();
        const existingUser = Object.values(users).find(u => u.email === email);
        
        if (existingUser) {
            this.showFieldError(event.target, 'This email is already registered. Please use a different email or try signing in instead.');
        } else {
            this.clearFieldError(event.target);
        }
    }

    showFieldError(field, message) {
        const errorElement = field.parentNode.querySelector('.error-message');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
        field.style.borderColor = '#ef4444';
    }

    clearFieldError(field) {
        const errorElement = field.parentNode.querySelector('.error-message');
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
        field.style.borderColor = '';
    }

    // ===== PROFILE MODAL =====
    setupProfileModalListeners() {
        // Profile picture upload
        const profilePictureInput = document.getElementById('profilePictureInput');
        if (profilePictureInput) {
            profilePictureInput.addEventListener('change', (e) => this.handleProfilePictureUpload(e));
        }

        // Email validation for signup (disable on-type/blur feedback to avoid noisy UI)
        const emailInput = document.getElementById('email');
        if (emailInput) {
            emailInput.addEventListener('input', (e) => this.clearFieldError(e.target));
        }

        // Remove profile picture
        const removePictureBtn = document.getElementById('removePictureBtn');
        if (removePictureBtn) {
            removePictureBtn.addEventListener('click', () => this.removeProfilePicture());
        }

        // Close modal
        const closeModalBtn = document.getElementById('closeProfileModal');
        if (closeModalBtn) {
            // Remove any existing event listeners to prevent duplicates
            closeModalBtn.removeEventListener('click', this.handleCloseModal);
            
            // Add the new event listener
            this.handleCloseModal = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.closeProfileModal();
            };
            
            closeModalBtn.addEventListener('click', this.handleCloseModal);
        }

        // Close modal on backdrop click
        const modal = document.getElementById('profileModal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeProfileModal();
                }
            });
        }

        // Profile Save button
        const saveBtn = document.getElementById('profileSaveBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.saveProfileAndClose();
            });
        }

        // Handle window resize to ensure scrolling works
        window.addEventListener('resize', () => {
            const profileModal = document.getElementById('profileModal');
            if (profileModal && profileModal.classList.contains('show')) {
                this.forceModalScrolling();
            }
        });

        // Escape key support
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const profileModal = document.getElementById('profileModal');
                if (profileModal && profileModal.classList.contains('show')) {
                    this.closeProfileModal();
                }
            }
        });
    }

    openProfileModal() {
        const modal = document.getElementById('profileModal');
        if (modal) {
            // Ensure event listeners are set up
            this.setupProfileModalListeners();
            
            this.updateProfilePictureDisplay();
            this.loadUserProfileData();
            modal.classList.add('show');
            
            // Force scrolling to work
            setTimeout(() => {
                this.forceModalScrolling();
            }, 100);
        }
    }

    forceModalScrolling() {
        const modalBody = document.querySelector('.profile-modal-body');
        if (!modalBody) {
            console.error('Modal body not found');
            return;
        }

        console.log('Forcing modal scrolling...');

        // Set explicit styles to ensure scrolling works
        modalBody.style.setProperty('overflow-y', 'auto', 'important');
        modalBody.style.setProperty('overflow-x', 'hidden', 'important');
        modalBody.style.setProperty('max-height', 'calc(80vh - 100px)', 'important');
        modalBody.style.setProperty('min-height', '200px', 'important');
        modalBody.style.setProperty('height', 'auto', 'important');
        modalBody.style.setProperty('position', 'relative', 'important');
        modalBody.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important');
        modalBody.style.setProperty('scrollbar-width', 'thin', 'important');
        
        // Force layout recalculation
        modalBody.offsetHeight;
        
        // Test scrolling
        const canScroll = modalBody.scrollHeight > modalBody.clientHeight;
        console.log(`Scrolling test - ScrollHeight: ${modalBody.scrollHeight}, ClientHeight: ${modalBody.clientHeight}, CanScroll: ${canScroll}`);
        
        if (canScroll) {
            console.log('Modal scrolling is working');
        } else {
            console.log('Modal scrolling not needed - content fits');
        }
    }

    closeProfileModal() {
        const modal = document.getElementById('profileModal');
        if (modal) {
            // Remove the show class to hide the modal
            modal.classList.remove('show');
            
            // Also remove from body if it exists
            document.body.classList.remove('modal-open');
        }
    }

    saveProfileAndClose() {
        if (!this.currentUser) {
            this.closeProfileModal();
            return;
        }

        // Collect values
        const nameInput = document.getElementById('profileName');
        const emailInput = document.getElementById('profileEmail');
        const privacyToggle = document.getElementById('privacyEmailToggle');

        const updates = {};

        // Name
        if (nameInput) {
            const newName = (nameInput.value || '').trim();
            if (newName && newName !== this.currentUser.fullName) {
                updates.fullName = newName;
            }
        }

        // Email
        if (emailInput) {
            const newEmail = (emailInput.value || '').trim().toLowerCase();
            if (newEmail && newEmail !== this.currentUser.email) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(newEmail)) {
                    this.showToast('Invalid email format.', 'error');
                    return;
                }
                if (this.emailExists(newEmail)) {
                    this.showToast('Account already exists.', 'error');
                    return;
                }
                updates.email = newEmail;
            }
        }

        // Privacy
        if (privacyToggle) {
            const hide = !!privacyToggle.checked;
            if (hide !== !!this.currentUser.hideEmail) {
                updates.hideEmail = hide;
            }
        }

        // Apply updates
        if (Object.keys(updates).length > 0) {
            const success = this.updateUserProfile(updates);
            if (!success) {
                this.showToast('Failed to save changes. Please try again.', 'error');
                return;
            }
            this.updateUserInfoDisplay();
            this.showToast('Profile updated', 'success');
        }

        this.closeProfileModal();
    }

    loadUserProfileData() {
        if (!this.currentUser) return;

        // Update profile picture display
        this.updateProfilePictureDisplay();

        // Load user name
        const nameInput = document.getElementById('profileName');
        if (nameInput) {
            nameInput.value = this.currentUser.fullName;
        }

        // Load user email
        const emailInput = document.getElementById('profileEmail');
        if (emailInput) {
            emailInput.value = this.currentUser.email;
        }

        // Load privacy toggle
        const privacyToggle = document.getElementById('privacyEmailToggle');
        if (privacyToggle) {
            privacyToggle.checked = !!this.currentUser.hideEmail;
        }
    }

    updateProfileName() {
        const nameInput = document.getElementById('profileName');
        if (!nameInput || !this.currentUser) return;

        const newName = nameInput.value.trim();
        if (newName && newName !== this.currentUser.fullName) {
            const success = this.updateUserProfile({ fullName: newName });
            
            if (success) {
                this.showToast('Name updated successfully', 'success');
                this.updateUserInfoDisplay();
            } else {
                this.showToast('Failed to update name', 'error');
            }
        }
    }

    updateUserInfoDisplay() {
        
        // Update user info in header
        const userNameElement = document.getElementById('userName');
        if (userNameElement && this.currentUser) {
            const displayName = this.currentUser.fullName || 'User';
            userNameElement.textContent = displayName;
        } else {
        }

        // Update user email in header
        const userEmailElement = document.getElementById('userEmail');
        if (userEmailElement && this.currentUser) {
            // Check if email should be hidden
            if (this.currentUser.hideEmail) {
                userEmailElement.style.display = 'none';
            } else {
                userEmailElement.style.display = 'block';
                userEmailElement.textContent = this.currentUser.email || 'user@example.com';
            }
        }

        // Update profile picture in header
        const headerProfileImg = document.getElementById('headerProfilePicture');
        const headerProfilePlaceholder = document.getElementById('headerProfilePlaceholder');
        
        if (this.currentUser && this.currentUser.profilePicture) {
        if (headerProfileImg) {
                headerProfileImg.src = this.currentUser.profilePicture;
                headerProfileImg.style.display = 'block';
            }
            if (headerProfilePlaceholder) {
                headerProfilePlaceholder.style.display = 'none';
            }
        } else {
            if (headerProfileImg) {
                headerProfileImg.style.display = 'none';
            }
            if (headerProfilePlaceholder) {
                headerProfilePlaceholder.style.display = 'flex';
            }
        }
    }

    // ===== SETTINGS SHEET LOGIC =====
    openSettingsSheet() {
        const sheet = document.getElementById('settingsSheet');
        if (!sheet) return;
        // Populate fields from current user
        if (this.currentUser) {
            const nameDisplay = document.getElementById('settingsNameDisplay');
            const emailDisplay = document.getElementById('settingsEmailDisplay');
            const nameInput = document.getElementById('settingsName');
            const emailInput = document.getElementById('settingsEmail');
            const avatarImg = document.getElementById('settingsAvatarImg');

            if (nameDisplay) nameDisplay.textContent = this.currentUser.fullName || 'User';
            if (emailDisplay) emailDisplay.textContent = this.currentUser.email || '';
            if (nameInput) nameInput.value = this.currentUser.fullName || '';
            if (emailInput) emailInput.value = this.currentUser.email || '';

            if (avatarImg) {
                if (this.currentUser.profilePicture) {
                    avatarImg.src = this.currentUser.profilePicture;
                    avatarImg.style.display = 'block';
                } else {
                    avatarImg.style.display = 'none';
                }
            }
        }

        // Theme select init
        const themeSelect = document.getElementById('settingsThemeModal');
        if (themeSelect) {
            const savedTheme = localStorage.getItem('taskflow_theme') || 'system';
            themeSelect.value = savedTheme;
            themeSelect.onchange = () => {
                const value = themeSelect.value;
                if (value === 'system') {
                    document.documentElement.removeAttribute('data-theme');
                    localStorage.removeItem('taskflow_theme');
                } else {
                    document.documentElement.setAttribute('data-theme', value);
                    localStorage.setItem('taskflow_theme', value);
                }
            };
        }

        // Picture upload/remove
        const avatarInput = document.getElementById('settingsAvatarInput');
        if (avatarInput) {
            avatarInput.onchange = async (ev) => {
                const file = ev.target.files && ev.target.files[0];
                if (!file) return;
                if (!file.type.startsWith('image/')) return this.showToast('Select a valid image', 'error');
                if (file.size > 2 * 1024 * 1024) return this.showToast('Image must be < 2MB', 'error');
                const reader = new FileReader();
                reader.onload = () => {
                    const base64 = reader.result;
                    this.authManager.updateUserProfile({ profilePicture: base64 });
                    this.updateUserInfoDisplay();
                    this.openSettingsSheet(); // refresh preview
                    this.showToast('Profile picture updated', 'success');
                };
                reader.readAsDataURL(file);
            };
        }
        const removeBtn = document.getElementById('settingsAvatarRemove');
        if (removeBtn) {
            removeBtn.onclick = () => {
                this.authManager.updateUserProfile({ profilePicture: null });
                this.updateUserInfoDisplay();
                this.openSettingsSheet();
                this.showToast('Profile picture removed', 'success');
            };
        }

        // Primary actions
        const saveBtn = document.getElementById('settingsSave');
        if (saveBtn) {
            saveBtn.onclick = () => {
                const name = (document.getElementById('settingsName')?.value || '').trim();
                const email = (document.getElementById('settingsEmail')?.value || '').trim().toLowerCase();
                const updates = {};
                if (name && name !== this.currentUser.fullName) updates.fullName = name;
                if (email && email !== this.currentUser.email) {
                    const rx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!rx.test(email)) { this.showToast('Invalid email format', 'error'); return; }
                    if (this.authManager.emailExists(email)) { this.showToast('Account already exists.', 'error'); return; }
                    updates.email = email;
                }
                if (Object.keys(updates).length) {
                    const ok = this.authManager.updateUserProfile(updates);
                    if (ok) { this.updateUserInfoDisplay(); this.showToast('Profile updated', 'success'); }
                }
                this.closeSettingsSheet();
            };
        }
        const resetBtn = document.getElementById('settingsResetTasks');
        if (resetBtn) resetBtn.onclick = () => this.authManager.resetTasksWithConfirm?.();
        const delBtn = document.getElementById('settingsDeleteAccount');
        if (delBtn) delBtn.onclick = () => this.authManager.deleteAccountWithConfirm?.();
        const logoutBtn = document.getElementById('settingsLogout');
        if (logoutBtn) logoutBtn.onclick = () => this.authManager.showLogoutConfirmation();

        sheet.classList.add('show');
    }

    closeSettingsSheet() {
        const sheet = document.getElementById('settingsSheet');
        if (sheet) sheet.classList.remove('show');
    }

    // ===== UTILITY FUNCTIONS =====
    generateUserId() {
        return 'user_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    hashPassword(password) {
        // Simple hash function (in production, use a proper hashing library)
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return hash.toString();
    }

    verifyPassword(password, hashedPassword) {
        return this.hashPassword(password) === hashedPassword;
    }

    setRememberMeCookie() {
        const expires = new Date();
        expires.setTime(expires.getTime() + (30 * 24 * 60 * 60 * 1000)); // 30 days
        document.cookie = `taskflow_remember_me=true; expires=${expires.toUTCString()}; path=/`;
    }

    removeRememberMeCookie() {
        document.cookie = 'taskflow_remember_me=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    }

    // ===== ERROR HANDLING =====
    clearErrors() {
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.textContent = '';
        });
    }

    showErrors(errors) {
        Object.keys(errors).forEach(fieldId => {
            this.showError(fieldId, errors[fieldId]);
        });
    }

    showError(fieldId, message) {
        const errorElement = document.getElementById(fieldId);
        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    showToast(message, type = 'info') {
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this.getToastIcon(type)}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        // Add to container
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        container.appendChild(toast);

        // Auto-remove after 5 seconds
    setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }

    getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
}

// ===== GLOBAL FUNCTIONS =====
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const toggle = field.parentElement.querySelector('.password-toggle i');
    
    if (field.type === 'password') {
        field.type = 'text';
        toggle.classList.remove('fa-eye');
        toggle.classList.add('fa-eye-slash');
    } else {
        field.type = 'password';
        toggle.classList.remove('fa-eye-slash');
        toggle.classList.add('fa-eye');
    }
}

// Make AuthManager globally available
window.AuthManager = AuthManager;

// ===== AUTH PAGES INITIALIZATION =====
// Initialize AuthManager on auth pages (signup/login)
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on an auth page
    const isAuthPage = document.getElementById('signupForm') || document.getElementById('loginForm');
    
    if (isAuthPage) {
        console.log('🔧 Initializing AuthManager for auth page');
        
        // Create and initialize AuthManager
        const authManager = new AuthManager();
        authManager.init();
        
        // Make it globally available
        window.authManager = authManager;
        
        console.log('✅ AuthManager initialized for auth page');

        // --- Prevent browser autofill from pre-populating auth inputs ---
        const preventAutofill = () => {
            const forms = [
                document.getElementById('loginForm'),
                document.getElementById('signupForm')
            ].filter(Boolean);

            forms.forEach((form) => {
                // Disable autocomplete at form level
                form.setAttribute('autocomplete', 'off');
                form.setAttribute('novalidate', 'novalidate');

                // Clear values and harden fields against autofill
                const inputs = form.querySelectorAll('input');
                inputs.forEach((input) => {
                    // Map input to best autocomplete hint
                    if (input.type === 'password') {
                        input.setAttribute('autocomplete', 'new-password');
                    } else if (input.type === 'email') {
                        input.setAttribute('autocomplete', 'email');
                    } else {
                        input.setAttribute('autocomplete', 'off');
                    }

                    // Clear any prefilled value
                    input.value = '';

                    // Temporarily make readonly to block Chrome autofill race
                    input.readOnly = true;
                    setTimeout(() => { input.readOnly = false; }, 300);
                });
            });
        };

        // Run ASAP after DOM ready
        preventAutofill();
        // Re-run shortly after to catch late autofill
        setTimeout(preventAutofill, 250);
        // Handle bfcache restores (back/forward navigation)
        window.addEventListener('pageshow', (ev) => {
            if (ev.persisted) preventAutofill();
        });

        // --- Live validation: check if signup email already exists ---
        const signupEmailInput = document.querySelector('#signupForm input[name="email"], #signupForm #email');
        if (signupEmailInput) {
            // Validate on blur
            signupEmailInput.addEventListener('blur', (e) => authManager.validateEmailExists(e));
            // Clear on input for better UX
            signupEmailInput.addEventListener('input', (e) => authManager.clearFieldError(e.target));
        }
    }
});





