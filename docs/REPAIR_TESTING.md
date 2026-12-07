# V3.2 repair verification

- Original Node unit suite: 7/7 passed.
- Headless Chromium with offline network, injecting the generated single-file HTML: 18/18 game starts at desktop size and 18/18 at 390 x 844 mobile-emulated viewport. No horizontal overflow in mobile game starts.
- Time Blessing added 15 seconds in Brahmi Memory; pause/resume, A-Z sorting, JSON backup download and import tested.
- No uncaught JavaScript errors during these checks.
- Browser environment blocked file:// and localhost navigation, so the physical double-click launch, Windows batch execution and hosted service worker could not be tested directly. The original V3 screenshots/test documents remain historical, not proof of the V3.2 release.
