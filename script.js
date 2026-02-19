// --- AUDIO SETUP ---
const clickSound = new Audio("https://raw.githubusercontent.com/Miodec/monkeytype/master/public/res/audio/typewrite/key1.wav");
clickSound.volume = 0.4;

const wordsList = ["the", "be", "to", "of", "and", "a", "in", "that", "have", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time", "no", "just", "him", "know", "take", "person", "into", "year", "your", "good", "some", "could", "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think", "also", "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", "these", "give", "day", "most", "us", "coding", "software", "development", "logic", "syntax", "array", "object", "function", "variable", "constant"];

let timeLeft = 30, timerStarted = false, charCount = 0, totalTyped = 0;
let currentWordIndex = 0, currentLetterIndex = 0;
let timerInterval, myChart, wpmData = [], labels = [];
let currentSessionWords = [];

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex != 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

function renderWords() {
  const wordsContainer = document.getElementById('words');
  currentSessionWords = shuffle([...wordsList]).slice(0, 60);
  wordsContainer.innerHTML = currentSessionWords.map(word => {
    const letters = word.split("").map(l => `<span class="letter">${l}</span>`).join("");
    return `<div class="word">${letters}</div>`;
  }).join("");
  updateCaret();
}

function updateCaret() {
  const words = document.getElementsByClassName('word');
  const activeWord = words[currentWordIndex];
  if (!activeWord) return;
  const letters = activeWord.getElementsByClassName('letter');
  const caret = document.getElementById('caret');
  const wrapperRect = document.getElementById('words-wrapper').getBoundingClientRect();
  
  let target, offset = 0;
  if (currentLetterIndex < letters.length) {
    target = letters[currentLetterIndex];
  } else {
    target = letters[letters.length - 1];
    offset = target.getBoundingClientRect().width;
  }
  const targetRect = target.getBoundingClientRect();
  const left = targetRect.left - wrapperRect.left + offset;
  const top = targetRect.top - wrapperRect.top;
  caret.style.transform = `translate(${left}px, ${top}px)`;
}

function startTimer() {
  timerInterval = setInterval(() => {
    timeLeft--;
    document.getElementById('timer').innerText = timeLeft;
    let elapsed = 30 - timeLeft;
    let currentWPM = Math.round((charCount / 5) / (elapsed / 60)) || 0;
    
    document.getElementById('wpm').innerText = currentWPM;
    wpmData.push(currentWPM);
    labels.push(elapsed + "s");

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      showResults();
    }
  }, 1000);
}

function resetGame() {
  clearInterval(timerInterval);
  if (myChart) myChart.destroy();
  timeLeft = 30; timerStarted = false; charCount = 0; totalTyped = 0;
  currentWordIndex = 0; currentLetterIndex = 0;
  wpmData = []; labels = [];
  
  document.getElementById('timer').innerText = timeLeft;
  document.getElementById('wpm').innerText = "0";
  document.getElementById('accuracy').innerText = "100";
  document.getElementById('typing-input').disabled = false;
  document.getElementById('typing-input').value = "";
  document.getElementById('result-container').style.display = 'none';
  document.getElementById('words-wrapper').style.display = 'block';
  document.getElementById('pb-notification').style.display = 'none';
  renderWords();
}

document.getElementById('typing-input').addEventListener('input', (e) => {
  const sound = clickSound.cloneNode();
  sound.volume = 0.4;
  sound.play();

  if (!timerStarted) { startTimer(); timerStarted = true; }
  
  const val = e.target.value;
  totalTyped++;
  
  const words = document.getElementsByClassName('word');
  const activeWord = words[currentWordIndex];
  if (!activeWord) return;
  const letters = activeWord.getElementsByClassName('letter');

  if (val.endsWith(' ')) {
    currentWordIndex++;
    currentLetterIndex = 0;
    e.target.value = '';
  } else {
    currentLetterIndex = val.length;
    for (let i = 0; i < letters.length; i++) {
      if (val[i] == null) {
        letters[i].className = 'letter';
      } else if (val[i] === letters[i].innerText) {
        if (!letters[i].classList.contains('correct')) charCount++;
        letters[i].className = 'letter correct';
      } else {
        letters[i].className = 'letter incorrect';
      }
    }
  }
  
  const currentAcc = Math.round((charCount / totalTyped) * 100) || 100;
  document.getElementById('accuracy').innerText = currentAcc;
  updateCaret();
});

function showResults() {
  document.getElementById('typing-input').disabled = true;
  document.getElementById('words-wrapper').style.display = 'none';
  document.getElementById('result-container').style.display = 'block';
  
  let finalWpm = Math.round((charCount / 5) / (30 / 60));
  let finalAcc = Math.round((charCount / totalTyped) * 100) || 0;
  
  document.getElementById('final-wpm-display').innerText = finalWpm;
  document.getElementById('final-acc-display').innerText = finalAcc + "%";
  
  saveToProfile(finalWpm, finalAcc);

  const ctx = document.getElementById('wpmChart').getContext('2d');
  myChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'WPM',
        data: wpmData,
        borderColor: getComputedStyle(document.body).getPropertyValue('--main-color'),
        tension: 0.3,
        fill: true,
        backgroundColor: 'rgba(226, 183, 20, 0.1)',
        pointRadius: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true } },
      plugins: { legend: { display: false } }
    }
  });
}

function saveToProfile(wpm, acc) {
  let scores = JSON.parse(localStorage.getItem('typingScores') || "[]");
  let currentBest = parseInt(localStorage.getItem('bestWPM') || "0");
  const pbNotify = document.getElementById('pb-notification');

  if (wpm > currentBest) {
    localStorage.setItem('bestWPM', wpm);
    pbNotify.style.display = 'block';
  }

  scores.unshift({ wpm, acc, date: new Date().toLocaleTimeString() });
  localStorage.setItem('typingScores', JSON.stringify(scores.slice(0, 5)));
}

function updateProfileUI() {
  const list = document.getElementById('score-list');
  const bestDisplay = document.getElementById('best-wpm');
  const scores = JSON.parse(localStorage.getItem('typingScores') || "[]");
  const best = localStorage.getItem('bestWPM') || "0";

  bestDisplay.innerText = best;
  list.innerHTML = scores.length ? scores.map(s => 
    `<li><strong>${s.wpm} WPM</strong> (${s.acc}%) - ${s.date}</li>`
  ).join("") : "No scores yet!";
}

function showTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  if (tabId === 'profile-section') updateProfileUI();
}

function setTheme(t) {
  document.body.className = t === 'dark' ? '' : 'theme-' + t;
}

window.addEventListener('keydown', (e) => { if (e.key === "Enter") resetGame(); });
window.addEventListener('click', () => document.getElementById('typing-input').focus());
window.addEventListener('resize', updateCaret);

resetGame();
