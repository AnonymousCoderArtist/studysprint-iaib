/* StudySprint: boot.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 14. Entrance: pehla render seedha screen par, koi loader nahi
  requestAnimationFrame(() => {
    resetSessionForm();
    renderFolderField();
    updateTimerUI();
    requestAnimationFrame(() => {
      renderAll(true);
      if (window.gsap) {
        gsap.from('#view-dashboard .card', {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform'
        });
      }
    });
  });
