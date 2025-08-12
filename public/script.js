document.addEventListener('DOMContentLoaded', () => {
  const calendar = document.getElementById('calendar-container');
  const loadingIndicator = document.getElementById('loading');
  const endMessage = document.getElementById('end-message');
  const todayBtn = document.getElementById('today-btn');
  const themeSelect = document.getElementById('theme-select');
  const lastUpdated = document.getElementById('last-updated');
  
  let isLoading = false;
  let initialLoadComplete = false;
  const maxWeeks = 6;
  let weeksLoaded = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const referenceMonday = getMonday(today);
  
  // Theme aus localStorage laden
  const savedTheme = localStorage.getItem('theme') || 'default';
  document.body.className = savedTheme;
  themeSelect.value = savedTheme;
  
  // Automatisches Neuladen alle 15 Minuten
  setInterval(() => location.reload(), 900000);
  
  // Event-Listener
  todayBtn.addEventListener('click', scrollToToday);
  themeSelect.addEventListener('change', setTheme);
  
  // Initial 5 Wochen laden (1 Vergangenheit + 4 Zukunft)
  async function loadInitialWeeks() {
    // 1 Woche Vergangenheit
    const pastWeek = new Date(referenceMonday);
    pastWeek.setDate(pastWeek.getDate() - 7);
    await loadWeek(pastWeek);
    
    // Aktuelle Woche
    await loadWeek(new Date(referenceMonday));
    
    // 3 zusätzliche Wochen Zukunft
    for (let i = 1; i <= 3; i++) {
      const weekStart = new Date(referenceMonday);
      weekStart.setDate(referenceMonday.getDate() + (i * 7));
      await loadWeek(weekStart);
    }
    
    initialLoadComplete = true;
    updateLastUpdated();
  }

  function getMonday(date) {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async function fetchDayData(date) {
    const formattedDate = formatDate(date);
    try {
      const response = await fetch(`/api/availability/${formattedDate}`);
      return await response.json();
    } catch (error) {
      console.error('Fehler beim Laden der Daten:', error);
      return [];
    }
  }

  async function loadWeek(startDate) {
    if (isLoading) return;
    
    // Maximale Wochenanzahl prüfen
    if (weeksLoaded >= maxWeeks) {
      showEndMessage();
      return;
    }
    
    isLoading = true;
    weeksLoaded++;
    
    if (initialLoadComplete) {
      loadingIndicator.style.display = 'block';
    }
    
    const weekElement = document.createElement('div');
    weekElement.className = 'week';
    
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      currentDate.setHours(0, 0, 0, 0);
      
      const dayElement = document.createElement('div');
      dayElement.className = 'day';
      dayElement.dataset.date = formatDate(currentDate);
      
      // Vergangenheit markieren
      if (currentDate < todayDate) {
        dayElement.classList.add('past');
      }
      // Heute markieren
      else if (currentDate.getTime() === todayDate.getTime()) {
        dayElement.classList.add('today');
      }
      
      const dateString = currentDate.toLocaleDateString('de-DE', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      });
      
      dayElement.innerHTML = `<div class="day-header">${dateString}</div>`;
      
      const dayData = await fetchDayData(currentDate);
      
      // Produkte filtern und verarbeiten
      const filteredProducts = dayData.filter(product => 
        product.id === "1087096" || product.id === "1086356"
      );
      
      if (filteredProducts.length === 0) {
        dayElement.innerHTML += `<div class="no-flats">Keine Verfügbarkeit</div>`;
      } else {
        filteredProducts.forEach(product => {
          const productElement = document.createElement('div');
          productElement.className = 'flat';
          
          if (product.sessions && Array.isArray(product.sessions)) {
            product.sessions.forEach(session => {
              const sessionElement = document.createElement('div');
              sessionElement.className = 'session';
              sessionElement.innerHTML = `
                <span>${session.startTime} - ${session.endTime}</span>
                <span class="availability">${session.capacityRemaining} Plätze</span>
              `;
              productElement.appendChild(sessionElement);
            });
          }
          
          dayElement.appendChild(productElement);
        });
      }
      
      weekElement.appendChild(dayElement);
    }
    
    calendar.appendChild(weekElement);
    isLoading = false;
    loadingIndicator.style.display = 'none';
    updateLastUpdated();
  }

  function showEndMessage() {
    endMessage.textContent = 'Maximale Vorausbuchungszeit erreicht (6 Wochen)';
    endMessage.style.display = 'block';
    loadingIndicator.style.display = 'none';
  }

  function updateLastUpdated() {
    const now = new Date();
    lastUpdated.textContent = `Letzte Aktualisierung: ${now.toLocaleTimeString('de-DE')}`;
  }

  function scrollToToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = formatDate(today);
    const todayElement = document.querySelector(`.day[data-date="${todayISO}"]`);
    
    if (todayElement) {
      todayElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      });
    }
  }

  function setTheme() {
    const theme = themeSelect.value;
    document.body.className = theme;
    localStorage.setItem('theme', theme);
  }

  window.addEventListener('scroll', () => {
    if (isLoading || !initialLoadComplete || weeksLoaded >= maxWeeks) return;
    
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    const shouldLoad = scrollTop + clientHeight >= scrollHeight - 100;
    
    if (shouldLoad) {
      // Nächsten Montag berechnen
      const lastLoadedMonday = new Date(referenceMonday);
      lastLoadedMonday.setDate(lastLoadedMonday.getDate() + (7 * (weeksLoaded - 1)));
      
      const nextMonday = new Date(lastLoadedMonday);
      nextMonday.setDate(lastLoadedMonday.getDate() + 7);
      
      loadWeek(nextMonday);
    }
  });

  loadInitialWeeks();
});