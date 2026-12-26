let unscrewInterval;
let screwsDone = 0;

const COVER_UNLOCKED_KEY = "coverUnscrewed";

function hideElementAfterTransition(el) {
    if (!el) return;

    const finishHide = () => {
        el.style.display = "none";
    };

    const durationMs = parseFloat(getComputedStyle(el).transitionDuration || "0") * 1000;
    if (durationMs <= 0) {
        finishHide();
        return;
    }

    let done = false;
    const onEnd = (event) => {
        if (event.target !== el || event.propertyName !== "transform" || done) return;
        done = true;
        clearTimeout(fallbackTimer);
        el.removeEventListener("transitionend", onEnd);
        finishHide();
    };

    const fallbackTimer = setTimeout(() => {
        if (done) return;
        done = true;
        el.removeEventListener("transitionend", onEnd);
        finishHide();
    }, durationMs + 150);

    el.addEventListener("transitionend", onEnd);
}

function hideCoverElements({ animate = false } = {}) {
    const cover = document.getElementById("cover");
    const wrappers = Array.from(document.querySelectorAll(".screw-wrapper"));

    if (!animate) {
        if (cover) {
            cover.classList.add("done");
            cover.style.display = "none";
        }
        wrappers.forEach((wrapper) => {
            wrapper.classList.add("done");
            wrapper.style.display = "none";
        });
        return;
    }

    if (cover) {
        cover.classList.add("done");
        hideElementAfterTransition(cover);
    }

    wrappers.forEach((wrapper) => {
        wrapper.classList.add("done");
        hideElementAfterTransition(wrapper);
    });
}

function saveCoverUnlockedState() {
    try {
        sessionStorage.setItem(COVER_UNLOCKED_KEY, "1");
    } catch (_) {
        // Ignore storage quota or privacy-mode errors
    }
}

function isCoverUnlocked() {
    try {
        return sessionStorage.getItem(COVER_UNLOCKED_KEY) === "1";
    } catch (_) {
        return false;
    }
}

function startUnscrewing(self) {
    if (isCoverUnlocked() || self.classList.contains("done")) return;

    stopUnscrewing();
    unscrew(self);

    unscrewInterval = setInterval(() => {
        unscrew(self);
    }, 50);
}

function stopUnscrewing() {
    clearInterval(unscrewInterval);
}

function unscrew(self) {
    if (self.classList.contains("done") || isCoverUnlocked()) {
        stopUnscrewing();
        return;
    }

    const screw = self.querySelector(".screw");
    let currentRotation = parseFloat(screw.getAttribute("data-rotation")) || 0;

    if (currentRotation >= 1440) {
        stopUnscrewing();
        self.classList.add("done");
        screwsDone += 1;

        if (screwsDone >= 4) {
            saveCoverUnlockedState();
            hideCoverElements({ animate: true });
        }
        return;
    }

    currentRotation += 30;
    screw.style.transform = `rotate(${currentRotation}deg)`;
    self.style.boxShadow = `0 ${(currentRotation / 1440) * 16}px 16px hsla(0, 0%, 0%, 0.25)`;
    screw.setAttribute("data-rotation", currentRotation);
}

window.addEventListener("DOMContentLoaded", () => {
    if (isCoverUnlocked()) {
        screwsDone = 4;
        hideCoverElements({ animate: false });
    }
});

let pageLoadedAt = null;

window.addEventListener("load", () => {
    pageLoadedAt = performance.now();
});

document.addEventListener("click", (event) => {
    const link = event.target.closest("a.a-to-go[href]");
    if (!link) return;

    if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.hasAttribute("download") ||
        link.target === "_blank"
    ) {
        return;
    }

    const elapsedMs = pageLoadedAt === null ? 0 : performance.now() - pageLoadedAt;
    if (elapsedMs > 3500) {
        return;
    }

    event.preventDefault();

    const targetHref = link.getAttribute("href");
    const errorUrl = new URL("error.html", window.location.href);
    errorUrl.searchParams.set("dir", targetHref);

    window.location.assign(errorUrl.toString());
});

(() => {
    const TARGET_CODE = "1ZB0EfJVcB";
    const form = document.getElementById("first-code-fields");
    const padlock = document.getElementById("padlock");
    const inputs = Array.from(document.querySelectorAll('#code-field-group > input[type="text"]'));
    if (!inputs.length) return;

    const extractChars = (text) => (text.match(/[A-Za-z0-9]/g) || []);
    const isSingleChar = (key) => /^[A-Za-z0-9]$/.test(key);
    const getEnteredCode = () => inputs.map((el) => el.value).join("");

    const triggerCodeFeedback = (state) => {
        if (!padlock) return;
        padlock.classList.remove("code-wrong", "code-ok");
        void padlock.offsetWidth;
        padlock.classList.add(state === "ok" ? "code-ok" : "code-wrong");
    };

    const verifyAndGo = () => {
        const code = getEnteredCode();
        if (code === TARGET_CODE) {
            triggerCodeFeedback("ok");
            window.location.assign(new URL("./w.html", window.location.href).toString());
        } else {
            triggerCodeFeedback("wrong");
            const firstEmpty = inputs.find((el) => el.value === "");
            (firstEmpty || inputs[0]).focus();
        }
    };

    form?.addEventListener("submit", (event) => {
        event.preventDefault();
        verifyAndGo();
    });

    padlock?.addEventListener("click", () => {
        verifyAndGo();
    });

    inputs.forEach((input, idx) => {
        input.addEventListener("focus", () => {
            requestAnimationFrame(() => input.select());
        });

        input.addEventListener("beforeinput", (event) => {
            if (event.isComposing) return;

            if (event.inputType === "insertText" || event.inputType === "insertCompositionText") {
                if (extractChars(event.data || "").length === 0) {
                    event.preventDefault();
                }
            }
        });

        input.addEventListener("input", (event) => {
            if (event.isComposing) return;

            const chars = extractChars(input.value);
            if (chars.length === 0) {
                input.value = "";
                return;
            }

            input.value = chars[0];

            if (chars.length > 1) {
                chars.slice(1).forEach((ch, offset) => {
                    const target = inputs[idx + 1 + offset];
                    if (target) target.value = ch;
                });
                const nextFocus = inputs[Math.min(idx + chars.length, inputs.length - 1)];
                nextFocus.focus();
                nextFocus.select();
                return;
            }

            if (idx < inputs.length - 1) {
                inputs[idx + 1].focus();
                inputs[idx + 1].select();
            }
        });

        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                verifyAndGo();
                return;
            }

            if (event.key === "Backspace") {
                event.preventDefault();
                if (input.value !== "") {
                    input.value = "";
                } else if (idx > 0) {
                    inputs[idx - 1].value = "";
                    inputs[idx - 1].focus();
                }
                return;
            }

            if (event.key === "Delete") {
                event.preventDefault();
                input.value = "";
                return;
            }

            if (event.key === "ArrowLeft" && idx > 0) {
                event.preventDefault();
                inputs[idx - 1].focus();
                return;
            }

            if (event.key === "ArrowRight" && idx < inputs.length - 1) {
                event.preventDefault();
                inputs[idx + 1].focus();
                return;
            }

            if (isSingleChar(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                input.value = event.key;
                if (idx < inputs.length - 1) {
                    inputs[idx + 1].focus();
                    inputs[idx + 1].select();
                }
            }
        });

        input.addEventListener("paste", (event) => {
            event.preventDefault();
            const pasted = (event.clipboardData || window.clipboardData)?.getData("text") || "";
            const chars = extractChars(pasted);
            if (!chars.length) return;

            chars.forEach((ch, offset) => {
                const target = inputs[idx + offset];
                if (target) target.value = ch;
            });

            const nextFocus = inputs[Math.min(idx + chars.length, inputs.length - 1)];
            nextFocus.focus();
            nextFocus.select();
        });
    });
})();

(() => {
    const widget = document.getElementById("help-widget");
    const toggle = document.getElementById("help-toggle");
    const menu = document.getElementById("help-menu");
    const list = document.getElementById("help-list");
    const summary = document.getElementById("help-keys-summary");
    if (!widget || !toggle || !menu || !list) return;

    let hints = [];
    let loaded = false;

    const formatKeyLabels = (items) =>
        items.map((_, i) => `Raktas ${i + 1}`).join(", ");

    const renderHints = (items) => {
        list.innerHTML = "";
        if (summary && items.length) {
            summary.textContent = formatKeyLabels(items);
        }

        items.forEach((entry, index) => {
            const keyLabel = `Raktas ${index + 1}`;
            const item = document.createElement("div");
            item.className = "help-item";
            item.setAttribute("role", "listitem");

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "help-reveal-btn";
            btn.setAttribute("aria-expanded", "false");
            btn.innerHTML = `<span>${keyLabel}</span><span>Rodyti</span>`;

            const text = document.createElement("p");
            text.className = "help-hint-text";
            text.textContent = entry.hint || "";
            text.hidden = true;

            btn.addEventListener("click", () => {
                const revealing = text.hidden;
                text.hidden = !revealing;
                btn.setAttribute("aria-expanded", String(revealing));
                btn.lastElementChild.textContent = revealing ? "Slėpti" : "Rodyti";
            });

            item.append(btn, text);
            list.appendChild(item);
        });
    };

    const ensureHintsLoaded = async () => {
        if (loaded) return;
        loaded = true;
        try {
            const res = await fetch("./src/hint.json", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            hints = Array.isArray(data) ? data : [];
            renderHints(hints);
        } catch (err) {
            list.innerHTML = `<p class="help-hint-text" style="padding-top:14px;">Nepavyko įkelti užuominų (${err.message}).</p>`;
        }
    };

    toggle.addEventListener("click", async () => {
        const nextOpen = menu.hidden;
        if (nextOpen) {
            await ensureHintsLoaded();
        }
        menu.hidden = !nextOpen;
        toggle.setAttribute("aria-expanded", String(nextOpen));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !menu.hidden) {
            menu.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
            toggle.focus();
        }
    });
})();