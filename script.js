// Seconds allowed per box: 40 (green), 30 (blue), 20 (pink)
const boxTimes = [40, 30, 30, 30, 40, 30, 40, 30, 40, 30, 30, 40, 20, 40, 30, 30, 40, 30, 40, 30, 40, 30, 30, 30, 40];
const timeColours = { 20: 'pink', 30: 'lightblue', 40: 'lightgreen' };
const playerColours = { A: '#2196f3', B: '#f44336' };
const apiUrl = 'https://opentdb.com/api.php?amount=25&type=multiple';

const $ = (id) => document.getElementById(id);
const boxes = [...document.querySelectorAll('.box')];
const owners = Array(25).fill(null); // 'A', 'B', 'blackhole' or null
const scores = { A: 0, B: 0 };
let questions = [];
let turn = 'A';
let current = null; // { index, player, stolen }
let timerId = null;

// The API returns HTML entities such as &quot;
function decode(text) {
  const el = document.createElement('textarea');
  el.innerHTML = text;
  return el.value;
}

async function loadQuestions() {
  const response = await fetch(apiUrl);
  const data = await response.json();
  if (!data.results || data.results.length < boxes.length) throw new Error('Not enough questions');
  questions = data.results.map((q) => ({
    text: decode(q.question),
    category: decode(q.category),
    answer: decode(q.correct_answer),
    options: [...q.incorrect_answers, q.correct_answer].map(decode).sort(() => Math.random() - 0.5),
  }));
}

function startTimer(seconds) {
  clearInterval(timerId);
  const show = () => { $('timer').textContent = '00:' + String(seconds).padStart(2, '0'); };
  $('timer-container').style.visibility = 'visible';
  show();
  timerId = setInterval(() => {
    seconds -= 1;
    show();
    if (seconds <= 0) answer(null);
  }, 1000);
}

function ask() {
  const { index, player, stolen } = current;
  const q = questions[index];
  $('question-text').textContent = q.text;
  $('question-description').textContent =
    `Player ${player}${stolen ? ' (steal)' : ''}. Category: ${q.category}`;
  $('options').replaceChildren(...q.options.map((option) => {
    const button = document.createElement('button');
    button.textContent = option;
    button.addEventListener('click', () => answer(option));
    return button;
  }));
  $('question-modal').style.display = 'block';
  startTimer(boxTimes[index]);
}

function answer(choice) {
  if (!current) return;
  clearInterval(timerId);
  const { index, player, stolen } = current;
  if (choice === questions[index].answer) return finish(player);
  if (!stolen) {
    current = { index, player: player === 'A' ? 'B' : 'A', stolen: true };
    return ask();
  }
  alert(`Both missed. The answer was: ${questions[index].answer}`);
  finish('blackhole');
}

function hasLine(player) {
  const lines = [];
  for (let i = 0; i < 5; i++) {
    lines.push([0, 1, 2, 3, 4].map((j) => i * 5 + j));
    lines.push([0, 1, 2, 3, 4].map((j) => j * 5 + i));
  }
  lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return lines.some((line) => line.every((i) => owners[i] === player));
}

function finish(owner) {
  const box = boxes[current.index];
  owners[current.index] = owner;
  current = null;
  $('question-modal').style.display = 'none';
  $('timer-container').style.visibility = 'hidden';
  if (owner === 'blackhole') {
    box.classList.add('blackhole');
    box.style.backgroundColor = 'black';
    box.style.color = 'white';
  } else {
    box.classList.add('claimed');
    box.style.backgroundColor = playerColours[owner];
    scores[owner] += 1;
    $(`player-${owner.toLowerCase()}-score`).textContent = scores[owner];
    if (hasLine(owner)) {
      owners.forEach((value, i) => { if (!value) owners[i] = 'over'; });
      return alert(`Bingo! Player ${owner} wins.`);
    }
  }
  turn = turn === 'A' ? 'B' : 'A';
  if (owners.every(Boolean)) {
    const result = scores.A === scores.B ? "It's a draw." : `Player ${scores.A > scores.B ? 'A' : 'B'} wins.`;
    alert(result);
  }
}

function openBox(index) {
  if (current || owners[index] || !questions[index]) return;
  current = { index, player: turn, stolen: false };
  ask();
}

boxes.forEach((box, index) => {
  box.style.backgroundColor = timeColours[boxTimes[index]];
  box.addEventListener('click', () => openBox(index));
});
// Closing the question counts as a wrong answer
$('close-modal').addEventListener('click', () => answer(null));

loadQuestions().catch((error) => {
  console.error(error);
  alert('Could not load questions. Wait a few seconds and refresh.');
});
