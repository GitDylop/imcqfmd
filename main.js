let unscrewInterval;
let screwsDone = 0;

function startUnscrewing(self) {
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
    if (self.classList.contains('done')) {
        stopUnscrewing();
        return;
    }

    const screw = self.querySelector('.screw');
    let currentRotation = parseFloat(screw.getAttribute('data-rotation')) || 0;
    const cover = document.getElementById('cover')

    if (currentRotation >= 1440) {
        stopUnscrewing();
        self.classList.add('done');
        screwsDone += 1;
        if (screwsDone >= 4) {
            cover.classList.add('done');
        }
        return;
    }

    currentRotation += 30;
    screw.style.transform = `rotate(${currentRotation}deg)`;
    self.style.boxShadow = `0 ${(currentRotation / 1440) * 16}px 16px hsla(0, 0%, 0%, 0.25)`;
    screw.setAttribute('data-rotation', currentRotation);
}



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