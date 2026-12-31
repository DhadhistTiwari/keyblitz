import React, { useState, useEffect, useRef } from 'react';
import 'font-awesome/css/font-awesome.min.css';

const TEXT_BANK = {
  easy: [
    "The dog ran across the yard while the cat watched from the window. Kids played with a red ball and laughed. It was a bright day with a soft breeze blowing around gently.",
    "She likes to read books under the tree. The leaves move in the wind. Birds fly over the blue sky. Everything feels calm and peaceful. Typing these words helps you learn new skills.",
    "Typing every day will help you get faster. Start slow and use both hands. Do not rush. Keep going and you will see great results soon. Make it fun and keep learning more.",
    "He walks to school with his friends. They talk about games and laugh all the way. The weather is nice and cool. Everyone enjoys the walk. Learning to type is just like that.",
    "The sun is shining and the birds are singing. The flowers are blooming and the trees are green. It is a beautiful day to be alive. Learning to type is a gift that keeps on giving."
  ],
  medium: [
    "Typing is a valuable skill that improves efficiency and productivity. With regular practice, you can achieve both speed and accuracy. Avoid looking at the keyboard. Focus on the task at hand, and you will get better results.",
    "Bananas are berries, but strawberries are not. Welcome to the weird world of botany where logic sleeps. Next time you eat a banana, just remember you are munching on a berry. Typing that fact is just as weird as the fact itself.",
    "Octopuses have three hearts and blue blood. Two hearts pump blood to the gills, and one to the body. When they swim, one heart stops. Imagine that happening during a job interview. Sorry I cannot move, my heart is on a break!",
    "While typing, posture plays a key role. Sit up straight, place both feet flat on the ground, and rest your wrists gently. This helps reduce fatigue and increases focus. A good environment can boost your typing performance and endurance.",
    "Sharks existed before trees. They have been swimming around for over 400 million years. Meanwhile, you just started this typing test a few seconds ago. Do not worry, you will catch up eventually. Unless the shark takes the test too."
  ],
  hard: [
    "Success is not built on motivation alone but on discipline. Motivation gets you started but discipline keeps you going when excitement fades. Type like you mean it and each word is a step toward building the version of yourself that does not quit easily.",
    "Discipline is choosing between what you want now and what you want most. Growth never feels easy but it is always worth it. Every effort compounds and even the smallest action today plants the seeds for a stronger wiser version of yourself tomorrow.",
    "Success often hides behind boring routines and quiet consistency. It is built in the hours no one sees and the effort no one applauds. Stay committed to the process. Your dedication even in silence is what separates fleeting motivation from true achievement.",
    "Every master was once a beginner who refused to give up. The keyboard like life rewards those who return to it daily. Progress may feel invisible at first but over time it becomes impossible to miss. Keep typing until you are writing more than words.",
    "You do not rise to the level of your goals if you fall to the level of your habits. Master the small things with care and the big things will follow. Growth is slow but real change happens one focused intentional action at a time."
  ]
};

function TypingTest() {
  const [difficulty, setDifficulty] = useState('easy');
  const [selectedDuration, setSelectedDuration] = useState(30); // 0 = infinity
  const [timeLeft, setTimeLeft] = useState(30);
  const [targetText, setTargetText] = useState('');
  const [typedText, setTypedText] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [rawWpm, setRawWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [showHelp, setShowHelp] = useState(false);

  const inputRef = useRef(null);
  const startTimeRef = useRef(null);
  const timerRef = useRef(null);

  // Track cumulative keystrokes so wrong chars still count even if backspaced
  const totalKeystrokesRef = useRef(0);
  const correctKeystrokesRef = useRef(0);
  const typedTextRef = useRef('');

  const pickRandomText = (diff) => {
    const list = TEXT_BANK[diff] || TEXT_BANK.easy;
    return list[Math.floor(Math.random() * list.length)];
  };

  useEffect(() => {
    setTargetText(pickRandomText(difficulty));
  }, [difficulty]);

  const calculateStats = (currentTyped) => {
    if (!startTimeRef.current) return { wpm: 0, rawWpm: 0, accuracy: 0 };

    const elapsedSeconds = (Date.now() - startTimeRef.current) / 1000;
    const elapsedMinutes = elapsedSeconds / 60;

    // Count currently correct characters aligned with target text
    let currentCorrectChars = 0;
    for (let i = 0; i < currentTyped.length; i++) {
      if (currentTyped[i] === targetText[i]) {
        currentCorrectChars++;
      }
    }

    // Standard typing formula: 1 word = 5 characters
    // Net WPM only rewards CORRECT characters (spamming random keys gives 0 WPM)
    const netWpm =
      elapsedMinutes > 0 && elapsedSeconds >= 0.5
        ? Math.round((currentCorrectChars / 5) / elapsedMinutes)
        : 0;

    // Raw WPM counts all typed characters regardless of correctness
    const currentRawWpm =
      elapsedMinutes > 0 && elapsedSeconds >= 0.5
        ? Math.round((currentTyped.length / 5) / elapsedMinutes)
        : 0;

    // Accuracy tracks every forward keystroke (correct vs total typed, including fixed mistakes)
    const totalAttempts = totalKeystrokesRef.current;
    const newAccuracy =
      totalAttempts > 0
        ? Math.round((correctKeystrokesRef.current / totalAttempts) * 100)
        : 0;

    return {
      wpm: Math.max(0, netWpm),
      rawWpm: Math.max(0, currentRawWpm),
      accuracy: Math.min(100, Math.max(0, newAccuracy))
    };
  };

  const endTest = (finalTyped = typedTextRef.current) => {
    clearInterval(timerRef.current);
    const stats = calculateStats(finalTyped);
    setWpm(stats.wpm);
    setRawWpm(stats.rawWpm);
    setAccuracy(stats.accuracy);
    setIsRunning(false);
    setIsFinished(true);
  };

  const startTest = () => {
    clearInterval(timerRef.current);
    const newText = pickRandomText(difficulty);
    setTargetText(newText);
    setTypedText('');
    typedTextRef.current = '';
    totalKeystrokesRef.current = 0;
    correctKeystrokesRef.current = 0;
    setWpm(0);
    setRawWpm(0);
    setAccuracy(0);
    setTimeLeft(selectedDuration);
    setIsFinished(false);
    setIsRunning(true);
    startTimeRef.current = Date.now();

    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 0);

    if (selectedDuration > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            endTest(typedTextRef.current);
            return 0;
          }
          // Refresh live WPM every second even if user pauses
          const liveStats = calculateStats(typedTextRef.current);
          setWpm(liveStats.wpm);
          setRawWpm(liveStats.rawWpm);
          setAccuracy(liveStats.accuracy);
          return prev - 1;
        });
      }, 1000);
    } else {
      // Infinity mode: keep WPM ticking accurately every second
      timerRef.current = setInterval(() => {
        const liveStats = calculateStats(typedTextRef.current);
        setWpm(liveStats.wpm);
        setRawWpm(liveStats.rawWpm);
        setAccuracy(liveStats.accuracy);
      }, 1000);
    }
  };

  const resetAll = () => {
    clearInterval(timerRef.current);
    setIsRunning(false);
    setIsFinished(false);
    setTypedText('');
    typedTextRef.current = '';
    totalKeystrokesRef.current = 0;
    correctKeystrokesRef.current = 0;
    setWpm(0);
    setRawWpm(0);
    setAccuracy(0);
    setTimeLeft(selectedDuration);
    setTargetText(pickRandomText(difficulty));
  };

  const handleDurationChange = (val) => {
    if (isRunning) return;
    setSelectedDuration(val);
    setTimeLeft(val);
  };

  const handleInputChange = (e) => {
    if (!isRunning || isFinished) return;
    const value = e.target.value;
    if (value.length > targetText.length) return;

    const prevLength = typedTextRef.current.length;

    // Only record keystrokes when moving forward (ignore Backspace)
    if (value.length > prevLength) {
      for (let i = prevLength; i < value.length; i++) {
        totalKeystrokesRef.current += 1;
        if (value[i] === targetText[i]) {
          correctKeystrokesRef.current += 1;
        }
      }
    }

    typedTextRef.current = value;
    setTypedText(value);

    const stats = calculateStats(value);
    setWpm(stats.wpm);
    setRawWpm(stats.rawWpm);
    setAccuracy(stats.accuracy);

    if (value.length === targetText.length) {
      endTest(value);
    }
  };

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const focusInput = () => {
    if (inputRef.current && isRunning) {
      inputRef.current.focus();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0D1117] text-[#F0F6FC] flex flex-col justify-between items-center px-3 py-5 sm:p-6">
      <div className="w-full max-w-4xl bg-[#161B22] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden my-auto">

        {/* Header */}
        <div className="bg-[#0D1117] border-b border-gray-800 text-white px-4 py-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-center sm:text-left">
              <span className="text-[#2675FF]">Key</span>
              <span className="text-[#F7C948] ml-1.5">Blitz</span>
            </h1>
            <p className="text-xs sm:text-sm font-medium text-gray-400 mt-1 text-center sm:text-left">
              Test your typing speed &amp; precision
            </p>
          </div>
          <a
            href="https://dhadhist-tiwari.dt-m.workers.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="self-center sm:self-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#161B22] border border-gray-700 hover:border-[#2675FF] text-xs sm:text-sm text-gray-300 hover:text-[#F7C948] transition"
          >
            <i className="fa fa-code"></i>
            <span>Portfolio</span>
            <i className="fa fa-external-link text-[10px]"></i>
          </a>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 p-4 sm:p-6 pb-2">
          <div className="bg-[#0D1117] border border-gray-800 p-3 sm:p-4 rounded-xl text-center">
            <p className="text-2xl sm:text-4xl font-bold text-[#F7C948]">{wpm}</p>
            <div className="text-gray-400 text-[11px] sm:text-sm mt-1">Net WPM</div>
          </div>
          <div className="bg-[#0D1117] border border-gray-800 p-3 sm:p-4 rounded-xl text-center">
            <p className="text-2xl sm:text-4xl font-bold text-[#2675FF]">{accuracy}%</p>
            <div className="text-gray-400 text-[11px] sm:text-sm mt-1">Accuracy</div>
          </div>
          <div className="bg-[#0D1117] border border-gray-800 p-3 sm:p-4 rounded-xl text-center">
            <span className="flex items-baseline justify-center">
              <p className="text-2xl sm:text-4xl font-bold text-emerald-400">
                {selectedDuration === 0 ? '∞' : timeLeft}
              </p>
              {selectedDuration > 0 && (
                <p className="ml-1 font-bold text-xs sm:text-base text-gray-400">s</p>
              )}
            </span>
            <div className="text-gray-400 text-[11px] sm:text-sm mt-1">Time Left</div>
          </div>
        </div>

        {/* Controls */}
        <div className="px-4 pb-6 pt-3 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 bg-[#0D1117] p-3 rounded-xl border border-gray-800">
            {/* Difficulty */}
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <span className="text-gray-400 text-xs sm:text-sm font-semibold mr-1">Level:</span>
              {['easy', 'medium', 'hard'].map((level) => (
                <button
                  key={level}
                  disabled={isRunning}
                  onClick={() => setDifficulty(level)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold capitalize transition ${
                    difficulty === level
                      ? 'bg-[#2675FF] text-white'
                      : 'bg-[#161B22] text-gray-400 hover:text-white border border-gray-700'
                  } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {level}
                </button>
              ))}
            </div>

            {/* Duration */}
            <div className="flex items-center gap-2 justify-center sm:justify-end">
              <span className="text-gray-400 text-xs sm:text-sm font-semibold mr-1">Time:</span>
              {[
                { label: '30s', value: 30 },
                { label: '60s', value: 60 },
                { label: '∞', value: 0 }
              ].map((opt) => (
                <button
                  key={opt.value}
                  disabled={isRunning}
                  onClick={() => handleDurationChange(opt.value)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${
                    selectedDuration === opt.value
                      ? 'bg-[#F7C948] text-[#0D1117]'
                      : 'bg-[#161B22] text-gray-400 hover:text-white border border-gray-700'
                  } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Single Unified Typing Box with Real-Time Target Character Highlight */}
          <div
            onClick={focusInput}
            className={`relative bg-[#0D1117] p-5 sm:p-6 rounded-xl border-2 transition cursor-text min-h-[150px] flex items-center ${
              isRunning
                ? 'border-[#F7C948] shadow-[0_0_20px_rgba(247,201,72,0.12)]'
                : 'border-gray-700 hover:border-gray-600'
            }`}
          >
            {/* Hidden Input */}
            <input
              ref={inputRef}
              type="text"
              value={typedText}
              onChange={handleInputChange}
              disabled={!isRunning || isFinished}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              className="absolute inset-0 w-full h-full opacity-0 cursor-text"
            />

            {/* Rendered Characters */}
            <div className="select-none font-mono text-base sm:text-xl leading-relaxed tracking-wide break-words w-full">
              {targetText.split('').map((char, index) => {
                let className = 'text-gray-500';
                if (index < typedText.length) {
                  className =
                    typedText[index] === char
                      ? 'text-[#F0F6FC]'
                      : 'text-red-400 bg-red-500/20 underline decoration-red-500 rounded-sm';
                } else if (index === typedText.length && isRunning) {
                  className =
                    'text-[#F7C948] bg-[#F7C948]/20 border-l-2 border-[#F7C948] animate-pulse';
                }
                return (
                  <span key={index} className={className}>
                    {char}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Status Banner */}
          {!isRunning && !isFinished && (
            <p className="text-center text-xs sm:text-sm text-gray-400">
              Press <span className="text-emerald-400 font-semibold">Start Test</span> and type directly inside the box above.
            </p>
          )}

          {isFinished && (
            <div className="bg-[#0D1117] border border-emerald-500/50 rounded-xl p-4 text-center">
              <p className="text-emerald-400 font-bold text-base sm:text-lg mb-1">
                Test Complete!
              </p>
              <p className="text-gray-300 text-sm">
                Net WPM: <span className="text-[#F7C948] font-bold">{wpm}</span> &nbsp;|&nbsp;
                Raw WPM: <span className="text-gray-200 font-bold">{rawWpm}</span> &nbsp;|&nbsp;
                Accuracy: <span className="text-[#2675FF] font-bold">{accuracy}%</span>
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 justify-center">
            <button
              id="start-btn"
              disabled={isRunning}
              onClick={startTest}
              className={`px-5 sm:px-7 py-3 bg-emerald-400 text-[#0D1117] rounded-xl font-bold transition flex items-center justify-center gap-2 text-sm sm:text-base ${
                isRunning ? 'opacity-40 cursor-not-allowed' : 'hover:bg-emerald-300'
              }`}
            >
              <i className="fa fa-play"></i>
              <span>{isFinished ? 'Try Again' : 'Start Test'}</span>
            </button>

            <button
              id="end-btn"
              disabled={!isRunning}
              onClick={() => endTest()}
              className={`px-5 sm:px-7 py-3 bg-red-500 text-white rounded-xl font-bold transition flex items-center justify-center gap-2 text-sm sm:text-base ${
                !isRunning ? 'opacity-40 cursor-not-allowed' : 'hover:bg-red-600'
              }`}
            >
              <i className="fa fa-stop"></i>
              <span>End Test</span>
            </button>

            <button
              id="reset-btn"
              onClick={resetAll}
              className="px-5 sm:px-7 py-3 bg-[#F7C948] text-[#0D1117] rounded-xl font-bold hover:bg-yellow-300 transition flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <i className="fa fa-refresh"></i>
              <span>Reset</span>
            </button>

            <button
              id="help-btn"
              onClick={() => setShowHelp((prev) => !prev)}
              className="px-5 sm:px-7 py-3 text-gray-200 hover:text-[#F7C948] bg-[#0D1117] border border-gray-700 rounded-xl font-bold flex items-center justify-center gap-2 text-sm sm:text-base transition"
            >
              <i className="fa fa-question-circle"></i>
              <span>Help</span>
            </button>
          </div>

          {/* Help Panel */}
          {showHelp && (
            <div className="bg-[#0D1117] border border-[#F7C948]/60 p-4 sm:p-5 rounded-xl mt-4 text-sm text-gray-300 space-y-3">
              <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                <h2 className="text-[#F7C948] font-bold text-lg">Help &amp; Instructions</h2>
                <button
                  onClick={() => setShowHelp(false)}
                  className="text-gray-400 hover:text-white transition"
                >
                  <i className="fa fa-times text-lg"></i>
                </button>
              </div>
              <ul className="list-disc list-inside space-y-1">
                <li><span className="text-[#F7C948] font-semibold">Net WPM</span> counts only correct characters (5 chars = 1 word).</li>
                <li><span className="text-[#2675FF] font-semibold">Accuracy</span> tracks every keystroke — even mistakes you fix with Backspace.</li>
                <li><span className="text-[#F0F6FC] font-semibold">White</span> = correct, <span className="text-red-400 font-semibold">Red</span> = wrong, <span className="text-[#F7C948] font-semibold">Yellow cursor</span> = target char.</li>
              </ul>
              <div className="pt-2 border-t border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-gray-400 text-xs">Built by Dhadhist Tiwari</span>
                <a
                  href="https://dhadhist-tiwari.dt-m.workers.dev/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#F7C948] hover:text-[#2675FF] font-semibold text-xs sm:text-sm transition"
                >
                  <span>dhadhist-tiwari.dt-m.workers.dev</span>
                  <i className="fa fa-external-link"></i>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Portfolio Link */}
      <footer className="mt-4 text-center text-xs text-gray-500">
        Made by{' '}
        <a
          href="https://dhadhist-tiwari.dt-m.workers.dev/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-gray-300 hover:text-[#F7C948] underline underline-offset-2 transition"
        >
          Dhadhist Tiwari
        </a>
      </footer>
    </div>
  );
}

export default TypingTest;
