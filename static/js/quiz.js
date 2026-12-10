(() => {
  const questions = [
    {
      question: 'Dove andremo a vivere?',
      answers: ['Reggio Emilia', 'Genova', 'Milano','New York'],
      correctAnswer: 1,
    },
    {
      question: 'Chi cucinerà in casa?',
      answers: ['Albi', 'Manu'],
      correctAnswer: 0,
      image: 'static/images/quiz/quiz_02.jpg'
    },
    {
      question: 'Chi stirerà?',
      answers: ['Albi', 'Manu'],
      correctAnswer: 0,
      image: 'static/images/quiz/quiz_03.jpg'
    },
    {
      question: 'Chi è più nerd?',
      answers: ['Albi', 'Manu'],
      correctAnswer: 0,
    },
    {
      question: 'Chi è più forte a Burraco?',
      answers: ['Albi', 'Manu'],
      correctAnswer: 1,
    },
    {
      question: 'Chi è più propenso ad essere arrestato?',
      answers: ['Albi', 'Manu'],
      correctAnswer: 1,
      image: 'static/images/quiz/quiz_07.jpg',
    },
    {
      question: 'Quale di queste persone non ha mai risposto alla Manu?',
      answers: ['Enzo Miccio', 'Moretti, sindaco di S.Ilario', 'Francesco Costa'],
      correctAnswer: 1,
    },
    {
      question: 'Quale di questi cantanti/band piace sia ad Albi che alla Manu?',
      answers: ['Taylor Swift', 'Linkin Park', 'Mahmood', 'Chieffo'],
      correctAnswer: 0,
    },
  ];

  const intro = document.querySelector('#quiz-intro');
  const startButton = document.querySelector('#quiz-start');
  const card = document.querySelector('#quiz-card');
  const progressLabel = document.querySelector('#quiz-progress-label');
  const progress = document.querySelector('#quiz-progress');
  const progressBar = document.querySelector('#quiz-progress-bar');
  const questionTitle = document.querySelector('#quiz-question');
  const answersContainer = document.querySelector('#quiz-answers');
  const feedback = document.querySelector('#quiz-feedback');
  const imageContainer = document.querySelector('#quiz-image-container');
  const quizImage = document.querySelector('#quiz-image');
  const nextButton = document.querySelector('#quiz-next');
  const nextButtonLabel = document.querySelector('#quiz-next-label');
  const result = document.querySelector('#quiz-result');
  const resultTitle = document.querySelector('#quiz-result-title');
  const resultCopy = document.querySelector('#quiz-result-copy');
  const restartButton = document.querySelector('#quiz-restart');

  if (
    !(intro instanceof HTMLElement) ||
    !(startButton instanceof HTMLButtonElement) ||
    !(card instanceof HTMLElement) ||
    !(progressLabel instanceof HTMLElement) ||
    !(progress instanceof HTMLElement) ||
    !(progressBar instanceof HTMLElement) ||
    !(questionTitle instanceof HTMLElement) ||
    !(answersContainer instanceof HTMLElement) ||
    !(feedback instanceof HTMLElement) ||
    !(imageContainer instanceof HTMLElement) ||
    !(quizImage instanceof HTMLImageElement) ||
    !(nextButton instanceof HTMLButtonElement) ||
    !(nextButtonLabel instanceof HTMLElement) ||
    !(result instanceof HTMLElement) ||
    !(resultTitle instanceof HTMLElement) ||
    !(resultCopy instanceof HTMLElement) ||
    !(restartButton instanceof HTMLButtonElement)
  ) {
    return;
  }

  let currentQuestion = 0;
  let score = 0;

  const renderQuestion = () => {
    const item = questions[currentQuestion];
    progressLabel.textContent = `Domanda ${currentQuestion + 1} di ${questions.length}`;
    progress.setAttribute('aria-valuenow', String(currentQuestion + 1));
    progressBar.style.width = `${((currentQuestion + 1) / questions.length) * 100}%`;
    questionTitle.textContent = item.question;
    feedback.textContent = '';
    imageContainer.hidden = true;
    quizImage.removeAttribute('src');
    quizImage.alt = '';
    nextButton.hidden = true;
    answersContainer.replaceChildren();

    item.answers.forEach((answer, index) => {
      const button = document.createElement('button');
      button.className = 'wedding-quiz-answer';
      button.type = 'button';
      button.textContent = answer;
      button.addEventListener('click', () => selectAnswer(button, index));
      answersContainer.append(button);
    });
  };

  const selectAnswer = (selectedButton, selectedAnswer) => {
    const item = questions[currentQuestion];
    const answerButtons = answersContainer.querySelectorAll('button');
    answerButtons.forEach((button) => {
      button.disabled = true;
    });

    const correctButton = answerButtons[item.correctAnswer];
    correctButton?.classList.add('is-correct');
    if (selectedAnswer === item.correctAnswer) {
      score += 1;
      feedback.textContent = 'Esatto, risposta giusta!';
    } else {
      selectedButton.classList.add('is-incorrect');
      feedback.textContent = `Non proprio! La risposta giusta è: ${item.answers[item.correctAnswer]}.`;
    }

    if (item.image) {
      quizImage.src = item.image.startsWith('/') ? item.image : `/${item.image}`;
      quizImage.alt = `Immagine per la domanda: ${item.question}`;
      imageContainer.hidden = false;
      nextButtonLabel.textContent = 'Prosegui il quiz';
    } else {
      nextButtonLabel.textContent = currentQuestion === questions.length - 1
        ? 'Scopri il risultato'
        : 'Prossima domanda';
    }
    nextButton.hidden = false;
    nextButton.focus();
  };

  const showResult = () => {
    card.hidden = true;
    result.hidden = false;
    resultTitle.textContent = `${score} su ${questions.length} risposte giuste!`;
    resultCopy.textContent = score === questions.length
      ? 'Ci conosci davvero bene. Non vediamo l’ora di festeggiare insieme!'
      : 'Grazie per aver giocato!';
    restartButton.focus();
  };

  startButton.addEventListener('click', () => {
    intro.hidden = true;
    card.hidden = false;
    currentQuestion = 0;
    score = 0;
    renderQuestion();
    answersContainer.querySelector('button')?.focus();
  });

  nextButton.addEventListener('click', () => {
    if (currentQuestion === questions.length - 1) {
      showResult();
      return;
    }

    currentQuestion += 1;
    renderQuestion();
    questionTitle.focus();
  });

  restartButton.addEventListener('click', () => {
    result.hidden = true;
    intro.hidden = false;
    startButton.focus();
  });
})();
