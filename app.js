const STORAGE_KEY = "leer-eerst-prototype-v1";

const defaults = {
  settings: {
    level: "Eind groep 7",
    answersRequired: 3,
    rewardMinutes: 15,
    dailyLimit: 90
  },
  records: {}
};

const wordProblems = {
  "Eind groep 6": [
    { prompt: "Voor een schoolreis rijden 4 bussen. In elke bus zitten 36 kinderen. Hoeveel kinderen gaan er mee?", answer: "144" },
    { prompt: "Een bakker bakt 96 broodjes. Hij legt ze met 8 broodjes op een schaal. Hoeveel schalen heeft hij nodig?", answer: "12" },
    { prompt: "Een voorstelling begint om 13:40 en duurt 95 minuten. Hoe laat is de voorstelling afgelopen? (bijv. 15:15)", answer: "15:15" },
    { prompt: "Mila koopt 3 schriften van €2,40 en betaalt met €10. Hoeveel wisselgeld krijgt ze in eurocenten?", answer: "280" }
  ],
  "Eind groep 7": [
    { prompt: "Een jas kost €80. In de uitverkoop krijg je €20 korting. Hoeveel procent korting is dat?", answer: "25" },
    { prompt: "Een fietser rijdt 12 kilometer per uur. Hoeveel kilometer fietst hij in 2,5 uur?", answer: "30" },
    { prompt: "Voor een recept is 3/4 liter melk nodig. Hoeveel milliliter is dat?", answer: "750" },
    { prompt: "Een sportclub heeft 240 leden. Een kwart van de leden doet aan tennis. Hoeveel leden zijn dat?", answer: "60" }
  ],
  "Eind groep 8": [
    { prompt: "Een laptop kost €640. De prijs stijgt met 10%. Wat is de nieuwe prijs in euro's?", answer: "704" },
    { prompt: "Op een kaart met schaal 1 : 50.000 is een route 7 cm lang. Hoeveel kilometer is de route in werkelijkheid?", answer: "3.5" },
    { prompt: "Een tank is voor 3/5 gevuld met 45 liter water. Hoeveel liter past er in een volle tank?", answer: "75" },
    { prompt: "Een trein vertrekt om 09:48. De reis duurt 1 uur en 37 minuten. Hoe laat komt de trein aan? (bijv. 11:25)", answer: "11:25" }
  ]
};

let state = loadState();
let correctInRound = 0;
let currentQuestion = null;
let timerInterval = null;
let timerRemaining = 0;

const elements = {
  parentView: document.getElementById("parent-view"),
  childView: document.getElementById("child-view"),
  modeSwitch: document.getElementById("mode-switch"),
  modeSwitchLabel: document.getElementById("mode-switch-label"),
  level: document.getElementById("school-level"),
  answersRequired: document.getElementById("answers-required"),
  rewardMinutes: document.getElementById("reward-minutes"),
  dailyLimit: document.getElementById("daily-limit"),
  answersOutput: document.getElementById("answers-output"),
  rewardOutput: document.getElementById("reward-output"),
  limitOutput: document.getElementById("limit-output"),
  earnedToday: document.getElementById("earned-today"),
  remainingToday: document.getElementById("remaining-today"),
  dailyLimitCaption: document.getElementById("daily-limit-caption"),
  dailyProgress: document.getElementById("daily-progress"),
  answersToday: document.getElementById("answers-today"),
  answersWeek: document.getElementById("answers-week"),
  saveStatus: document.getElementById("save-status"),
  childGoal: document.getElementById("child-goal"),
  childEarnedToday: document.getElementById("child-earned-today"),
  questionSubject: document.getElementById("question-subject"),
  questionCount: document.getElementById("question-count"),
  questionHint: document.getElementById("question-hint"),
  questionText: document.getElementById("question-text"),
  answerForm: document.getElementById("answer-form"),
  answerInput: document.getElementById("answer-input"),
  answerFeedback: document.getElementById("answer-feedback"),
  quizProgressText: document.getElementById("quiz-progress-text"),
  quizProgress: document.getElementById("quiz-progress"),
  rewardBanner: document.getElementById("reward-banner"),
  rewardEarned: document.getElementById("reward-earned"),
  startTime: document.getElementById("start-time"),
  timerBanner: document.getElementById("timer-banner"),
  timerValue: document.getElementById("timer-value")
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return structuredClone(defaults);
    const savedLevel = saved.settings && saved.settings.level;
    const legacyLevel = ["Groep 6", "Groep 7", "Groep 8"].includes(savedLevel)
      ? `Eind ${savedLevel}`
      : savedLevel;
    return {
      settings: {
        ...defaults.settings,
        ...(saved.settings || {}),
        level: ["Eind groep 6", "Eind groep 7", "Eind groep 8"].includes(legacyLevel)
          ? legacyLevel
          : defaults.settings.level
      },
      records: saved.records && typeof saved.records === "object" ? saved.records : {}
    };
  } catch (error) {
    console.error("Instellingen konden niet worden gelezen.", error);
    return structuredClone(defaults);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Instellingen konden niet worden bewaard.", error);
    elements.saveStatus.textContent = "Opslaan is niet gelukt in deze browser.";
  }
}

function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getTodayRecord() {
  const key = dateKey();
  if (!state.records[key]) state.records[key] = { correct: 0, earned: 0 };
  return state.records[key];
}

function getWeekAnswers() {
  const now = new Date();
  const day = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  let total = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset);
    const record = state.records[dateKey(date)];
    if (record) total += Number(record.correct) || 0;
  }
  return total;
}

function updateSettingsFromForm() {
  state.settings = {
    level: elements.level.value,
    answersRequired: Number(elements.answersRequired.value),
    rewardMinutes: Number(elements.rewardMinutes.value),
    dailyLimit: Number(elements.dailyLimit.value)
  };
}

function updateDashboard() {
  const record = getTodayRecord();
  const limit = state.settings.dailyLimit;
  const earned = Number(record.earned) || 0;
  const remaining = Math.max(0, limit - earned);
  elements.earnedToday.textContent = String(earned);
  elements.remainingToday.textContent = `${remaining} min beschikbaar`;
  elements.dailyLimitCaption.textContent = `van ${limit} min`;
  elements.dailyProgress.style.width = `${Math.min(100, (earned / limit) * 100)}%`;
  elements.answersToday.textContent = String(record.correct || 0);
  elements.answersWeek.textContent = String(getWeekAnswers());
  elements.childEarnedToday.textContent = String(earned);
  elements.childGoal.textContent = `${state.settings.answersRequired} ${state.settings.answersRequired === 1 ? "vraag" : "vragen"}`;
  elements.answersOutput.textContent = String(state.settings.answersRequired);
  elements.rewardOutput.innerHTML = `${state.settings.rewardMinutes} <small>min</small>`;
  elements.limitOutput.innerHTML = `${limit} <small>min</small>`;
}

function syncForm() {
  elements.level.value = state.settings.level;
  elements.answersRequired.value = String(state.settings.answersRequired);
  elements.rewardMinutes.value = String(state.settings.rewardMinutes);
  elements.dailyLimit.value = String(state.settings.dailyLimit);
  updateDashboard();
}

function normalized(value) {
  return value.trim().toLocaleLowerCase("nl-NL").replace(/\s+/g, " ").replace(",", ".");
}

function createQuestion() {
  const questions = wordProblems[state.settings.level] || wordProblems["Eind groep 7"];
  const question = questions[Math.floor(Math.random() * questions.length)];
  return { ...question, label: "REDACTIESOM", hint: state.settings.level };
}

function showQuestion() {
  currentQuestion = createQuestion();
  elements.questionSubject.textContent = currentQuestion.label;
  elements.questionHint.textContent = currentQuestion.hint;
  elements.questionText.textContent = currentQuestion.prompt;
  elements.questionCount.textContent = `${correctInRound} / ${state.settings.answersRequired}`;
  elements.quizProgressText.textContent = `${correctInRound} van ${state.settings.answersRequired} goed`;
  elements.quizProgress.style.width = `${(correctInRound / state.settings.answersRequired) * 100}%`;
  elements.answerInput.value = "";
  elements.answerInput.focus();
}

function setMode(childMode) {
  elements.parentView.classList.toggle("hidden", childMode);
  elements.childView.classList.toggle("hidden", !childMode);
  elements.modeSwitch.setAttribute("aria-pressed", String(childMode));
  elements.modeSwitchLabel.textContent = childMode ? "Oudermodus" : "Kindmodus";
  if (childMode) {
    correctInRound = 0;
    elements.answerFeedback.textContent = "";
    elements.answerFeedback.classList.remove("error");
    elements.rewardBanner.classList.add("hidden");
    elements.answerForm.hidden = false;
    showQuestion();
  }
}

function awardTime() {
  const record = getTodayRecord();
  const reward = state.settings.rewardMinutes;
  const remaining = Math.max(0, state.settings.dailyLimit - record.earned);
  if (remaining < reward) {
    elements.answerFeedback.textContent = `Je hebt vandaag je maximum bereikt. Er is nog ${remaining} min over, maar een beloning is ${reward} min.`;
    elements.answerFeedback.classList.add("error");
    correctInRound = 0;
    updateDashboard();
    showQuestion();
    return;
  }
  record.earned += reward;
  saveState();
  updateDashboard();
  elements.rewardEarned.textContent = String(reward);
  elements.rewardBanner.classList.remove("hidden");
  elements.answerForm.hidden = true;
  elements.answerFeedback.textContent = "";
  elements.questionCount.textContent = `${state.settings.answersRequired} / ${state.settings.answersRequired}`;
  elements.quizProgressText.textContent = "Doel behaald!";
  elements.quizProgress.style.width = "100%";
}

function submitAnswer(event) {
  event.preventDefault();
  if (!currentQuestion) return;
  const answer = normalized(elements.answerInput.value);
  if (!answer) return;

  if (answer === normalized(currentQuestion.answer)) {
    getTodayRecord().correct += 1;
    correctInRound += 1;
    saveState();
    updateDashboard();
    elements.answerFeedback.textContent = "Helemaal goed! Op naar de volgende.";
    elements.answerFeedback.classList.remove("error");
    if (correctInRound >= state.settings.answersRequired) {
      awardTime();
      return;
    }
    showQuestion();
  } else {
    elements.answerFeedback.textContent = "Dat is nog niet goed. Probeer het nog eens!";
    elements.answerFeedback.classList.add("error");
    elements.answerInput.select();
  }
}

function renderTimer() {
  const minutes = Math.floor(timerRemaining / 60);
  const seconds = timerRemaining % 60;
  elements.timerValue.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
  timerRemaining = state.settings.rewardMinutes * 60;
  elements.rewardBanner.classList.add("hidden");
  elements.timerBanner.classList.remove("hidden");
  renderTimer();
  timerInterval = window.setInterval(() => {
    timerRemaining -= 1;
    renderTimer();
    if (timerRemaining <= 0) stopTimer();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) window.clearInterval(timerInterval);
  timerInterval = null;
  elements.timerBanner.classList.add("hidden");
  elements.answerForm.hidden = false;
  correctInRound = 0;
  elements.answerFeedback.textContent = "De demonstratietimer is gestopt. Verdien nog meer schermtijd!";
  elements.answerFeedback.classList.remove("error");
  showQuestion();
}

elements.modeSwitch.addEventListener("click", () => setMode(elements.parentView.classList.contains("hidden")));
document.getElementById("try-child-mode").addEventListener("click", () => setMode(true));
document.getElementById("back-to-parent").addEventListener("click", () => setMode(false));
elements.answerForm.addEventListener("submit", submitAnswer);
elements.startTime.addEventListener("click", startTimer);
document.getElementById("stop-time").addEventListener("click", stopTimer);

[
  [elements.answersRequired, elements.answersOutput, (value) => value],
  [elements.rewardMinutes, elements.rewardOutput, (value) => `${value} <small>min</small>`],
  [elements.dailyLimit, elements.limitOutput, (value) => `${value} <small>min</small>`]
].forEach(([input, output, formatter]) => {
  input.addEventListener("input", () => {
    output.innerHTML = formatter(input.value);
    updateSettingsFromForm();
    updateDashboard();
  });
});

elements.level.addEventListener("change", updateSettingsFromForm);
document.getElementById("save-settings").addEventListener("click", () => {
  updateSettingsFromForm();
  saveState();
  elements.saveStatus.textContent = "Instellingen bewaard op dit apparaat.";
  updateDashboard();
});

syncForm();

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.error("De offline ondersteuning kon niet worden gestart.", error);
  });
}
