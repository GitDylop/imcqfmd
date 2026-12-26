(() => {
    const STORAGE_KEY = "memda_quiz_progress_v1";
    const REWARD_THRESHOLD = 2000;
    const REWARD_KEY = "3. B";

    const scoreEl = document.getElementById("quiz-score");
    const buttons = Array.from(document.querySelectorAll(".quiz-button[data-category][data-points]"));
    const totalQuestions = buttons.length;

    const modalBackdrop = document.getElementById("quiz-modal-backdrop");
    const modalMeta = document.getElementById("quiz-modal-meta");
    const modalQuestion = document.getElementById("quiz-modal-question");
    const modalMedia = document.getElementById("quiz-modal-media");
    const modalImage = document.getElementById("quiz-modal-image");
    const modalAnswers = document.getElementById("quiz-modal-answers");
    const modalFeedback = document.getElementById("quiz-modal-feedback");
    const modalFeedbackText = document.getElementById("quiz-feedback-text");
    const modalClose = document.getElementById("quiz-modal-close");
    const modalDone = document.getElementById("quiz-modal-done");

    const rewardBackdrop = document.getElementById("quiz-reward-backdrop");
    const rewardKeyEl = document.getElementById("quiz-reward-key");
    const rewardClose = document.getElementById("quiz-reward-close");

    const endBanner = document.getElementById("quiz-end-banner");
    const endMessage = document.getElementById("quiz-end-message");
    const retryBtn = document.getElementById("quiz-retry-btn");

    if (!scoreEl || !buttons.length || !modalBackdrop) return;

    const defaultState = () => ({
        score: 0,
        answered: {}, // key: `${category}:${points}` -> { selectedIndex, isCorrect, pointsAwarded }
        rewardShown: false
    });

    const loadState = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState();
            const parsed = JSON.parse(raw);
            return {
                score: Number.isFinite(parsed.score) ? parsed.score : 0,
                answered: parsed.answered && typeof parsed.answered === "object" ? parsed.answered : {},
                rewardShown: Boolean(parsed.rewardShown)
            };
        } catch (_) {
            return defaultState();
        }
    };

    const saveState = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {
            // Ignore storage quota/privacy errors
        }
    };

    let state = loadState();
    let quizData = {};
    let activeQuestion = null;

    const questionKey = (category, points) => `${category}:${points}`;

    const getQuestionEntry = (category, points) => {
        const list = quizData[category];
        if (!Array.isArray(list)) return null;
        const idx = Math.max(0, Math.round(points / 100) - 1);
        return list[idx] || null;
    };

    const syncBoardUI = () => {
        scoreEl.textContent = String(state.score);

        buttons.forEach((btn) => {
            const key = questionKey(btn.dataset.category, Number(btn.dataset.points));
            const record = state.answered[key];
            btn.classList.toggle("answered", Boolean(record));
            btn.setAttribute("aria-disabled", record ? "true" : "false");
        });

        const answeredCount = Object.keys(state.answered).length;
        const allAnswered = totalQuestions > 0 && answeredCount >= totalQuestions;

        if (allAnswered && state.score < REWARD_THRESHOLD) {
            endBanner.hidden = false;
            endMessage.textContent = `Visi klausimai atsakyti (${state.score} / ${REWARD_THRESHOLD} taškų).`;
            retryBtn.hidden = false;
        } else if (state.score >= REWARD_THRESHOLD) {
            endBanner.hidden = false;
            endMessage.textContent = `Raktas atrakintas: ${REWARD_KEY}`;
            retryBtn.hidden = true;
        } else {
            endBanner.hidden = true;
            retryBtn.hidden = true;
        }
    };

    const openRewardModal = () => {
        if (!rewardBackdrop) return;
        if (rewardKeyEl) rewardKeyEl.textContent = REWARD_KEY;
        rewardBackdrop.hidden = false;
    };

    const closeRewardModal = () => {
        if (!rewardBackdrop) return;
        rewardBackdrop.hidden = true;
    };

    const checkRewardUnlock = () => {
        if (state.score >= REWARD_THRESHOLD && !state.rewardShown) {
            state.rewardShown = true;
            saveState();
            openRewardModal();
        }
    };

    const closeQuestionModal = () => {
        modalBackdrop.hidden = true;
        activeQuestion = null;
        syncBoardUI();
        checkRewardUnlock();
    };

    const renderAnswers = (entry, record) => {
        modalAnswers.innerHTML = "";
        const answers = Array.isArray(entry.answers) ? entry.answers : [];
        const hasAnswered = Boolean(record);

        answers.forEach((ans, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "quiz-answer-btn";
            btn.disabled = hasAnswered;

            const label = document.createElement("span");
            label.textContent = ans.answers ?? ans.text ?? "";
            btn.appendChild(label);

            if (hasAnswered) {
                const isSelected = record.selectedIndex === idx;
                if (ans.isCorrect) {
                    btn.classList.add("is-correct");
                    const badge = document.createElement("span");
                    badge.className = "quiz-answer-badge";
                    badge.textContent = isSelected ? "Teisinga" : "Teisingas";
                    btn.appendChild(badge);
                } else if (isSelected) {
                    btn.classList.add("is-wrong");
                    const badge = document.createElement("span");
                    badge.className = "quiz-answer-badge";
                    badge.textContent = "Neteisinga";
                    btn.appendChild(badge);
                }
            }

            btn.addEventListener("click", () => {
                if (state.answered[activeQuestion.key]) return;

                const isCorrect = Boolean(ans.isCorrect);
                const pointsAwarded = isCorrect ? activeQuestion.points : 0;

                state.answered[activeQuestion.key] = {
                    selectedIndex: idx,
                    isCorrect,
                    pointsAwarded
                };
                state.score += pointsAwarded;
                saveState();

                scoreEl.textContent = String(state.score);
                renderAnswers(entry, state.answered[activeQuestion.key]);

                modalFeedback.hidden = false;
                modalFeedbackText.textContent = isCorrect
                    ? `Teisingai! +${pointsAwarded} taškų.`
                    : "Neteisingai. Pažymėtas teisingas variantas.";
            });

            modalAnswers.appendChild(btn);
        });

        if (hasAnswered) {
            modalFeedback.hidden = false;
            modalFeedbackText.textContent = record.isCorrect
                ? `Jau atsakyta teisingai (+${record.pointsAwarded} taškų).`
                : "Jau atsakyta neteisingai. Pažymėtas teisingas variantas.";
        } else {
            modalFeedback.hidden = true;
            modalFeedbackText.textContent = "";
        }
    };

    const openQuestionModal = (category, points) => {
        const entry = getQuestionEntry(category, points);
        if (!entry) return;

        const key = questionKey(category, points);
        activeQuestion = { category, points, key, entry };

        modalMeta.textContent = `${category.toUpperCase()} • ${points} tšk.`;
        modalQuestion.textContent = entry.question || "";

        if (entry.imagePath && entry.imagePath.trim() !== "") {
            modalMedia.hidden = false;
            modalImage.src = entry.imagePath;
            modalImage.alt = entry.question || "Klausimo iliustracija";
        } else {
            modalMedia.hidden = true;
            modalImage.removeAttribute("src");
            modalImage.alt = "";
        }

        renderAnswers(entry, state.answered[key] || null);
        modalBackdrop.hidden = false;
    };

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const category = btn.dataset.category;
            const points = Number(btn.dataset.points);
            openQuestionModal(category, points);
        });
    });

    modalClose?.addEventListener("click", closeQuestionModal);
    modalDone?.addEventListener("click", closeQuestionModal);
    rewardClose?.addEventListener("click", closeRewardModal);

    modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeQuestionModal();
    });

    rewardBackdrop?.addEventListener("click", (e) => {
        if (e.target === rewardBackdrop) closeRewardModal();
    });

    retryBtn?.addEventListener("click", () => {
        state = defaultState();
        saveState();
        closeQuestionModal();
        closeRewardModal();
        syncBoardUI();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if (rewardBackdrop && !rewardBackdrop.hidden) {
                closeRewardModal();
            } else if (!modalBackdrop.hidden) {
                closeQuestionModal();
            }
        }
    });

    (async () => {
        syncBoardUI();
        try {
            const res = await fetch("./src/quiz.json", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            quizData = await res.json();
            checkRewardUnlock();
        } catch (err) {
            endBanner.hidden = false;
            endMessage.textContent = `Nepavyko įkelti quiz.json (${err.message}).`;
        }
    })();
})();