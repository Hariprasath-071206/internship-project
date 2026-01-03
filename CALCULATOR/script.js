const mainDisplay = document.getElementById("main-display");
const prevDisplay = document.getElementById("previous-expression");
const buttons = document.querySelectorAll(".btn");
const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history");

let currentInput = "";
let lastResult = null;
let history = [];

const HISTORY_KEY = "smart-calculator-history";

/************ Storage ************/
function loadHistory() {
  const saved = localStorage.getItem(HISTORY_KEY);
  if (saved) {
    history = JSON.parse(saved);
  }
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

/************ Display & History ************/
function updateDisplay() {
  mainDisplay.value = currentInput || (lastResult !== null ? lastResult : "0");
}

function addHistoryItem(expression, result) {
  const entry = {
    id: Date.now().toString(),
    expression,
    result,
    time: new Date().toLocaleTimeString(),
  };
  history.unshift(entry); // newest first
  saveHistory();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";
  if (history.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No calculations yet.";
    li.style.fontSize = "12px";
    li.style.color = "#868e96";
    historyList.appendChild(li);
    return;
  }

  history.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.innerHTML = `
      <span class="expr">${item.expression} =</span>
      <span class="result">${item.result}</span>
      <span class="time">${item.time}</span>
    `;
    historyList.appendChild(li);
  });
}

/************ Core calculator logic ************/
function appendValue(value) {
  // avoid multiple operators in a row (basic check)
  const ops = ["+", "-", "*", "/"];
  const lastChar = currentInput.slice(-1);

  if (ops.includes(value) && currentInput === "") {
    // allow negative numbers only
    if (value === "-") {
      currentInput += value;
      updateDisplay();
    }
    return;
  }

  if (ops.includes(value) && ops.includes(lastChar)) {
    // replace last operator
    currentInput = currentInput.slice(0, -1) + value;
  } else {
    currentInput += value;
  }
  updateDisplay();
}

function clearAll() {
  currentInput = "";
  lastResult = null;
  prevDisplay.textContent = "";
  updateDisplay();
}

function clearEntry() {
  currentInput = "";
  updateDisplay();
}

function backspace() {
  currentInput = currentInput.slice(0, -1);
  updateDisplay();
}

function calculateResult() {
  if (!currentInput) return;

  try {
    // eslint-disable-next-line no-eval
    const result = eval(currentInput);

    if (result === undefined || result === null || isNaN(result)) {
      mainDisplay.value = "Error";
      return;
    }

    prevDisplay.textContent = currentInput;
    lastResult = result;
    addHistoryItem(currentInput, result);
    currentInput = result.toString();
    updateDisplay();
  } catch (err) {
    mainDisplay.value = "Error";
    currentInput = "";
  }
}

/************ Button handling ************/
buttons.forEach((btn) => {
  const value = btn.getAttribute("data-value");
  const action = btn.getAttribute("data-action");

  if (value) {
    btn.addEventListener("click", () => {
      appendValue(value);
    });
  }

  if (action) {
    btn.addEventListener("click", () => {
      if (action === "clear-all") clearAll();
      if (action === "clear-entry") clearEntry();
      if (action === "backspace") backspace();
      if (action === "equals") calculateResult();
    });
  }
});

/************ Keyboard support ************/
document.addEventListener("keydown", (e) => {
  const key = e.key;

  if (/^[0-9]$/.test(key)) {
    appendValue(key);
  } else if (["+", "-", "*", "/"].includes(key)) {
    appendValue(key);
  } else if (key === ".") {
    appendValue(".");
  } else if (key === "Enter" || key === "=") {
    e.preventDefault();
    calculateResult();
  } else if (key === "Backspace") {
    backspace();
  } else if (key === "Escape") {
    clearAll();
  }
});

/************ History controls ************/
clearHistoryBtn.addEventListener("click", () => {
  history = [];
  saveHistory();
  renderHistory();
});

/************ Init ************/
loadHistory();
renderHistory();
updateDisplay();
