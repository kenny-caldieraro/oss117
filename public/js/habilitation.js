const quiz = {
  length: 5,
  questions: [],
  step: 0,
  score: 0,

  ranks: [
    { min: 5, name: "Double zéro, sans le permis", text: "Rien à redire. Le service vous rappellera." },
    { min: 3, name: "Agent de terrain, terrain plat", text: "Niveau correct. Évitez les missions avec des mots compliqués." },
    { min: 0, name: "Responsable de la blanquette", text: "Le renseignement a aussi besoin de cuisiniers." },
  ],

  $: (id) => document.getElementById(id),

  init: function () {
    quiz.films = JSON.parse(quiz.$("quiz").dataset.films);
    quiz.$("quizAgain").addEventListener("click", quiz.start);
    quiz.$("agentName").addEventListener("input", function (event) {
      quiz.$("cardName").textContent = event.target.value.trim() || "117";
    });
    quiz.start();
  },

  shuffle: function (list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  },

  start: async function () {
    quiz.$("quizQuestion").hidden = false;
    quiz.$("quizResult").hidden = true;
    try {
      if (!quiz.quotes) {
        const response = await fetch("/api/v1/quote/all");
        if (!response.ok) throw new Error(response.status);
        quiz.quotes = await response.json();
      }
    } catch (error) {
      console.log(error);
      quiz.$("quizStep").textContent = "Les dossiers ne répondent plus. Rechargez la page dans un instant.";
      return;
    }
    quiz.questions = quiz.shuffle(quiz.quotes).slice(0, quiz.length);
    quiz.step = quiz.score = 0;
    quiz.ask();
  },

  ask: function () {
    const quote = quiz.questions[quiz.step];
    quiz.$("quizStep").textContent = `Question ${quiz.step + 1} sur ${quiz.questions.length}. De quel film vient cette réplique ?`;
    quiz.$("quizQuote").textContent = `«\u00a0${quote.content}\u00a0»`;
    quiz.$("quizAnswers").replaceChildren(
      ...quiz.films.map(function (film) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quiz__answer";
        button.dataset.film = film.name;
        button.textContent = film.shortName;
        button.addEventListener("click", quiz.answer);
        return button;
      }),
    );
  },

  answer: function (event) {
    const chosen = event.currentTarget;
    const film = quiz.questions[quiz.step].film;
    quiz.$("quizAnswers").querySelectorAll("button").forEach(function (button) {
      button.disabled = true;
      if (button.dataset.film === film) button.classList.add("is-right");
    });
    if (chosen.dataset.film === film) quiz.score += 1;
    else chosen.classList.add("is-wrong");

    setTimeout(function () {
      quiz.step += 1;
      if (quiz.step < quiz.questions.length) quiz.ask();
      else quiz.end();
    }, 1100);
  },

  end: function () {
    const rank = quiz.ranks.find((item) => quiz.score >= item.min);
    quiz.$("quizQuestion").hidden = true;
    quiz.$("quizResult").hidden = false;
    quiz.$("resultScore").textContent = `${quiz.score} sur ${quiz.questions.length}`;
    quiz.$("resultText").textContent = rank.text;
    quiz.$("cardRank").textContent = rank.name;
    quiz.$("resultScore").focus();
  },
};

document.addEventListener("DOMContentLoaded", quiz.init);
